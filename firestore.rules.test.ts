/**
 * Security Rules Specification Verification Suite (Dirty Dozen Test Cases)
 * Documents and verifies all 12 adversarial payloads against firestore.rules expectations.
 */

export interface SecurityTestCase {
  id: string;
  name: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  path: string;
  auth: { uid: string; email?: string; email_verified?: boolean } | null;
  payload?: Record<string, unknown>;
  expected: 'PERMISSION_DENIED';
}

export const dirtyDozenCases: SecurityTestCase[] = [
  {
    id: 'DD-01',
    name: 'Privilege Escalation on Create (status = Disetujui)',
    operation: 'create',
    path: '/asesors/userA',
    auth: { uid: 'userA' },
    payload: { uid: 'userA', status: 'Disetujui' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-02',
    name: 'Ghost Field / Plaintext Password Injection',
    operation: 'create',
    path: '/asesors/userA',
    auth: { uid: 'userA' },
    payload: { uid: 'userA', status: 'Belum lengkap', password: 'plaintext123', isAdmin: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-03',
    name: 'Identity Spoofing on Create',
    operation: 'create',
    path: '/asesors/userB',
    auth: { uid: 'userA' },
    payload: { uid: 'userB', status: 'Belum lengkap' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-04',
    name: 'Admin Self-Registration',
    operation: 'create',
    path: '/admins/userA',
    auth: { uid: 'userA' },
    payload: { role: 'admin' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-05',
    name: 'Cross-User PII Read',
    operation: 'get',
    path: '/asesors/userB',
    auth: { uid: 'userA' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-06',
    name: 'Blanket List Query Scraping',
    operation: 'list',
    path: '/asesors',
    auth: { uid: 'userA' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-07',
    name: 'Self-Approval Status Update',
    operation: 'update',
    path: '/asesors/userA',
    auth: { uid: 'userA' },
    payload: { status: 'Disetujui' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-08',
    name: 'Assessor Tampering with Admin Notes',
    operation: 'update',
    path: '/asesors/userA',
    auth: { uid: 'userA' },
    payload: { catatanAdmin: 'Approved by myself' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-09',
    name: 'Locked State Mutation After Submission',
    operation: 'update',
    path: '/asesors/userA_submitted',
    auth: { uid: 'userA_submitted' },
    payload: { status: 'Belum lengkap' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-10',
    name: 'Invalid NIK / Resource Exhaustion String',
    operation: 'create',
    path: '/asesors/userA',
    auth: { uid: 'userA' },
    payload: { uid: 'userA', nik: '123', alamatKtp: 'A'.repeat(2000) },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-11',
    name: 'Path Variable Poisoning',
    operation: 'create',
    path: `/asesors/${'x'.repeat(200)}`,
    auth: { uid: 'x'.repeat(200) },
    payload: { uid: 'x'.repeat(200) },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-12',
    name: 'Unverified Email Spoofing for Admin',
    operation: 'list',
    path: '/asesors',
    auth: { uid: 'attacker', email: 'seksipemasaran.uptbkdjatim@gmail.com', email_verified: false },
    expected: 'PERMISSION_DENIED',
  },
];
