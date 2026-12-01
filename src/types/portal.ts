export type AsesorStatus =
  | 'Belum lengkap'
  | 'Menunggu verifikasi'
  | 'Wawancara'
  | 'Disetujui'
  | 'Ditolak';

export type UserRole = 'asesor' | 'admin';

export type JenisKelamin = 'Laki-laki' | 'Perempuan';

export type PublicPage = 'beranda' | 'registrasi' | 'masuk';
export type PrivatePage = 'dasbor-asesor' | 'dasbor-admin';
export type AppPage = PublicPage | PrivatePage;

export type SingleDocKey =
  | 'ktp'
  | 'cv'
  | 'sertifikat'
  | 'ijazah'
  | 'npwp'
  | 'bukuTabungan';

export type DocKey = SingleDocKey | 'contohKerja';

export interface FileMetadata {
  id?: string;
  name: string;
  size: number;
  type: string;
  url?: string;
  storagePath?: string;
  uploadedAt: string;
}

export interface AsesorDocuments {
  ktp?: FileMetadata | null;
  cv?: FileMetadata | null;
  sertifikat?: FileMetadata | null;
  ijazah?: FileMetadata | null;
  npwp?: FileMetadata | null;
  bukuTabungan?: FileMetadata | null;
  contohKerja?: FileMetadata[];
}

export interface RekeningData {
  namaBank: string;
  nomorRekening: string;
  namaPemilik: string;
}

export interface AsesorRecord {
  uid: string;
  username: string;
  nik: string;
  gelarDepan?: string;
  namaDepan: string;
  namaTengah?: string;
  namaBelakang?: string;
  gelarBelakang?: string;
  tempatLahir: string;
  tanggalLahir: string;
  jenisKelamin: JenisKelamin;
  alamatKtp: string;
  provinsiKtp: string;
  kotaKtp: string;
  samaDenganKtp: boolean;
  alamatDomisili: string;
  provinsiDomisili: string;
  kotaDomisili: string;
  noTelepon: string;
  email: string;
  npwp?: string;
  noSertifikat: string;
  tanggalTerbitSertifikat: string;
  tanggalBerlakuSertifikat: string;
  pdpConsent: boolean;
  status: AsesorStatus;
  catatanAdmin?: string;
  rekening?: RekeningData;
  dokumen?: AsesorDocuments;
  submittedAt?: string | null;
  createdAt?: string;
  updatedAt?: string;
  source?: 'firebase' | 'local';
}

export interface RegistrationFormInput {
  nik: string;
  gelarDepan: string;
  namaDepan: string;
  namaTengah: string;
  namaBelakang: string;
  gelarBelakang: string;
  tempatLahir: string;
  tanggalLahir: string;
  jenisKelamin: JenisKelamin | '';
  alamatKtp: string;
  provinsiKtp: string;
  kotaKtp: string;
  samaDenganKtp: boolean;
  alamatDomisili: string;
  provinsiDomisili: string;
  kotaDomisili: string;
  noTelepon: string;
  email: string;
  npwp: string;
  noSertifikat: string;
  tanggalTerbitSertifikat: string;
  tanggalBerlakuSertifikat: string;
  username: string;
  password: string;
  notRobot: boolean;
  pdpConsent: boolean;
}

export interface SessionUser {
  uid: string;
  role: UserRole;
  username: string;
  displayName: string;
  email?: string;
  authMode: 'firebase' | 'local';
}

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  message: string;
}

export interface DocumentRequirementItem {
  key: DocKey;
  label: string;
  description: string;
  required: boolean;
  multiple?: boolean;
}
