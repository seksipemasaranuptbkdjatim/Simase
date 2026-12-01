import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  CalendarClock,
  CheckCircle2,
  Clock,
  ExternalLink,
  Eye,
  EyeOff,
  FileText,
  Landmark,
  Save,
  Search,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react';
import { DOCUMENT_REQUIREMENTS } from '../data/sampleAsesors';
import {
  formatDateId,
  formatFileSize,
  formatFullName,
  isCertificateActive,
  maskAccountNumber,
  maskNik,
  maskNpwp,
} from '../lib/crypto';
import {
  listAllAsesors,
  resolveFilePreviewUrl,
  updateAsesorStatusByAdmin,
} from '../services/portalService';
import {
  AsesorRecord,
  AsesorStatus,
  FileMetadata,
  SessionUser,
  SingleDocKey,
} from '../types/portal';
import { CertificateBadge, StatusBadge } from './StatusBadge';

interface DasborAdminPageProps {
  session: SessionUser;
  onSuccess: (message: string) => void;
  onError: (message: string) => void;
}

const ALL_STATUSES: AsesorStatus[] = [
  'Belum lengkap',
  'Menunggu verifikasi',
  'Wawancara',
  'Disetujui',
  'Ditolak',
];

export function DasborAdminPage({
  session,
  onSuccess,
  onError,
}: DasborAdminPageProps) {
  const [asesors, setAsesors] = useState<AsesorRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<AsesorStatus | 'Semua'>('Semua');
  const [selectedId, setSelectedId] = useState<string | null>(null);

  // Detail view states
  const [showSensitive, setShowSensitive] = useState(false);
  const [editStatus, setEditStatus] = useState<AsesorStatus>('Belum lengkap');
  const [editNotes, setEditNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [previewData, setPreviewData] = useState<{ title: string; url: string; type: string } | null>(
    null
  );

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      try {
        const list = await listAllAsesors(session);
        if (active) setAsesors(list);
      } catch (err) {
        if (active) {
          onError(err instanceof Error ? err.message : 'Gagal memuat daftar asesor.');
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

  const selectedAsesor = useMemo(
    () => asesors.find((a) => a.uid === selectedId) || null,
    [asesors, selectedId]
  );

  const openDetail = (record: AsesorRecord) => {
    setSelectedId(record.uid);
    setEditStatus(record.status);
    setEditNotes(record.catatanAdmin || '');
    setShowSensitive(false);
  };

  const handleSaveChanges = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAsesor) return;
    setSaving(true);
    try {
      const updated = await updateAsesorStatusByAdmin(
        session,
        selectedAsesor,
        editStatus,
        editNotes
      );
      setAsesors((prev) =>
        prev.map((item) => (item.uid === updated.uid ? updated : item))
      );
      onSuccess('Perubahan status dan catatan asesor berhasil disimpan.');
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Gagal menyimpan perubahan.');
    } finally {
      setSaving(false);
    }
  };

  const handlePreviewFile = async (meta: FileMetadata) => {
    const url = await resolveFilePreviewUrl(meta);
    if (!url) {
      onError('Pratinjau file hanya tersedia untuk berkas yang baru diunggah pada sesi/perangkat ini.');
      return;
    }
    setPreviewData({ title: meta.name, url, type: meta.type });
  };

  const stats = useMemo(() => {
    return {
      total: asesors.length,
      menunggu: asesors.filter((a) => a.status === 'Menunggu verifikasi').length,
      wawancara: asesors.filter((a) => a.status === 'Wawancara').length,
      disetujui: asesors.filter((a) => a.status === 'Disetujui').length,
    };
  }, [asesors]);

  const filteredAsesors = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return asesors.filter((item) => {
      const matchesStatus = statusFilter === 'Semua' || item.status === statusFilter;
      if (!matchesStatus) return false;
      if (!q) return true;
      const fullName = formatFullName(item).toLowerCase();
      return fullName.includes(q) || item.email.toLowerCase().includes(q);
    });
  }, [asesors, searchQuery, statusFilter]);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="h-28 rounded-[24px] bg-white dark:bg-[#172136] border border-[#CBD5E1] dark:border-slate-700 animate-pulse"
            />
          ))}
        </div>
        <div className="h-72 rounded-[24px] bg-white dark:bg-[#172136] border border-[#CBD5E1] dark:border-slate-700 animate-pulse" />
      </div>
    );
  }

  // Detail View
  if (selectedAsesor) {
    const certActive = isCertificateActive(selectedAsesor.tanggalBerlakuSertifikat);
    const docs = selectedAsesor.dokumen || {};

    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setSelectedId(null)}
            className="inline-flex items-center gap-2 rounded-[50px] border border-[#CBD5E1] dark:border-slate-600 bg-white dark:bg-[#172136] hover:bg-slate-50 dark:hover:bg-slate-800 text-[#0F172A] dark:text-white font-semibold text-sm px-5 py-2.5 transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Kembali ke daftar</span>
          </button>

          <button
            type="button"
            onClick={() => setShowSensitive((prev) => !prev)}
            className="inline-flex items-center gap-2 rounded-[50px] border border-[#2563EB] dark:border-blue-400 text-[#2563EB] dark:text-blue-300 bg-white dark:bg-[#172136] hover:bg-blue-50 dark:hover:bg-blue-950/50 font-semibold text-sm px-5 py-2.5 transition-colors cursor-pointer"
          >
            {showSensitive ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            <span>
              {showSensitive ? 'Sembunyikan data sensitif' : 'Tampilkan data sensitif'}
            </span>
          </button>
        </div>

        {/* Profil & Sertifikat */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <section className="lg:col-span-7 rounded-[24px] bg-white dark:bg-[#172136] border border-[#CBD5E1] dark:border-slate-700 overflow-hidden shadow-sm">
            <div className="bg-[#2563EB] dark:bg-[#1D4ED8] px-6 py-4 text-white flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <Users className="w-5 h-5 shrink-0" />
                <h1 className="text-base sm:text-lg font-bold tracking-tight">
                  Profil Asesor
                </h1>
              </div>
              <StatusBadge status={selectedAsesor.status} />
            </div>

            <div className="p-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <p className="text-xs font-medium text-[#64748B] dark:text-slate-400">
                  Nama lengkap
                </p>
                <p className="text-lg font-bold text-[#0F172A] dark:text-white mt-0.5">
                  {formatFullName(selectedAsesor)}
                </p>
              </div>

              <div>
                <p className="text-xs font-medium text-[#64748B] dark:text-slate-400">NIK KTP</p>
                <p className="text-sm font-semibold text-[#0F172A] dark:text-slate-200 mt-0.5 font-mono tabular-nums">
                  {showSensitive ? selectedAsesor.nik : maskNik(selectedAsesor.nik)}
                </p>
              </div>

              <div>
                <p className="text-xs font-medium text-[#64748B] dark:text-slate-400">NPWP</p>
                <p className="text-sm font-semibold text-[#0F172A] dark:text-slate-200 mt-0.5 font-mono tabular-nums">
                  {showSensitive
                    ? selectedAsesor.npwp || 'Tidak diisi'
                    : maskNpwp(selectedAsesor.npwp)}
                </p>
              </div>

              <div>
                <p className="text-xs font-medium text-[#64748B] dark:text-slate-400">
                  Tempat, tanggal lahir
                </p>
                <p className="text-sm font-semibold text-[#0F172A] dark:text-slate-200 mt-0.5">
                  {selectedAsesor.tempatLahir}, {formatDateId(selectedAsesor.tanggalLahir)}
                </p>
              </div>

              <div>
                <p className="text-xs font-medium text-[#64748B] dark:text-slate-400">
                  Jenis kelamin
                </p>
                <p className="text-sm font-semibold text-[#0F172A] dark:text-slate-200 mt-0.5">
                  {selectedAsesor.jenisKelamin}
                </p>
              </div>

              <div>
                <p className="text-xs font-medium text-[#64748B] dark:text-slate-400">Email</p>
                <p className="text-sm font-semibold text-[#0F172A] dark:text-slate-200 mt-0.5 break-all">
                  {selectedAsesor.email}
                </p>
              </div>

              <div>
                <p className="text-xs font-medium text-[#64748B] dark:text-slate-400">
                  No telepon/WhatsApp
                </p>
                <p className="text-sm font-semibold text-[#0F172A] dark:text-slate-200 mt-0.5 tabular-nums">
                  {selectedAsesor.noTelepon}
                </p>
              </div>

              <div className="sm:col-span-2">
                <p className="text-xs font-medium text-[#64748B] dark:text-slate-400">
                  Alamat domisili
                </p>
                <p className="text-sm font-semibold text-[#0F172A] dark:text-slate-200 mt-0.5">
                  {selectedAsesor.alamatDomisili}
                </p>
                <p className="text-xs text-[#64748B] dark:text-slate-400 mt-0.5">
                  {selectedAsesor.kotaDomisili}, {selectedAsesor.provinsiDomisili}
                </p>
              </div>
            </div>
          </section>

          <div className="lg:col-span-5 space-y-6">
            {/* Sertifikat */}
            <section className="rounded-[24px] bg-white dark:bg-[#172136] border border-[#CBD5E1] dark:border-slate-700 overflow-hidden shadow-sm">
              <div className="bg-[#2563EB] dark:bg-[#1D4ED8] px-6 py-4 text-white flex items-center gap-3">
                <ShieldCheck className="w-5 h-5 shrink-0" />
                <h2 className="text-base font-bold tracking-tight">Sertifikat Asesor</h2>
              </div>
              <div className="p-6 space-y-3">
                <div>
                  <p className="text-xs font-medium text-[#64748B] dark:text-slate-400">
                    Nomor sertifikat
                  </p>
                  <p className="text-sm font-bold text-[#0F172A] dark:text-white mt-0.5 tabular-nums">
                    {selectedAsesor.noSertifikat}
                  </p>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <p className="text-xs font-medium text-[#64748B] dark:text-slate-400">
                      Tanggal terbit
                    </p>
                    <p className="text-sm font-semibold text-[#0F172A] dark:text-slate-200 mt-0.5 tabular-nums">
                      {formatDateId(selectedAsesor.tanggalTerbitSertifikat)}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs font-medium text-[#64748B] dark:text-slate-400">
                      Berlaku sampai
                    </p>
                    <p className="text-sm font-semibold text-[#0F172A] dark:text-slate-200 mt-0.5 tabular-nums">
                      {formatDateId(selectedAsesor.tanggalBerlakuSertifikat)}
                    </p>
                  </div>
                </div>
                <div className="pt-1">
                  <CertificateBadge active={certActive} />
                </div>
              </div>
            </section>

            {/* Rekening */}
            <section className="rounded-[24px] bg-white dark:bg-[#172136] border border-[#CBD5E1] dark:border-slate-700 overflow-hidden shadow-sm">
              <div className="bg-[#2563EB] dark:bg-[#1D4ED8] px-6 py-4 text-white flex items-center gap-3">
                <Landmark className="w-5 h-5 shrink-0" />
                <h2 className="text-base font-bold tracking-tight">Data Rekening</h2>
              </div>
              <div className="p-6 space-y-3">
                <div>
                  <p className="text-xs font-medium text-[#64748B] dark:text-slate-400">
                    Nama bank
                  </p>
                  <p className="text-sm font-semibold text-[#0F172A] dark:text-slate-200 mt-0.5">
                    {selectedAsesor.rekening?.namaBank || 'Belum diisi'}
                  </p>
                </div>
                <div>
                  <p className="text-xs font-medium text-[#64748B] dark:text-slate-400">
                    Nomor rekening
                  </p>
                  <p className="text-sm font-semibold text-[#0F172A] dark:text-slate-200 mt-0.5 font-mono tabular-nums">
                    {selectedAsesor.rekening?.nomorRekening
                      ? showSensitive
                        ? selectedAsesor.rekening.nomorRekening
                        : maskAccountNumber(selectedAsesor.rekening.nomorRekening)
                      : 'Belum diisi'}
                  </p>
                </div>
                <div>
                  <p className="text-xs font-medium text-[#64748B] dark:text-slate-400">
                    Nama pemilik rekening
                  </p>
                  <p className="text-sm font-semibold text-[#0F172A] dark:text-slate-200 mt-0.5">
                    {selectedAsesor.rekening?.namaPemilik || 'Belum diisi'}
                  </p>
                </div>
              </div>
            </section>
          </div>
        </div>

        {/* Daftar Dokumen */}
        <section className="rounded-[24px] bg-white dark:bg-[#172136] border border-[#CBD5E1] dark:border-slate-700 overflow-hidden shadow-sm">
          <div className="bg-[#2563EB] dark:bg-[#1D4ED8] px-6 py-4 text-white flex items-center gap-3">
            <FileText className="w-5 h-5 shrink-0" />
            <h2 className="text-base sm:text-lg font-bold tracking-tight">
              Daftar Dokumen Unggahan
            </h2>
          </div>

          <div className="divide-y divide-[#CBD5E1]/70 dark:divide-slate-700">
            {DOCUMENT_REQUIREMENTS.map((req) => {
              const isMulti = Boolean(req.multiple);
              const singleFile = !isMulti ? docs[req.key as SingleDocKey] : null;
              const multiFiles = isMulti ? docs.contohKerja || [] : [];

              return (
                <div
                  key={req.key}
                  className="px-6 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
                >
                  <div>
                    <p className="text-sm font-bold text-[#0F172A] dark:text-white">
                      {req.label}{' '}
                      <span className="text-xs font-medium text-[#64748B] dark:text-slate-400">
                        ({req.required ? 'Wajib' : 'Opsional'})
                      </span>
                    </p>
                  </div>

                  {!isMulti ? (
                    singleFile ? (
                      <div className="flex items-center gap-3 flex-wrap">
                        <span className="inline-flex items-center gap-1.5 rounded-[50px] border border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 px-3 py-1 text-xs font-semibold text-emerald-800 dark:text-emerald-300">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>
                            {singleFile.name} ({formatFileSize(singleFile.size)})
                          </span>
                        </span>
                        {singleFile.url && (
                          <button
                            type="button"
                            onClick={() => handlePreviewFile(singleFile)}
                            className="inline-flex items-center gap-1 rounded-[50px] border border-[#CBD5E1] dark:border-slate-600 px-3 py-1 text-xs font-semibold text-[#2563EB] dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-slate-800 cursor-pointer"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                            <span>Lihat</span>
                          </button>
                        )}
                      </div>
                    ) : (
                      <span className="inline-flex items-center rounded-[50px] border border-slate-300 dark:border-slate-600 bg-slate-100 dark:bg-slate-800 px-3 py-1 text-xs font-semibold text-[#64748B] dark:text-slate-300">
                        Belum diunggah
                      </span>
                    )
                  ) : multiFiles.length > 0 ? (
                    <div className="flex flex-wrap gap-2">
                      {multiFiles.map((f) => (
                        <div
                          key={f.id || f.name}
                          className="inline-flex items-center gap-2 rounded-[50px] border border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 px-3 py-1 text-xs font-semibold text-emerald-800 dark:text-emerald-300"
                        >
                          <span>
                            {f.name} ({formatFileSize(f.size)})
                          </span>
                          {f.url && (
                            <button
                              type="button"
                              onClick={() => handlePreviewFile(f)}
                              className="underline cursor-pointer"
                            >
                              Lihat
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <span className="text-xs text-[#64748B] dark:text-slate-400">
                      Tidak ada lampiran
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* Form Verifikasi Admin */}
        <section className="rounded-[24px] bg-white dark:bg-[#172136] border border-[#CBD5E1] dark:border-slate-700 overflow-hidden shadow-sm">
          <div className="bg-[#2563EB] dark:bg-[#1D4ED8] px-6 py-4 text-white flex items-center gap-3">
            <ShieldCheck className="w-5 h-5 shrink-0" />
            <h2 className="text-base sm:text-lg font-bold tracking-tight">
              Keputusan Verifikasi & Catatan Internal
            </h2>
          </div>

          <form onSubmit={handleSaveChanges} className="p-6 space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div>
                <label
                  htmlFor="admin-status-select"
                  className="block text-sm font-semibold text-[#0F172A] dark:text-slate-200 mb-1.5"
                >
                  Status asesor
                </label>
                <select
                  id="admin-status-select"
                  value={editStatus}
                  onChange={(e) => setEditStatus(e.target.value as AsesorStatus)}
                  className="w-full rounded-[50px] border border-[#CBD5E1] dark:border-slate-700 bg-white dark:bg-[#0F172A] px-4 py-2.5 text-sm text-[#0F172A] dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#2563EB]/30 focus:border-[#2563EB]"
                >
                  {ALL_STATUSES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>

              <div className="md:col-span-2">
                <label
                  htmlFor="admin-internal-notes"
                  className="block text-sm font-semibold text-[#0F172A] dark:text-slate-200 mb-1.5"
                >
                  Catatan internal tim verifikasi
                </label>
                <textarea
                  id="admin-internal-notes"
                  rows={3}
                  maxLength={2000}
                  value={editNotes}
                  onChange={(e) => setEditNotes(e.target.value)}
                  placeholder="Tuliskan catatan pemeriksaan berkas, jadwal wawancara, atau alasan penolakan..."
                  className="w-full rounded-[18px] border border-[#CBD5E1] dark:border-slate-700 bg-white dark:bg-[#0F172A] px-4 py-3 text-sm text-[#0F172A] dark:text-slate-100 placeholder:text-[#64748B]/70 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-[#2563EB]/30 focus:border-[#2563EB]"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#CBD5E1]/70 dark:border-slate-700">
              <button
                type="button"
                onClick={() => setSelectedId(null)}
                className="inline-flex items-center gap-2 rounded-[50px] border border-[#CBD5E1] dark:border-slate-600 bg-white dark:bg-transparent hover:bg-slate-50 dark:hover:bg-slate-800 text-[#0F172A] dark:text-slate-200 font-semibold text-sm px-6 py-2.5 transition-colors cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Kembali ke daftar</span>
              </button>

              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 rounded-[50px] bg-[#2563EB] hover:bg-blue-700 disabled:opacity-60 text-white font-semibold text-sm px-7 py-2.5 transition-colors shadow-sm cursor-pointer"
              >
                <Save className="w-4 h-4" />
                <span>{saving ? 'Menyimpan...' : 'Simpan perubahan'}</span>
              </button>
            </div>
          </form>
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

  // List View
  const statCards = [
    {
      label: 'Total asesor',
      value: stats.total,
      icon: Users,
      accent: 'text-[#2563EB] dark:text-blue-400',
    },
    {
      label: 'Menunggu verifikasi',
      value: stats.menunggu,
      icon: Clock,
      accent: 'text-amber-600 dark:text-amber-400',
    },
    {
      label: 'Wawancara',
      value: stats.wawancara,
      icon: CalendarClock,
      accent: 'text-[#2563EB] dark:text-blue-400',
    },
    {
      label: 'Disetujui',
      value: stats.disetujui,
      icon: CheckCircle2,
      accent: 'text-emerald-600 dark:text-emerald-400',
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#0F172A] dark:text-white">
          Dasbor Admin
        </h1>
        <p className="text-sm text-[#64748B] dark:text-slate-400 mt-1">
          Pantau pendaftaran, periksa kelengkapan berkas, dan kelola status asesor eksternal.
        </p>
      </div>

      {/* 4 Stat Cards */}
      <section aria-label="Ringkasan statistik asesor" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {statCards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="rounded-[24px] bg-white dark:bg-[#172136] border border-[#CBD5E1] dark:border-slate-700 p-6 shadow-sm flex items-center justify-between gap-4"
            >
              <div>
                <p className="text-xs sm:text-sm font-medium text-[#64748B] dark:text-slate-400">
                  {card.label}
                </p>
                <p className="text-3xl font-extrabold tracking-tight text-[#0F172A] dark:text-white mt-1 tabular-nums">
                  {card.value}
                </p>
              </div>
              <div className="w-12 h-12 rounded-[50px] bg-[#F7F8FC] dark:bg-[#0F172A] border border-[#CBD5E1]/70 dark:border-slate-700 flex items-center justify-center shrink-0">
                <Icon className={`w-5 h-5 ${card.accent}`} />
              </div>
            </div>
          );
        })}
      </section>

      {/* Asesor Table Card */}
      <section className="rounded-[24px] bg-white dark:bg-[#172136] border border-[#CBD5E1] dark:border-slate-700 overflow-hidden shadow-sm">
        <div className="bg-[#2563EB] dark:bg-[#1D4ED8] px-6 py-4 text-white flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Users className="w-5 h-5 shrink-0" />
            <h2 className="text-base sm:text-lg font-bold tracking-tight">
              Daftar Asesor Eksternal
            </h2>
          </div>
          <span className="text-xs font-semibold text-blue-100 tabular-nums">
            {filteredAsesors.length} data ditampilkan
          </span>
        </div>

        {/* Filter & Search Bar */}
        <div className="p-6 border-b border-[#CBD5E1]/70 dark:border-slate-700 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-[#64748B] dark:text-slate-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari nama atau email asesor..."
              className="w-full rounded-[50px] border border-[#CBD5E1] dark:border-slate-700 bg-white dark:bg-[#0F172A] pl-10 pr-4 py-2.5 text-sm text-[#0F172A] dark:text-slate-100 placeholder:text-[#64748B]/70 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-[#2563EB]/30 focus:border-[#2563EB]"
            />
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <label
              htmlFor="admin-filter-status"
              className="text-xs font-semibold text-[#64748B] dark:text-slate-400 whitespace-nowrap"
            >
              Filter status:
            </label>
            <select
              id="admin-filter-status"
              value={statusFilter}
              onChange={(e) =>
                setStatusFilter(e.target.value as AsesorStatus | 'Semua')
              }
              className="rounded-[50px] border border-[#CBD5E1] dark:border-slate-700 bg-white dark:bg-[#0F172A] px-4 py-2 text-sm font-medium text-[#0F172A] dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#2563EB]/30 focus:border-[#2563EB]"
            >
              <option value="Semua">Semua status</option>
              {ALL_STATUSES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          {filteredAsesors.length === 0 ? (
            <div className="p-10 text-center space-y-2">
              <p className="text-base font-semibold text-[#0F172A] dark:text-white">
                Tidak ada asesor yang cocok
              </p>
              <p className="text-sm text-[#64748B] dark:text-slate-400">
                Ubah kata kunci pencarian atau pilih filter status lain.
              </p>
            </div>
          ) : (
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#CBD5E1]/70 dark:border-slate-700 bg-[#F7F8FC] dark:bg-[#0F172A]/60 text-xs font-bold text-[#64748B] dark:text-slate-400">
                  <th className="py-3.5 px-6">Nama</th>
                  <th className="py-3.5 px-6">Domisili</th>
                  <th className="py-3.5 px-6">Sertifikat</th>
                  <th className="py-3.5 px-6">Status</th>
                  <th className="py-3.5 px-6 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#CBD5E1]/60 dark:divide-slate-700 text-sm">
                {filteredAsesors.map((item) => {
                  const certActive = isCertificateActive(item.tanggalBerlakuSertifikat);
                  return (
                    <tr
                      key={item.uid}
                      className="hover:bg-[#F7F8FC]/80 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      <td className="py-4 px-6">
                        <div className="font-bold text-[#0F172A] dark:text-white">
                          {formatFullName(item)}
                        </div>
                        <div className="text-xs text-[#64748B] dark:text-slate-400 mt-0.5">
                          {item.email}
                        </div>
                      </td>
                      <td className="py-4 px-6 text-[#0F172A] dark:text-slate-200">
                        <div>{item.kotaDomisili}</div>
                        <div className="text-xs text-[#64748B] dark:text-slate-400">
                          {item.provinsiDomisili}
                        </div>
                      </td>
                      <td className="py-4 px-6">
                        <div className="flex flex-col items-start gap-1">
                          <CertificateBadge active={certActive} />
                          <span className="text-xs text-[#64748B] dark:text-slate-400 tabular-nums">
                            {item.noSertifikat}
                          </span>
                        </div>
                      </td>
                      <td className="py-4 px-6">
                        <StatusBadge status={item.status} />
                      </td>
                      <td className="py-4 px-6 text-right">
                        <button
                          type="button"
                          onClick={() => openDetail(item)}
                          className="inline-flex items-center justify-center rounded-[50px] bg-[#2563EB] hover:bg-blue-700 text-white text-xs font-semibold px-4 py-2 transition-colors cursor-pointer whitespace-nowrap"
                        >
                          Detail
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </section>
    </div>
  );
}
