# Security Specification — Portal Asesor Eksternal

## 1. Data Invariants
1. **Identity Integrity**: An assessor document at `/asesors/{asesorId}` can only be created when `request.auth != null`, `asesorId == request.auth.uid`, and `request.resource.data.uid == request.auth.uid`.
2. **No Self-Assigned Privileges**: Users cannot write to `/admins/{adminId}` or set their own `status` to `'Wawancara'`, `'Disetujui'`, or `'Ditolak'` during registration or self-update.
3. **PII Isolation**: Assessor documents contain sensitive PII (NIK, NPWP, address, phone, email, bank account). Read (`get` / `list`) is strictly restricted to the owning assessor (`uid == request.auth.uid`) or a verified admin (`isAdmin()`).
4. **No Plaintext Passwords**: Passwords are never persisted in Firestore documents (`password` and `passwordHash` keys are rejected by strict key allowlists).
5. **Username Uniqueness Without PII**: `/usernames/{username}` contains only `{ uid, createdAt }` and does not expose email, NIK, or phone numbers.
6. **Workflow State Locking**: Once an assessor submits for verification (`status == 'Menunggu verifikasi'`) or moves to `Wawancara` / `Disetujui`, the assessor cannot mutate documents, bank details, or status unless an admin changes the status back to `Belum lengkap` or `Ditolak`.
7. **Temporal & Immutable Fields**: `uid`, `username`, and `createdAt` are immutable after creation; `createdAt` and `updatedAt` must equal `request.time`.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Privilege Escalation on Create**: Create `/asesors/{uid}` with `status: "Disetujui"`. -> Must be `PERMISSION_DENIED`.
2. **Ghost / Shadow Field Injection**: Create `/asesors/{uid}` with extra field `isAdmin: true` or `password: "secret"`. -> Must be `PERMISSION_DENIED`.
3. **Identity Spoofing on Create**: User A tries to create `/asesors/userB` or sets `uid: "userB"`. -> Must be `PERMISSION_DENIED`.
4. **Admin Self-Registration**: Authenticated assessor tries to create `/admins/{uid}` with `{ role: "admin" }`. -> Must be `PERMISSION_DENIED`.
5. **Cross-User PII Read**: User A tries to `get` `/asesors/userB`. -> Must be `PERMISSION_DENIED`.
6. **Blanket List Query Scraping**: Non-admin authenticated user tries to `list` `/asesors` without filtering `uid == request.auth.uid`. -> Must be `PERMISSION_DENIED`.
7. **Self-Approval Update**: Assessor tries to update `/asesors/{uid}` changing `status` to `"Disetujui"` or `"Wawancara"`. -> Must be `PERMISSION_DENIED`.
8. **Admin Notes Tampering**: Assessor tries to update `catatanAdmin` on their own document. -> Must be `PERMISSION_DENIED`.
9. **Locked State Mutation**: Assessor with `status == "Menunggu verifikasi"` tries to overwrite `dokumen` or `rekening`. -> Must be `PERMISSION_DENIED`.
10. **Invalid NIK / Resource Exhaustion**: Create `/asesors/{uid}` with `nik: "123"` or a 10KB `alamatKtp` string. -> Must be `PERMISSION_DENIED`.
11. **Path Variable Poisoning**: Create `/asesors/../../admin` or a 500-character document ID. -> Must be `PERMISSION_DENIED`.
12. **Email Spoofing for Admin**: Sign in with unverified token `email_verified: false` claiming admin email and attempt to read `/asesors`. -> Must be `PERMISSION_DENIED`.
