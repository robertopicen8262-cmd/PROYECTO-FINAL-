# Security Specification — Sistema de Auditoría 5S

## 1. Data Invariants
1. **Authentication Gate**: No unauthenticated user (`request.auth == null`) or unverified email (`request.auth.token.email_verified != true`) can read, list, create, update, or delete any `workAreas` or `audits` document.
2. **Ownership & Identity Integrity**: Every `workAreas` and `audits` document must carry `ownerUid == request.auth.uid` on creation. On update, `ownerUid` and `createdAt` are immutable.
3. **Referential Consistency**: An `Audit5S` document cannot be created unless its referenced `/workAreas/{areaId}` document exists (`exists(...)`) and belongs to the creator or an admin.
4. **Terminal Audit Integrity**: Once an `Audit5S` record is saved with a final `classification` (`CONFORME`, `OBSERVACIÓN`, `NO CONFORME`), non-admin users cannot alter scores, answers, or signatures retroactively (`isAdmin()` override allowed for corrections).
5. **Strict Schema & Bounds**: Unknown shadow fields are rejected (`keys().hasOnly(...)`). All strings enforce strict `size()` bounds and regex patterns (`isValidId`, `auditDate`, `auditNumber`, `code`). Signatures must start with `data:image/png;base64,` and stay under 180 KB.
6. **Temporal Integrity**: `createdAt` and `updatedAt` must equal `request.time` on creation, and `updatedAt` must equal `request.time` on updates.
7. **Secure List Queries**: `allow list` enforces `resource.data.ownerUid == request.auth.uid || isAdmin()` without calling `get()` inside `list`.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Unauthenticated Create (`audits`)**: Request with `request.auth == null` -> `PERMISSION_DENIED`.
2. **Unverified Email Create (`workAreas`)**: Authenticated user with `email_verified: false` -> `PERMISSION_DENIED`.
3. **Identity Spoofing (`ownerUid`)**: User A creates an audit with `ownerUid: "user-B-uid"` -> `PERMISSION_DENIED`.
4. **Shadow / Ghost Field Injection**: Valid audit payload plus `"isApproved": true` -> `PERMISSION_DENIED`.
5. **Oversized Document ID Poisoning**: Document ID with 200 characters or invalid characters (`../hack`) -> `PERMISSION_DENIED`.
6. **Orphaned Audit Creation**: Audit referencing a non-existent `areaId: "missing-area-999"` -> `PERMISSION_DENIED`.
7. **Client Timestamp Forgery**: `createdAt` set to a past client timestamp instead of `request.time` -> `PERMISSION_DENIED`.
8. **Score / Enum Poisoning**: `shift: "Madrugada"` or `totalScore: 999` or `classification: "EXCELENTE"` -> `PERMISSION_DENIED`.
9. **Signature Payload Exhaustion**: `auditorSignature` exceeding 180,000 chars or non-PNG payload (`"javascript:alert(1)"`) -> `PERMISSION_DENIED`.
10. **Retroactive Audit Tampering (Terminal Lock)**: Non-admin user attempts to update `totalScore` or `sections` on an existing audit -> `PERMISSION_DENIED`.
11. **Privilege Escalation (`admins` collection)**: Non-admin user attempts to write `/admins/{uid}` -> `PERMISSION_DENIED`.
12. **Blanket List Scraping**: User A queries `audits` without filtering `ownerUid == userA.uid` -> `PERMISSION_DENIED`.
