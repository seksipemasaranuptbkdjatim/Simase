import { ArrowRight, CheckCircle2, FileUp, LogIn, UserPlus } from 'lucide-react';
import { AppPage } from '../types/portal';

interface BerandaPageProps {
  onNavigate: (page: AppPage) => void;
}

export function BerandaPage({ onNavigate }: BerandaPageProps) {
  const steps = [
    {
      number: '1. Buat akun',
      description: 'Isi data diri, nomor sertifikat, dan data login.',
      icon: UserPlus,
    },
    {
      number: '2. Lengkapi dokumen',
      description: 'Masuk, lalu unggah KTP, CV, sertifikat, dan data rekening.',
      icon: FileUp,
    },
    {
      number: '3. Verifikasi',
      description: 'Tim memeriksa berkas dan menghubungi untuk tahap berikutnya.',
      icon: CheckCircle2,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Hero Section */}
      <section className="rounded-[24px] bg-[#2563EB] dark:bg-[#1D4ED8] text-white p-6 sm:p-10 lg:p-12 shadow-sm">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-center">
          {/* Left Column */}
          <div className="lg:col-span-7 space-y-5">
            <h1 className="text-3xl sm:text-4xl lg:text-[44px] font-extrabold tracking-tight leading-[1.15] text-white [text-wrap:balance]">
              Bergabung sebagai asesor eksternal
            </h1>
            <p className="text-base sm:text-lg text-blue-50/95 leading-relaxed max-w-xl">
              Daftarkan profil kompetensi Anda, lengkapi dokumen pendukung secara daring, dan jadilah bagian dari mitra asesor profesional lembaga kami.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => onNavigate('registrasi')}
                className="inline-flex items-center gap-2 rounded-[50px] bg-white text-[#2563EB] hover:bg-blue-50 font-semibold text-sm sm:text-base px-6 py-3 transition-colors shadow-sm cursor-pointer whitespace-nowrap"
              >
                <span>Daftar sebagai asesor</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('masuk')}
                className="inline-flex items-center gap-2 rounded-[50px] border-2 border-white text-white hover:bg-white/15 font-semibold text-sm sm:text-base px-6 py-3 transition-colors cursor-pointer whitespace-nowrap"
              >
                <LogIn className="w-4 h-4" />
                <span>Masuk</span>
              </button>
            </div>
          </div>

          {/* Right Column: 4:3 Photo Box */}
          <div className="lg:col-span-5">
            <div className="aspect-[4/3] w-full rounded-[18px] overflow-hidden bg-[#2563EB] dark:bg-[#1D4ED8] flex items-end justify-center">
              <img
                src="/assets/aistudio/ARY_3_baae3b3f.png"
                alt="Asesor eksternal membawa laptop"
                referrerPolicy="no-referrer"
                className="w-full h-full object-contain object-bottom scale-150 origin-bottom"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Three Step Cards */}
      <section aria-label="Tahapan pendaftaran asesor" className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {steps.map((step) => {
          const Icon = step.icon;
          return (
            <div
              key={step.number}
              className="rounded-[24px] bg-white dark:bg-[#172136] border border-[#CBD5E1] dark:border-slate-700 overflow-hidden shadow-sm flex flex-col"
            >
              <div className="bg-[#2563EB] dark:bg-[#1D4ED8] px-6 py-4 text-white flex items-center gap-3">
                <Icon className="w-5 h-5 shrink-0" />
                <h2 className="text-base font-bold tracking-tight">{step.number}</h2>
              </div>
              <div className="p-6 flex-1">
                <p className="text-sm sm:text-base text-[#64748B] dark:text-slate-300 leading-relaxed">
                  {step.description}
                </p>
              </div>
            </div>
          );
        })}
      </section>
    </div>
  );
}
