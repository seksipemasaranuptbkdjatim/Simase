import {
  GoogleAuthProvider,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { deleteObject, getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import { SAMPLE_ASESORS } from '../data/sampleAsesors';
import { computeCompleteness, hashPasswordWithSalt, verifySaltedPassword } from '../lib/crypto';
import { deleteLocalFileBlob, getLocalFileUrl, saveLocalFileBlob } from '../lib/fileStore';
import { OperationType, auth, db, handleFirestoreError, storage } from '../lib/firebase';
import {
  AsesorDocuments,
  AsesorRecord,
  AsesorStatus,
  DocKey,
  FileMetadata,
  RegistrationFormInput,
  RekeningData,
  SessionUser,
} from '../types/portal';

const LOCAL_ASESORS_KEY = 'portal_asesor_records_v1';
const LOCAL_AUTH_KEY = 'portal_asesor_auth_v1';
const SESSION_KEY = 'portal_asesor_session_v1';

// Salted SHA-256 verification digest for the demo admin credential (no plaintext stored)
const DEMO_ADMIN_SALT = 'cG9ydGFsLWFzZXNvci1hZG1pbi1zYWx0LTIwMjY=';
const DEMO_ADMIN_HASH = '5298e86aebd965b7f38c152f5844597ea2b11edd763fdba3fcc234b5ef2026df';

const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB
const ALLOWED_MIME_TYPES = new Set(['application/pdf', 'image/jpeg', 'image/png']);
const ALLOWED_EXTENSIONS = /\.(pdf|jpe?g|png)$/i;

interface LocalAuthEntry {
  uid: string;
  username: string;
  salt: string;
  hash: string;
}

function normalizeUsername(username: string): string {
  return username.trim().toLowerCase();
}

function toSyntheticAuthEmail(username: string): string {
  return `${normalizeUsername(username)}@portal-asesor.local`;
}

function readLocalAsesorsMap(): Record<string, AsesorRecord> {
  try {
    const raw = localStorage.getItem(LOCAL_ASESORS_KEY);
    if (raw) {
      return JSON.parse(raw) as Record<string, AsesorRecord>;
    }
  } catch {
    // Ignore parse error
  }
  const initial: Record<string, AsesorRecord> = {};
  for (const item of SAMPLE_ASESORS) {
    initial[item.uid] = item;
  }
  localStorage.setItem(LOCAL_ASESORS_KEY, JSON.stringify(initial));
  return initial;
}

function writeLocalAsesorsMap(map: Record<string, AsesorRecord>): void {
  localStorage.setItem(LOCAL_ASESORS_KEY, JSON.stringify(map));
}

function readLocalAuthMap(): Record<string, LocalAuthEntry> {
  try {
    const raw = localStorage.getItem(LOCAL_AUTH_KEY);
    return raw ? (JSON.parse(raw) as Record<string, LocalAuthEntry>) : {};
  } catch {
    return {};
  }
}

function writeLocalAuthMap(map: Record<string, LocalAuthEntry>): void {
  localStorage.setItem(LOCAL_AUTH_KEY, JSON.stringify(map));
}

export function getStoredSession(): SessionUser | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    return raw ? (JSON.parse(raw) as SessionUser) : null;
  } catch {
    return null;
  }
}

export function setStoredSession(session: SessionUser | null): void {
  if (!session) {
    localStorage.removeItem(SESSION_KEY);
  } else {
    localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  }
}

export async function isUsernameTaken(username: string): Promise<boolean> {
  const normalized = normalizeUsername(username);
  if (!normalized || normalized === 'admin') return true;

  const localMap = readLocalAsesorsMap();
  const localAuth = readLocalAuthMap();
  if (localAuth[normalized]) return true;
  if (Object.values(localMap).some((a) => normalizeUsername(a.username) === normalized)) {
    return true;
  }

  return false;
}

function formatFirestoreTimestamp(val: unknown): string | undefined {
  if (!val) return undefined;
  if (typeof val === 'string') return val;
  if (typeof val === 'object' && val !== null && 'toDate' in val && typeof (val as { toDate: () => Date }).toDate === 'function') {
    return (val as { toDate: () => Date }).toDate().toISOString();
  }
  return undefined;
}

function mapFirestoreDocToAsesor(id: string, data: Record<string, unknown>): AsesorRecord {
  return {
    uid: String(data.uid || id),
    username: String(data.username || ''),
    nik: String(data.nik || ''),
    gelarDepan: String(data.gelarDepan || ''),
    namaDepan: String(data.namaDepan || ''),
    namaTengah: String(data.namaTengah || ''),
    namaBelakang: String(data.namaBelakang || ''),
    gelarBelakang: String(data.gelarBelakang || ''),
    tempatLahir: String(data.tempatLahir || ''),
    tanggalLahir: String(data.tanggalLahir || ''),
    jenisKelamin: (data.jenisKelamin as 'Laki-laki' | 'Perempuan') || 'Laki-laki',
    alamatKtp: String(data.alamatKtp || ''),
    provinsiKtp: String(data.provinsiKtp || ''),
    kotaKtp: String(data.kotaKtp || ''),
    samaDenganKtp: Boolean(data.samaDenganKtp),
    alamatDomisili: String(data.alamatDomisili || ''),
    provinsiDomisili: String(data.provinsiDomisili || ''),
    kotaDomisili: String(data.kotaDomisili || ''),
    noTelepon: String(data.noTelepon || ''),
    email: String(data.email || ''),
    npwp: String(data.npwp || ''),
    noSertifikat: String(data.noSertifikat || ''),
    tanggalTerbitSertifikat: String(data.tanggalTerbitSertifikat || ''),
    tanggalBerlakuSertifikat: String(data.tanggalBerlakuSertifikat || ''),
    pdpConsent: Boolean(data.pdpConsent),
    status: (data.status as AsesorStatus) || 'Belum lengkap',
    catatanAdmin: String(data.catatanAdmin || ''),
    rekening: (data.rekening as RekeningData) || { namaBank: '', nomorRekening: '', namaPemilik: '' },
    dokumen: (data.dokumen as AsesorDocuments) || { contohKerja: [] },
    submittedAt: (data.submittedAt as string | null) ?? null,
    createdAt: formatFirestoreTimestamp(data.createdAt),
    updatedAt: formatFirestoreTimestamp(data.updatedAt),
    source: 'firebase',
  };
}

export async function registerAsesor(form: RegistrationFormInput): Promise<{ mode: 'firebase' | 'local' }> {
  const normalizedUsername = normalizeUsername(form.username);
  if (await isUsernameTaken(normalizedUsername)) {
    throw new Error('Username sudah digunakan. Silakan pilih username lain.');
  }

  const alamatDomisili = form.samaDenganKtp ? form.alamatKtp.trim() : form.alamatDomisili.trim();
  const provinsiDomisili = form.samaDenganKtp ? form.provinsiKtp : form.provinsiDomisili;
  const kotaDomisili = form.samaDenganKtp ? form.kotaKtp : form.kotaDomisili;

  const baseProfile = {
    username: normalizedUsername,
    nik: form.nik.trim(),
    gelarDepan: form.gelarDepan.trim(),
    namaDepan: form.namaDepan.trim(),
    namaTengah: form.namaTengah.trim(),
    namaBelakang: form.namaBelakang.trim(),
    gelarBelakang: form.gelarBelakang.trim(),
    tempatLahir: form.tempatLahir.trim(),
    tanggalLahir: form.tanggalLahir,
    jenisKelamin: form.jenisKelamin as 'Laki-laki' | 'Perempuan',
    alamatKtp: form.alamatKtp.trim(),
    provinsiKtp: form.provinsiKtp,
    kotaKtp: form.kotaKtp,
    samaDenganKtp: form.samaDenganKtp,
    alamatDomisili,
    provinsiDomisili,
    kotaDomisili,
    noTelepon: form.noTelepon.trim(),
    email: form.email.trim(),
    npwp: form.npwp.trim(),
    noSertifikat: form.noSertifikat.trim(),
    tanggalTerbitSertifikat: form.tanggalTerbitSertifikat,
    tanggalBerlakuSertifikat: form.tanggalBerlakuSertifikat,
    pdpConsent: true,
    status: 'Belum lengkap' as AsesorStatus,
    catatanAdmin: '',
    rekening: { namaBank: '', nomorRekening: '', namaPemilik: '' },
    dokumen: { contohKerja: [] },
    submittedAt: null,
  };

  try {
    const authEmail = toSyntheticAuthEmail(normalizedUsername);
    const cred = await createUserWithEmailAndPassword(auth, authEmail, form.password);
    const uid = cred.user.uid;

    try {
      await setDoc(doc(db, 'usernames', normalizedUsername), {
        uid,
        createdAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `usernames/${normalizedUsername}`);
    }

    try {
      await setDoc(doc(db, 'asesors', uid), {
        ...baseProfile,
        uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `asesors/${uid}`);
    }

    await signOut(auth);
    return { mode: 'firebase' };
  } catch (err: unknown) {
    const code = (err as { code?: string })?.code || '';
    if (code === 'auth/email-already-in-use') {
      throw new Error('Username sudah terdaftar. Silakan gunakan username lain.');
    }
    if (code === 'auth/weak-password') {
      throw new Error('Password terlalu lemah. Gunakan minimal 8 karakter.');
    }

    // Fallback when Email/Password provider is not yet enabled in Firebase Console
    if (
      code === 'auth/operation-not-allowed' ||
      code === 'auth/configuration-not-found' ||
      code === 'auth/admin-restricted-operation' ||
      code === 'auth/network-request-failed'
    ) {
      const uid = `local-${crypto.randomUUID()}`;
      const { hash, salt } = await hashPasswordWithSalt(form.password);
      const authMap = readLocalAuthMap();
      authMap[normalizedUsername] = {
        uid,
        username: normalizedUsername,
        salt,
        hash,
      };
      writeLocalAuthMap(authMap);

      const now = new Date().toISOString();
      const asesorsMap = readLocalAsesorsMap();
      asesorsMap[uid] = {
        ...baseProfile,
        uid,
        createdAt: now,
        updatedAt: now,
        source: 'local',
      };
      writeLocalAsesorsMap(asesorsMap);
      return { mode: 'local' };
    }

    throw err;
  }
}

export async function loginAsesor(username: string, password: string): Promise<SessionUser> {
  const normalized = normalizeUsername(username);
  if (!normalized || !password) {
    throw new Error('Username dan password wajib diisi.');
  }

  // First try Firebase Authentication
  try {
    const cred = await signInWithEmailAndPassword(auth, toSyntheticAuthEmail(normalized), password);
    const uid = cred.user.uid;
    let snap;
    try {
      snap = await getDoc(doc(db, 'asesors', uid));
    } catch (err) {
      handleFirestoreError(err, OperationType.GET, `asesors/${uid}`);
    }

    if (!snap || !snap.exists()) {
      await signOut(auth);
      throw new Error('Profil asesor tidak ditemukan.');
    }

    const record = mapFirestoreDocToAsesor(snap.id, snap.data() as Record<string, unknown>);
    const session: SessionUser = {
      uid,
      role: 'asesor',
      username: record.username,
      displayName: `${record.namaDepan} ${record.namaBelakang || ''}`.trim(),
      email: record.email,
      authMode: 'firebase',
    };
    setStoredSession(session);
    return session;
  } catch (err: unknown) {
    const code = (err as { code?: string })?.code || '';
    const isAuthDisabledOrMissing =
      code === 'auth/operation-not-allowed' ||
      code === 'auth/configuration-not-found' ||
      code === 'auth/user-not-found' ||
      code === 'auth/invalid-credential' ||
      code === 'auth/network-request-failed';

    if (!isAuthDisabledOrMissing) {
      throw err;
    }

    // Fallback: verify salted hash from local auth store
    const authMap = readLocalAuthMap();
    const entry = authMap[normalized];
    if (!entry) {
      throw new Error('Username atau password asesor tidak sesuai.');
    }

    const valid = await verifySaltedPassword(password, entry.salt, entry.hash);
    if (!valid) {
      throw new Error('Username atau password asesor tidak sesuai.');
    }

    const asesorsMap = readLocalAsesorsMap();
    const record = asesorsMap[entry.uid];
    if (!record) {
      throw new Error('Data profil asesor tidak ditemukan.');
    }

    const session: SessionUser = {
      uid: entry.uid,
      role: 'asesor',
      username: record.username,
      displayName: `${record.namaDepan} ${record.namaBelakang || ''}`.trim(),
      email: record.email,
      authMode: 'local',
    };
    setStoredSession(session);
    return session;
  }
}

export async function loginAdmin(username: string, password: string): Promise<SessionUser> {
  const normalized = normalizeUsername(username);
  if (!normalized || !password) {
    throw new Error('Username dan password admin wajib diisi.');
  }

  // Check demo admin credentials via salted SHA-256 hash
  if (normalized === 'admin') {
    const valid = await verifySaltedPassword(password, DEMO_ADMIN_SALT, DEMO_ADMIN_HASH);
    if (valid) {
      const session: SessionUser = {
        uid: 'demo-admin',
        role: 'admin',
        username: 'admin',
        displayName: 'Administrator Portal',
        authMode: 'local',
      };
      setStoredSession(session);
      return session;
    }
    throw new Error('Username atau password admin salah.');
  }

  // Also attempt Firebase Email/Password auth for provisioned Firebase admins
  try {
    const cred = await signInWithEmailAndPassword(auth, toSyntheticAuthEmail(normalized), password);
    const adminDoc = await getDoc(doc(db, 'admins', cred.user.uid));
    if (!adminDoc.exists()) {
      await signOut(auth);
      throw new Error('Akun ini tidak memiliki hak akses admin.');
    }
    const session: SessionUser = {
      uid: cred.user.uid,
      role: 'admin',
      username: normalized,
      displayName: 'Administrator Portal',
      email: cred.user.email || undefined,
      authMode: 'firebase',
    };
    setStoredSession(session);
    return session;
  } catch {
    throw new Error('Username atau password admin salah.');
  }
}

export async function loginAdminWithGoogle(): Promise<SessionUser> {
  const provider = new GoogleAuthProvider();
  const result = await signInWithPopup(auth, provider);
  const user = result.user;

  let isAllowedAdmin = user.email === 'seksipemasaran.uptbkdjatim@gmail.com' && user.emailVerified;
  if (!isAllowedAdmin) {
    try {
      const adminSnap = await getDoc(doc(db, 'admins', user.uid));
      isAllowedAdmin = adminSnap.exists();
    } catch {
      isAllowedAdmin = false;
    }
  }

  if (!isAllowedAdmin) {
    await signOut(auth);
    throw new Error('Akun Google Anda tidak terdaftar sebagai Administrator.');
  }

  const session: SessionUser = {
    uid: user.uid,
    role: 'admin',
    username: user.email || 'admin',
    displayName: user.displayName || 'Administrator Firebase',
    email: user.email || undefined,
    authMode: 'firebase',
  };
  setStoredSession(session);
  return session;
}

export async function logoutUser(): Promise<void> {
  try {
    if (auth.currentUser) {
      await signOut(auth);
    }
  } catch {
    // Ignore signout error
  }
  setStoredSession(null);
}

export async function getAsesorProfile(session: SessionUser): Promise<AsesorRecord | null> {
  if (session.authMode === 'firebase') {
    try {
      const snap = await getDoc(doc(db, 'asesors', session.uid));
      if (!snap.exists()) return null;
      return mapFirestoreDocToAsesor(snap.id, snap.data() as Record<string, unknown>);
    } catch (err) {
      handleFirestoreError(err, OperationType.GET, `asesors/${session.uid}`);
    }
  }
  const map = readLocalAsesorsMap();
  return map[session.uid] || null;
}

export function validateUploadFile(file: File): string | null {
  const validMime = ALLOWED_MIME_TYPES.has(file.type);
  const validExt = ALLOWED_EXTENSIONS.test(file.name);
  if (!validMime && !validExt) {
    return `Format file "${file.name}" tidak didukung. Gunakan file PDF, JPG, atau PNG.`;
  }
  if (file.size <= 0) {
    return `File "${file.name}" kosong atau rusak.`;
  }
  if (file.size > MAX_FILE_SIZE_BYTES) {
    return `Ukuran file "${file.name}" melebihi batas maksimal 5 MB.`;
  }
  return null;
}

function resolveSafeMime(file: File): string {
  if (ALLOWED_MIME_TYPES.has(file.type)) return file.type;
  const lower = file.name.toLowerCase();
  if (lower.endsWith('.pdf')) return 'application/pdf';
  if (lower.endsWith('.png')) return 'image/png';
  return 'image/jpeg';
}

export async function uploadAsesorDocument(
  session: SessionUser,
  currentProfile: AsesorRecord,
  docKey: DocKey,
  file: File
): Promise<AsesorRecord> {
  const validationError = validateUploadFile(file);
  if (validationError) {
    throw new Error(validationError);
  }

  const fileId = `${docKey}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
  const mime = resolveSafeMime(file);
  let meta: FileMetadata = {
    id: fileId,
    name: file.name,
    size: file.size,
    type: mime,
    uploadedAt: new Date().toISOString(),
  };

  let uploadedToStorage = false;
  if (session.authMode === 'firebase' && auth.currentUser) {
    try {
      const storagePath = `asesor_documents/${session.uid}/${docKey}/${Date.now()}_${safeName}`;
      const storageRef = ref(storage, storagePath);
      await uploadBytes(storageRef, file, { contentType: mime });
      const downloadUrl = await getDownloadURL(storageRef);
      meta = {
        ...meta,
        url: downloadUrl,
        storagePath,
      };
      uploadedToStorage = true;
    } catch {
      // Storage bucket may not be activated in console; fall back to IndexedDB
      uploadedToStorage = false;
    }
  }

  if (!uploadedToStorage) {
    await saveLocalFileBlob(fileId, file);
    meta.url = `idb://${fileId}`;
  }

  const prevDocs: AsesorDocuments = currentProfile.dokumen || { contohKerja: [] };
  let nextDocs: AsesorDocuments;

  if (docKey === 'contohKerja') {
    const existingList = Array.isArray(prevDocs.contohKerja) ? prevDocs.contohKerja : [];
    nextDocs = {
      ...prevDocs,
      contohKerja: [...existingList, meta],
    };
  } else {
    const oldFile = prevDocs[docKey];
    if (oldFile?.id && oldFile.url?.startsWith('idb://')) {
      await deleteLocalFileBlob(oldFile.id);
    }
    nextDocs = {
      ...prevDocs,
      [docKey]: meta,
    };
  }

  if (session.authMode === 'firebase') {
    try {
      await updateDoc(doc(db, 'asesors', session.uid), {
        dokumen: nextDocs,
        updatedAt: serverTimestamp(),
      });
      const updated = await getAsesorProfile(session);
      if (updated) return updated;
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `asesors/${session.uid}`);
    }
  }

  const map = readLocalAsesorsMap();
  const nextProfile: AsesorRecord = {
    ...currentProfile,
    dokumen: nextDocs,
    updatedAt: new Date().toISOString(),
  };
  map[currentProfile.uid] = nextProfile;
  writeLocalAsesorsMap(map);
  return nextProfile;
}

export async function deleteAsesorDocument(
  session: SessionUser,
  currentProfile: AsesorRecord,
  docKey: DocKey,
  fileId?: string
): Promise<AsesorRecord> {
  const prevDocs: AsesorDocuments = currentProfile.dokumen || { contohKerja: [] };
  let nextDocs: AsesorDocuments;

  const cleanupFile = async (fileMeta?: FileMetadata | null) => {
    if (!fileMeta) return;
    if (fileMeta.id && fileMeta.url?.startsWith('idb://')) {
      await deleteLocalFileBlob(fileMeta.id);
    }
    if (fileMeta.storagePath && session.authMode === 'firebase') {
      try {
        await deleteObject(ref(storage, fileMeta.storagePath));
      } catch {
        // Ignore missing storage file
      }
    }
  };

  if (docKey === 'contohKerja') {
    const list = Array.isArray(prevDocs.contohKerja) ? prevDocs.contohKerja : [];
    const target = list.find((item) => item.id === fileId || item.name === fileId);
    await cleanupFile(target);
    nextDocs = {
      ...prevDocs,
      contohKerja: list.filter((item) => (fileId ? item.id !== fileId && item.name !== fileId : false)),
    };
  } else {
    await cleanupFile(prevDocs[docKey]);
    nextDocs = {
      ...prevDocs,
      [docKey]: null,
    };
  }

  if (session.authMode === 'firebase') {
    try {
      await updateDoc(doc(db, 'asesors', session.uid), {
        dokumen: nextDocs,
        updatedAt: serverTimestamp(),
      });
      const updated = await getAsesorProfile(session);
      if (updated) return updated;
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `asesors/${session.uid}`);
    }
  }

  const map = readLocalAsesorsMap();
  const nextProfile: AsesorRecord = {
    ...currentProfile,
    dokumen: nextDocs,
    updatedAt: new Date().toISOString(),
  };
  map[currentProfile.uid] = nextProfile;
  writeLocalAsesorsMap(map);
  return nextProfile;
}

export async function saveAsesorRekening(
  session: SessionUser,
  currentProfile: AsesorRecord,
  rekening: RekeningData
): Promise<AsesorRecord> {
  const cleanRekening: RekeningData = {
    namaBank: rekening.namaBank.trim(),
    nomorRekening: rekening.nomorRekening.trim(),
    namaPemilik: rekening.namaPemilik.trim(),
  };

  if (session.authMode === 'firebase') {
    try {
      await updateDoc(doc(db, 'asesors', session.uid), {
        rekening: cleanRekening,
        updatedAt: serverTimestamp(),
      });
      const updated = await getAsesorProfile(session);
      if (updated) return updated;
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `asesors/${session.uid}`);
    }
  }

  const map = readLocalAsesorsMap();
  const nextProfile: AsesorRecord = {
    ...currentProfile,
    rekening: cleanRekening,
    updatedAt: new Date().toISOString(),
  };
  map[currentProfile.uid] = nextProfile;
  writeLocalAsesorsMap(map);
  return nextProfile;
}

export async function submitAsesorVerification(
  session: SessionUser,
  currentProfile: AsesorRecord,
  rekening: RekeningData
): Promise<AsesorRecord> {
  const cleanRekening: RekeningData = {
    namaBank: rekening.namaBank.trim(),
    nomorRekening: rekening.nomorRekening.trim(),
    namaPemilik: rekening.namaPemilik.trim(),
  };

  const merged: AsesorRecord = {
    ...currentProfile,
    rekening: cleanRekening,
  };
  const completeness = computeCompleteness(merged);
  if (!completeness.allRequiredComplete) {
    throw new Error('Lengkapi seluruh dokumen wajib dan data rekening terlebih dahulu.');
  }

  const submittedAt = new Date().toISOString();

  if (session.authMode === 'firebase') {
    try {
      await updateDoc(doc(db, 'asesors', session.uid), {
        rekening: cleanRekening,
        status: 'Menunggu verifikasi',
        submittedAt,
        updatedAt: serverTimestamp(),
      });
      const updated = await getAsesorProfile(session);
      if (updated) return updated;
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `asesors/${session.uid}`);
    }
  }

  const map = readLocalAsesorsMap();
  const nextProfile: AsesorRecord = {
    ...merged,
    status: 'Menunggu verifikasi',
    submittedAt,
    updatedAt: submittedAt,
  };
  map[currentProfile.uid] = nextProfile;
  writeLocalAsesorsMap(map);
  return nextProfile;
}

export async function listAllAsesors(session: SessionUser): Promise<AsesorRecord[]> {
  const localMap = readLocalAsesorsMap();
  const merged = new Map<string, AsesorRecord>();

  for (const record of Object.values(localMap)) {
    merged.set(record.uid, { ...record, source: 'local' });
  }

  if (session.authMode === 'firebase') {
    try {
      const snap = await getDocs(collection(db, 'asesors'));
      snap.forEach((docSnap) => {
        const mapped = mapFirestoreDocToAsesor(docSnap.id, docSnap.data() as Record<string, unknown>);
        merged.set(mapped.uid, mapped);
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'asesors');
    }
  }

  return Array.from(merged.values()).sort((a, b) => {
    const tA = a.updatedAt || a.createdAt || '';
    const tB = b.updatedAt || b.createdAt || '';
    return tB.localeCompare(tA);
  });
}

export async function updateAsesorStatusByAdmin(
  session: SessionUser,
  targetAsesor: AsesorRecord,
  status: AsesorStatus,
  catatanAdmin: string
): Promise<AsesorRecord> {
  if (targetAsesor.source === 'firebase' && session.authMode === 'firebase') {
    try {
      await updateDoc(doc(db, 'asesors', targetAsesor.uid), {
        status,
        catatanAdmin: catatanAdmin.trim(),
        updatedAt: serverTimestamp(),
      });
      const snap = await getDoc(doc(db, 'asesors', targetAsesor.uid));
      if (snap.exists()) {
        return mapFirestoreDocToAsesor(snap.id, snap.data() as Record<string, unknown>);
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `asesors/${targetAsesor.uid}`);
    }
  }

  const map = readLocalAsesorsMap();
  const nextRecord: AsesorRecord = {
    ...targetAsesor,
    status,
    catatanAdmin: catatanAdmin.trim(),
    updatedAt: new Date().toISOString(),
  };
  map[targetAsesor.uid] = nextRecord;
  writeLocalAsesorsMap(map);
  return nextRecord;
}

export async function resolveFilePreviewUrl(fileMeta: FileMetadata): Promise<string | null> {
  if (!fileMeta.url) return null;
  if (fileMeta.url.startsWith('idb://')) {
    const id = fileMeta.url.replace('idb://', '');
    return getLocalFileUrl(id);
  }
  return fileMeta.url;
}
