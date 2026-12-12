import { PhysicsLesson } from '../types/physics';

export const PHYSICS_LESSONS: PhysicsLesson[] = [
  {
    id: 'gravity',
    title: 'Gravitatsiya',
    category: 'Tortishish',
    formula: 'F = G · (m₁ · m₂) / r²',
    summary:
      'Gravitatsiya — massaga ega bo‘lgan barcha jismlarning bir-birini o‘zaro tortish xususiyati. Yer yuzasida erkin tushish tezlanishi taxminan 9.81 m/s² ga teng.',
    symbols: [
      { symbol: 'F', meaning: 'Tortishish kuchi (N)' },
      { symbol: 'G', meaning: 'Gravitatsiya doimiysi' },
      { symbol: 'm₁, m₂', meaning: 'Jismlarning massalari (kg)' },
      { symbol: 'r', meaning: 'Markazlar orasidagi masofa (m)' },
    ],
    example:
      'Agar balandlikdan bir vaqtda temir shar va yengil to‘pni vakuumda tashlasangiz, ular yerga bir xil vaqtda yetib keladi.',
    targetMode: 'gravity',
  },
  {
    id: 'velocity',
    title: 'Tezlik',
    category: 'Kinematika',
    formula: 'v = Δs / Δt',
    summary:
      'Tezlik — jismning vaqt birligi ichida bosib o‘tgan ko‘chishi va harakat yo‘nalishini ko‘rsatuvchi vektor kattalik.',
    symbols: [
      { symbol: 'v', meaning: 'Tezlik (m/s)' },
      { symbol: 'Δs', meaning: 'Ko‘chish (m)' },
      { symbol: 'Δt', meaning: 'Vaqt oralig‘i (s)' },
    ],
    example:
      '45° burchak ostida otilgan jism gorizontal yo‘nalishda o‘zgarmas tezlik bilan, vertikal yo‘nalishda esa o‘zgaruvchan tezlik bilan harakatlanadi.',
    targetMode: 'projectile',
  },
  {
    id: 'acceleration',
    title: 'Tezlanish',
    category: 'Kinematika',
    formula: 'a = (v - v₀) / t',
    summary:
      'Tezlanish — jism tezligining vaqt birligi ichida qanchalik tez o‘zgarishini bildiradi. Tezlik ortganda musbat, sekinlashganda manfiy bo‘ladi.',
    symbols: [
      { symbol: 'a', meaning: 'Tezlanish (m/s²)' },
      { symbol: 'v', meaning: 'Oxirgi tezlik (m/s)' },
      { symbol: 'v₀', meaning: 'Boshlang‘ich tezlik (m/s)' },
      { symbol: 't', meaning: 'Vaqt (s)' },
    ],
    example:
      'Erkin tushayotgan jismning tezligi har soniyada Yerda 9.81 m/s ga, Yupiterda esa 24.79 m/s ga ortib boradi.',
    targetMode: 'gravity',
  },
  {
    id: 'mass',
    title: 'Massa',
    category: 'Dinamika',
    formula: 'm = ρ · V',
    summary:
      'Massa — jismdagi modda miqdori va uning inertlik o‘lchovi. Massasi katta jismni joyidan qo‘zg‘atish yoki to‘xtatish qiyinroq bo‘ladi.',
    symbols: [
      { symbol: 'm', meaning: 'Massa (kg)' },
      { symbol: 'ρ', meaning: 'Modda zichligi (kg/m³)' },
      { symbol: 'V', meaning: 'Jism hajmi (m³)' },
    ],
    example:
      'Og‘ir po‘lat shar yengil sharga urilganda, og‘ir shar o‘z harakat yo‘nalishini deyarli saqlab qoladi, yengil shar esa keskin tezlanadi.',
    targetMode: 'collisions',
  },
  {
    id: 'force',
    title: 'Kuch',
    category: 'Dinamika',
    formula: 'F = m · a',
    summary:
      'Nyutonning ikkinchi qonuniga ko‘ra, jismga ta’sir etuvchi kuch uning massasi va tezlanishi ko‘paytmasiga teng.',
    symbols: [
      { symbol: 'F', meaning: 'Natijaviy kuch (N)' },
      { symbol: 'm', meaning: 'Jism massasi (kg)' },
      { symbol: 'a', meaning: 'Olingan tezlanish (m/s²)' },
    ],
    example:
      'Jismga ta’sir qiluvchi kuch qancha katta bo‘lsa, uning tezlanishi shuncha katta bo‘ladi. Massa ortishi esa bir xil kuch ta’sirida tezlanishni kamaytiradi.',
    targetMode: 'sandbox',
    presetId: 'rocket-motion',
  },
  {
    id: 'work',
    title: 'Ish',
    category: 'Energiya',
    formula: 'A = F · s · cos(α)',
    summary:
      'Mexanik ish — jismga qo‘yilgan kuch ta’sirida jismning ma’lum masofaga ko‘chishi natijasida bajariladigan fizik jarayon.',
    symbols: [
      { symbol: 'A', meaning: 'Mexanik ish (J)' },
      { symbol: 'F', meaning: 'Ta’sir etuvchi kuch (N)' },
      { symbol: 's', meaning: 'Ko‘chish masofasi (m)' },
      { symbol: 'α', meaning: 'Kuch va ko‘chish orasidagi burchak' },
    ],
    example:
      'Qiya tekislik bo‘ylab yukni ko‘tarishda kamroq kuch sarflanadi, lekin yo‘l uzunligi ortgani uchun bajarilgan ish o‘zgarmaydi.',
    targetMode: 'sandbox',
    presetId: 'inclined-plane',
  },
  {
    id: 'energy',
    title: 'Energiya',
    category: 'Saqlanish qonunlari',
    formula: 'E = Eₖ + Eₚ = ½mv² + mgh',
    summary:
      'Energiya — ish bajarish qobiliyati. Kinetik energiya harakat bilan, potensial energiya esa balandlik yoki deformatsiya bilan bog‘liq.',
    symbols: [
      { symbol: 'Eₖ', meaning: 'Kinetik energiya (J)' },
      { symbol: 'Eₚ', meaning: 'Potensial energiya (J)' },
      { symbol: 'v', meaning: 'Tezlik (m/s)' },
      { symbol: 'h', meaning: 'Balandlik (m)' },
    ],
    example:
      'Tepalikdan sirpanib tushayotgan shar eng past nuqtada maksimal tezlikka (kinetik energiyaga) erishadi.',
    targetMode: 'sandbox',
    presetId: 'energy-exchange',
  },
  {
    id: 'momentum',
    title: 'Impuls',
    category: 'Saqlanish qonunlari',
    formula: 'p = m · v',
    summary:
      'Impuls (harakat miqdori) — jism massasi va tezligining ko‘paytmasi. Tashqi kuchlar bo‘lmaganda tizimning umumiy impulsi o‘zgarmaydi.',
    symbols: [
      { symbol: 'p', meaning: 'Impuls (kg·m/s)' },
      { symbol: 'm', meaning: 'Massa (kg)' },
      { symbol: 'v', meaning: 'Tezlik vektori (m/s)' },
    ],
    example:
      'Bir shar tinch turgan ikkinchi xuddi shunday sharga urilganda, birinchi shar to‘xtaydi va barcha impulsini ikkinchisiga uzatadi.',
    targetMode: 'collisions',
  },
  {
    id: 'friction',
    title: 'Ishqalanish',
    category: 'Dinamika',
    formula: 'Fᵢ = μ · N',
    summary:
      'Ishqalanish — bir-biriga tegib turgan sirtlar orasida harakatga qarshilik ko‘rsatuvchi kuch. Sirt g‘adir-budurligiga bog‘liq.',
    symbols: [
      { symbol: 'Fᵢ', meaning: 'Ishqalanish kuchi (N)' },
      { symbol: 'μ', meaning: 'Ishqalanish koeffitsienti' },
      { symbol: 'N', meaning: 'Tayanch reaksiya kuchi (N)' },
    ],
    example:
      'Qiya tekislikda ishqalanish koeffitsientini oshirsangiz, kvadrat to‘xtab qoladi; kamaytirsangiz esa tez sirpanib tushadi.',
    targetMode: 'sandbox',
    presetId: 'inclined-plane',
  },
  {
    id: 'elasticity',
    title: 'Elastiklik',
    category: 'Deformatsiya',
    formula: 'F = -k · x',
    summary:
      'Elastiklik — deformatsiyalangan jismning tashqi ta’sir to‘xtagandan keyin dastlabki shaklini tiklash xususiyati (Guk qonuni).',
    symbols: [
      { symbol: 'F', meaning: 'Elastiklik kuchi (N)' },
      { symbol: 'k', meaning: 'Bikirlik koeffitsienti (N/m)' },
      { symbol: 'x', meaning: 'Cho‘zilish yoki siqilish (m)' },
    ],
    example:
      'Prujinani ikki baravar ko‘proq cho‘zsangiz, uning qaytaruvchi kuchi ham ikki baravar ortadi.',
    targetMode: 'spring',
  },
  {
    id: 'oscillation',
    title: 'Tebranish',
    category: 'Tebranishlar',
    formula: 'T = 2π · √(L / g)',
    summary:
      'Tebranish — jismning muvozanat holati atrofida vaqt o‘tishi bilan davriy ravishda takrorlanuvchi harakati.',
    symbols: [
      { symbol: 'T', meaning: 'Tebranish davri (s)' },
      { symbol: 'L', meaning: 'Mayatnik ipining uzunligi (m)' },
      { symbol: 'g', meaning: 'Erkin tushish tezlanishi (m/s²)' },
    ],
    example:
      'Mayatnik ipini 4 marta uzaytirsangiz, uning bir marta to‘liq borib-kelish vaqti (davri) 2 marta ortadi.',
    targetMode: 'pendulum',
  },
  {
    id: 'laws-of-motion',
    title: 'Harakat qonunlari',
    category: 'Klassik mexanika',
    formula: 'F₁₂ = -F₂₁',
    summary:
      'Nyutonning uchta qonuni jismlarning tinch holati, tezlashishi va o‘zaro ta’sir mexanikasini to‘liq tushuntirib beradi.',
    symbols: [
      { symbol: 'I qonun', meaning: 'Inertsiya — kuch bo‘lmasa tezlik saqlanadi' },
      { symbol: 'II qonun', meaning: 'F = ma — kuch tezlanishni belgilaydi' },
      { symbol: 'III qonun', meaning: 'Har bir ta’sirga teng va qarama-qarshi aks ta’sir bor' },
    ],
    example:
      'Sharlar maydonida bir shar devorga urilganda devor ham sharga teng kuch bilan teskari yo‘nalishda ta’sir qiladi.',
    targetMode: 'balls',
  },
];
