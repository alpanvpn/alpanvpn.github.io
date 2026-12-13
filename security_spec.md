# ALPAN VPN Firestore Security Specification

## Data Invariants
1. A user document `/users/{userId}` may only be created, read, or updated by its authenticated owner (`request.auth.uid == userId`) with a verified email token (`request.auth.token.email_verified == true`).
2. `uid`, `createdAt`, `invitedCount`, `earnedRub`, and `balanceRub` are immutable after creation via client updates.
3. Device limits (`deviceLimit`) are bounded strictly between `3` and `10` and may only increment by `+1` per action.
4. `trialClaimed` may only transition from `false` to `true` once.
5. Subcollections (`/devices/{deviceId}`, `/history/{historyId}`) enforce `exists(/databases/$(database)/documents/users/$(userId))`, `ownerUid == request.auth.uid`, strict key allowlists, and `createdAt == request.time`.

## Red-Team Checks ("Dirty Dozen" Payloads Blocked)
1. Cross-user read (`get /users/otherUid`): blocked by `isOwner(userId)`.
2. Unverified email login write: blocked by `request.auth.token.email_verified == true`.
3. Collection list scraping (`list /users`): blocked (`allow list: if false;`).
4. Shadow field injection (`{ isAdmin: true }` on create/update): blocked by `hasAll`/`hasOnly` and `affectedKeys().hasOnly()`.
5. Client timestamp spoofing (`createdAt: pastTime`): blocked by `== request.time`.
6. Self-assigned referral balance boost (`balanceRub: 99999`): blocked on create (`== 0`) and immutable on update.
7. Unlimited device limit override (`deviceLimit: 999`): blocked by `deviceLimit <= 10` and `== existing().deviceLimit + 1`.
8. Second free trial claim (`trialClaimed: true` when `existing().trialClaimed == true`): blocked by `existing().trialClaimed == false`.
9. Long string resource poisoning (`displayName` 200KB): blocked by `.size() <= 120`.
10. Invalid document ID injection (`devices/../../bad`): blocked by `isValidId()`.
11. Orphan device creation without parent `/users/{userId}`: blocked by `exists(...)`.
12. Tampering history ledger (`update` or `delete /history/{id}`): blocked (`allow update, delete: if false;`).
