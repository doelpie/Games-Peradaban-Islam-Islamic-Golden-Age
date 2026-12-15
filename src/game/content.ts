import {
  BuildableBlueprint,
  BuildableType,
  BuildPlot,
  InteractiveChallenge,
  MissionStep,
  MoralBackgroundId,
  PrayerTimeId,
  ProfessionId,
  StoryEraId,
  VehicleState,
  WorldLandmark,
} from './types';

export const PRAYER_SEQUENCE: PrayerTimeId[] = [
  'Subuh',
  'Dzuhur',
  'Ashar',
  'Maghrib',
  'Isya',
];

export const MORAL_BACKGROUNDS: Record<
  MoralBackgroundId,
  {
    id: MoralBackgroundId;
    title: string;
    arabicTitle: string;
    summary: string;
    startingDinar: number;
    startingIlmu: number;
    startingAmanah: number;
    defaultProfession: ProfessionId;
  }
> = {
  thalibul_ilmi: {
    id: 'thalibul_ilmi',
    title: 'Penuntut Ilmu & Pengemban Dakwah',
    arabicTitle: "Thalibul 'Ilmi wa Hamalatud Da'wah",
    summary:
      'Tumbuh di lingkungan majelis ilmu, teguh memegang tsaqafah Islam, bersemangat membina umat dengan hujjah syar’i.',
    startingDinar: 140,
    startingIlmu: 45,
    startingAmanah: 90,
    defaultProfession: 'penuntut_ilmu',
  },
  tajir_amanah: {
    id: 'tajir_amanah',
    title: 'Saudagar Jujur & Dermawan Wakaf',
    arabicTitle: 'At-Tajir Ash-Shaduq Al-Amin',
    summary:
      'Terbiasa berniaga dengan akad syar’i tanpa riba maupun gharar, mengutamakan kejujuran timbangan dan kedermawanan infaq.',
    startingDinar: 240,
    startingIlmu: 25,
    startingAmanah: 85,
    defaultProfession: 'pedagang',
  },
  tabib_khadim: {
    id: 'tabib_khadim',
    title: 'Tenaga Kesehatan & Pelayan Umat',
    arabicTitle: 'Ath-Thabib wa Khadimul Ummah',
    summary:
      'Mengabdikan keahlian medis dan kepedulian sosial untuk menjaga jiwa masyarakat sesuai maqashid syariah (hifzhun nafs).',
    startingDinar: 175,
    startingIlmu: 35,
    startingAmanah: 88,
    defaultProfession: 'tenaga_kesehatan',
  },
};

export const STORY_ERAS: Record<
  StoryEraId,
  {
    id: StoryEraId;
    title: string;
    subtitle: string;
    description: string;
    systemRulesSummary: string[];
  }
> = {
  pra_daulah: {
    id: 'pra_daulah',
    title: 'Fase Perjuangan Dakwah & Thariqah',
    subtitle: 'Menuntut Ilmu, Pembinaan, & Memperjuangkan Syariat sebelum Tegaknya Daulah',
    description:
      'Rasakan perjuangan menuntut ilmu syar’i, mengikuti halaqah pembinaan (tatsqif), terjun berdakwah di tengah masyarakat (tafa’ul ma’al ummah) secara fikriyah tanpa kekerasan, meluruskan muamalah ribawi, serta membangun fasilitas wakaf mandiri menuju tegaknya kehidupan Islam.',
    systemRulesSummary: [
      'Thariqah Dakwah Nabawiyah: Pembinaan ilmu, dakwah pemikiran (fikriyah), tanpa kekerasan fisik.',
      'Kemandirian Umat: Membangun sekolah, klinik, rumah, dan masjid melalui harta halal & wakaf jamaah.',
      'Pemurnian Muamalah: Menolak akad riba, judi, dan kecurangan pasar meski di tengah sistem sekuler.',
    ],
  },
  daulah_khilafah: {
    id: 'daulah_khilafah',
    title: 'Fase Tegaknya Daulah Khilafah Islam',
    subtitle: 'Merasakan Naungan Sistem Islam Kaffah dengan Aturan Lengkap & Detail',
    description:
      'Hidup di dalam peradaban ketika syariat Islam diterapkan menyeluruh oleh Daulah: ekonomi berbasis Dinar Emas & Dirham Perak tanpa riba, pendidikan dan layanan rumah sakit dijamin Baitul Mal, pergaulan terjaga (Nidzham Ijtima’i), serta pengawasan pasar oleh Qadhi Hisbah.',
    systemRulesSummary: [
      'Nidzham Iqtishadi: Mata uang Dinar/Dirham, larangan riba & penimbunan (ihtikar), distribusi Baitul Mal.',
      'Ri’ayatus Syu’un: Pendidikan (Madrasah–Jami’ah) dan Kesehatan (Mustasyfa) gratis berkualitas tinggi.',
      'Nidzham Ijtima’i & Qadha Hisbah: Adab pergaulan pria-wanita terjaga, keadilan hukum untuk seluruh warga.',
    ],
  },
};

export const PROFESSIONS: Record<
  ProfessionId,
  {
    id: ProfessionId;
    title: string;
    workplaceName: string;
    landmarkKind: WorldLandmark['kind'];
    stipendDinar: number;
    ilmuGain: number;
    shariaGuideline: string;
  }
> = {
  pedagang: {
    id: 'pedagang',
    title: 'Saudagar Pasar Halal',
    workplaceName: 'Souq Al-Amanah',
    landmarkKind: 'souq_market',
    stipendDinar: 55,
    ilmuGain: 6,
    shariaGuideline:
      'Wajib menyempurnakan takaran/timbangan, jujur menjelaskan kondisi barang, serta haram melakukan riba, gharar, dan ihtikar.',
  },
  penuntut_ilmu: {
    id: 'penuntut_ilmu',
    title: 'Pelajar & Akademisi Jami’ah',
    workplaceName: 'Jami’ah Al-Hikmah',
    landmarkKind: 'jamiah_campus',
    stipendDinar: 30,
    ilmuGain: 20,
    shariaGuideline:
      'Menuntut ilmu fardhu ‘ain (tsaqafah Islam) dan fardhu kifayah (sains, teknik, kedokteran) dengan niat ikhlas karena Allah.',
  },
  tenaga_kesehatan: {
    id: 'tenaga_kesehatan',
    title: 'Tabib & Tenaga Kesehatan',
    workplaceName: 'Mustasyfa Asy-Syifa',
    landmarkKind: 'mustasyfa_hospital',
    stipendDinar: 48,
    ilmuGain: 12,
    shariaGuideline:
      'Menjaga kehormatan dan keselamatan jiwa pasien (hifzhun nafs), menjaga adab aurat dalam pengobatan, dan berobat dengan yang halal.',
  },
  arsitek_umat: {
    id: 'arsitek_umat',
    title: 'Arsitek & Pembangun Wakaf',
    workplaceName: 'Diwan Baitul Mal & Kavling Kota',
    landmarkKind: 'baitul_mal',
    stipendDinar: 45,
    ilmuGain: 10,
    shariaGuideline:
      'Merancang tata ruang Islami: menjaga privasi rumah (aurat hunian), tidak menimbulkan dharar bagi tetangga, dan memakmurkan fasilitas umat.',
  },
};

export const BUILDABLE_BLUEPRINTS: Record<BuildableType, BuildableBlueprint> = {
  rumah: {
    type: 'rumah',
    title: 'Rumah Islami (Baitus Sakinah)',
    arabicTerm: 'Al-Maskan Asy-Syar’i',
    costDinar: 90,
    ilmuRequired: 15,
    prosperityGain: 10,
    amanahGain: 4,
    shariaRuleSummary:
      'Memisahkan area tamu (majelis luar) dari ruang privat keluarga (hijab hunian), pagar tidak menghalangi hak jalan tetangga.',
    benefitSummary: '+10 Kemakmuran Kota · Hunian sakinah & pusat pembinaan keluarga.',
  },
  masjid: {
    type: 'masjid',
    title: 'Masjid & Pusat Halaqah',
    arabicTerm: 'Masjid Jami’ wal Halaqah',
    costDinar: 130,
    ilmuRequired: 25,
    prosperityGain: 16,
    amanahGain: 10,
    shariaRuleSummary:
      'Wakaf murni untuk ibadah berjamaah, pembinaan tsaqafah umat, syura warga, dengan pemisahan shaf ikhwan dan akhwat sesuai sunnah.',
    benefitSummary: '+16 Kemakmuran Kota · +10 Amanah · Memperkuat ruhiyah dan ukhuwah.',
  },
  sekolah: {
    type: 'sekolah',
    title: 'Sekolah & Kampus (Madrasah)',
    arabicTerm: 'Madrasah wa Darul ‘Ulum',
    costDinar: 145,
    ilmuRequired: 35,
    prosperityGain: 18,
    amanahGain: 7,
    shariaRuleSummary:
      'Kurikulum berasaskan Aqidah Islam yang memadukan ulum syar’iyyah dan penguasaan sains-teknologi untuk kemaslahatan umat.',
    benefitSummary: '+18 Kemakmuran Kota · Mencetak generasi ulama dan ilmuwan.',
  },
  rumah_sakit: {
    type: 'rumah_sakit',
    title: 'Rumah Sakit (Mustasyfa)',
    arabicTerm: 'Darusy Syifa / Bimaristan',
    costDinar: 165,
    ilmuRequired: 40,
    prosperityGain: 22,
    amanahGain: 8,
    shariaRuleSummary:
      'Pelayanan kesehatan tanpa diskriminasi kaya-miskin (ri’ayah shihhiyah), bangsal terpisah pria-wanita, obat & terapi 100% halal.',
    benefitSummary: '+22 Kemakmuran Kota · Menjamin kesehatan publik secara cuma-cuma.',
  },
};

export const WORLD_LANDMARKS: WorldLandmark[] = [
  {
    id: 'lm_masjid',
    kind: 'masjid_jami',
    name: 'Masjid Jami’ An-Nur',
    subtitle: 'Pusat Ibadah Berjamaah, Halaqah Ilmu & Syura Umat',
    x: 0,
    z: -28,
    radius: 15,
    colliderHalfW: 10.5,
    colliderHalfD: 8.5,
  },
  {
    id: 'lm_souq',
    kind: 'souq_market',
    name: 'Souq Al-Amanah',
    subtitle: 'Pasar Muamalah Halal Bebas Riba & Timbangan Jujur',
    x: -26,
    z: -12,
    radius: 12,
    colliderHalfW: 7.5,
    colliderHalfD: 5.5,
  },
  {
    id: 'lm_jamiah',
    kind: 'jamiah_campus',
    name: 'Jami’ah Al-Hikmah',
    subtitle: 'Sekolah Tinggi Tsaqafah Islam, Fiqih & Sains',
    x: 26,
    z: -12,
    radius: 12,
    colliderHalfW: 8,
    colliderHalfD: 6,
  },
  {
    id: 'lm_mustasyfa',
    kind: 'mustasyfa_hospital',
    name: 'Mustasyfa Asy-Syifa',
    subtitle: 'Rumah Sakit Umum & Pelayanan Medis Umat',
    x: 26,
    z: 24,
    radius: 12,
    colliderHalfW: 8,
    colliderHalfD: 6,
  },
  {
    id: 'lm_baitul_mal',
    kind: 'baitul_mal',
    name: 'Diwan Baitul Mal & Wakaf',
    subtitle: 'Pengelolaan Zakat, Wakaf, Hisbah & Tata Kota',
    x: -26,
    z: 24,
    radius: 11.5,
    colliderHalfW: 7,
    colliderHalfD: 5.5,
  },
];

export const INITIAL_BUILD_PLOTS: BuildPlot[] = [
  {
    id: 'plot_barat_1',
    label: 'Kavling Darussalam Barat',
    district: 'Sektor Selatan',
    x: -22,
    z: 42,
    rotationY: 0,
    builtType: null,
    builtAtTick: null,
  },
  {
    id: 'plot_timur_1',
    label: 'Kavling Roudhoh Timur',
    district: 'Sektor Selatan',
    x: 22,
    z: 42,
    rotationY: 0,
    builtType: null,
    builtAtTick: null,
  },
  {
    id: 'plot_utara_barat',
    label: 'Kavling Al-Fajr Barat',
    district: 'Sektor Utara Masjid',
    x: -34,
    z: -32,
    rotationY: Math.PI / 2,
    builtType: null,
    builtAtTick: null,
  },
  {
    id: 'plot_utara_timur',
    label: 'Kavling Al-Ilmu Timur',
    district: 'Sektor Utara Masjid',
    x: 34,
    z: -32,
    rotationY: -Math.PI / 2,
    builtType: null,
    builtAtTick: null,
  },
  {
    id: 'plot_tengah_barat',
    label: 'Kavling Sakinah Barat',
    district: 'Lingkar Barat',
    x: -42,
    z: 8,
    rotationY: Math.PI / 2,
    builtType: null,
    builtAtTick: null,
  },
  {
    id: 'plot_tengah_timur',
    label: 'Kavling Syifa Timur',
    district: 'Lingkar Timur',
    x: 42,
    z: 8,
    rotationY: -Math.PI / 2,
    builtType: null,
    builtAtTick: null,
  },
];

export const INITIAL_VEHICLES: VehicleState[] = [
  {
    id: 'veh_sedan_spawn',
    kind: 'sedan',
    label: 'Kendaraan Kafilah Syariah',
    x: 8.5,
    z: 14,
    heading: 0,
    speed: 0,
    colorHex: 0x1e564a,
  },
  {
    id: 'veh_ambulance',
    kind: 'ambulance',
    label: 'Ambulans Mustasyfa Asy-Syifa',
    x: 15.5,
    z: 22,
    heading: 0,
    speed: 0,
    colorHex: 0xf4f1ea,
  },
  {
    id: 'veh_van_souq',
    kind: 'van',
    label: 'Van Niaga Souq Al-Amanah',
    x: -15.5,
    z: -10,
    heading: Math.PI,
    speed: 0,
    colorHex: 0x8d6738,
  },
  {
    id: 'veh_sedan_hisbah',
    kind: 'sedan',
    label: 'Kendaraan Dinas Hisbah',
    x: -15.5,
    z: 22,
    heading: 0,
    speed: 0,
    colorHex: 0x263e52,
  },
];

export const STORY_MISSIONS: Record<StoryEraId, MissionStep[]> = {
  pra_daulah: [
    {
      id: 'm_pra_1',
      era: 'pra_daulah',
      order: 1,
      title: '01. Halaqah Ilmu & Luruskan Niat',
      description:
        'Kunjungi Masjid Jami’ An-Nur untuk menunaikan Shalat Berjamaah atau mengikuti Halaqah Tsaqafah sebagai bekal thariqah dakwah.',
      shariaPrinciple: 'Al-‘Ilmu Qablal Qauli wal ‘Amal (Ilmu wajib mendahului ucapan dan amal).',
      targetType: 'perform_prayer',
      targetLandmarkId: 'lm_masjid',
      rewardDinar: 45,
      rewardIlmu: 15,
      rewardProsperity: 6,
    },
    {
      id: 'm_pra_2',
      era: 'pra_daulah',
      order: 2,
      title: '02. Dakwah Muamalah di Pasar',
      description:
        'Pergilah ke Souq Al-Amanah dan selesaikan uji kasus muamalah untuk mencontohkan jual-beli halal serta menolak pinjaman riba.',
      shariaPrinciple: 'Allah menghalalkan jual-beli dan mengharamkan riba (QS. Al-Baqarah: 275).',
      targetType: 'complete_challenge',
      targetLandmarkId: 'lm_souq',
      rewardDinar: 70,
      rewardIlmu: 15,
      rewardProsperity: 8,
    },
    {
      id: 'm_pra_3',
      era: 'pra_daulah',
      order: 3,
      title: '03. Pendalaman Tsaqafah di Jami’ah',
      description:
        'Menuntut ilmu di Jami’ah Al-Hikmah untuk mengkaji metode perjuangan dakwah (thariqah) dan sistem kehidupan Islam.',
      shariaPrinciple: 'Menuntut ilmu syar’i adalah kewajiban atas setiap Muslim.',
      targetType: 'complete_challenge',
      targetLandmarkId: 'lm_jamiah',
      rewardDinar: 55,
      rewardIlmu: 25,
      rewardProsperity: 8,
    },
    {
      id: 'm_pra_4',
      era: 'pra_daulah',
      order: 4,
      title: '04. Membangun Basis Umat (Rumah / Masjid / Sekolah)',
      description:
        'Gunakan harta halalmu untuk membangun minimal 1 bangunan (Rumah Islami, Masjid, Sekolah, atau Rumah Sakit) di kavling kota.',
      shariaPrinciple: 'Amal jariyah dan wakaf infrastruktur memperkuat kemandirian umat.',
      targetType: 'build_structure',
      rewardDinar: 85,
      rewardIlmu: 20,
      rewardProsperity: 12,
    },
    {
      id: 'm_pra_5',
      era: 'pra_daulah',
      order: 5,
      title: '05. Khidmat Medis & Kepedulian Umat',
      description:
        'Bantu penanganan layanan kesehatan umat di Mustasyfa Asy-Syifa sesuai adab medis syar’i untuk meraih kepercayaan masyarakat.',
      shariaPrinciple: 'Sebaik-baik manusia adalah yang paling bermanfaat bagi sesama manusia.',
      targetType: 'complete_challenge',
      targetLandmarkId: 'lm_mustasyfa',
      rewardDinar: 100,
      rewardIlmu: 25,
      rewardProsperity: 15,
    },
  ],
  daulah_khilafah: [
    {
      id: 'm_daulah_1',
      era: 'daulah_khilafah',
      order: 1,
      title: '01. Registrasi Diwan Baitul Mal & Dinar Emas',
      description:
        'Datangi Diwan Baitul Mal untuk meninjau ketetapan mata uang Dinar-Dirham, pos zakat/kharaj, dan jaminan kebutuhan pokok warga.',
      shariaPrinciple: 'Baitul Mal mengelola kepemilikan umum dan zakat sesuai hukum syara’.',
      targetType: 'complete_challenge',
      targetLandmarkId: 'lm_baitul_mal',
      rewardDinar: 75,
      rewardIlmu: 15,
      rewardProsperity: 8,
    },
    {
      id: 'm_daulah_2',
      era: 'daulah_khilafah',
      order: 2,
      title: '02. Hisbah Pasar & Larangan Ihtikar',
      description:
        'Kunjungi Souq Al-Amanah bersama pengawas Qadhi Hisbah untuk memastikan perdagangan bebas dari penimbunan (ihtikar) dan tadlis.',
      shariaPrinciple: 'Man ihtakara fahuwa khathi’ (Barangsiapa menimbun barang pokok, ia berdosa).',
      targetType: 'complete_challenge',
      targetLandmarkId: 'lm_souq',
      rewardDinar: 80,
      rewardIlmu: 18,
      rewardProsperity: 10,
    },
    {
      id: 'm_daulah_3',
      era: 'daulah_khilafah',
      order: 3,
      title: '03. Ri’ayah Pendidikan Tinggi Gratis',
      description:
        'Ikuti sidang ilmiah di Jami’ah Al-Hikmah untuk mengembangkan riset sains & fiqih kenegaraan yang dibiayai penuh oleh Baitul Mal.',
      shariaPrinciple: 'Negara wajib menjamin pendidikan bagi seluruh warga pria maupun wanita.',
      targetType: 'complete_challenge',
      targetLandmarkId: 'lm_jamiah',
      rewardDinar: 65,
      rewardIlmu: 28,
      rewardProsperity: 10,
    },
    {
      id: 'm_daulah_4',
      era: 'daulah_khilafah',
      order: 4,
      title: '04. Layanan Kesehatan Publik Mustasyfa',
      description:
        'Bertugas di Mustasyfa Asy-Syifa memberikan pengobatan gratis berkualitas tinggi dengan menjaga adab Nidzham Ijtima’i.',
      shariaPrinciple: 'Kesehatan publik adalah hak seluruh rakyat (Muslim maupun Dzimmi) tanpa pungutan.',
      targetType: 'complete_challenge',
      targetLandmarkId: 'lm_mustasyfa',
      rewardDinar: 85,
      rewardIlmu: 20,
      rewardProsperity: 12,
    },
    {
      id: 'm_daulah_5',
      era: 'daulah_khilafah',
      order: 5,
      title: '05. Imaratul Bilad: Ekspansi Fasilitas Umat',
      description:
        'Bangun fasilitas baru (Rumah Sakit, Sekolah, Masjid, atau Rumah Islami) di salah satu kavling kota untuk menyempurnakan tata kota.',
      shariaPrinciple: 'Imaratul ardh (memakmurkan bumi) dalam bingkai ketaatan kepada Allah SWT.',
      targetType: 'build_structure',
      rewardDinar: 120,
      rewardIlmu: 30,
      rewardProsperity: 18,
    },
  ],
};

export const INTERACTIVE_CHALLENGES: InteractiveChallenge[] = [
  {
    id: 'ch_souq_muamalah',
    landmarkKind: 'souq_market',
    era: 'both',
    professionBonus: 'pedagang',
    title: 'Akad Niaga & Pengawasan Timbangan Pasar',
    scenario:
      'Seorang pemasok menawarkan modal ekspansi kios kurma dan gandum dengan tambahan bunga tetap 12% per tahun, atau opsi akad Mudharabah (bagi hasil sesuai nisbah keuntungan riil) dengan audit timbangan terbuka.',
    referenceNote:
      'Hukum Ekonomi Islam (Nidzham Iqtishadi): Tambahan syarat bunga atas pinjaman adalah Riba Nasi’ah yang haram, sedangkan Syirkah Mudharabah adalah akad syar’i yang halal.',
    choices: [
      {
        id: 'c_mudharabah',
        label: 'Pilih Akad Syirkah Mudharabah & Timbangan Jujur Terbuka',
        isHalalCompliant: true,
        rulingTag: 'Mubah Berkah',
        explanation:
          'Sah secara syar’i! Bagi hasil berdasarkan keuntungan riil tanpa kezaliman riba serta menjaga amanah takaran.',
        dinarDelta: 60,
        ilmuDelta: 10,
        amanahDelta: 6,
        prosperityDelta: 6,
      },
      {
        id: 'c_murabahah',
        label: 'Beli Tunai Bertahap Sesuai Modal Sendiri Tanpa Hutang Ribawi',
        isHalalCompliant: true,
        rulingTag: 'Wajib / Mandub',
        explanation:
          'Wara’ dan selamat dari syubhat. Perniagaan tunai dengan akad jual-beli jelas membawa keberkahan harta.',
        dinarDelta: 45,
        ilmuDelta: 8,
        amanahDelta: 8,
        prosperityDelta: 5,
      },
      {
        id: 'c_riba_loan',
        label: 'Terima Pinjaman Berbunga Tetap 12% agar Cepat Untung Besar',
        isHalalCompliant: false,
        rulingTag: 'Haram — Riba / Gharar',
        explanation:
          'Teguran Majelis Hisbah! Pinjaman dengan syarat tambahan bunga adalah Riba yang diharamkan secara qath’i. Transaksi dibatalkan.',
        dinarDelta: -15,
        ilmuDelta: 2,
        amanahDelta: -14,
        prosperityDelta: -4,
      },
    ],
  },
  {
    id: 'ch_jamiah_ilmu',
    landmarkKind: 'jamiah_campus',
    era: 'both',
    professionBonus: 'penuntut_ilmu',
    title: 'Munaqasyah Ilmiah: Thariqah, Pergaulan & Sains',
    scenario:
      'Dalam sidang akademik Jami’ah Al-Hikmah, mahasiswa diminta merumuskan tata kelola laboratorium riset bersama antara peneliti pria (ikhwan) dan wanita (akhwat) serta arah pemanfaatan teknologi.',
    referenceNote:
      'Nidzham Ijtima’i & Ta’lim: Islam mendorong pria dan wanita menuntut ilmu tinggi dengan tetap menjaga adab syar’i (menutup aurat, tidak khalwat/ikhtilat bebas, kerjasama profesional dalam kebaikan).',
    choices: [
      {
        id: 'c_jamiah_syari',
        label: 'Terapkan Tata Ruang Terjaga (Infishal & Adab Syar’i) untuk Riset Kemaslahatan Umat',
        isHalalCompliant: true,
        rulingTag: 'Wajib / Mandub',
        explanation:
          'Tepat sesuai Nidzham Ijtima’i! Baik peneliti pria maupun wanita dapat berkarya optimal dalam suasana terhormat tanpa khalwat.',
        dinarDelta: 40,
        ilmuDelta: 24,
        amanahDelta: 7,
        prosperityDelta: 7,
      },
      {
        id: 'c_jamiah_wakaf_buku',
        label: 'Susun Modul Terbuka Fiqih Muamalah & Kedokteran untuk Wakaf Perpustakaan',
        isHalalCompliant: true,
        rulingTag: 'Wajib / Mandub',
        explanation:
          'Ilmu yang bermanfaat mengalirkan pahala jariyah dan mencerdaskan seluruh lapisan masyarakat.',
        dinarDelta: 30,
        ilmuDelta: 28,
        amanahDelta: 6,
        prosperityDelta: 8,
      },
      {
        id: 'c_jamiah_ikhtilat',
        label: 'Bebaskan Campur Baur Tanpa Batas Adab & Komersialisasi Hak Ilmu Pokok',
        isHalalCompliant: false,
        rulingTag: 'Haram — Melanggar Adab',
        explanation:
          'Ditolak Dewan Syariah Jami’ah! Ikhtilat bebas melanggar hukum pergaulan Islam dan menghalangi keberkahan ilmu.',
        dinarDelta: 0,
        ilmuDelta: 3,
        amanahDelta: -12,
        prosperityDelta: -3,
      },
    ],
  },
  {
    id: 'ch_mustasyfa_medis',
    landmarkKind: 'mustasyfa_hospital',
    era: 'both',
    professionBonus: 'tenaga_kesehatan',
    title: 'Pelayanan Darurat Mustasyfa & Etika Pengobatan',
    scenario:
      'Dua pasien tiba bersamaan di Mustasyfa Asy-Syifa: seorang musafir dhuafa yang membutuhkan tindakan segera dan seorang saudagar kaya dengan keluhan ringan yang menawarkan bayaran tambahan agar didahulukan.',
    referenceNote:
      'Ri’ayah Shihhiyah & Hifzhun Nafs: Keselamatan jiwa wajib diprioritaskan berdasarkan kedaruratan medis tanpa suap (risywah) maupun diskriminasi status sosial.',
    choices: [
      {
        id: 'c_medis_darurat',
        label: 'Dahulukan Pasien Darurat Dhuafa dengan Ikhlas & Tolak Suap Antrean',
        isHalalCompliant: true,
        rulingTag: 'Wajib / Mandub',
        explanation:
          'Alhamdulillah! Menyelamatkan satu nyawa seakan menyelamatkan seluruh manusia (QS. Al-Ma’idah: 32) dan bebas dari risywah.',
        dinarDelta: 55,
        ilmuDelta: 15,
        amanahDelta: 9,
        prosperityDelta: 9,
      },
      {
        id: 'c_medis_ambulans',
        label: 'Koordinasikan Tim Tabib Pria/Wanita Sesuai Adab Aurat & Kirim Obat Halal',
        isHalalCompliant: true,
        rulingTag: 'Wajib / Mandub',
        explanation:
          'Pelayanan cepat, profesional, sekaligus menjaga kehormatan aurat pasien sesuai tuntunan fiqih kedokteran.',
        dinarDelta: 50,
        ilmuDelta: 16,
        amanahDelta: 7,
        prosperityDelta: 8,
      },
      {
        id: 'c_medis_risywah',
        label: 'Terima Uang Tambahan (Risywah) untuk Mendahulukan Keluhan Ringan',
        isHalalCompliant: false,
        rulingTag: 'Haram — Melanggar Adab',
        explanation:
          'Pelanggaran berat! Suap (risywah) dan menelantarkan jiwa darurat diharamkan dalam syariat Islam.',
        dinarDelta: -20,
        ilmuDelta: 0,
        amanahDelta: -16,
        prosperityDelta: -6,
      },
    ],
  },
  {
    id: 'ch_baitul_mal_tata_kelola',
    landmarkKind: 'baitul_mal',
    era: 'both',
    professionBonus: 'arsitek_umat',
    title: 'Pengelolaan Wakaf, Zakat & Kepemilikan Umum',
    scenario:
      'Ditemukan sumber mata air besar dan lahan strategis di pinggir kota. Muncul usulan apakah sumber air tersebut diprivatisasi oleh korporasi swasta atau dikelola sebagai kepemilikan umum untuk seluruh rakyat.',
    referenceNote:
      'Sabda Nabi SAW: "Kaum Muslim berserikat dalam tiga hal: air, padang gembalaan, dan api/energi." Kepemilikan umum haram diprivatisasi individu.',
    choices: [
      {
        id: 'c_milkiyah_ammah',
        label: 'Tetapkan sebagai Kepemilikan Umum (Milkiyah ‘Ammah) bagi Seluruh Warga',
        isHalalCompliant: true,
        rulingTag: 'Wajib / Mandub',
        explanation:
          'Sesuai hadits shahih! Hasil sumber daya alam umum dikelola untuk kemakmuran pendidikan, kesehatan, dan infrastruktur umat.',
        dinarDelta: 65,
        ilmuDelta: 16,
        amanahDelta: 8,
        prosperityDelta: 10,
      },
      {
        id: 'c_wakaf_produktif',
        label: 'Salurkan Dana Wakaf Tunai untuk Subsidi Pembangunan Sekolah & Rumah Sakit',
        isHalalCompliant: true,
        rulingTag: 'Wajib / Mandub',
        explanation:
          'Pengelolaan wakaf amanah mempercepat berdirinya fasilitas publik tanpa membebani masyarakat dengan pajak zalim.',
        dinarDelta: 50,
        ilmuDelta: 14,
        amanahDelta: 7,
        prosperityDelta: 9,
      },
      {
        id: 'c_privatisasi_zalim',
        label: 'Jual Monopoli Sumber Air Umum kepada Pemodal Pribadi',
        isHalalCompliant: false,
        rulingTag: 'Haram — Riba / Gharar',
        explanation:
          'Dibatalkan Qadhi! Menguasai harta kepemilikan umum untuk monopoli pribadi bertentangan dengan hukum kepemilikan dalam Islam.',
        dinarDelta: -10,
        ilmuDelta: 2,
        amanahDelta: -15,
        prosperityDelta: -5,
      },
    ],
  },
];
