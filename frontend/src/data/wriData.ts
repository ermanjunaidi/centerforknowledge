// Homepage content mirrored from https://ckigroup.netlify.app/ (the CKI
// public site, Center for Knowledge Indonesia). Structure and copy follow
// the live site's homepage as closely as possible. Content is static data
// so the landing page works standalone without any backend interaction.

export interface NavLink {
  label: string
  href: string
  button?: boolean
}

export interface Topic {
  name: string
  href: string
  image: string
  alt: string
  color: string
}

export interface Project {
  title: string
  href: string
  image: string
  alt: string
  description: string
  launchUrl: string
  partOf: string
  partOfHref: string
}

export interface ResourceItem {
  tag: string
  tagUrl: string
  title: string
  href: string
  type: string
  date: string
}

export const ckiSite = {
  name: "CKI",
  fullName: "Center for Knowledge Indonesia",
  tagline: "Center for Knowledge Indonesia",
  heroIntro: "Building Knowledge Sector",
  heroTitleStart: "Membangun ",
  heroTitleLink: "Sektor Pengetahuan",
  heroTitleEnd: " yang berdampak untuk Lingkungan Hidup dan Kesehatan Publik",
  heroImage: "/wri/java-map.svg",
  heroImageAlt:
    "Peta Pulau Jawa dengan batas provinsi dan wilayah program CKI",
  copyright: "Center For Knowledge Indonesia",
}

export const ckiNav: NavLink[] = [
  { label: "Research", href: "/research" },
  { label: "Data", href: "/data" },
  { label: "Insights", href: "/insights" },
]

export const ckiSecondaryNav: NavLink[] = [
  { label: "Our Approach", href: "/our-approach" },
  { label: "Our Work", href: "/our-work" },
]

export const ckiDonate = {
  label: "Donate",
  href: "https://giving.CKI.org/campaign/694046/donate",
}

export const ckiQuickLinks: NavLink[] = [
  { label: "News", href: "/news" },
  { label: "Resource Library", href: "/resources" },
  { label: "Experts", href: "/about/experts-staff" },
  { label: "Events", href: "/events" },
  { label: "Careers", href: "/careers" },
  { label: "Donate", href: "/donate", button: true },
]

export const ckiHeroInsights: { url: string }[] = [
  { url: "/insights/super-el-nino-impacts-explained" },
  { url: "/insights/growing-water-risks-food-crops" },
]

// Topic filter tray used in the header.
export const ckiFilterTopics: NavLink[] = [
  { label: "Climate", href: "/content-filter/53" },
  { label: "Cities", href: "/content-filter/226" },
  { label: "Energy", href: "/content-filter/222" },
  { label: "Food", href: "/content-filter/4422" },
  { label: "Forests", href: "/content-filter/73" },
  { label: "Freshwater", href: "/content-filter/56" },
  { label: "Ocean", href: "/content-filter/18861" },
  { label: "Business", href: "/content-filter/74" },
  { label: "Economics", href: "/content-filter/10510" },
  { label: "Finance", href: "/content-filter/9640" },
  { label: "Equity & Governance", href: "/content-filter/227" },
]

export const ckiWhatWeDo =
  "Pengetahuan hanya berarti bila membawa perubahan. CKI hadir untuk menjembatani riset, data, dan kerja lapangan menjadi kebijakan dan aksi nyata—bersama pemerintah daerah, organisasi masyarakat sipil, akademisi, dan komunitas di berbagai wilayah Indonesia. Kami bekerja lintas isu, dari ketahanan lingkungan hingga kesehatan masyarakat, dengan satu prinsip yang sama: pengetahuan harus berpihak pada yang paling terdampak."

export const ckiTopics: Topic[] = [
  {
    name: "Kesehatan Publik",
    href: "/cities",
    image: "/wri/topic-kesehatan.jpg",
    alt: "Children biking in line on streets of Calle Colombia.",
    color: "#cde3c4",
  },
  {
    name: "Climate",
    href: "/climate",
    image: "/wri/topic-climate.jpg",
    alt: "climate-flooding-city-bike",
    color: "#fbe8be",
  },
  {
    name: "Ruang Publik",
    href: "/energy",
    image: "/wri/topic-ruang-publik.jpg",
    alt: "Cycle rickshaw walking in Keoladeo Ghana National Park in Bharatpur, India",
    color: "#cde3c4",
  },
]

export const ckiOtherTopics: NavLink[] = [
  { label: "Business", href: "/business" },
  { label: "Economics", href: "/economics" },
  { label: "Finance", href: "/finance" },
  { label: "Equity & Governance", href: "/content-filter/227" },
]

export const ckiProjectsIntro =
  "CKI bekerja bersama beragam pemangku kepentingan—universitas, pemerintah daerah, organisasi masyarakat sipil, dan komunitas—untuk membangun jalan menuju tata kelola pengetahuan yang inklusif, berkeadilan, dan berdampak nyata bagi lingkungan serta kesehatan, sesuai konteks lokal masing-masing wilayah. Kenali lebih jauh 6 program dan inisiatif kami."

export const ckiProjects: Project[] = [
  {
    title: "Kolaborasi Universitas",
    href: "/initiatives/global-nature-watch",
    image: "/wri/project-universitas.jpg",
    alt: "Fork in the road",
    description:
      "Kami membangun kemitraan riset jangka panjang dengan perguruan tinggi untuk menjawab persoalan nyata di lapangan—dari kesetaraan akses layanan dasar, konservasi mangrove, hingga pengendalian malaria. Bersama Universitas Diponegoro, riset tidak berhenti di jurnal, tapi menjadi dasar kebijakan dan aksi bersama masyarakat. Program: EQUITY, RKU Madu Mangrove, RKU Malaria",
    launchUrl: "https://globalnaturewatch.org/",
    partOf: "Forests",
    partOfHref: "/forests",
  },
  {
    title: "RAGA",
    href: "/initiatives/urbanshift",
    image: "/wri/project-raga.jpg",
    alt: "early in the morning in the best light in Havana",
    description:
      "RAGA (Ruang Aman untuk Gerakan Advokasi) membangun ruang aman digital bagi pembela hak asasi manusia perempuan di Jawa Tengah dan Jogjakarta. Program ini memperkuat kapasitas keamanan digital agar suara pembela HAM tetap hadir tanpa rasa takut. Wilayah: Semarang, Mitra: LRC-KJHAM",
    launchUrl: "https://www.shiftcities.org/",
    partOf: "Cities",
    partOfHref: "/cities",
  },
  {
    title: "Pantau Bareng JIIPE",
    href: "/initiatives/ndc-partnership",
    image: "/wri/project-jiipe.jpg",
    alt: "Man in rural landscape looking at solar panel",
    description:
      "Bersama warga Desa Manyarejo, Gresik, kami membangun sistem pemantauan lingkungan berbasis warga (citizen science) di sekitar kawasan industri smelter tembaga JIIPE. Data yang dikumpulkan menjadi dasar forum advokasi warga, GIRI, untuk mendorong akuntabilitas lingkungan dan kesehatan. Wilayah: Gresik, Konsorsium: PATTIRO Gresik, CKI",
    launchUrl: "http://ndcpartnership.org/",
    partOf: "Climate",
    partOfHref: "/climate",
  },
  {
    title: "Climate Citizen Assembly",
    href: "/initiatives/partnership-green-growth-and-global-goals-p4g",
    image: "/wri/project-assembly.jpg",
    alt: "Woman and man installing a solar panel",
    description:
      "Melalui Musyawarah Warga Brebes, kami menghadirkan model demokrasi partisipatif untuk merumuskan solusi iklim dan pertanian regeneratif bersama 60 warga—mayoritas kelompok rentan dan generasi muda. Sebuah ruang di mana warga, bukan hanya pemerintah, ikut menentukan arah kebijakan. Wilayah: Brebes, Pendanaan: People Powered",
    launchUrl: "https://p4gpartnerships.org/",
    partOf: "Finance",
    partOfHref: "/finance",
  },
]

export const ckiGlobalReach = {
  title: "Wilayah Kerja",
  intro:
    "Meski tim CKI masih kecil, kami memilih untuk memusatkan kerja pada wilayah dengan potensi dampak terbesar. Wilayah fokus kami adalah rumah bagi kelompok masyarakat paling rentan, menyimpan ekosistem pesisir yang vital, sekaligus berada di titik temu antara pertumbuhan industri dan risiko lingkungan yang akan terus meningkat dalam beberapa tahun mendatang. Saat ini kami menjalankan program di Kabupaten Brebes, Kota Semarang, dan Kabupaten Gresik—tiga wilayah di pesisir utara Jawa yang mewakili tantangan iklim, keadilan sosial, dan tata kelola lingkungan yang saling berkaitan. Kami bekerja bersama universitas, pemerintah daerah, dan organisasi masyarakat sipil di setiap wilayah untuk memastikan setiap program berakar pada konteks setempat.",
  mapImage: "/wri/java-map.svg",
  mapAlt:
    "Peta Pulau Jawa dengan batas provinsi dan wilayah program CKI",
}

export const ckiRegions: NavLink[] = [
  { label: "Asia", href: "/asia" },
 
]

export const ckiResources: ResourceItem[] = [
  {
    tag: "Buku",
    tagUrl: "/Buku",
    title: "Budidaya Lembah Madu Mangrove - Solusi Ekonomi Biru Research ",
    href: "/research/us-state-legislation-advanced-transmission-technologies",
    type: "Research",
    date: "30 Agustus 2026",
  },
  {
    tag: "Climate",
    tagUrl: "/climate",
    title:
      "Citizen Assembly: Transformasi Forum Multipihak di Brebes dan Gresik",
    href: "/insights/super-el-nino-impacts-explained",
    type: "Insights",
    date: "15 Agustus 2026",
  },
  {
    tag: "Health",
    tagUrl: "/health",
    title: "Peta Demam Berdarah: Pendekatan Studi Kasus",
    href: "/insights/ocean-warming-climate-change-impacts",
    type: "Research",
    date: "20 Agustus 2026",
  },
]

export const ckiHowYouCanHelp = {
  title: "",
  description:
    "",
  cta: "Donate",
  ctaHref:
    "https://giving.wri.org/give/406206/#!/donation/checkout?c_src=webite&c_src2=footer-link",
  secondary: "Ways to Give",
  secondaryHref: "/support",
}

export const ckiStayInformed = {
  title: "Stay Informed",
  submit: "Submit",
}

export const ckiFooter = {
  main: [
    { label: "Research", href: "/research" },
    { label: "Data", href: "/data" },
    { label: "Initiatives", href: "/initiatives" },
    { label: "Insights", href: "/insights" },
  ],
  ourWork: {
    label: "Our Work",
    href: "/our-work",
  },
  regions: [

    { label: "Asia", href: "/asia" },

  ],
  topics: [
    { label: "Cities", href: "/cities" },
    { label: "Climate", href: "/climate" },
    { label: "Energy", href: "/energy" },
    { label: "Food", href: "/food" },
    { label: "Forests", href: "/forests" },
    { label: "Freshwater", href: "/freshwater" },
    { label: "Ocean", href: "/ocean" },
  ],
  centers: [
    { label: "Economics", href: "/economics" },
    { label: "Equity", href: "/content-filter/227" },
    { label: "Finance", href: "/finance" },
  ],
  offices: [
  
    { label: "CKI Indonesia", href: "/asia/CKI-indonesia" }

  ],
  additional: [
    { label: "Accessibility", href: "/accessibility", cookie: false },
  ],
}
