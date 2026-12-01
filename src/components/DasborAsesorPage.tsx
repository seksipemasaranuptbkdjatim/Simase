import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  CreditCard,
  ExternalLink,
  FileCheck2,
  FileUp,
  Landmark,
  Lock,
  RefreshCw,
  Send,
  Trash2,
  UserCheck,
  X,
} from 'lucide-react';
import { DOCUMENT_REQUIREMENTS } from '../data/sampleAsesors';
import {
  computeCompleteness,
  formatDateId,
  formatFileSize,
  formatFullName,
  isCertificateActive,
} from '../lib/crypto';
import {
  deleteAsesorDocument,
  getAsesorProfile,
  resolveFilePreviewUrl,
  saveAsesorRekening,
  submitAsesorVerification,
  uploadAsesorDocument,
} from '../services/portalService';
import {
  AsesorRecord,
  DocKey,
  FileMetadata,
  RekeningData,
  SessionUser,
  SingleDocKey,
} from '../types/portal';
import { CertificateBadge, StatusBadge } from './StatusBadge';

interface DasborAsesorPageProps {
  session: SessionUser;
  onSuccess: (message: string) => void;
  onError: (message: string) => void;
}

export function DasborAsesorPage({
  session,
  onSuccess,
  onError,
}: DasborAsesorPageProps) {
  const [profile, setProfile] = useState<AsesorRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [rekening, setRekening] = useState<RekeningData>({
    namaBank: '',
    nomorRekening: '',
    namaPemilik: '',
  });
  const [rekeningErrors, setRekeningErrors] = useState<Partial<Record<keyof RekeningData, string>>>({});
  const [docErrors, setDocErrors] = useState<Partial<Record<DocKey, string>>>({});
  const [busyDoc, setBusyDoc] = useState<DocKey | null>(null);
  const [savingRekening, setSavingRekening] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [previewData, setPreviewData] = useState<{ title: string; url: string; type: string } | null>(
    null
  );

  const fileInputRefs = useRef<Partial<Record<DocKey, HTMLInputElement | null>>>({});

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      try {
        const data = await getAsesorProfile(session);
        if (active && data) {
          setProfile(data);
          setRekening({
            namaBank: data.rekening?.namaBank || '',
            nomorRekening: data.rekening?.nomorRekening || '',
            namaPemilik: data.rekening?.namaPemilik || '',
          });
        }
      } catch (err) {
        if (active) {
          onError(err instanceof Error ? err.message : 'Gagal memuat profil asesor.');
        }
      } finally {
        if (active) setLoading(false);
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, [session]);

  if (loading) {
    return (
      <div className="space-y-6">
        {[1, 2, 3].map((idx) => (
          <div
            key={idx}
            className="h-44 rounded-[24px] bg-white dark:bg-[#172136] border border-[#CBD5E1] dark:border-slate-700 animate-pulse"
          />
        ))}
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="rounded-[24px] bg-white dark:bg-[#172136] border border-[#CBD5E1] dark:border-slate-700 p-8 text-center">
        <p className="text-base font-semibold text-[#0F172A] dark:text-white">
          Profil asesor tidak ditemukan.
        </p>
      </div>
    );
  }

  const isLocked =
    profile.status === 'Menunggu verifikasi' ||
    profile.status === 'Wawancara' ||
    profile.status === 'Disetujui';

  const effectiveProfile: AsesorRecord = {
    ...profile,
    rekening,
  };
  const completeness = computeCompleteness(effectiveProfile);
  const certActive = isCertificateActive(profile.tanggalBerlakuSertifikat);

  const handleFileSelect = async (docKey: DocKey, file: File | undefined) => {
    if (!file || isLocked) return;
    setDocErrors((prev) => ({ ...prev, [docKey]: undefined }));
    setBusyDoc(docKey);
    try {
      const updated = await uploadAsesorDocument(session, profile, docKey, file);
      setProfile(updated);
      onSuccess(`Dokumen "${file.name}" berhasil diunggah.`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal mengunggah file.';
      setDocErrors((prev) => ({ ...prev, [docKey]: msg }));
      onError(msg);
    } finally {
      setBusyDoc(null);
      const inputEl = fileInputRefs.current[docKey];
      if (inputEl) inputEl.value = '';
    }
  };

  const handleDeleteDoc = async (docKey: DocKey, fileId?: string) => {
    if (isLocked) return;
    setBusyDoc(docKey);
    try {
      const updated = await deleteAsesorDocument(session, profile, docKey, fileId);
      setProfile(updated);
      onSuccess('Dokumen berhasil dihapus.');
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Gagal menghapus dokumen.');
    } finally {
      setBusyDoc(null);
    }
  };

  const handlePreviewFile = async (meta: FileMetadata) => {
    const url = await resolveFilePreviewUrl(meta);
    if (!url) {
      onError('Pratinjau file tidak tersedia untuk berkas contoh ini.');
      return;
    }
    setPreviewData({ title: meta.name, url, type: meta.type });
  };

  const validateRekening = (): boolean => {
    const errs: Partial<Record<keyof RekeningData, string>> = {};
    if (!rekening.namaBank.trim()) {
      errs.namaBank = 'Nama bank wajib diisi.';
    }
    if (!rekening.nomorRekening.trim()) {
      errs.nomorRekening = 'Nomor rekening wajib diisi.';
    } else if (!/^[0-9]{4,30}$/.test(rekening.nomorRekening.trim())) {
      errs.nomorRekening = 'Nomor rekening harus berupa angka (minimal 4 digit).';
    }
    if (!rekening.namaPemilik.trim()) {
      errs.namaPemilik = 'Nama pemilik rekening wajib diisi.';
    }
    setRekeningErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSaveRekening = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isLocked) return;
    if (!validateRekening()) return;
    setSavingRekening(true);
    try {
      const updated = await saveAsesorRekening(session, profile, rekening);
      setProfile(updated);
      onSuccess('Data rekening berhasil disimpan.');
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Gagal menyimpan data rekening.');
    } finally {
      setSavingRekening(false);
    }
  };

  const handleSubmitVerification = async () => {
    if (isLocked || !completeness.allRequiredComplete) return;
    if (!validateRekening()) return;
    setSubmitting(true);
    try {
      const updated = await submitAsesorVerification(session, profile, rekening);
      setProfile(updated);
      onSuccess('Berkas berhasil dikirim untuk verifikasi tim.');
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Gagal mengirim pengajuan verifikasi.');
    } finally {
      setSubmitting(false);
    }
  };

  const inputBase =
    'w-full rounded-[50px] border bg-white dark:bg-[#0F172A] px-4 py-2.5 text-sm text-[#0F172A] dark:text-slate-100 placeholder:text-[#64748B]/70 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-[#2563EB]/30 focus:border-[#2563EB] transition-colors disabled:opacity-60 disabled:cursor-not-allowed';

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#0F172A] dark:text-white">
          Dasbor Asesor
        </h1>
        <p className="text-sm text-[#64748B] dark:text-slate-400 mt-1">
          Kelola dokumen persyaratan dan pantau status verifikasi pendaftaran Anda.
        </p>
      </div>

      {/* Top Row: Status Pendaftaran & Ringkasan Profil */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Status Pendaftaran */}
        <section className="lg:col-span-5 rounded-[24px] bg-white dark:bg-[#172136] border border-[#CBD5E1] dark:border-slate-700 overflow-hidden shadow-sm flex flex-col">
          <div className="bg-[#2563EB] dark:bg-[#1D4ED8] px-6 py-4 text-white flex items-center gap-3">
            <FileCheck2 className="w-5 h-5 shrink-0" />
            <h2 className="text-base sm:text-lg font-bold tracking-tight">
              Status pendaftaran
            </h2>
          </div>

          <div className="p-6 space-y-5 flex-1 flex flex-col justify-between">
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-3 flex-wrap">
                <span className="text-sm font-medium text-[#64748B] dark:text-slate-400">
                  Status saat ini
                </span>
                <StatusBadge status={profile.status} />
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span className="font-semibold text-[#0F172A] dark:text-slate-200">
                    Progres kelengkapan berkas
                  </span>
                  <span className="font-bold text-[#2563EB] dark:text-blue-400 tabular-nums">
                    {completeness.percentage}% ({completeness.completedCount}/{completeness.totalCount})
                  </span>
                </div>
                <div className="h-3 w-full rounded-[50px] bg-slate-200 dark:bg-slate-800 overflow-hidden">
                  <div
                    className="h-full rounded-[50px] bg-[#2563EB] dark:bg-blue-500 transition-all duration-300"
                    style={{ width: `${completeness.percentage}%` }}
                  />
                </div>
                <p className="text-xs text-[#64748B] dark:text-slate-400">
                  {completeness.allRequiredComplete
                    ? 'Seluruh dokumen wajib dan data rekening telah lengkap.'
                    : 'Lengkapi 6 dokumen wajib serta data rekening sebelum mengirim verifikasi.'}
                </p>
              </div>
            </div>

            {profile.catatanAdmin && (
              <div className="rounded-[18px] border border-blue-200 dark:border-blue-800/60 bg-blue-50 dark:bg-blue-950/40 p-4 space-y-1">
                <p className="text-xs font-bold text-[#2563EB] dark:text-blue-300">
                  Catatan Tim Verifikasi
                </p>
                <p className="text-sm text-[#0F172A] dark:text-slate-200 leading-relaxed">
                  {profile.catatanAdmin}
                </p>
              </div>
            )}
          </div>
        </section>

        {/* Ringkasan Profil */}
        <section className="lg:col-span-7 rounded-[24px] bg-white dark:bg-[#172136] border border-[#CBD5E1] dark:border-slate-700 overflow-hidden shadow-sm">
          <div className="bg-[#2563EB] dark:bg-[#1D4ED8] px-6 py-4 text-white flex items-center gap-3">
            <UserCheck className="w-5 h-5 shrink-0" />
            <h2 className="text-base sm:text-lg font-bold tracking-tight">
              Ringkasan profil
            </h2>
          </div>

          <div className="p-6 grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-4">
            <div className="sm:col-span-2">
              <p className="text-xs font-medium text-[#64748B] dark:text-slate-400">
                Nama lengkap dengan gelar
              </p>
              <p className="text-base font-bold text-[#0F172A] dark:text-white mt-0.5">
                {formatFullName(profile)}
              </p>
            </div>

            <div>
              <p className="text-xs font-medium text-[#64748B] dark:text-slate-400">Email</p>
              <p className="text-sm font-semibold text-[#0F172A] dark:text-slate-200 mt-0.5 break-all">
                {profile.email}
              </p>
            </div>

            <div>
              <p className="text-xs font-medium text-[#64748B] dark:text-slate-400">
                No sertifikat
              </p>
              <p className="text-sm font-semibold text-[#0F172A] dark:text-slate-200 mt-0.5 tabular-nums">
                {profile.noSertifikat}
              </p>
            </div>

            <div>
              <p className="text-xs font-medium text-[#64748B] dark:text-slate-400">
                Masa berlaku sertifikat
              </p>
              <div className="flex items-center gap-2 mt-1 flex-wrap">
                <span className="text-sm font-semibold text-[#0F172A] dark:text-slate-200 tabular-nums">
                  {formatDateId(profile.tanggalBerlakuSertifikat)}
                </span>
                <CertificateBadge active={certActive} />
              </div>
            </div>

            <div>
              <p className="text-xs font-medium text-[#64748B] dark:text-slate-400">
                Domisili
              </p>
              <p className="text-sm font-semibold text-[#0F172A] dark:text-slate-200 mt-0.5">
                {profile.kotaDomisili}, {profile.provinsiDomisili}
              </p>
              <p className="text-xs text-[#64748B] dark:text-slate-400 mt-0.5">
                {profile.alamatDomisili}
              </p>
            </div>
          </div>
        </section>
      </div>

      {/* Unggah Dokumen */}
      <section className="rounded-[24px] bg-white dark:bg-[#172136] border border-[#CBD5E1] dark:border-slate-700 overflow-hidden shadow-sm">
        <div className="bg-[#2563EB] dark:bg-[#1D4ED8] px-6 py-4 text-white flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-3">
            <FileUp className="w-5 h-5 shrink-0" />
            <h2 className="text-base sm:text-lg font-bold tracking-tight">Unggah dokumen</h2>
          </div>
          <span className="text-xs font-medium text-blue-100">
            Format PDF/JPG/PNG · Maksimal 5 MB per file
          </span>
        </div>

        <div className="divide-y divide-[#CBD5E1]/70 dark:divide-slate-700">
          {DOCUMENT_REQUIREMENTS.map((req) => {
            const docs = profile.dokumen || {};
            const isMultiple = Boolean(req.multiple);
            const singleFile = !isMultiple ? docs[req.key as SingleDocKey] : null;
            const multiFiles = isMultiple ? docs.contohKerja || [] : [];
            const isBusy = busyDoc === req.key;
            const rowError = docErrors[req.key];

            return (
              <div key={req.key} className="p-6 space-y-3">
                <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                  <div className="space-y-1 max-w-xl">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="text-sm sm:text-base font-bold text-[#0F172A] dark:text-white">
                        {req.label}
                        {req.required && <span className="text-red-500 ml-1">*</span>}
                      </h3>
                      <span
                        className={`rounded-[50px] px-2.5 py-0.5 text-[11px] font-semibold ${
                          req.required
                            ? 'bg-blue-50 text-[#2563EB] dark:bg-blue-950/60 dark:text-blue-300'
                            : 'bg-slate-100 text-[#64748B] dark:bg-slate-800 dark:text-slate-300'
                        }`}
                      >
                        {req.required ? 'Wajib' : 'Opsional'}
                      </span>
                    </div>
                    <p className="text-xs sm:text-sm text-[#64748B] dark:text-slate-400">
                      {req.description}
                    </p>
                  </div>

                  {/* Single File Status & Actions */}
                  {!isMultiple && (
                    <div className="flex flex-wrap items-center gap-2.5 md:justify-end">
                      {singleFile ? (
                        <div className="flex items-center gap-2 rounded-[50px] border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 px-3.5 py-1.5 text-xs">
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                          <span className="font-semibold text-emerald-900 dark:text-emerald-200 truncate max-w-[180px]">
                            {singleFile.name}
                          </span>
                          <span className="text-emerald-700 dark:text-emerald-300 tabular-nums shrink-0">
                            ({formatFileSize(singleFile.size)})
                          </span>
                        </div>
                      ) : (
                        <span className="text-xs font-medium text-[#64748B] dark:text-slate-400">
                          Belum diunggah
                        </span>
                      )}

                      <input
                        ref={(el) => {
                          fileInputRefs.current[req.key] = el;
                        }}
                        type="file"
                        accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
                        className="hidden"
                        disabled={isLocked || isBusy}
                        onChange={(e) => handleFileSelect(req.key, e.target.files?.[0])}
                      />

                      {singleFile?.url && (
                        <button
                          type="button"
                          onClick={() => handlePreviewFile(singleFile)}
                          className="inline-flex items-center gap-1.5 rounded-[50px] border border-[#CBD5E1] dark:border-slate-600 px-3.5 py-2 text-xs font-semibold text-[#0F172A] dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                          <span>Lihat</span>
                        </button>
                      )}

                      {!isLocked && (
                        <>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => fileInputRefs.current[req.key]?.click()}
                            className="inline-flex items-center gap-1.5 rounded-[50px] bg-[#2563EB] hover:bg-blue-700 disabled:opacity-60 text-white px-4 py-2 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
                          >
                            {singleFile ? (
                              <>
                                <RefreshCw className="w-3.5 h-3.5" />
                                <span>{isBusy ? 'Mengunggah...' : 'Ganti'}</span>
                              </>
                            ) : (
                              <>
                                <FileUp className="w-3.5 h-3.5" />
                                <span>{isBusy ? 'Mengunggah...' : 'Pilih file'}</span>
                              </>
                            )}
                          </button>

                          {singleFile && (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleDeleteDoc(req.key)}
                              className="inline-flex items-center gap-1.5 rounded-[50px] border border-red-300 dark:border-red-800 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              <span>Hapus</span>
                            </button>
                          )}
                        </>
                      )}
                    </div>
                  )}

                  {/* Multiple Files Upload Trigger */}
                  {isMultiple && (
                    <div className="flex items-center gap-2.5">
                      <input
                        ref={(el) => {
                          fileInputRefs.current[req.key] = el;
                        }}
                        type="file"
                        accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
                        className="hidden"
                        disabled={isLocked || isBusy}
                        onChange={(e) => handleFileSelect(req.key, e.target.files?.[0])}
                      />
                      {!isLocked && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => fileInputRefs.current[req.key]?.click()}
                          className="inline-flex items-center gap-1.5 rounded-[50px] bg-[#2563EB] hover:bg-blue-700 disabled:opacity-60 text-white px-4 py-2 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
                        >
                          <FileUp className="w-3.5 h-3.5" />
                          <span>{isBusy ? 'Mengunggah...' : 'Pilih file'}</span>
                        </button>
                      )}
                    </div>
                  )}
                </div>

                {/* Multiple Files List */}
                {isMultiple && multiFiles.length > 0 && (
                  <div className="flex flex-wrap gap-2.5 pt-1">
                    {multiFiles.map((item) => {
                      const itemKey = item.id || item.name;
                      return (
                        <div
                          key={itemKey}
                          className="inline-flex items-center gap-2 rounded-[50px] border border-[#CBD5E1] dark:border-slate-700 bg-[#F7F8FC] dark:bg-[#0F172A] px-3.5 py-1.5 text-xs"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                          <span className="font-semibold text-[#0F172A] dark:text-slate-200 max-w-[180px] truncate">
                            {item.name}
                          </span>
                          <span className="text-[#64748B] dark:text-slate-400 tabular-nums">
                            ({formatFileSize(item.size)})
                          </span>
                          {item.url && (
                            <button
                              type="button"
                              onClick={() => handlePreviewFile(item)}
                              aria-label={`Lihat ${item.name}`}
                              className="text-[#2563EB] dark:text-blue-400 hover:underline font-semibold cursor-pointer"
                            >
                              Lihat
                            </button>
                          )}
                          {!isLocked && (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleDeleteDoc('contohKerja', itemKey)}
                              aria-label={`Hapus ${item.name}`}
                              className="text-red-600 dark:text-red-400 hover:text-red-700 font-semibold cursor-pointer ml-1"
                            >
                              Hapus
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}

                {isMultiple && multiFiles.length === 0 && (
                  <p className="text-xs text-[#64748B] dark:text-slate-400">
                    Belum ada file contoh hasil kerja yang diunggah.
                  </p>
                )}

                {rowError && (
                  <p className="text-xs font-medium text-red-600 dark:text-red-400 flex items-center gap-1.5">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    <span>{rowError}</span>
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Data Rekening */}
      <section className="rounded-[24px] bg-white dark:bg-[#172136] border border-[#CBD5E1] dark:border-slate-700 overflow-hidden shadow-sm">
        <div className="bg-[#2563EB] dark:bg-[#1D4ED8] px-6 py-4 text-white flex items-center gap-3">
          <Landmark className="w-5 h-5 shrink-0" />
          <h2 className="text-base sm:text-lg font-bold tracking-tight">Data rekening</h2>
        </div>

        <form onSubmit={handleSaveRekening} noValidate className="p-6 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div>
              <label
                htmlFor="rek-bank"
                className="block text-sm font-semibold text-[#0F172A] dark:text-slate-200 mb-1.5"
              >
                Nama bank <span className="text-red-500">*</span>
              </label>
              <input
                id="rek-bank"
                type="text"
                disabled={isLocked}
                maxLength={100}
                value={rekening.namaBank}
                onChange={(e) => {
                  setRekening((prev) => ({ ...prev, namaBank: e.target.value }));
                  setRekeningErrors((prev) => ({ ...prev, namaBank: undefined }));
                }}
                placeholder="Contoh: Bank Mandiri, BCA, BNI"
                className={`${inputBase} ${
                  rekeningErrors.namaBank
                    ? 'border-red-500'
                    : 'border-[#CBD5E1] dark:border-slate-700'
                }`}
              />
              {rekeningErrors.namaBank && (
                <p className="mt-1.5 text-xs font-medium text-red-600 dark:text-red-400">
                  {rekeningErrors.namaBank}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="rek-nomor"
                className="block text-sm font-semibold text-[#0F172A] dark:text-slate-200 mb-1.5"
              >
                Nomor rekening <span className="text-red-500">*</span>
              </label>
              <input
                id="rek-nomor"
                type="text"
                inputMode="numeric"
                disabled={isLocked}
                maxLength={30}
                value={rekening.nomorRekening}
                onChange={(e) => {
                  setRekening((prev) => ({
                    ...prev,
                    nomorRekening: e.target.value.replace(/\D/g, ''),
                  }));
                  setRekeningErrors((prev) => ({ ...prev, nomorRekening: undefined }));
                }}
                placeholder="Angka saja tanpa spasi"
                className={`${inputBase} tabular-nums ${
                  rekeningErrors.nomorRekening
                    ? 'border-red-500'
                    : 'border-[#CBD5E1] dark:border-slate-700'
                }`}
              />
              {rekeningErrors.nomorRekening && (
                <p className="mt-1.5 text-xs font-medium text-red-600 dark:text-red-400">
                  {rekeningErrors.nomorRekening}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="rek-pemilik"
                className="block text-sm font-semibold text-[#0F172A] dark:text-slate-200 mb-1.5"
              >
                Nama pemilik rekening <span className="text-red-500">*</span>
              </label>
              <input
                id="rek-pemilik"
                type="text"
                disabled={isLocked}
                maxLength={120}
                value={rekening.namaPemilik}
                onChange={(e) => {
                  setRekening((prev) => ({ ...prev, namaPemilik: e.target.value }));
                  setRekeningErrors((prev) => ({ ...prev, namaPemilik: undefined }));
                }}
                placeholder="Sesuai buku tabungan"
                className={`${inputBase} ${
                  rekeningErrors.namaPemilik
                    ? 'border-red-500'
                    : 'border-[#CBD5E1] dark:border-slate-700'
                }`}
              />
              {rekeningErrors.namaPemilik && (
                <p className="mt-1.5 text-xs font-medium text-red-600 dark:text-red-400">
                  {rekeningErrors.namaPemilik}
                </p>
              )}
            </div>
          </div>

          {!isLocked && (
            <div className="flex justify-end">
              <button
                type="submit"
                disabled={savingRekening}
                className="inline-flex items-center gap-2 rounded-[50px] border border-[#2563EB] text-[#2563EB] dark:border-blue-400 dark:text-blue-300 hover:bg-blue-50 dark:hover:bg-blue-950/50 font-semibold text-sm px-5 py-2 transition-colors cursor-pointer"
              >
                <CreditCard className="w-4 h-4" />
                <span>{savingRekening ? 'Menyimpan...' : 'Simpan data rekening'}</span>
              </button>
            </div>
          )}
        </form>
      </section>

      {/* Kirim untuk verifikasi */}
      <section className="rounded-[24px] bg-white dark:bg-[#172136] border border-[#CBD5E1] dark:border-slate-700 p-6 shadow-sm flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-base font-bold text-[#0F172A] dark:text-white">
            Pengajuan Verifikasi Berkas
          </h2>
          <p className="text-sm text-[#64748B] dark:text-slate-400">
            {isLocked
              ? `Berkas Anda sedang berada pada tahap "${profile.status}". Pengubahan berkas dikunci sementara.`
              : completeness.allRequiredComplete
              ? 'Semua persyaratan wajib terpenuhi. Anda dapat mengirim pengajuan sekarang.'
              : 'Lengkapi 6 dokumen wajib dan data rekening agar tombol kirim aktif.'}
          </p>
        </div>

        <button
          type="button"
          disabled={isLocked || !completeness.allRequiredComplete || submitting}
          onClick={handleSubmitVerification}
          className="inline-flex items-center justify-center gap-2 rounded-[50px] bg-[#2563EB] hover:bg-blue-700 disabled:bg-slate-300 dark:disabled:bg-slate-700 disabled:text-slate-600 dark:disabled:text-slate-400 disabled:cursor-not-allowed text-white font-semibold text-sm px-7 py-3 transition-colors shadow-sm cursor-pointer whitespace-nowrap shrink-0"
        >
          {isLocked ? <Lock className="w-4 h-4" /> : <Send className="w-4 h-4" />}
          <span>
            {isLocked
              ? 'Terkirim untuk verifikasi'
              : submitting
              ? 'Mengirim...'
              : 'Kirim untuk verifikasi'}
          </span>
        </button>
      </section>

      {/* File Preview Modal */}
      {previewData && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4"
        >
          <div className="w-full max-w-3xl rounded-[24px] bg-white dark:bg-[#172136] border border-[#CBD5E1] dark:border-slate-700 overflow-hidden shadow-xl flex flex-col max-h-[90vh]">
            <div className="bg-[#2563EB] dark:bg-[#1D4ED8] px-6 py-4 text-white flex items-center justify-between gap-4">
              <span className="font-bold text-sm sm:text-base truncate">
                Pratinjau: {previewData.title}
              </span>
              <button
                type="button"
                onClick={() => setPreviewData(null)}
                aria-label="Tutup pratinjau"
                className="rounded-full p-1.5 hover:bg-white/20 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-4 flex-1 overflow-auto bg-[#F7F8FC] dark:bg-[#0F172A] flex items-center justify-center min-h-[420px]">
              {previewData.type === 'application/pdf' ? (
                <iframe
                  title={previewData.title}
                  src={previewData.url}
                  className="w-full h-[65vh] rounded-[18px] border border-[#CBD5E1] dark:border-slate-700 bg-white"
                />
              ) : (
                <img
                  src={previewData.url}
                  alt={previewData.title}
                  referrerPolicy="no-referrer"
                  className="max-h-[65vh] max-w-full rounded-[18px] object-contain"
                />
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
