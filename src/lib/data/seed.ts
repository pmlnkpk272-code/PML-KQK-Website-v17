/**
 * Demo seed content. Every value here is editable from /admin and is replaced
 * by the browser copy as soon as an administrator saves a change.
 *
 * NOTE: Leader names, biographies, history entries and news items are
 * PLACEHOLDERS. Replace them with verified party information before launch.
 */
import type {
  Collections,
  HistoryEvent,
  Leader,
  MediaItem,
  NewsArticle,
  PageContent,
  SiteSettings,
  SocialPost,
  AdminProfile,
} from "./types";
import { unsplash } from "@/lib/utils";
import { UR_SETTINGS, UR_PAGES, UR_HISTORY, UR_LEADERS, UR_NEWS, UR_MEDIA, UR_SOCIAL, UR_WINGS, UR_PUBLICATIONS, withUr } from "./seed-ur";
import { seedHistoryV2, seedHeritage, seedConstitution, seedPublications, seedWings } from "./seed-extra";
import { seedPolicies, UR_POLICIES } from "./seed-manifesto";

const T0 = "2026-01-01T09:00:00.000Z";
const base = (id: string, order: number) => ({ id, order, createdAt: T0, updatedAt: T0, status: "published" as const });

export const IMG = {
  faisalNight: unsplash("1705609312569-614e3ddf2770", 2400),
  faisalDay: unsplash("1608020932658-d0e19a69580b", 1800),
  faisalSide: unsplash("1640774328301-cb95cdc3a8d6", 1600),
  faisalWide: unsplash("1633938312695-e7b9a9cf50c6", 1800),
  flagMountain: unsplash("1693141520831-f0466dd82cdc", 1800),
  flagRange: unsplash("1633100291356-19e4e0dcb98f", 1800),
  flagSky: unsplash("1787685810134-ef5dfe81e77d", 1600),
  flagAir: unsplash("1597543177355-e874cee9dee8", 1600),
  minarBadshahi: unsplash("1622546758596-f1f06ba11f58", 1800),
  minar: unsplash("1658073404055-816b382c3e83", 1600),
  badshahiGate: unsplash("1792332446639-d9560ce945d6", 1600),
  crowdAerial: unsplash("1539657523674-fbd149b04c13", 1600),
  crowdSea: unsplash("1682133114083-81319fc857fe", 1600),
  hall: unsplash("1435686858161-59da32dfd4b4", 1600),
  street: unsplash("1573358695783-005699a7fc94", 1600),
};

/* ── Settings ───────────────────────────────────────────────────── */
export const seedSettings: SiteSettings = {
  siteName: "Pakistan Muslim League (KQK)",
  shortName: "PML (KQK)",
  slogan: "Awam Ka Pakistan • Hum Sab Ka Pakistan",
  urduTagline: "عوام کا پاکستان • ہم سب کا پاکستان",
  logo: "/brand/logo.webp",
  favicon: "/brand/favicon.png",
  hero: {
    eyebrow: "Pakistan Muslim League (Qayyum)",
    heading: "A Pakistan That Belongs to",
    highlight: "All of Us",
    description:
      "Since 1906, the Muslim League has stood for one idea: a country built by its people, for its people. Under President Syed Saqlain Abbas Bukhari, we are taking that mission to every province, district and union council.",
    background: "/brand/banner-pml-qayyum.webp",
    ctaPrimary: "Join the Party",
    ctaSecondary: "Our Vision",
  },
  colors: { primary: "#0a3d1f", secondary: "#c8993a" },
  contact: {
    phone: "+92 333 5725148",
    email: "pmlqayyumofficial@gmail.com",
    address: "Office No. 10, 5th Floor, Trade Centre, Gulberg Green, Islamabad, Pakistan",
    officeHours: "Monday – Saturday · 10:00 AM – 5:00 PM",
    mapQuery: "Trade Centre, Gulberg Green, Islamabad",
    otherPhones: ["051-2758311"],
    otherEmails: ["info@pmlkqk.com.pk"],
    website: "https://www.pmlkqk.com.pk",
  },
  social: {
    facebook: "https://www.facebook.com/share/1A3wEGz46z/",
    x: "https://x.com/PMLQayyumofcial",
    youtube: "https://www.youtube.com/@pmlqayyumofficial3102",
    whatsappChannel: "https://whatsapp.com/channel/0029Va9sKJY2ER6YlDfCXq2L",
    instagram: "https://www.instagram.com/pmlqayyumofficial/",
    youtubeHandle: "@pmlqayyumofficial3102",
    instagramHandle: "@pmlqayyumofficial",
    whatsappName: "PML Qayyum Official",
    facebookName: "PML Qayyum Offical",
    xHandle: "@PMLQayyumofcial",
    intro: "The official \"Pakistan Muslim League Qayyum\" pages — press releases from the party's Media Cell, statements by President Syed Saqlain Abbas Bukhari and party news.",
  },
  footer: {
    about:
      "Pakistan Muslim League (KQK) — also known as Pakistan Muslim League (Qayyum) — is committed to constitutional democracy, public welfare and a prosperous, united Pakistan. Election symbol: the Gun.",
    copyright: "Pakistan Muslim League (KQK). All rights reserved.",
  },
  ticker: { label: "Latest", source: "latest" },
  banner: {
    image: "/brand/hero-awam-ka-pakistan.webp",
    caption: "From Karachi to Khyber, from Quetta to Gilgit, one people and one Pakistan.",
  },
  spotlight: {
    eyebrow: "Election Symbol",
    title: "The Gun — Pakistan Muslim League (Qayyum)",
    text: "The election symbol of the Pakistan Muslim League (Qayyum) is the Gun (بندوق), under which the party contested the 2024 general election. Our slogan: Awam Ka Pakistan, Hum Sab Ka Pakistan — the people's Pakistan, a Pakistan for all of us.",
    image: "/brand/election-symbol.webp",
    linkLabel: "Become a member",
    linkHref: "/membership",
    fit: "contain",
  },
  i18n: { ur: UR_SETTINGS },
  homeSections: [
    { id: "hero", label: "Hero", visible: true },
    { id: "banner", label: "Party Banner", visible: false },
    { id: "keyrole", label: "PML Qayyum — Major Key Role", visible: true },
    { id: "ticker", label: "News Ticker", visible: true },
    { id: "quicklinks", label: "Quick Links", visible: true },
    { id: "leadership", label: "Leadership Introduction", visible: true },
    { id: "carousel", label: "Photo Carousel", visible: true },
    { id: "about", label: "About the Organization", visible: true },
    { id: "policies", label: "Manifesto Priorities", visible: true },
    { id: "vision", label: "Vision & Mission", visible: true },
    { id: "history", label: "Historical Journey", visible: true },
    { id: "news", label: "Latest News", visible: true },
    { id: "press", label: "Press Updates & Publications", visible: true },
    { id: "spotlight", label: "Featured Initiative", visible: true },
    { id: "media", label: "Media Highlights", visible: true },
    { id: "membership", label: "Membership CTA", visible: true },
    { id: "social", label: "Social Media", visible: true },
  ],
  updatedAt: T0,
};

/* ── Pages ──────────────────────────────────────────────────────── */
export const seedPages: PageContent = {
  about: {
    heading: "A Party of Service, Built on Principle",
    intro:
      "The Pakistan Muslim League – KQK, also known as Pakistan Muslim League (Qayyum), PML (Qayyum), the Qayyum League and PML (Q), is a Pakistani political party carrying forward the ideological mission and vision of Quaid-e-Azam Muhammad Ali Jinnah, Khan Abdul Qayyum Khan and Syed Faqir Hussain Bukhari.",
    purpose:
      "Our purpose is to give ordinary Pakistanis a dependable political home: a party that listens in every union council, organises honestly, and turns public concerns into policy.",
    identity:
      "We are defined by service before self, accountability in leadership, and a belief that progress must be shared by farmers, workers, students, women and the overseas community alike.",
    body:
      "From the central secretariat to district chapters, the party is organised to bring people closer to decision-making. Members take part in conventions, community programmes and welfare campaigns, and every member has a voice in shaping the party's direction.\n\nThis digital platform is part of that commitment — making membership, information and communication with the party open and accessible to every citizen.",
    image: IMG.minarBadshahi,
    stats: [
      { label: "Roots in the All-India Muslim League", value: "1906" },
      { label: "National Assembly candidates in 1970", value: "173" },
      { label: "National Assembly seats won in 1970", value: "9" },
      { label: "Election symbol", value: "Gun" },
    ],
  },
  vision: {
    vision:
      "A sovereign, prosperous and just Pakistan where every citizen enjoys dignity, opportunity and the protection of the Constitution.",
    mission:
      "To serve the people through honest representation, strong institutions, economic opportunity and social development — reaching every district through an active, accountable party organisation.",
    ideology:
      "Rooted in the Two-Nation ideology and the vision of the founding fathers, we stand for Islamic values of justice and compassion, constitutional democracy, and national unity above provincial, ethnic or sectarian divides.",
    principles: [
      "Supremacy of the Constitution and rule of law",
      "Democratic decision-making within the party",
      "Accountability of every office-bearer",
      "Merit, transparency and public service",
      "Unity of the Federation and harmony among provinces",
    ],
    values: ["Service", "Integrity", "Progress", "Unity", "Justice", "Compassion"],
    objectives: [
      { title: "Education", text: "Quality schooling for every child, skills for every youth, and investment in teachers and universities.", icon: "GraduationCap" },
      { title: "Economic Development", text: "Support for agriculture, small business and industry; jobs, fair prices and a stable economy.", icon: "TrendingUp" },
      { title: "Social Development", text: "Health care, clean water, housing and dignity for the elderly, women and persons with disabilities.", icon: "HeartHandshake" },
      { title: "Public Welfare", text: "Community welfare drives, disaster relief and responsive local representation.", icon: "Users" },
      { title: "Good Governance", text: "Transparent institutions, merit-based appointments and citizen-friendly public services.", icon: "Scale" },
      { title: "National Unity", text: "Harmony among provinces and communities under one flag and one Constitution.", icon: "Flag" },
    ],
    image: IMG.flagRange,
  },
  heritage: seedHeritage,
  manifesto: { fileUrl: "/docs/pml-kqk-manifesto.pdf" },
  keyRole: {"eyebrow": "PML Qayyum Leadership", "title": "PML Qayyum — Major Key Role for Pakistan", "subtitle": "Khan-e-Azam Khan Abdul Qayyum Khan's major role for Pakistan under the leadership of Quaid-e-Azam Muhammad Ali Jinnah.", "items": [{"year": "1947", "label": "KP Accession", "icon": "Vote", "text": "Integrated the North-West Frontier Province (now Khyber Pakhtunkhwa) into Pakistan by winning the 1947 referendum."}, {"year": "1947", "label": "Liberation of Azad Kashmir", "icon": "Mountain", "text": "Accomplished the historic feat of establishing Azad Kashmir by sending tribal Mujahideen into Kashmir."}, {"year": "1947", "label": "Gilgit-Baltistan", "icon": "MapPin", "text": "Facilitated the accession of Gilgit-Baltistan to Pakistan."}, {"year": "1947–1953", "label": "Chief Minister of NWFP", "icon": "Landmark", "text": "Abolished the feudal system and distributed land among poor peasants; made education widespread and free; established the University of Peshawar; and achieved remarkable milestones in industrial development, construction of dams for electricity generation, establishment of public transport, road infrastructure, and factories."}, {"year": "1954", "label": "Federal Minister for Industries", "icon": "Atom", "text": "Laid the foundation for the Pakistan Atomic Energy Research Organization to initiate Pakistan's nuclear program."}, {"year": "1972–1977", "label": "Federal Minister for Interior", "icon": "IdCard", "text": "Made passports accessible to the general public, enabling Pakistanis to travel abroad, prosper by sending foreign remittances back to their families, and strengthen Pakistan's economy. He also gave Pakistanis their national identity by establishing the National Identity Card department (NADRA's predecessor) and laid the groundwork to eradicate corruption by creating the Federal Investigation Agency (FIA)."}]},
  constitution: seedConstitution,
  i18n: { ur: UR_PAGES },
  updatedAt: T0,
};

/* ── Central body (official office-bearers, in order of precedence) ─ */
const ldr = (id: string, order: number, o: Pick<Leader, "name" | "designation" | "rank" | "photo" | "bio"> & Partial<Leader>): Leader =>
  ({ ...base(id, order), level: "central", message: "", featured: false, socials: {}, ...o });
const PARTY = "Pakistan Muslim League (Qayyum) (KQK)";

export const seedLeaders: Leader[] = [
  ldr("ldr-president", 1, { name: "Syed M. Saqlain Abbas Bukhari", designation: "Party President, Pakistan Muslim League (Qayyum) (KQK)", rank: "president", photo: "/leaders/saqlain-abbas-bukhari.webp", featured: true,
    bio: "Syed Saqlain Abbas Bukhari began his practical politics in 2010 alongside his late father, Syed Faqir Hussain Bukhari — a senior and prominent politician and former President of the Pakistan Muslim League (Qayyum).\n\nFrom 21 January 2022 to 4 May 2024 he served the party as Central Senior Vice President, Youth President and Social Media Head.\n\nAfter the passing of former President Syed Faqir Hussain Bukhari on 6 March 2024, the party's office-bearers and workers elected him Party President at a Central Working Committee (CWC) meeting held on 5 May 2024. The Election Commission of Pakistan notified him as President on 14 November 2024." }),
  ldr("ldr-svp", 2, { name: "Rooh Niaz Khan", designation: "Central Senior Vice President", rank: "senior-vice-president", photo: "/leaders/rooh-niaz-khan.webp", featured: true, bio: `Central Senior Vice President of the ${PARTY}.` }),
  ldr("ldr-vp-barlas", 3, { name: "Amjad Hussain Barlas", designation: "Central Vice President", rank: "vice-president", photo: "/leaders/amjad-hussain-barlas.webp", featured: true, bio: `Central Vice President of the ${PARTY}.` }),
  ldr("ldr-vp-dino", 4, { name: "Dr Nabi Dino", designation: "Central Vice President", rank: "vice-president", photo: "/leaders/nabi-dino.webp", featured: true, bio: `Central Vice President of the ${PARTY}.` }),
  ldr("ldr-sg", 5, { name: "M. Akram Nadeem", designation: "Central Secretary General", rank: "secretary-general", photo: "/leaders/akram-nadeem.webp", featured: true, bio: `Central Secretary General of the ${PARTY}.` }),
  ldr("ldr-fin", 6, { name: "Syed M. Hasnain Abbas Bukhari", designation: "Central Finance Secretary", rank: "finance-secretary", photo: "/leaders/hasnain-abbas-bukhari.webp", bio: `Central Finance Secretary of the ${PARTY}.` }),
  ldr("ldr-info", 7, { name: "Col (R) Asad Mahmood", designation: "Central Information Secretary", rank: "information-secretary", photo: "/leaders/asad-mahmood.webp", bio: `Central Information Secretary of the ${PARTY}.` }),
  ldr("ldr-dy-info", 8, { name: "Faisal Anwer Bhatti", designation: "Central Deputy Information Secretary", rank: "deputy-information-secretary", photo: "/leaders/faisal-anwer-bhatti.webp", bio: `Central Deputy Information Secretary of the ${PARTY}.` }),
  ldr("ldr-js-khurram", 9, { name: "Khurram Shahzad", designation: "Central Joint Secretary", rank: "joint-secretary", photo: "/leaders/khurram-shahzad.webp", bio: `Central Joint Secretary of the ${PARTY}.` }),
  ldr("ldr-js-samana", 10, { name: "Samana Batool", designation: "Central Joint Secretary", rank: "joint-secretary", photo: "/leaders/samana-batool.webp", bio: `Central Joint Secretary of the ${PARTY}.` }),
  ldr("ldr-js-ramzan", 11, { name: "M. Ramzan Javed", designation: "Central Joint Secretary", rank: "joint-secretary", photo: "/leaders/ramzan-javed.webp", bio: `Central Joint Secretary of the ${PARTY}.` }),
  ldr("ldr-advisor-zahid", 12, { name: "Advocate Syed Zahid Abbas", designation: "Coordinator & Legal Advisor to the President", rank: "advisor", photo: "/leaders/zahid-abbas.webp", bio: `Coordinator and Legal Advisor to the President of the ${PARTY}.` }),
];

/* ── History (placeholders) ─────────────────────────────────────── */
export const seedHistory: HistoryEvent[] = seedHistoryV2;

/* ── News (sample items) ────────────────────────────────────────── */
const art = (
  id: string,
  order: number,
  o: Omit<NewsArticle, "id" | "order" | "createdAt" | "updatedAt" | "status">,
): NewsArticle => ({ ...base(id, order), ...o });

export const seedNews: NewsArticle[] = [
  art("nws-pr-20261203", 0, {
    slug: "president-saqlain-bukhari-ppp-army-in-politics",
    title: "PPP Brought the Army into Politics, Says President Syed Saqlain Abbas Bukhari",
    description: "In a press release from the party's Media Cell, President Syed Saqlain Abbas Bukhari said the People's Party, which claims to champion democracy, began bringing the army and intelligence agencies into politics.",
    content:
      "Islamabad — President of the Pakistan Muslim League (Qayyum), Syed Saqlain Abbas Bukhari, has said that the Pakistan People's Party, which claims to champion democracy, is the very originator of bringing the army into politics.\n\nHe said the People's Party calls itself the greatest standard-bearer of democracy, yet it was the party's own founder, Zulfiqar Ali Bhutto, who began bringing the army and intelligence agencies into politics.\n\nThe statement was issued by the Media Cell of the Pakistan Muslim League (Qayyum), Central Secretariat, and shared on the party's official X and Facebook pages.",
    featuredImage: "/brand/campaign-emblem.webp",
    thumbnail: "/brand/campaign-emblem.webp",
    category: "press-release",
    author: "Media Cell, PML (Qayyum)",
    publishedAt: "2026-12-03",
    tags: ["press release", "President"],
    featured: true,
  }),
  art("nws-ecp", 0, {
    slug: "ecp-notifies-syed-saqlain-abbas-bukhari-president",
    title: "ECP Notifies Syed Saqlain Abbas Bukhari as Party President",
    description: "The Election Commission of Pakistan has officially notified Syed Saqlain Abbas Bukhari as President of the Pakistan Muslim League (Qayyum).",
    content:
      "On 14 November 2024 the Election Commission of Pakistan officially notified Syed Saqlain Abbas Bukhari as President of the Pakistan Muslim League (Qayyum).\n\nHe was elected the new President at a representative meeting of the party's Central Working Committee (CWC) on 5 May 2024, following the passing of Syed Faqir Hussain Bukhari.\n\nSyed Saqlain Abbas Bukhari is carrying forward the ideological mission and vision of Quaid-e-Azam Muhammad Ali Jinnah, Khan Abdul Qayyum Khan and Syed Faqir Hussain Bukhari.",
    featuredImage: "/brand/campaign-emblem.webp",
    thumbnail: "/brand/campaign-emblem.webp",
    category: "press-release",
    author: "Central Secretariat",
    publishedAt: "2024-11-14",
    tags: ["ECP", "leadership"],
    featured: true,
  }),
  art("nws-cwc", 0, {
    slug: "cwc-elects-syed-saqlain-abbas-bukhari",
    title: "Central Working Committee Elects Syed Saqlain Abbas Bukhari as President",
    description: "Following the passing of Syed Faqir Hussain Bukhari, the party's CWC elected a new President at a representative meeting.",
    content:
      "Following the passing of Syed Faqir Hussain Bukhari on 6 March 2024, a representative meeting of the Pakistan Muslim League (Qayyum) Central Working Committee was held on 5 May 2024, at which Syed Saqlain Abbas Bukhari was elected the party's new President.",
    featuredImage: IMG.hall,
    thumbnail: IMG.hall,
    category: "announcement",
    author: "Central Secretariat",
    publishedAt: "2024-05-05",
    tags: ["CWC", "leadership"],
    featured: false,
  }),
  art("nws-1", 1, {
    slug: "nationwide-membership-drive-launched",
    title: "Nationwide Membership Drive Launched",
    description: "The party has opened online and in-person membership registration across all provinces, inviting citizens to join the movement.",
    content:
      "The central secretariat has announced a nationwide membership drive, opening registration through the party's new digital platform as well as district offices.\n\nCitizens aged 18 and above who believe in the Constitution of Pakistan and the democratic process are invited to apply. Applications are reviewed by the secretariat, and approved members receive an official membership number.\n\n## How to apply\n\nApplicants can complete the online form, upload a passport-size photograph and track their application using the Application ID issued on submission.\n\n> Every member strengthens our voice. This is an open invitation to every Pakistani who wants to serve.",
    featuredImage: IMG.crowdSea,
    thumbnail: IMG.crowdSea,
    category: "announcement",
    author: "Central Secretariat",
    publishedAt: "2026-11-28",
    tags: ["membership", "organisation"],
    featured: true,
  }),
  art("nws-2", 2, {
    slug: "central-executive-committee-meeting",
    title: "Central Executive Committee Meets in Islamabad",
    description: "Office-bearers reviewed organisational progress, the membership campaign and the party's programme for the coming year.",
    content:
      "The Central Executive Committee met at the central secretariat in Islamabad to review organisational progress across provinces.\n\nThe meeting discussed the expansion of district chapters, the youth and women wings, and the party's public welfare programme. Provincial presidents presented reports on membership growth.\n\n## Decisions\n\nThe committee approved a schedule of district conventions and directed all chapters to complete their organisational updates through the new digital platform.",
    featuredImage: IMG.hall,
    thumbnail: IMG.hall,
    category: "news",
    author: "Information Secretary",
    publishedAt: "2026-11-20",
    tags: ["CEC", "Islamabad"],
    featured: false,
  }),
  art("nws-3", 3, {
    slug: "statement-on-digital-platform",
    title: "Press Release: Party Launches Official Digital Platform",
    description: "The new platform brings leadership, news, media, social channels and membership together in one place.",
    content:
      "The party today launched its official digital platform, designed to make information and membership accessible to every citizen.\n\nThe platform includes the party's leadership, history, vision and mission, a news and media centre, and a membership application system with status tracking.\n\nAll official announcements will be published on the platform and shared through the party's verified social media channels.",
    featuredImage: IMG.faisalWide,
    thumbnail: IMG.faisalWide,
    category: "press-release",
    author: "Media Cell",
    publishedAt: "2026-11-12",
    tags: ["press release", "digital"],
    featured: true,
  }),
  art("nws-4", 4, {
    slug: "youth-convention-announced",
    title: "Youth Convention Announced for Students and Young Professionals",
    description: "The Youth Wing will host a convention on education, skills and employment for young Pakistanis.",
    content:
      "The party's Youth Wing has announced a convention focused on education, skills development and employment.\n\nStudents and young professionals will take part in panel discussions and policy workshops, and their recommendations will be submitted to the Central Executive Committee.",
    featuredImage: IMG.street,
    thumbnail: IMG.street,
    category: "event",
    author: "Youth Wing",
    publishedAt: "2026-11-05",
    tags: ["youth", "event"],
    featured: false,
  }),
  art("nws-5", 5, {
    slug: "independence-day-ceremony",
    title: "Flag-Hoisting Ceremony Held at Central Secretariat",
    description: "Members gathered to renew their pledge to the ideals of Pakistan and the service of its people.",
    content:
      "Party members, workers and office-bearers gathered at the central secretariat for a flag-hoisting ceremony.\n\nSpeakers paid tribute to the founders of Pakistan and renewed the party's commitment to unity, faith and discipline.",
    featuredImage: IMG.flagMountain,
    thumbnail: IMG.flagMountain,
    category: "event",
    author: "Central Secretariat",
    publishedAt: "2026-08-14",
    tags: ["national day"],
    featured: false,
  }),
  art("nws-6", 6, {
    slug: "district-organisers-notified",
    title: "District Organisers Notified for Punjab and ICT",
    description: "The secretariat has notified new district organisers to coordinate membership and community programmes.",
    content:
      "Following consultations with provincial leadership, the secretariat has notified district organisers for Punjab and the Islamabad Capital Territory.\n\nOrganisers will coordinate membership verification, community welfare activities and local conventions.",
    featuredImage: IMG.minar,
    thumbnail: IMG.minar,
    category: "announcement",
    author: "Secretary General",
    publishedAt: "2026-07-30",
    tags: ["organisation", "Punjab", "ICT"],
    featured: false,
  }),
];

/* ── Media ──────────────────────────────────────────────────────── */
const med = (id: string, order: number, o: Omit<MediaItem, "id" | "order" | "createdAt" | "updatedAt" | "status">): MediaItem => ({ ...base(id, order), ...o });
export const seedMedia: MediaItem[] = [
  med("med-1", 1, { type: "image", title: "Faisal Mosque at Dusk", caption: "Islamabad — the capital where our secretariat serves.", captionUrdu: "اسلام آباد — خدمت کا مرکز", category: "Events", album: "Islamabad", src: IMG.faisalDay, featured: true, date: "2026-11-01" }),
  med("med-2", 2, { type: "image", title: "Minar-e-Pakistan", caption: "Where the resolution for Pakistan was passed.", captionUrdu: "مینارِ پاکستان — قراردادِ پاکستان کی یادگار", category: "Heritage", album: "Lahore", src: IMG.minar, featured: true, date: "2026-10-12" }),
  med("med-3", 3, { type: "image", title: "Our Flag, Our Pride", caption: "Unity under one flag.", captionUrdu: "ایک پرچم، ایک قوم", category: "National Days", album: "Independence", src: IMG.flagAir, featured: true, date: "2026-08-14" }),
  med("med-4", 4, { type: "video", title: "Membership Drive — Message to the Nation", caption: "Add a YouTube link or upload a video from Admin → Media.", category: "Videos", album: "Campaigns", thumbnail: IMG.crowdSea, videoUrl: "", featured: true, date: "2026-11-28" }),
  med("med-5", 5, { type: "image", title: "Badshahi Mosque Gateway", caption: "Lahore's heritage.", category: "Heritage", album: "Lahore", src: IMG.badshahiGate, featured: false, date: "2026-09-02" }),
  med("med-6", 6, { type: "image", title: "Party Convention", caption: "Members and workers at a party gathering.", captionUrdu: "کارکنان کا اجتماع", category: "Conventions", album: "Conventions", src: IMG.crowdAerial, featured: true, date: "2026-10-20" }),
  med("med-7", 7, { type: "video", title: "Youth Convention Highlights", caption: "Highlights from the youth convention.", category: "Videos", album: "Youth Wing", thumbnail: IMG.street, videoUrl: "", featured: false, date: "2026-11-06" }),
  med("med-9", 9, { type: "video", title: "Press Conference — Central Secretariat", caption: "Office-bearers brief the media. Add the YouTube link from Admin → Media.", category: "Press Conference", album: "Press", thumbnail: IMG.hall, videoUrl: "", featured: false, date: "2026-11-21" }),
  med("med-10", 10, { type: "video", title: "Party Anthem — Pakistan Zindabad", caption: "Official party anthem. Add the YouTube link from Admin → Media.", category: "Party Anthems", album: "Anthems", thumbnail: IMG.flagRange, videoUrl: "", featured: false, date: "2026-08-14" }),
  med("med-8", 8, { type: "image", title: "Islamabad by Night", caption: "The capital lights up.", category: "Events", album: "Islamabad", src: IMG.faisalNight, featured: false, date: "2026-07-01" }),
];

/* ── Social posts ───────────────────────────────────────────────── */
const soc = (id: string, order: number, o: Omit<SocialPost, "id" | "order" | "createdAt" | "updatedAt" | "status">): SocialPost => ({ ...base(id, order), ...o });
export const seedSocial: SocialPost[] = [
  // Posts taken from the party's official accounts: x.com/PMLQayyumofcial and the "PML Qayyum Offical" Facebook page.
  soc("soc-x-20261203", 1, { platform: "x", postType: "image", title: "Press Release — President Syed Saqlain Abbas Bukhari", caption: "The People's Party, which claims to champion democracy, is the very originator of bringing the army into politics, says Qayyum League President Syed Saqlain Bukhari. He said the PPP calls itself democracy's greatest standard-bearer, yet it was the party's own founder, Zulfiqar Ali Bhutto, who began bringing the army and intelligence agencies into politics.", description: "Issued by the Media Cell, Pakistan Muslim League (Qayyum), Central Secretariat.", image: "/brand/campaign-emblem.webp", externalUrl: "https://x.com/PMLQayyumofcial", date: "2026-12-03", featured: true }),
  soc("soc-fb-20261203", 2, { platform: "facebook", postType: "image", title: "Press Release — Media Cell", caption: "President Syed Saqlain Abbas Bukhari: the People's Party, which claims to champion democracy, was the first to bring the army and intelligence agencies into politics.", description: "Posted on the official \"PML Qayyum Offical\" Facebook page. Read the full press release on Facebook.", image: "/brand/campaign-emblem.webp", externalUrl: "https://www.facebook.com/share/1A3wEGz46z/", date: "2026-12-03", featured: true }),
  soc("soc-x-20261202", 3, { platform: "x", postType: "text", title: "New Provinces Statement", caption: "New provinces should be created on administrative grounds, not on the basis of language.", description: "", externalUrl: "https://x.com/PMLQayyumofcial", date: "2026-12-02", featured: true }),
  soc("soc-fb-page", 4, { platform: "facebook", postType: "text", title: "Official Facebook Page", caption: "The official \"Pakistan Muslim League Qayyum\" Facebook page — political party, Islamabad. Contact: 0333 5725148 · pmlqayyumofficial@gmail.com", description: "Follow for press releases, statements and party news.", externalUrl: "https://www.facebook.com/share/1A3wEGz46z/", date: "2026-12-01", featured: false }),
  soc("soc-wa-channel", 6, { platform: "whatsapp", postType: "text", title: "PML Qayyum Official — WhatsApp Channel", caption: "Official channel of the Pakistan Muslim League (Qayyum), the party of Khan Abdul Qayyum Khan. President: Syed Saqlain Abbas Bukhari. Slogan: Hum Sab Ka Pakistan. Election symbol: the Gun. Follow for updates from the party's Media Cell.", description: "", externalUrl: "https://whatsapp.com/channel/0029Va9sKJY2ER6YlDfCXq2L", date: "2026-12-04", featured: false }),
  soc("soc-x-profile", 5, { platform: "x", postType: "text", title: "PML Qayyum Official on X", caption: "Official X account of the Pakistan Muslim League (Qayyum), active since September 2021.", description: "", externalUrl: "https://x.com/PMLQayyumofcial", date: "2026-12-01", featured: false }),
];

/* ── Admin profile (demo only) ──────────────────────────────────── */
export const seedProfile: AdminProfile = {
  username: "Admin",
  displayName: "Site Administrator",
  email: "",
  role: "admin",
  theme: "light",
  prefs: { compactTables: false, landing: "/PML!@dm!n73", showActivity: true },
};

export const seedCollections: Collections = {
  leaders: withUr(seedLeaders, UR_LEADERS),
  history: withUr(seedHistory, UR_HISTORY),
  news: withUr(seedNews, UR_NEWS),
  media: withUr(seedMedia, UR_MEDIA),
  social: withUr(seedSocial, UR_SOCIAL),
  applications: [],
  messages: [],
  activity: [],
  policies: withUr(seedPolicies, UR_POLICIES),
  publications: withUr(seedPublications, UR_PUBLICATIONS),
  wings: withUr(seedWings, UR_WINGS),
  talent: [],
};
