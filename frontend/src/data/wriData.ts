// Homepage content mirrored from https://www.wri.org/ (August 2026).
// Structure and copy follow the live site so the landing page can match
// it as closely as possible. Content is eventually served from the API
// (topics/initiatives/resources/regions) — this file keeps the same
// shapes so the swap is trivial.

export interface NavLink {
  label: string
  href: string
}

export interface Topic {
  name: string
  href: string
  image: string
  color: string
}

export interface Initiative {
  title: string
  href: string
  tagline: string
  image: string
  platformUrl?: string
  partOf?: string
  partOfHref?: string
}

export interface ResourceItem {
  title: string
  href: string
  date?: string
  type?: string
  topic?: string
  topicHref?: string
  image?: string
}

export const wriSite = {
  name: "CKI",
  title: "CKI - Research for People & Planet",
  tagline: "Making Big Ideas Happen",
  heroIntro: "Building a Water-Secure Future",
  heroTitleStart: "The ",
  heroTitleLink: "Best Defense",
  heroTitleLinkHref: "/insights/restoring-nature-fights-wildfires-heat-floods",
  heroTitleEnd: " Against 'Natural' Disasters Is Nature Itself",
  heroImage: "/wri/hero-depan.png",
  heroSubtitle:
    "CKI is an independent research organization that turns big ideas into action at the nexus of environment, economic opportunity and human well-being.",
}

export const wriNav: NavLink[] = [
  { label: "Research", href: "#research" },
  { label: "Data", href: "#data" },
  { label: "Initiatives", href: "#initiatives" },
  { label: "Insights", href: "#insights" },
]

export const wriSecondaryNav: NavLink[] = [
  { label: "Our Approach", href: "#approach" },
  { label: "Our Work", href: "#work" },
]

// Under-hero featured insights (from the homepage hero "featured items").
export const wriHeroInsights: ResourceItem[] = [
  {
    type: "Insights",
    title: "How Might a 'Super El Niño' Affect Food, Forests and Water?",
    href: "/insights/super-el-nino-impacts-explained",
  },
  {
    type: "Insights",
    title: "One-Quarter of World's Crops Threatened by Water Risks",
    href: "/insights/growing-water-risks-food-crops",
  },
]

export const wriWhatWeDo =
  "CKI works to improve people's lives, protect and restore nature, and stabilize the climate. As an independent research organization, we leverage our data, expertise and global reach to influence policy and catalyze change across systems like food, land and water; energy; and cities. To enable progress at the pace and scale needed, we also work to shift the economic, finance and governance structures that shape people's decisions and behaviors. Learn more about our focus areas:"

// 7 main topic cards (with images) + 4 "Other Topics" text links.
export const wriTopics: Topic[] = [
  { name: "Cities", href: "/cities", image: "/wri/topic-cities.jpg", color: "#f9c9bf" },
  { name: "Climate", href: "/climate", image: "/wri/topic-climate.jpg", color: "#f4daa6" },
  { name: "Energy", href: "/energy", image: "/wri/topic-climate.jpg", color: "#c9e1bd" },
  { name: "Food", href: "/food", image: "/wri/topic-food.jpg", color: "#f9c9bf" },
  { name: "Forests", href: "/forests", image: "/wri/topic-forests.jpg", color: "#c9e1bd" },
  { name: "Freshwater", href: "/freshwater", image: "/wri/topic-water.jpg", color: "#f4daa6" },
  { name: "Ocean", href: "/ocean", image: "/wri/topic-ocean.jpg", color: "#f9c9bf" },
]

export const wriOtherTopics: NavLink[] = [
  { label: "Business", href: "/business" },
  { label: "Economics", href: "/economics" },
  { label: "Equity", href: "/equitable-development" },
  { label: "Finance", href: "/finance" },
]

export const wriInitiativesIntro =
  "CKI works with a diverse range of stakeholders to develop pathways toward equitable, low-carbon, and resilient economies that are tailored to local contexts. Learn more about our 100+ projects, coalitions and initiatives."

export const wriInitiatives: Initiative[] = [
  {
    title: "Global Nature Watch",
    href: "/initiatives/global-nature-watch",
    tagline:
      "Offering the latest data, technology and tools that empower people everywhere to better manage and protect forest landscapes.",
    image:
      "https://files.wri.org/d8/s3fs-public/2021-03/50733261678_a8e414819f_o.jpg",
    platformUrl: "https://globalnaturewatch.org/",
    partOf: "Forests",
    partOfHref: "/forests",
  },
  {
    title: "UrbanShift",
    href: "/initiatives/urbanshift",
    tagline:
      "A global program transforming cities for people and planet through sustainable, integrated and inclusive approaches to urban development.",
    image:
      "https://files.wri.org/d8/s3fs-public/2021-05/dorothea-oldani-FtiAlUJ6P-g-unsplash.jpg",
    platformUrl: "https://www.shiftcities.org/",
    partOf: "Cities",
    partOfHref: "/cities",
  },
  {
    title: "NDC Partnership",
    href: "/initiatives/ndc-partnership",
    tagline:
      "The NDC Partnership is a global initiative to help countries achieve their national climate commitments and ensure financial and technical assistance is delivered as efficiently as possible.",
    image: "https://files.wri.org/d8/s3fs-public/2021-04/climate-flooding-city-bike.jpg",
    platformUrl: "http://ndcpartnership.org/",
    partOf: "Climate",
    partOfHref: "/climate",
  },
  {
    title: "Partnering for Green Growth and the Global Goals 2030 (P4G)",
    href: "/initiatives/p4g",
    tagline:
      "P4G helps early-stage climate businesses implementing solutions across food, water and energy systems to become investment ready.",
    image: "https://files.wri.org/d8/s3fs-public/2021-02/equity-finance.jpg",
    platformUrl: "https://p4gpartnerships.org/",
    partOf: "Finance",
    partOfHref: "/finance",
  },
]

export const wriGlobalReach =
  "While CKI's 2,000+ staff support initiatives around the globe, many of our efforts are concentrated in countries with the most potential to unlock global transformation. These focus countries house many of the world's most vulnerable people, contain vitally important natural landscapes and produce significant greenhouse gas emissions — or will in the coming years. We have country offices in Brazil, China, Colombia, Democratic Republic of the Congo, Ethiopia, India, Indonesia, Kenya, Mexico, Rwanda and the United States, as well as regional offices in Africa and Europe. We work with partners in more than 50 nations."

export const wriRegions = [
  { label: "Africa", href: "/africa" },
  { label: "Asia", href: "/asia" },
  { label: "Europe", href: "/wri-europe" },
  { label: "Latin America", href: "/latin-america" },
  { label: "North America", href: "/north-america" },
]

// Featured Resources: 1 large teaser + 3 small teasers (matching the 3-1 block).
export const wriFeaturedLarge: ResourceItem = {
  topic: "Climate",
  topicHref: "/climate",
  title: "How Might a 'Super El Niño' Affect Food, Forests and Water?",
  href: "/insights/super-el-nino-impacts-explained",
  type: "Insights",
  date: "August 28, 2026",
  image: "/wri/resource-amazon.jpg",
}

export const wriFeaturedSide: ResourceItem[] = [
  {
    topic: "Ocean",
    topicHref: "/ocean",
    title: "As Temperatures Climb, the Ocean Takes the Brunt",
    href: "/insights/ocean-warming-climate-change-impacts",
    type: "Insights",
    date: "August 27, 2026",
    image:
      "https://files.wri.org/d8/s3fs-public/2026-07/istock-1474673903.jpg",
  },
  {
    topic: "Climate",
    topicHref: "/climate",
    title: "What the Paris Agreement Was Built to Do — and Why It Still Matters",
    href: "/insights/paris-agreement-next-decade",
    type: "Insights",
    date: "August 21, 2026",
    image: "/wri/topic-climate.jpg",
  },
  {
    topic: "Cities",
    topicHref: "/cities",
    title: "When School's Out, Electric School Buses Can Help Keep the Power On",
    href: "/insights/electric-school-buses-vehicle-to-grid-technology",
    type: "Insights",
    date: "August 20, 2026",
    image: "/wri/topic-cities.jpg",
  },
]

// Recently Published list (6 items).
export const wriRecentlyPublished: ResourceItem[] = [
  {
    topic: "Energy",
    topicHref: "/energy",
    title: "US State Legislation on Advanced Transmission Technologies",
    href: "/research/us-state-legislation-advanced-transmission-technologies",
    type: "Research",
    date: "August 28, 2026",
  },
  {
    topic: "Climate",
    topicHref: "/climate",
    title: "How Might a 'Super El Niño' Affect Food, Forests and Water?",
    href: "/insights/super-el-nino-impacts-explained",
    type: "Insights",
    date: "August 28, 2026",
  },
  {
    topic: "Ocean",
    topicHref: "/ocean",
    title: "As Temperatures Climb, the Ocean Takes the Brunt",
    href: "/insights/ocean-warming-climate-change-impacts",
    type: "Insights",
    date: "August 27, 2026",
  },
  {
    topic: "Climate",
    topicHref: "/climate",
    title:
      "Supporting Just Transitions in Climate-Vulnerable Developing Countries in the UNFCCC",
    href: "/research/supporting-just-transitions-climate-vulnerable-developing-countries-unfccc",
    type: "Research",
    date: "August 26, 2026",
  },
  {
    topic: "Climate",
    topicHref: "/climate",
    title: "What the Paris Agreement Was Built to Do — and Why It Still Matters",
    href: "/insights/paris-agreement-next-decade",
    type: "Insights",
    date: "August 21, 2026",
  },
  {
    topic: "Energy",
    topicHref: "/energy",
    title:
      "A New Energy Governance Structure Is Coming to Western U.S. Markets — Here's What to Know",
    href: "/technical-perspectives/regional-organization-for-western-energy-explained",
    type: "Technical Perspectives",
    date: "August 20, 2026",
  },
]

export const wriLargeCta = {
  text: "Get updates on CKI's upcoming events and insightful breakdowns of our latest research, data and other resources.",
  cta: "Subscribe to CKI Digest",
  href: "/subscribe-wri-digest",
  image:
    "https://files.wri.org/d8/s3fs-public/2021-01/49169686448_9a7fadcd29_k_0.jpg",
}

export const wriStayInformed = {
  title: "Stay Informed",
  description:
    "Get updates on CKI's upcoming events and insightful breakdowns of our latest research, data and other resources.",
  cta: "Subscribe to CKI Digest",
}

export const wriHowYouCanHelp = {
  title: "How You Can Help",
  description:
    "CKI relies on the generosity of donors like you to turn research into action. You can support our work by making a gift today or exploring other ways to give.",
  cta: "Donate",
  secondary: "Ways to Give",
}

export const wriFooter = {
  main: [
    { label: "Research", href: "#research" },
    { label: "Data", href: "#data" },
    { label: "Initiatives", href: "#initiatives" },
    { label: "Insights", href: "#insights" },
  ],
  regions: [
    { label: "Africa", href: "/africa" },
    { label: "Asia", href: "/asia" },
    { label: "Europe", href: "/wri-europe" },
    { label: "Latin America", href: "/latin-america" },
    { label: "North America", href: "/north-america" },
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
    { label: "Equity", href: "/equitable-development" },
    { label: "Finance", href: "/finance" },
  ],
  offices: [
    { label: "CKI Africa", href: "https://africa.ckigroup.org" },
    { label: "CKI Brasil", href: "https://brasil.ckigroup.org" },
    { label: "CKI China", href: "https://www.ckigroup.org.cn" },
    { label: "CKI Colombia", href: "https://es.ckigroup.org/cki-colombia" },
    { label: "CKI India", href: "https://cki-india.org" },
    { label: "CKI Indonesia", href: "https://id.ckigroup.org" },
    { label: "CKI Mexico", href: "https://es.ckigroup.org/cki-mexico" },
  ],
  additional: [
    { label: "Contact Us", href: "/about/contact" },
    { label: "Events", href: "/events" },
    { label: "Resource Library", href: "/resources" },
    { label: "For Media", href: "/media-contacts" },
    { label: "Financials", href: "/about/financials" },
    { label: "Careers", href: "/careers" },
    { label: "Internships", href: "/internships" },
    { label: "Privacy Policy", href: "/about/privacy-policy" },
    { label: "Legal Notices", href: "/about/legal-notices" },
    { label: "Whistleblower and Ethics Reporting", href: "https://wri.ethicspoint.com" },
    { label: "Cookie Preferences", href: "#" },
  ],
  social: [
    { label: "Facebook", href: "https://www.facebook.com/worldresources/" },
    { label: "Instagram", href: "https://www.instagram.com/worldresources/" },
    { label: "LinkedIn", href: "https://www.linkedin.com/company/world-resources-institute/" },
    { label: "Threads", href: "https://www.threads.net/@worldresources" },
    { label: "Bluesky", href: "https://bsky.app/profile/worldresources.bsky.social" },
    { label: "Twitter", href: "https://twitter.com/worldresources" },
    { label: "YouTube", href: "https://www.youtube.com/WorldResourcesInst" },
  ],
}
