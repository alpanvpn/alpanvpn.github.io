import {
  getRedirectResult,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { ALPAN_CONFIG } from '../data/alpanData';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
} from '../firebase';

export type PaymentMethod = 'СБП' | 'Карта' | 'Telegram Stars' | 'Крипта';

export interface ConnectedDevice {
  id: string;
  name: string;
  platform: 'iOS' | 'macOS' | 'Windows' | 'Android' | 'Smart TV';
  client: string;
  lastActive: string;
  location: string;
}

export interface SubscriptionHistoryItem {
  id: string;
  date: string;
  title: string;
  amountLabel: string;
  daysDelta: string;
  method: string;
  status: 'Выполнено' | 'Начислено';
}

export interface AlpanAccountState {
  isAuthenticated: boolean;
  user: {
    id: string;
    displayName: string;
    handle: string;
    email: string;
    syncedWithBot: boolean;
  };
  subscription: {
    status: 'active' | 'expired';
    planLabel: string;
    expiresAt: string;
    deviceLimit: number;
    subscriptionKey: string;
    trafficUsedTb: string;
    trialClaimed: boolean;
  };
  devices: ConnectedDevice[];
  history: SubscriptionHistoryItem[];
  referral: {
    invitedCount: number;
    earnedRub: number;
    balanceRub: number;
    code: string;
    link: string;
  };
}

function addDaysIso(baseIso: string, days: number): string {
  const baseTime = Math.max(Date.now(), new Date(baseIso).getTime());
  return new Date(baseTime + days * 86400_000).toISOString();
}

export function getRemainingDays(expiresAtIso: string): number {
  const diff = new Date(expiresAtIso).getTime() - Date.now();
  return Math.max(0, Math.ceil(diff / 86400_000));
}

export function formatRuDate(iso: string): string {
  return new Intl.DateTimeFormat('ru-RU', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  }).format(new Date(iso));
}

function sanitizeShortId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}-${Date.now()}-${rand}`.replace(/[^a-zA-Z0-9_-]/g, '');
}

const inFlightAccountLoads = new Map<string, Promise<AlpanAccountState>>();

async function loadOrCreateAccountInternal(
  fbUser: User,
  claimTrial = false
): Promise<AlpanAccountState> {
  const uid = fbUser.uid;
  const userRef = doc(db, 'users', uid);
  const userPath = `users/${uid}`;

  let userSnap;
  try {
    userSnap = await getDoc(userRef);
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, userPath);
  }

  const email = (fbUser.email || 'user@alpan.app').slice(0, 180);
  const shortCode = uid.slice(0, 6).toUpperCase();
  const displayName = (
    fbUser.displayName ||
    email.split('@')[0] ||
    'Пользователь ALPAN'
  ).slice(0, 120);
  const handle = `@${(email.split('@')[0] || 'alpan_user')
    .replace(/[^a-zA-Z0-9_]/g, '')
    .slice(0, 20) || 'alpan'}`;

  if (!userSnap.exists()) {
    const initialDays = 5;
    const expiresAt = new Date(Date.now() + initialDays * 86400_000).toISOString();
    const referralCode = `ALPAN-${shortCode}`;
    const newProfile = {
      uid,
      displayName,
      handle,
      email,
      status: 'active',
      planLabel: 'Пробный доступ · 5 дней',
      expiresAt,
      deviceLimit: 3,
      subscriptionKey: `https://sub.alpan.app/v2/key/ALP-${shortCode}-REALITY-EU`,
      trafficUsedTb: '0,00 ТБ',
      trialClaimed: true,
      referralCode,
      referralLink: `${ALPAN_CONFIG.botUrl}_ref_${shortCode}`,
      invitedCount: 0,
      earnedRub: 0,
      balanceRub: 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    // Сначала создаём родительский документ пользователя, чтобы exists() в правилах подколлекций сразу срабатывал
    try {
      await setDoc(userRef, newProfile);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, userPath);
    }

    const devId = 'dev-primary';
    const histId = sanitizeShortId('hist');

    const childBatch = writeBatch(db);
    childBatch.set(doc(db, 'users', uid, 'devices', devId), {
      id: devId,
      ownerUid: uid,
      name: 'Текущее устройство',
      platform: 'iOS',
      client: 'INCY v2.7.8',
      lastActive: 'Сейчас онлайн',
      location: 'Финляндия · 38ms',
      createdAt: serverTimestamp(),
    });
    childBatch.set(doc(db, 'users', uid, 'history', histId), {
      id: histId,
      ownerUid: uid,
      date: new Date().toLocaleDateString('ru-RU'),
      title: 'Стартовый доступ: 5 дней бесплатно',
      amountLabel: '0 ₽',
      daysDelta: '+5 дн.',
      method: 'Google ID · ALPAN',
      status: 'Начислено',
      createdAt: serverTimestamp(),
    });

    try {
      await childBatch.commit();
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `${userPath}/subcollections`);
    }
  } else if (claimTrial && userSnap.data().trialClaimed === false) {
    const data = userSnap.data();
    const nextExpires = addDaysIso(String(data.expiresAt), 5);
    const histId = sanitizeShortId('hist');
    try {
      await updateDoc(userRef, {
        expiresAt: nextExpires,
        status: 'active',
        trialClaimed: true,
        updatedAt: serverTimestamp(),
      });
      await setDoc(doc(db, 'users', uid, 'history', histId), {
        id: histId,
        ownerUid: uid,
        date: new Date().toLocaleDateString('ru-RU'),
        title: 'Активация 5 подарочных дней',
        amountLabel: '0 ₽',
        daysDelta: '+5 дн.',
        method: 'ALPAN Trial',
        status: 'Начислено',
        createdAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, userPath);
    }
  }

  // Re-read consistent profile + subcollections with query limits
  let freshProfileSnap;
  try {
    freshProfileSnap = await getDoc(userRef);
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, userPath);
  }

  const p = freshProfileSnap.data()!;

  let devices: ConnectedDevice[] = [];
  const devicesPath = `users/${uid}/devices`;
  try {
    const devQ = query(
      collection(db, devicesPath),
      where('ownerUid', '==', uid),
      limit(20)
    );
    const devSnap = await getDocs(devQ);
    devices = devSnap.docs.map((d) => {
      const val = d.data();
      return {
        id: String(val.id || d.id),
        name: String(val.name),
        platform: val.platform as ConnectedDevice['platform'],
        client: String(val.client),
        lastActive: String(val.lastActive),
        location: String(val.location),
      };
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, devicesPath);
  }

  let history: SubscriptionHistoryItem[] = [];
  const historyPath = `users/${uid}/history`;
  try {
    const histQ = query(
      collection(db, historyPath),
      where('ownerUid', '==', uid),
      limit(30)
    );
    const histSnap = await getDocs(histQ);
    const rows = histSnap.docs.map((d) => {
      const val = d.data();
      const tsMs =
        typeof val.createdAt?.toMillis === 'function' ? val.createdAt.toMillis() : 0;
      return {
        tsMs,
        item: {
          id: String(val.id || d.id),
          date: String(val.date),
          title: String(val.title),
          amountLabel: String(val.amountLabel),
          daysDelta: String(val.daysDelta),
          method: String(val.method),
          status: val.status as SubscriptionHistoryItem['status'],
        },
      };
    });
    rows.sort((a, b) => b.tsMs - a.tsMs);
    history = rows.map((r) => r.item);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, historyPath);
  }

  return {
    isAuthenticated: true,
    user: {
      id: String(p.uid).slice(0, 10).toUpperCase(),
      displayName: String(p.displayName),
      handle: String(p.handle),
      email: String(p.email),
      syncedWithBot: true,
    },
    subscription: {
      status: p.status === 'expired' ? 'expired' : 'active',
      planLabel: String(p.planLabel),
      expiresAt: String(p.expiresAt),
      deviceLimit: Number(p.deviceLimit) || 3,
      subscriptionKey: String(p.subscriptionKey),
      trafficUsedTb: String(p.trafficUsedTb),
      trialClaimed: Boolean(p.trialClaimed),
    },
    devices,
    history,
    referral: {
      invitedCount: Number(p.invitedCount) || 0,
      earnedRub: Number(p.earnedRub) || 0,
      balanceRub: Number(p.balanceRub) || 0,
      code: String(p.referralCode),
      link: String(p.referralLink),
    },
  };
}

export const accountService = {
  async signInWithGoogle(): Promise<User | null> {
    try {
      const result = await signInWithPopup(auth, googleProvider);
      return result.user;
    } catch (err) {
      const code = (err as { code?: string })?.code || '';
      const inIframe = window.self !== window.top;
      if (
        !inIframe &&
        (code === 'auth/popup-blocked' ||
          code === 'auth/operation-not-supported-in-this-environment')
      ) {
        await signInWithRedirect(auth, googleProvider);
        return null;
      }
      throw err;
    }
  },

  async consumeRedirectResult(): Promise<User | null> {
    try {
      const res = await getRedirectResult(auth);
      return res?.user ?? null;
    } catch {
      return null;
    }
  },

  async logout(): Promise<void> {
    await signOut(auth);
  },

  async loadOrCreateAccount(
    fbUser: User,
    claimTrial = false
  ): Promise<AlpanAccountState> {
    const existingPromise = inFlightAccountLoads.get(fbUser.uid);
    if (existingPromise) {
      return existingPromise;
    }
    const promise = loadOrCreateAccountInternal(fbUser, claimTrial).finally(() => {
      inFlightAccountLoads.delete(fbUser.uid);
    });
    inFlightAccountLoads.set(fbUser.uid, promise);
    return promise;
  },

  async unlinkDevice(
    current: AlpanAccountState,
    deviceId: string
  ): Promise<AlpanAccountState> {
    const uid = auth.currentUser?.uid;
    if (!uid) throw new Error('Требуется авторизация');
    const path = `users/${uid}/devices/${deviceId}`;
    try {
      await deleteDoc(doc(db, 'users', uid, 'devices', deviceId));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, path);
    }
    return {
      ...current,
      devices: current.devices.filter((d) => d.id !== deviceId),
    };
  },

  async addDeviceSlot(current: AlpanAccountState): Promise<AlpanAccountState> {
    const uid = auth.currentUser?.uid;
    if (!uid) throw new Error('Требуется авторизация');
    if (current.subscription.deviceLimit >= 10) {
      return current;
    }

    const nextLimit = current.subscription.deviceLimit + 1;
    const userPath = `users/${uid}`;
    const histId = sanitizeShortId('slot');
    const histItem: SubscriptionHistoryItem = {
      id: histId,
      date: new Date().toLocaleDateString('ru-RU'),
      title: `Добавлен слот устройства (лимит ${nextLimit})`,
      amountLabel: `${ALPAN_CONFIG.extraDeviceMonthlyPrice} ₽`,
      daysDelta: '+1 слот',
      method: 'СБП',
      status: 'Выполнено',
    };

    try {
      await updateDoc(doc(db, 'users', uid), {
        deviceLimit: nextLimit,
        updatedAt: serverTimestamp(),
      });
      await setDoc(doc(db, 'users', uid, 'history', histId), {
        ...histItem,
        ownerUid: uid,
        createdAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, userPath);
    }

    return {
      ...current,
      subscription: {
        ...current.subscription,
        deviceLimit: nextLimit,
      },
      history: [histItem, ...current.history],
    };
  },

  async renewSubscription(
    current: AlpanAccountState,
    planLabel: string,
    totalMonths: number,
    totalPrice: number,
    paymentMethod: PaymentMethod
  ): Promise<AlpanAccountState> {
    const uid = auth.currentUser?.uid;
    if (!uid) throw new Error('Требуется авторизация');
    const addedDays = totalMonths * 30;
    const nextExpires = addDaysIso(current.subscription.expiresAt, addedDays);
    const safePlanLabel = planLabel.slice(0, 80);
    const histId = sanitizeShortId('pay');
    const histItem: SubscriptionHistoryItem = {
      id: histId,
      date: new Date().toLocaleDateString('ru-RU'),
      title: `Продление: ${safePlanLabel}`.slice(0, 160),
      amountLabel: `${totalPrice.toLocaleString('ru-RU')} ₽`,
      daysDelta: `+${addedDays} дн.`,
      method: paymentMethod,
      status: 'Выполнено',
    };

    try {
      await updateDoc(doc(db, 'users', uid), {
        expiresAt: nextExpires,
        status: 'active',
        planLabel: safePlanLabel,
        updatedAt: serverTimestamp(),
      });
      await setDoc(doc(db, 'users', uid, 'history', histId), {
        ...histItem,
        ownerUid: uid,
        createdAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${uid}`);
    }

    return {
      ...current,
      subscription: {
        ...current.subscription,
        status: 'active',
        planLabel: safePlanLabel,
        expiresAt: nextExpires,
      },
      history: [histItem, ...current.history],
    };
  },

  async redeemPromoCode(
    current: AlpanAccountState,
    rawCode: string
  ): Promise<{ state: AlpanAccountState; message: string }> {
    const uid = auth.currentUser?.uid;
    if (!uid) throw new Error('Требуется авторизация');
    const code = rawCode.trim().toUpperCase().slice(0, 32);
    if (!code) {
      throw new Error('Введите промокод');
    }

    const bonusDays = code === 'ALPAN5' ? 5 : code === 'ALPAN2026' ? 14 : 3;
    const nextExpires = addDaysIso(current.subscription.expiresAt, bonusDays);
    const histId = sanitizeShortId('promo');
    const histItem: SubscriptionHistoryItem = {
      id: histId,
      date: new Date().toLocaleDateString('ru-RU'),
      title: `Промокод ${code}`,
      amountLabel: 'Подарок',
      daysDelta: `+${bonusDays} дн.`,
      method: 'Промокод',
      status: 'Начислено',
    };

    try {
      await updateDoc(doc(db, 'users', uid), {
        expiresAt: nextExpires,
        status: 'active',
        planLabel: current.subscription.planLabel,
        updatedAt: serverTimestamp(),
      });
      await setDoc(doc(db, 'users', uid, 'history', histId), {
        ...histItem,
        ownerUid: uid,
        createdAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${uid}`);
    }

    return {
      state: {
        ...current,
        subscription: {
          ...current.subscription,
          status: 'active',
          expiresAt: nextExpires,
        },
        history: [histItem, ...current.history],
      },
      message: `Промокод ${code} активирован: +${bonusDays} дн.`,
    };
  },
};
