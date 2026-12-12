import { ArrowRight } from 'lucide-react';
import { useLabStore } from '../store/useLabStore';

export function AboutView() {
  const { setSection, setSimMode } = useLabStore();

  return (
    <main className="max-w-4xl mx-auto px-4 sm:px-6 py-12 space-y-10">
      <div className="space-y-3">
        <div className="text-xs font-mono font-semibold text-[#38BDF8]">
          Metodologiya va birliklar tizimi
        </div>
        <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white">
          Fizika Laboratoriyasi haqida
        </h1>
        <p className="text-base text-slate-600 dark:text-slate-300 leading-relaxed">
          Fizika Laboratoriyasi — o‘quvchilar, talabalar, o‘qituvchilar va qiziquvchilar uchun
          brauzerda to‘g‘ridan-to‘g‘ri ishlaydigan bepul interaktiv virtual fizika maydoni. Barcha
          hisob-kitoblar serverga murojaat qilmasdan sizning qurilmangizda real vaqtda bajariladi.
        </p>
      </div>

      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#10182B] p-6 space-y-4">
        <h2 className="text-xl font-bold text-slate-900 dark:text-white">
          O‘lchov birliklari tizimi (SI)
        </h2>
        <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
          Simulyatsiyada barcha fizik kattaliklar Xalqaro birliklar tizimi (SI) asosida hisoblanadi:
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#151F35]">
            <div className="font-mono font-bold text-[#38BDF8]">1 metr (m) = 50 piksel</div>
            <div className="text-slate-600 dark:text-slate-300 mt-1">
              Maydon kataklarining har bir chizig‘i 1 metr masofani ifodalaydi.
            </div>
          </div>
          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#151F35]">
            <div className="font-mono font-bold text-[#34D399]">Tezlik: m/s · Tezlanish: m/s²</div>
            <div className="text-slate-600 dark:text-slate-300 mt-1">
              Yer sirtidagi standart erkin tushish tezlanishi g = 9.81 m/s² qilib olingan.
            </div>
          </div>
          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#151F35]">
            <div className="font-mono font-bold text-[#FB923C]">Energiya: Joul (J)</div>
            <div className="text-slate-600 dark:text-slate-300 mt-1">
              Kinetik (½mv²) va potensial (mgh) energiya simulyatsiya vaqtida uzluksiz hisoblanadi.
            </div>
          </div>
          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#151F35]">
            <div className="font-mono font-bold text-[#A78BFA]">Impuls: kg·m/s · Kuch: Nyuton (N)</div>
            <div className="text-slate-600 dark:text-slate-300 mt-1">
              Simulyatsiya vaqti tezlik ko‘paytirgichiga (0.25x–4x) bog‘liq bo‘lib, real vaqtdan farq qiladi.
            </div>
          </div>
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#10182B] p-6 space-y-3">
        <h2 className="text-xl font-bold text-slate-900 dark:text-white">
          Fizik modellar aniqligi va soddalashtirishlar
        </h2>
        <ul className="space-y-2 text-sm text-slate-600 dark:text-slate-300 list-disc pl-5">
          <li>
            <strong>Qattiq jismlar mexanikasi:</strong> Matter.js dvigateli asosida ko‘p bosqichli
            sub-stepping orqali barqaror to‘qnashuvlar va ishqalanish hisoblanadi.
          </li>
          <li>
            <strong>Mayatnik va Prujina:</strong> 4-tartibli Runge–Kutta (RK4) usuli yordamida
            yuqori aniqlikda yechiladi.
          </li>
          <li>
            <strong>Soddalashtirilgan modellar:</strong> Magnit tortish/itarish, shamol zonasi va
            zarrachalar maydoni o‘quv ko‘rgazmaliligi uchun soddalashtirilgan kuch modellari sifatida
            ishlaydi va interfeysda alohida belgilangan.
          </li>
        </ul>
      </section>

      <div>
        <button
          onClick={() => {
            setSimMode('sandbox');
            setSection('simulations');
          }}
          className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#38BDF8] text-[#080D1B] font-bold text-sm hover:bg-[#38BDF8]/90"
        >
          Simulyatsiyaga o‘tish
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </main>
  );
}
