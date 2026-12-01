import React, { useState } from 'react';
import { ArrowLeft, CheckCircle2, Eye, EyeOff, FileBadge2, KeyRound, Save, ShieldCheck, User } from 'lucide-react';
import { INDONESIA_PROVINCES, getCitiesByProvince } from '../data/indonesiaRegions';
import { isUsernameTaken, registerAsesor } from '../services/portalService';
import { AppPage, RegistrationFormInput } from '../types/portal';

interface RegistrasiPageProps {
  onNavigate: (page: AppPage) => void;
  onSuccess: (message: string) => void;
  onError: (message: string) => void;
}

type FieldErrors = Partial<Record<keyof RegistrationFormInput, string>>;

const INITIAL_FORM: RegistrationFormInput = {
  nik: '',
  gelarDepan: '',
  namaDepan: '',
  namaTengah: '',
  namaBelakang: '',
  gelarBelakang: '',
  tempatLahir: '',
  tanggalLahir: '',
  jenisKelamin: '',
  alamatKtp: '',
  provinsiKtp: '',
  kotaKtp: '',
  samaDenganKtp: false,
  alamatDomisili: '',
  provinsiDomisili: '',
  kotaDomisili: '',
  noTelepon: '',
  email: '',
  npwp: '',
  noSertifikat: '',
  tanggalTerbitSertifikat: '',
  tanggalBerlakuSertifikat: '',
  username: '',
  password: '',
  notRobot: false,
  pdpConsent: false,
};

const FIELD_ORDER: Array<keyof RegistrationFormInput> = [
  'nik',
  'namaDepan',
  'tempatLahir',
  'tanggalLahir',
  'jenisKelamin',
  'alamatKtp',
  'provinsiKtp',
  'kotaKtp',
  'alamatDomisili',
  'provinsiDomisili',
  'kotaDomisili',
  'noTelepon',
  'email',
  'npwp',
  'noSertifikat',
  'tanggalTerbitSertifikat',
  'tanggalBerlakuSertifikat',
  'username',
  'password',
  'notRobot',
  'pdpConsent',
];

export function RegistrasiPage({ onNavigate, onSuccess, onError }: RegistrasiPageProps) {
  const [form, setForm] = useState<RegistrationFormInput>(INITIAL_FORM);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const ktpCities = getCitiesByProvince(form.provinsiKtp);
  const domisiliCities = getCitiesByProvince(
    form.samaDenganKtp ? form.provinsiKtp : form.provinsiDomisili
  );

  const clearError = (key: keyof RegistrationFormInput) => {
    if (errors[key]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
    }
  };

  const updateField = <K extends keyof RegistrationFormInput>(
    key: K,
    value: RegistrationFormInput[K]
  ) => {
    clearError(key);
    setForm((prev) => {
      const next = { ...prev, [key]: value };
      if (prev.samaDenganKtp) {
        if (key === 'alamatKtp') next.alamatDomisili = String(value);
        if (key === 'provinsiKtp') {
          next.provinsiDomisili = String(value);
          next.kotaDomisili = '';
        }
        if (key === 'kotaKtp') next.kotaDomisili = String(value);
      }
      return next;
    });
  };

  const handleProvinsiKtpChange = (provinsi: string) => {
    clearError('provinsiKtp');
    clearError('kotaKtp');
    setForm((prev) => ({
      ...prev,
      provinsiKtp: provinsi,
      kotaKtp: '',
      ...(prev.samaDenganKtp
        ? { provinsiDomisili: provinsi, kotaDomisili: '' }
        : {}),
    }));
  };

  const handleProvinsiDomisiliChange = (provinsi: string) => {
    clearError('provinsiDomisili');
    clearError('kotaDomisili');
    setForm((prev) => ({
      ...prev,
      provinsiDomisili: provinsi,
      kotaDomisili: '',
    }));
  };

  const handleToggleSameAddress = (checked: boolean) => {
    clearError('alamatDomisili');
    clearError('provinsiDomisili');
    clearError('kotaDomisili');
    setForm((prev) => ({
      ...prev,
      samaDenganKtp: checked,
      alamatDomisili: checked ? prev.alamatKtp : prev.alamatDomisili,
      provinsiDomisili: checked ? prev.provinsiKtp : prev.provinsiDomisili,
      kotaDomisili: checked ? prev.kotaKtp : prev.kotaDomisili,
    }));
  };

  const scrollToFirstError = (nextErrors: FieldErrors) => {
    const firstKey = FIELD_ORDER.find((key) => Boolean(nextErrors[key]));
    if (!firstKey) return;
    const el = document.querySelector<HTMLElement>(`[data-field-key="${firstKey}"]`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      const focusable = el.querySelector<HTMLElement>('input, textarea, select');
      focusable?.focus({ preventScroll: true });
    }
  };

  const validateForm = async (): Promise<FieldErrors> => {
    const next: FieldErrors = {};

    const nikTrim = form.nik.trim();
    if (!nikTrim) {
      next.nik = 'NIK KTP wajib diisi.';
    } else if (!/^[0-9]{16}$/.test(nikTrim)) {
      next.nik = 'NIK KTP harus terdiri dari tepat 16 digit angka.';
    }

    if (!form.namaDepan.trim()) {
      next.namaDepan = 'Nama depan wajib diisi.';
    }

    if (!form.tempatLahir.trim()) {
      next.tempatLahir = 'Tempat lahir wajib diisi.';
    }

    if (!form.tanggalLahir) {
      next.tanggalLahir = 'Tanggal lahir wajib diisi.';
    }

    if (!form.jenisKelamin) {
      next.jenisKelamin = 'Pilih jenis kelamin.';
    }

    if (!form.alamatKtp.trim()) {
      next.alamatKtp = 'Alamat KTP wajib diisi.';
    } else if (form.alamatKtp.trim().length < 5) {
      next.alamatKtp = 'Alamat KTP minimal 5 karakter.';
    }

    if (!form.provinsiKtp) {
      next.provinsiKtp = 'Provinsi KTP wajib dipilih.';
    }

    if (!form.kotaKtp) {
      next.kotaKtp = 'Kabupaten/Kota KTP wajib dipilih.';
    }

    const effAlamat = form.samaDenganKtp ? form.alamatKtp.trim() : form.alamatDomisili.trim();
    const effProvinsi = form.samaDenganKtp ? form.provinsiKtp : form.provinsiDomisili;
    const effKota = form.samaDenganKtp ? form.kotaKtp : form.kotaDomisili;

    if (!effAlamat) {
      next.alamatDomisili = 'Alamat domisili wajib diisi.';
    } else if (effAlamat.length < 5) {
      next.alamatDomisili = 'Alamat domisili minimal 5 karakter.';
    }

    if (!effProvinsi) {
      next.provinsiDomisili = 'Provinsi domisili wajib dipilih.';
    }

    if (!effKota) {
      next.kotaDomisili = 'Kabupaten/Kota domisili wajib dipilih.';
    }

    const phoneTrim = form.noTelepon.trim();
    if (!phoneTrim) {
      next.noTelepon = 'Nomor telepon/WhatsApp wajib diisi.';
    } else if (!/^[0-9+\-\s]{8,20}$/.test(phoneTrim)) {
      next.noTelepon = 'Masukkan nomor telepon/WhatsApp yang valid (8–20 karakter).';
    }

    const emailTrim = form.email.trim();
    if (!emailTrim) {
      next.email = 'Email wajib diisi.';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailTrim)) {
      next.email = 'Format alamat email tidak valid.';
    }

    const npwpTrim = form.npwp.trim();
    if (npwpTrim && !/^[0-9]{15,16}$/.test(npwpTrim)) {
      next.npwp = 'NPWP harus berupa 15 atau 16 digit angka saja.';
    }

    if (!form.noSertifikat.trim()) {
      next.noSertifikat = 'Nomor sertifikat asesor wajib diisi.';
    } else if (form.noSertifikat.trim().length < 3) {
      next.noSertifikat = 'Nomor sertifikat minimal 3 karakter.';
    }

    if (!form.tanggalTerbitSertifikat) {
      next.tanggalTerbitSertifikat = 'Tanggal terbit sertifikat wajib diisi.';
    }

    if (!form.tanggalBerlakuSertifikat) {
      next.tanggalBerlakuSertifikat = 'Tanggal berlaku sampai wajib diisi.';
    } else if (
      form.tanggalTerbitSertifikat &&
      form.tanggalBerlakuSertifikat <= form.tanggalTerbitSertifikat
    ) {
      next.tanggalBerlakuSertifikat =
        'Tanggal berlaku harus setelah tanggal terbit sertifikat.';
    }

    const usernameTrim = form.username.trim();
    if (!usernameTrim) {
      next.username = 'Username wajib diisi.';
    } else if (!/^[a-zA-Z0-9_.-]{3,50}$/.test(usernameTrim)) {
      next.username =
        'Username minimal 3 karakter (huruf, angka, titik, garis bawah, atau hubung).';
    } else if (await isUsernameTaken(usernameTrim)) {
      next.username = 'Username sudah digunakan. Silakan pilih username lain.';
    }

    if (!form.password) {
      next.password = 'Password wajib diisi.';
    } else if (form.password.length < 8) {
      next.password = 'Password minimal 8 karakter.';
    }

    if (!form.notRobot) {
      next.notRobot = 'Centang kotak verifikasi "Saya bukan robot".';
    }

    if (!form.pdpConsent) {
      next.pdpConsent =
        'Anda harus menyetujui pemrosesan data pribadi sesuai UU PDP.';
    }

    return next;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;

    setSubmitting(true);
    try {
      const validationErrors = await validateForm();
      if (Object.keys(validationErrors).length > 0) {
        setErrors(validationErrors);
        setTimeout(() => scrollToFirstError(validationErrors), 50);
        setSubmitting(false);
        return;
      }

      await registerAsesor(form);
      onSuccess('Registrasi berhasil! Silakan masuk menggunakan akun yang baru dibuat.');
      onNavigate('masuk');
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Gagal menyimpan data registrasi.';
      if (message.toLowerCase().includes('username')) {
        const nextErr: FieldErrors = { username: message };
        setErrors((prev) => ({ ...prev, ...nextErr }));
        setTimeout(() => scrollToFirstError(nextErr), 50);
      } else {
        onError(message);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const inputBase =
    'w-full rounded-[50px] border bg-white dark:bg-[#0F172A] px-4 py-2.5 text-sm text-[#0F172A] dark:text-slate-100 placeholder:text-[#64748B]/70 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-[#2563EB]/30 focus:border-[#2563EB] transition-colors disabled:opacity-60 disabled:cursor-not-allowed';
  const borderFor = (key: keyof RegistrationFormInput) =>
    errors[key]
      ? 'border-red-500 dark:border-red-500'
      : 'border-[#CBD5E1] dark:border-slate-700';

  const textareaBase =
    'w-full rounded-[18px] border bg-white dark:bg-[#0F172A] px-4 py-3 text-sm text-[#0F172A] dark:text-slate-100 placeholder:text-[#64748B]/70 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-[#2563EB]/30 focus:border-[#2563EB] transition-colors disabled:opacity-60 disabled:cursor-not-allowed';

  const labelClass = 'block text-sm font-semibold text-[#0F172A] dark:text-slate-200 mb-1.5';

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#0F172A] dark:text-white">
            Registrasi Asesor Eksternal
          </h1>
          <p className="text-sm text-[#64748B] dark:text-slate-400 mt-1">
            Lengkapi biodata, informasi sertifikat, dan kredensial akun sebelum mengunggah dokumen.
          </p>
        </div>
        <p className="text-sm font-medium text-[#64748B] dark:text-slate-300 shrink-0">
          <span className="text-red-500 font-bold">(*)</span> Kolom harus diisi
        </p>
      </div>

      {/* Card 1: Data diri */}
      <section className="rounded-[24px] bg-white dark:bg-[#172136] border border-[#CBD5E1] dark:border-slate-700 overflow-hidden shadow-sm">
        <div className="bg-[#2563EB] dark:bg-[#1D4ED8] px-6 py-4 text-white flex items-center gap-3">
          <User className="w-5 h-5 shrink-0" />
          <h2 className="text-base sm:text-lg font-bold tracking-tight">Data diri</h2>
        </div>

        <div className="p-6 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* NIK KTP */}
            <div data-field-key="nik" className="md:col-span-2">
              <label htmlFor="reg-nik" className={labelClass}>
                NIK KTP <span className="text-red-500">*</span>
              </label>
              <input
                id="reg-nik"
                type="text"
                inputMode="numeric"
                maxLength={16}
                value={form.nik}
                onChange={(e) =>
                  updateField('nik', e.target.value.replace(/\D/g, '').slice(0, 16))
                }
                placeholder="Masukkan 16 digit NIK KTP"
                className={`${inputBase} ${borderFor('nik')} tabular-nums`}
              />
              {errors.nik && <p className="mt-1.5 text-xs font-medium text-red-600 dark:text-red-400">{errors.nik}</p>}
            </div>

            {/* Gelar depan & Nama depan */}
            <div>
              <label htmlFor="reg-gelar-depan" className={labelClass}>
                Gelar depan
              </label>
              <input
                id="reg-gelar-depan"
                type="text"
                maxLength={50}
                value={form.gelarDepan}
                onChange={(e) => updateField('gelarDepan', e.target.value)}
                placeholder="Contoh: Dr., Ir., Prof."
                className={`${inputBase} ${borderFor('gelarDepan')}`}
              />
            </div>

            <div data-field-key="namaDepan">
              <label htmlFor="reg-nama-depan" className={labelClass}>
                Nama depan <span className="text-red-500">*</span>
              </label>
              <input
                id="reg-nama-depan"
                type="text"
                maxLength={100}
                value={form.namaDepan}
                onChange={(e) => updateField('namaDepan', e.target.value)}
                placeholder="Masukkan nama depan"
                className={`${inputBase} ${borderFor('namaDepan')}`}
              />
              {errors.namaDepan && <p className="mt-1.5 text-xs font-medium text-red-600 dark:text-red-400">{errors.namaDepan}</p>}
            </div>

            {/* Nama tengah, Nama belakang, Gelar belakang */}
            <div>
              <label htmlFor="reg-nama-tengah" className={labelClass}>
                Nama tengah
              </label>
              <input
                id="reg-nama-tengah"
                type="text"
                maxLength={100}
                value={form.namaTengah}
                onChange={(e) => updateField('namaTengah', e.target.value)}
                placeholder="Opsional"
                className={`${inputBase} ${borderFor('namaTengah')}`}
              />
            </div>

            <div>
              <label htmlFor="reg-nama-belakang" className={labelClass}>
                Nama belakang
              </label>
              <input
                id="reg-nama-belakang"
                type="text"
                maxLength={100}
                value={form.namaBelakang}
                onChange={(e) => updateField('namaBelakang', e.target.value)}
                placeholder="Opsional"
                className={`${inputBase} ${borderFor('namaBelakang')}`}
              />
            </div>

            <div className="md:col-span-2">
              <label htmlFor="reg-gelar-belakang" className={labelClass}>
                Gelar belakang
              </label>
              <input
                id="reg-gelar-belakang"
                type="text"
                maxLength={50}
                value={form.gelarBelakang}
                onChange={(e) => updateField('gelarBelakang', e.target.value)}
                placeholder="Contoh: S.T., M.Kom."
                className={`${inputBase} ${borderFor('gelarBelakang')}`}
              />
            </div>

            {/* Tempat & Tanggal Lahir */}
            <div data-field-key="tempatLahir">
              <label htmlFor="reg-tempat-lahir" className={labelClass}>
                Tempat lahir <span className="text-red-500">*</span>
              </label>
              <input
                id="reg-tempat-lahir"
                type="text"
                maxLength={100}
                value={form.tempatLahir}
                onChange={(e) => updateField('tempatLahir', e.target.value)}
                placeholder="Kota/kabupaten kelahiran"
                className={`${inputBase} ${borderFor('tempatLahir')}`}
              />
              {errors.tempatLahir && <p className="mt-1.5 text-xs font-medium text-red-600 dark:text-red-400">{errors.tempatLahir}</p>}
            </div>

            <div data-field-key="tanggalLahir">
              <label htmlFor="reg-tanggal-lahir" className={labelClass}>
                Tanggal lahir <span className="text-red-500">*</span>
              </label>
              <input
                id="reg-tanggal-lahir"
                type="date"
                value={form.tanggalLahir}
                onChange={(e) => updateField('tanggalLahir', e.target.value)}
                className={`${inputBase} ${borderFor('tanggalLahir')}`}
              />
              {errors.tanggalLahir && <p className="mt-1.5 text-xs font-medium text-red-600 dark:text-red-400">{errors.tanggalLahir}</p>}
            </div>

            {/* Jenis Kelamin */}
            <div data-field-key="jenisKelamin" className="md:col-span-2">
              <span className={labelClass}>
                Jenis kelamin <span className="text-red-500">*</span>
              </span>
              <div className="flex flex-wrap gap-3 pt-1">
                {(['Laki-laki', 'Perempuan'] as const).map((jk) => (
                  <label
                    key={jk}
                    className={`inline-flex items-center gap-2.5 rounded-[50px] border px-5 py-2.5 text-sm font-medium cursor-pointer transition-colors ${
                      form.jenisKelamin === jk
                        ? 'border-[#2563EB] bg-blue-50 text-[#2563EB] dark:bg-blue-950/60 dark:text-blue-300 dark:border-blue-500'
                        : 'border-[#CBD5E1] dark:border-slate-700 text-[#0F172A] dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/50'
                    }`}
                  >
                    <input
                      type="radio"
                      name="jenisKelamin"
                      value={jk}
                      checked={form.jenisKelamin === jk}
                      onChange={() => updateField('jenisKelamin', jk)}
                      className="accent-[#2563EB]"
                    />
                    <span>{jk}</span>
                  </label>
                ))}
              </div>
              {errors.jenisKelamin && <p className="mt-1.5 text-xs font-medium text-red-600 dark:text-red-400">{errors.jenisKelamin}</p>}
            </div>

            {/* Alamat KTP */}
            <div data-field-key="alamatKtp" className="md:col-span-2">
              <label htmlFor="reg-alamat-ktp" className={labelClass}>
                Alamat KTP <span className="text-red-500">*</span>
              </label>
              <textarea
                id="reg-alamat-ktp"
                rows={3}
                maxLength={500}
                value={form.alamatKtp}
                onChange={(e) => updateField('alamatKtp', e.target.value)}
                placeholder="Nama jalan, nomor rumah, RT/RW, kelurahan, kecamatan"
                className={`${textareaBase} ${borderFor('alamatKtp')}`}
              />
              {errors.alamatKtp && <p className="mt-1.5 text-xs font-medium text-red-600 dark:text-red-400">{errors.alamatKtp}</p>}
            </div>

            <div data-field-key="provinsiKtp">
              <label htmlFor="reg-provinsi-ktp" className={labelClass}>
                Provinsi KTP <span className="text-red-500">*</span>
              </label>
              <select
                id="reg-provinsi-ktp"
                value={form.provinsiKtp}
                onChange={(e) => handleProvinsiKtpChange(e.target.value)}
                className={`${inputBase} ${borderFor('provinsiKtp')}`}
              >
                <option value="">Pilih provinsi</option>
                {INDONESIA_PROVINCES.map((prov) => (
                  <option key={prov.id} value={prov.name}>
                    {prov.name}
                  </option>
                ))}
              </select>
              {errors.provinsiKtp && <p className="mt-1.5 text-xs font-medium text-red-600 dark:text-red-400">{errors.provinsiKtp}</p>}
            </div>

            <div data-field-key="kotaKtp">
              <label htmlFor="reg-kota-ktp" className={labelClass}>
                Kabupaten/Kota KTP <span className="text-red-500">*</span>
              </label>
              <select
                id="reg-kota-ktp"
                value={form.kotaKtp}
                disabled={!form.provinsiKtp}
                onChange={(e) => updateField('kotaKtp', e.target.value)}
                className={`${inputBase} ${borderFor('kotaKtp')}`}
              >
                <option value="">
                  {form.provinsiKtp ? 'Pilih kabupaten/kota' : 'Pilih provinsi dahulu'}
                </option>
                {ktpCities.map((city) => (
                  <option key={city} value={city}>
                    {city}
                  </option>
                ))}
              </select>
              {errors.kotaKtp && <p className="mt-1.5 text-xs font-medium text-red-600 dark:text-red-400">{errors.kotaKtp}</p>}
            </div>

            {/* Checkbox Alamat sama */}
            <div className="md:col-span-2 pt-1">
              <label className="inline-flex items-center gap-3 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={form.samaDenganKtp}
                  onChange={(e) => handleToggleSameAddress(e.target.checked)}
                  className="w-4 h-4 rounded accent-[#2563EB]"
                />
                <span className="text-sm font-semibold text-[#0F172A] dark:text-slate-200">
                  Alamat KTP sama dengan domisili
                </span>
              </label>
            </div>

            {/* Alamat Domisili */}
            <div data-field-key="alamatDomisili" className="md:col-span-2">
              <label htmlFor="reg-alamat-domisili" className={labelClass}>
                Alamat domisili <span className="text-red-500">*</span>
              </label>
              <textarea
                id="reg-alamat-domisili"
                rows={3}
                maxLength={500}
                disabled={form.samaDenganKtp}
                value={form.samaDenganKtp ? form.alamatKtp : form.alamatDomisili}
                onChange={(e) => updateField('alamatDomisili', e.target.value)}
                placeholder="Alamat tempat tinggal saat ini"
                className={`${textareaBase} ${borderFor('alamatDomisili')}`}
              />
              {errors.alamatDomisili && <p className="mt-1.5 text-xs font-medium text-red-600 dark:text-red-400">{errors.alamatDomisili}</p>}
            </div>

            <div data-field-key="provinsiDomisili">
              <label htmlFor="reg-provinsi-domisili" className={labelClass}>
                Provinsi domisili <span className="text-red-500">*</span>
              </label>
              <select
                id="reg-provinsi-domisili"
                disabled={form.samaDenganKtp}
                value={form.samaDenganKtp ? form.provinsiKtp : form.provinsiDomisili}
                onChange={(e) => handleProvinsiDomisiliChange(e.target.value)}
                className={`${inputBase} ${borderFor('provinsiDomisili')}`}
              >
                <option value="">Pilih provinsi</option>
                {INDONESIA_PROVINCES.map((prov) => (
                  <option key={prov.id} value={prov.name}>
                    {prov.name}
                  </option>
                ))}
              </select>
              {errors.provinsiDomisili && <p className="mt-1.5 text-xs font-medium text-red-600 dark:text-red-400">{errors.provinsiDomisili}</p>}
            </div>

            <div data-field-key="kotaDomisili">
              <label htmlFor="reg-kota-domisili" className={labelClass}>
                Kabupaten/Kota domisili <span className="text-red-500">*</span>
              </label>
              <select
                id="reg-kota-domisili"
                disabled={
                  form.samaDenganKtp || !form.provinsiDomisili
                }
                value={form.samaDenganKtp ? form.kotaKtp : form.kotaDomisili}
                onChange={(e) => updateField('kotaDomisili', e.target.value)}
                className={`${inputBase} ${borderFor('kotaDomisili')}`}
              >
                <option value="">
                  {(form.samaDenganKtp ? form.provinsiKtp : form.provinsiDomisili)
                    ? 'Pilih kabupaten/kota'
                    : 'Pilih provinsi dahulu'}
                </option>
                {domisiliCities.map((city) => (
                  <option key={city} value={city}>
                    {city}
                  </option>
                ))}
              </select>
              {errors.kotaDomisili && <p className="mt-1.5 text-xs font-medium text-red-600 dark:text-red-400">{errors.kotaDomisili}</p>}
            </div>

            {/* Kontak & NPWP */}
            <div data-field-key="noTelepon">
              <label htmlFor="reg-telp" className={labelClass}>
                No telepon/WhatsApp <span className="text-red-500">*</span>
              </label>
              <input
                id="reg-telp"
                type="tel"
                maxLength={25}
                value={form.noTelepon}
                onChange={(e) => updateField('noTelepon', e.target.value)}
                placeholder="Contoh: 081234567890"
                className={`${inputBase} ${borderFor('noTelepon')} tabular-nums`}
              />
              {errors.noTelepon && <p className="mt-1.5 text-xs font-medium text-red-600 dark:text-red-400">{errors.noTelepon}</p>}
            </div>

            <div data-field-key="email">
              <label htmlFor="reg-email" className={labelClass}>
                Email <span className="text-red-500">*</span>
              </label>
              <input
                id="reg-email"
                type="email"
                maxLength={150}
                value={form.email}
                onChange={(e) => updateField('email', e.target.value)}
                placeholder="nama@email.com"
                className={`${inputBase} ${borderFor('email')}`}
              />
              {errors.email && <p className="mt-1.5 text-xs font-medium text-red-600 dark:text-red-400">{errors.email}</p>}
            </div>

            <div data-field-key="npwp" className="md:col-span-2">
              <label htmlFor="reg-npwp" className={labelClass}>
                NPWP (opsional, angka saja 15–16 digit)
              </label>
              <input
                id="reg-npwp"
                type="text"
                inputMode="numeric"
                maxLength={16}
                value={form.npwp}
                onChange={(e) =>
                  updateField('npwp', e.target.value.replace(/\D/g, '').slice(0, 16))
                }
                placeholder="Masukkan 15 atau 16 digit angka NPWP tanpa tanda baca"
                className={`${inputBase} ${borderFor('npwp')} tabular-nums`}
              />
              {errors.npwp && <p className="mt-1.5 text-xs font-medium text-red-600 dark:text-red-400">{errors.npwp}</p>}
            </div>
          </div>
        </div>
      </section>

      {/* Card 2: Data sertifikat asesor */}
      <section className="rounded-[24px] bg-white dark:bg-[#172136] border border-[#CBD5E1] dark:border-slate-700 overflow-hidden shadow-sm">
        <div className="bg-[#2563EB] dark:bg-[#1D4ED8] px-6 py-4 text-white flex items-center gap-3">
          <FileBadge2 className="w-5 h-5 shrink-0" />
          <h2 className="text-base sm:text-lg font-bold tracking-tight">
            Data sertifikat asesor
          </h2>
        </div>

        <div className="p-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div data-field-key="noSertifikat">
              <label htmlFor="reg-no-sertifikat" className={labelClass}>
                No sertifikat <span className="text-red-500">*</span>
              </label>
              <input
                id="reg-no-sertifikat"
                type="text"
                maxLength={100}
                value={form.noSertifikat}
                onChange={(e) => updateField('noSertifikat', e.target.value)}
                placeholder="Contoh: ASR-2026-00123"
                className={`${inputBase} ${borderFor('noSertifikat')}`}
              />
              {errors.noSertifikat && (
                <p className="mt-1.5 text-xs font-medium text-red-600 dark:text-red-400">
                  {errors.noSertifikat}
                </p>
              )}
            </div>

            <div data-field-key="tanggalTerbitSertifikat">
              <label htmlFor="reg-tgl-terbit" className={labelClass}>
                Tanggal terbit sertifikat <span className="text-red-500">*</span>
              </label>
              <input
                id="reg-tgl-terbit"
                type="date"
                value={form.tanggalTerbitSertifikat}
                onChange={(e) => updateField('tanggalTerbitSertifikat', e.target.value)}
                className={`${inputBase} ${borderFor('tanggalTerbitSertifikat')}`}
              />
              {errors.tanggalTerbitSertifikat && (
                <p className="mt-1.5 text-xs font-medium text-red-600 dark:text-red-400">
                  {errors.tanggalTerbitSertifikat}
                </p>
              )}
            </div>

            <div data-field-key="tanggalBerlakuSertifikat">
              <label htmlFor="reg-tgl-berlaku" className={labelClass}>
                Tanggal berlaku sampai <span className="text-red-500">*</span>
              </label>
              <input
                id="reg-tgl-berlaku"
                type="date"
                value={form.tanggalBerlakuSertifikat}
                onChange={(e) => updateField('tanggalBerlakuSertifikat', e.target.value)}
                className={`${inputBase} ${borderFor('tanggalBerlakuSertifikat')}`}
              />
              {errors.tanggalBerlakuSertifikat && (
                <p className="mt-1.5 text-xs font-medium text-red-600 dark:text-red-400">
                  {errors.tanggalBerlakuSertifikat}
                </p>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Card 3: Data login */}
      <section className="rounded-[24px] bg-white dark:bg-[#172136] border border-[#CBD5E1] dark:border-slate-700 overflow-hidden shadow-sm">
        <div className="bg-[#2563EB] dark:bg-[#1D4ED8] px-6 py-4 text-white flex items-center gap-3">
          <KeyRound className="w-5 h-5 shrink-0" />
          <h2 className="text-base sm:text-lg font-bold tracking-tight">Data login</h2>
        </div>

        <div className="p-6 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div data-field-key="username">
              <label htmlFor="reg-username" className={labelClass}>
                Username <span className="text-red-500">*</span>
              </label>
              <input
                id="reg-username"
                type="text"
                autoComplete="username"
                maxLength={50}
                value={form.username}
                onChange={(e) => updateField('username', e.target.value)}
                placeholder="Minimal 3 karakter, tanpa spasi"
                className={`${inputBase} ${borderFor('username')}`}
              />
              {errors.username && (
                <p className="mt-1.5 text-xs font-medium text-red-600 dark:text-red-400">
                  {errors.username}
                </p>
              )}
            </div>

            <div data-field-key="password">
              <label htmlFor="reg-password" className={labelClass}>
                Password <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <input
                  id="reg-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  value={form.password}
                  onChange={(e) => updateField('password', e.target.value)}
                  placeholder="Minimal 8 karakter"
                  className={`${inputBase} ${borderFor('password')} pr-12`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Sembunyikan password' : 'Lihat password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 text-[#64748B] hover:text-[#0F172A] dark:text-slate-400 dark:hover:text-white cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {errors.password && (
                <p className="mt-1.5 text-xs font-medium text-red-600 dark:text-red-400">
                  {errors.password}
                </p>
              )}
            </div>
          </div>

          {/* Mock reCAPTCHA */}
          <div data-field-key="notRobot">
            <div
              className={`inline-flex items-center justify-between gap-6 rounded-[18px] border px-5 py-3.5 bg-[#F7F8FC] dark:bg-[#0F172A] ${
                errors.notRobot
                  ? 'border-red-500'
                  : 'border-[#CBD5E1] dark:border-slate-700'
              }`}
            >
              <label className="inline-flex items-center gap-3 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={form.notRobot}
                  onChange={(e) => updateField('notRobot', e.target.checked)}
                  className="w-5 h-5 accent-[#2563EB] cursor-pointer"
                />
                <span className="text-sm font-semibold text-[#0F172A] dark:text-slate-100">
                  Saya bukan robot <span className="text-red-500">*</span>
                </span>
              </label>
              <div className="flex flex-col items-center text-[#64748B] dark:text-slate-400">
                {form.notRobot ? (
                  <CheckCircle2 className="w-6 h-6 text-emerald-600" />
                ) : (
                  <ShieldCheck className="w-6 h-6 text-[#2563EB] dark:text-blue-400" />
                )}
                <span className="text-[10px] font-medium mt-0.5">Verifikasi</span>
              </div>
            </div>
            {errors.notRobot && (
              <p className="mt-1.5 text-xs font-medium text-red-600 dark:text-red-400">
                {errors.notRobot}
              </p>
            )}
          </div>
        </div>
      </section>

      {/* Persetujuan UU PDP & Action Buttons */}
      <section className="rounded-[24px] bg-white dark:bg-[#172136] border border-[#CBD5E1] dark:border-slate-700 p-6 shadow-sm space-y-6">
        <div data-field-key="pdpConsent">
          <label className="flex items-start gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={form.pdpConsent}
              onChange={(e) => updateField('pdpConsent', e.target.checked)}
              className="mt-1 w-4 h-4 accent-[#2563EB] shrink-0 cursor-pointer"
            />
            <span className="text-sm text-[#0F172A] dark:text-slate-200 leading-relaxed">
              Saya menyetujui pengumpulan, penyimpanan, dan pemrosesan data pribadi saya untuk keperluan seleksi serta administrasi asesor eksternal sesuai ketentuan{' '}
              <strong className="font-semibold">
                Undang-Undang Pelindungan Data Pribadi (UU PDP)
              </strong>
              . <span className="text-red-500 font-bold">*</span>
            </span>
          </label>
          {errors.pdpConsent && (
            <p className="mt-1.5 text-xs font-medium text-red-600 dark:text-red-400">
              {errors.pdpConsent}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#CBD5E1]/70 dark:border-slate-700">
          <button
            type="button"
            onClick={() => onNavigate('beranda')}
            className="inline-flex items-center gap-2 rounded-[50px] border border-[#CBD5E1] dark:border-slate-600 bg-white dark:bg-transparent hover:bg-slate-50 dark:hover:bg-slate-800 text-[#0F172A] dark:text-slate-200 font-semibold text-sm px-6 py-2.5 transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Kembali</span>
          </button>

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center gap-2 rounded-[50px] bg-[#2563EB] hover:bg-blue-700 disabled:opacity-60 text-white font-semibold text-sm px-7 py-2.5 transition-colors shadow-sm cursor-pointer"
          >
            <Save className="w-4 h-4" />
            <span>{submitting ? 'Menyimpan...' : 'Simpan'}</span>
          </button>
        </div>
      </section>
    </form>
  );
}
