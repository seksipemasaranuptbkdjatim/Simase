import { AsesorRecord } from '../types/portal';

/**
 * Hashes a password with a per-user salt using Web Crypto SHA-256.
 * Never stores plaintext passwords.
 */
export async function hashPasswordWithSalt(password: string, existingSalt?: string): Promise<{ hash: string; salt: string }> {
  const saltBytes = existingSalt
    ? Uint8Array.from(atob(existingSalt), (c) => c.charCodeAt(0))
    : crypto.getRandomValues(new Uint8Array(16));
  const salt = existingSalt || btoa(String.fromCharCode(...saltBytes));
  const encoder = new TextEncoder();
  const data = encoder.encode(`${salt}:${password}`);
  const digest = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(digest));
  const hash = hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
  return { hash, salt };
}

export async function verifySaltedPassword(password: string, salt: string, expectedHash: string): Promise<boolean> {
  const { hash } = await hashPasswordWithSalt(password, salt);
  return hash === expectedHash;
}

export function formatFullName(asesor: Pick<AsesorRecord, 'gelarDepan' | 'namaDepan' | 'namaTengah' | 'namaBelakang' | 'gelarBelakang'>): string {
  const nameParts = [asesor.namaDepan, asesor.namaTengah, asesor.namaBelakang]
    .map((p) => (p || '').trim())
    .filter(Boolean)
    .join(' ');
  const prefix = (asesor.gelarDepan || '').trim();
  const suffix = (asesor.gelarBelakang || '').trim();
  const withPrefix = prefix ? `${prefix} ${nameParts}` : nameParts;
  return suffix ? `${withPrefix}, ${suffix}` : withPrefix;
}

export function formatFileSize(bytes: number): string {
  if (!bytes || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function isCertificateActive(tanggalBerlaku: string): boolean {
  if (!tanggalBerlaku) return false;
  const today = new Date();
  const yyyy = today.getFullYear();
  const mm = String(today.getMonth() + 1).padStart(2, '0');
  const dd = String(today.getDate()).padStart(2, '0');
  const todayStr = `${yyyy}-${mm}-${dd}`;
  return tanggalBerlaku >= todayStr;
}

export function formatDateId(dateStr?: string | null): string {
  if (!dateStr) return '-';
  const parsed = new Date(dateStr.length === 10 ? `${dateStr}T00:00:00` : dateStr);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return parsed.toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

export function maskNik(nik?: string): string {
  if (!nik) return '-';
  if (nik.length < 8) return '••••';
  return `${nik.slice(0, 4)}${'•'.repeat(Math.max(4, nik.length - 8))}${nik.slice(-4)}`;
}

export function maskNpwp(npwp?: string): string {
  if (!npwp) return 'Tidak diisi';
  if (npwp.length < 6) return '••••';
  return `${npwp.slice(0, 4)}${'•'.repeat(Math.max(4, npwp.length - 7))}${npwp.slice(-3)}`;
}

export function maskAccountNumber(num?: string): string {
  if (!num) return '-';
  if (num.length <= 4) return '••••';
  return `${'•'.repeat(Math.max(4, num.length - 4))}${num.slice(-4)}`;
}

export function computeCompleteness(asesor: AsesorRecord): {
  completedCount: number;
  totalCount: number;
  percentage: number;
  docsComplete: boolean;
  bankComplete: boolean;
  allRequiredComplete: boolean;
} {
  const docs = asesor.dokumen || {};
  const requiredDocKeys: Array<keyof typeof docs> = [
    'ktp',
    'cv',
    'sertifikat',
    'ijazah',
    'npwp',
    'bukuTabungan',
  ];
  const uploadedDocs = requiredDocKeys.filter((k) => Boolean(docs[k])).length;
  const rek = asesor.rekening;
  const bankComplete = Boolean(
    rek &&
      rek.namaBank.trim().length > 0 &&
      /^[0-9]{4,30}$/.test(rek.nomorRekening.trim()) &&
      rek.namaPemilik.trim().length > 0
  );
  const completedCount = uploadedDocs + (bankComplete ? 1 : 0);
  const totalCount = 7; // 6 required docs + 1 bank section
  const percentage = Math.round((completedCount / totalCount) * 100);
  const docsComplete = uploadedDocs === requiredDocKeys.length;
  return {
    completedCount,
    totalCount,
    percentage,
    docsComplete,
    bankComplete,
    allRequiredComplete: docsComplete && bankComplete,
  };
}
