# Security Specification — Soma

## 1. Data Invariants
1. Every `/users/{userId}` document belongs exclusively to the verified user whose `request.auth.uid == userId` and `ownerId == userId`.
2. No PII (`email`, `phone`, `address`) is stored in Firestore documents.
3. Every `/users/{userId}/weightLogs/{logId}` document requires its parent `/users/{userId}` document to exist and belong to `request.auth.uid`.
4. `weeklyPaceKg` is bounded strictly between `0.25` and `0.5` kg/week.
5. `heightCm` is bounded between `100` and `250`; `startWeightKg`, `currentWeightKg`, `targetWeightKg`, and `weightKg` are bounded between `20` and `350`; `age` is bounded between `5` and `120`.
6. `ownerId` and `createdAt` are immutable after document creation.
7. Timestamps (`createdAt`, `updatedAt`) must equal `request.time`.
8. Document IDs must match `^[a-zA-Z0-9_\-]+$` and be at most 128 characters.

## 2. Dirty Dozen Payloads (Must Return `PERMISSION_DENIED`)
1. **Unauthenticated read/write** to `/users/uid1`.
2. **Unverified email token** writing to `/users/uid1`.
3. **Identity spoofing**: creating `/users/uid1` with `ownerId: "uid2"`.
4. **Cross-user read**: `uid2` attempting `get` on `/users/uid1` or `list` on `/users/uid1/weightLogs`.
5. **Shadow field injection on create**: adding `isAdmin: true` to `/users/uid1`.
6. **Shadow field injection on update**: updating `/users/uid1` with `role: "admin"`.
7. **Immutable field tampering**: updating `ownerId` or `createdAt` on `/users/uid1`.
8. **Fake client timestamp**: creating `/users/uid1` with a past client timestamp instead of `request.time`.
9. **Value poisoning (pace)**: setting `weeklyPaceKg: 5.0` (outside `0.25–0.5`).
10. **Value poisoning (string size)**: setting `note` to a 500-character string on a `WeightLog`.
11. **ID poisoning**: creating `/users/uid1/weightLogs/` with a 200-char or symbol-laden ID.
12. **Orphaned subcollection write**: creating a `weightLog` before the parent `/users/uid1` profile document exists.
