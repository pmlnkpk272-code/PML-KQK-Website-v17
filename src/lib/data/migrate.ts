/**
 * Upgrades data saved by earlier versions (v1–v15) to the current shape.
 * Used on the server when an administrator imports content that an older version saved in the browser.
 */
import type { CollectionName, Collections, SingletonName, Singletons } from "./types";
import { seedCollections, seedPages, seedProfile, seedSettings } from "./seed";

type DataMap = Collections & Singletons;
type Key = CollectionName | SingletonName;

export const SEED: DataMap = {
  ...seedCollections,
  settings: seedSettings,
  pages: seedPages,
  profile: seedProfile,
};

/** Merge stored singletons over seed so newly added fields always exist. */
export function hydrate<K extends Key>(key: K, stored: DataMap[K] | undefined): DataMap[K] {
  if (stored === undefined) return SEED[key];
  // v6: leaders now carry rank/level, and the wing list follows the party constitution — replace pre-v6 placeholder data.
  if (key === "leaders" && Array.isArray(stored) && !(stored as unknown as { rank?: string }[]).some((l) => l.rank)) return SEED[key];
  if (key === "wings" && Array.isArray(stored) && !(stored as unknown as { id: string }[]).some((w) => w.id === "wng-ulema")) return SEED[key];
  // v10: the official manifesto replaces the six placeholder policies
  if (key === "policies" && Array.isArray(stored) && !(stored as unknown as { id: string }[]).some((p) => p.id === "pol-agriculture")) return SEED[key];
  // v10: the President's full biography replaces the short v6 text if it was never edited
  if (key === "leaders" && Array.isArray(stored)) {
    const seedPres = (SEED.leaders as unknown as { id: string; bio: string; i18n?: unknown }[]).find((x) => x.id === "ldr-president");
    stored = (stored as unknown as { id: string; bio: string; i18n?: unknown }[]).map((l) =>
      l.id === "ldr-president" && seedPres && l.bio.startsWith("Syed Saqlain Abbas Bukhari was elected President") ? { ...l, bio: seedPres.bio, i18n: seedPres.i18n } : l,
    ) as unknown as DataMap[K];
  }
  // v16: the two overseas ranks were retired — keep those people as members
  if (key === "leaders" && Array.isArray(stored)) {
    stored = (stored as unknown as { rank?: string }[]).map((l) => (l.rank === "overseas-president" || l.rank === "overseas-secretary" ? { ...l, rank: "member" } : l)) as unknown as DataMap[K];
  }
  if (Array.isArray(SEED[key])) {
    // carry seed translations onto saved records that predate bilingual support
    const seedById = new Map((SEED[key] as unknown as { id: string; i18n?: unknown }[]).map((x) => [x.id, x]));
    return (stored as unknown as { id: string; i18n?: unknown }[]).map((x) =>
      x.i18n === undefined && seedById.get(x.id)?.i18n ? { ...x, i18n: seedById.get(x.id)!.i18n } : x,
    ) as unknown as DataMap[K];
  }
  const seed = SEED[key] as unknown as Record<string, unknown>;
  const merged: Record<string, unknown> = { ...seed, ...(stored as unknown as Record<string, unknown>) };
  for (const [k, v] of Object.entries(seed)) {
    if (v && typeof v === "object" && !Array.isArray(v) && merged[k] && typeof merged[k] === "object") {
      merged[k] = { ...(v as object), ...(merged[k] as object) };
    }
  }
  if (key === "profile") {
    // v8: new admin login and admin address
    delete merged.passwordHash;
    const prefs = merged.prefs as { landing?: string } | undefined;
    // v14: admin moved again, from /!@dm!n to /PML!@dm!n73
    if (prefs?.landing && /^\/!@dm!n(\/|$)/.test(prefs.landing)) merged.prefs = { ...prefs, landing: prefs.landing.replace(/^\/!@dm!n/, "/PML!@dm!n73") };
    if (prefs?.landing?.startsWith("/admin")) merged.prefs = { ...prefs, landing: prefs.landing.replace(/^\/admin/, "/PML!@dm!n73") };
  }
  if (key === "pages") {
    // v10: the official constitution replaces the placeholder summary if it was never edited
    const c = merged.constitution as { intro?: string } | undefined;
    if (c?.intro?.startsWith("The party constitution defines our name")) {
      merged.constitution = seed.constitution;
      const ur = (merged.i18n as { ur?: Record<string, unknown> } | undefined)?.ur;
      const seedUr = (seed.i18n as { ur?: Record<string, unknown> } | undefined)?.ur;
      if (ur && seedUr) merged.i18n = { ...(merged.i18n as object), ur: { ...ur, constitution: seedUr.constitution } };
    }
    // v15: Urdu text for the new "Major Key Role" section on pages saved before it existed
    {
      const ur = (merged.i18n as { ur?: Record<string, unknown> } | undefined)?.ur;
      const seedUr = (seed.i18n as { ur?: Record<string, unknown> } | undefined)?.ur;
      if (ur && !ur.keyRole && seedUr?.keyRole) merged.i18n = { ...(merged.i18n as object), ur: { ...ur, keyRole: seedUr.keyRole } };
    }
    // v14: full biography of Khan-e-Azam Khan Abdul Qayyum Khan (replaces the short v4 entry if never edited)
    {
      const seedH = (seed.heritage as { name: string }[]).find((x) => x.name.includes("Abdul Qayyum Khan"));
      const hs = (merged.heritage as { name: string; text: string }[]) ?? [];
      const idx = hs.findIndex((x) => x.name === "Khan Abdul Qayyum Khan" && x.text.startsWith("Elected President of the Muslim League on 30 March 1958"));
      if (seedH && idx >= 0) {
        merged.heritage = hs.map((x, i) => (i === idx ? { ...seedH, photo: (x as { photo?: string }).photo || (seedH as { photo?: string }).photo } : x));
        const ur = (merged.i18n as { ur?: { heritage?: unknown[] } } | undefined)?.ur;
        const seedUrH = ((seed.i18n as { ur?: { heritage?: unknown[] } } | undefined)?.ur?.heritage ?? [])[(seed.heritage as unknown[]).indexOf(seedH)];
        if (ur?.heritage && seedUrH) merged.i18n = { ...(merged.i18n as object), ur: { ...ur, heritage: ur.heritage.map((x, i) => (i === idx ? seedUrH : x)) } };
      }
    }
    // v16: full biography of Syed Faqir Hussain Bukhari (replaces the short v4 entry if never edited)
    {
      const seedH = (seed.heritage as { name: string }[]).find((x) => x.name === "Syed Faqir Hussain Bukhari");
      const hs = (merged.heritage as { name: string; text: string }[]) ?? [];
      const idx = hs.findIndex((x) => x.name === "Syed Faqir Hussain Bukhari" && x.text.startsWith("Elected Party President on 25 October 2020"));
      if (seedH && idx >= 0) {
        merged.heritage = hs.map((x, i) => (i === idx ? { ...seedH, photo: (x as { photo?: string }).photo || (seedH as { photo?: string }).photo } : x));
        const ur = (merged.i18n as { ur?: { heritage?: unknown[] } } | undefined)?.ur;
        const seedUrH = ((seed.i18n as { ur?: { heritage?: unknown[] } } | undefined)?.ur?.heritage ?? [])[(seed.heritage as unknown[]).indexOf(seedH)];
        if (ur?.heritage && seedUrH) merged.i18n = { ...(merged.i18n as object), ur: { ...ur, heritage: ur.heritage.map((x, i) => (i === idx ? seedUrH : x)) } };
      }
    }
    // fill heritage portraits added in v6 into heritage lists saved before them
    const seedHeritage = (seed.heritage as { name: string; photo: string }[]) ?? [];
    merged.heritage = ((merged.heritage as { name: string; photo: string }[]) ?? []).map((h) => (h.photo ? h : { ...h, photo: seedHeritage.find((x) => x.name === h.name)?.photo ?? "" }));
  }
  if (key === "settings") {
    // v13: YouTube, WhatsApp channel and Instagram — fill links that earlier versions left empty
    const soc = merged.social as Record<string, string>;
    const seedSoc = seed.social as Record<string, string>;
    for (const k of ["youtube", "whatsappChannel", "instagram", "youtubeHandle", "instagramHandle", "whatsappName"]) if (!soc[k]) soc[k] = seedSoc[k];
    merged.social = soc;
    // v14: the two mobile numbers are no longer published
    const c14 = merged.contact as { otherPhones?: string[] };
    if (c14.otherPhones) merged.contact = { ...c14, otherPhones: c14.otherPhones.filter((x) => !["0300-9471796", "0321-9471796"].includes(x.trim())) };
    // v10: official office address from the party constitution
    const contact = merged.contact as Record<string, unknown>;
    if (contact.address === "Trade Centre, Gulberg Green, Islamabad, Pakistan") {
      merged.contact = { ...contact, address: (seed.contact as Record<string, unknown>).address };
      const ur = (merged.i18n as { ur?: Record<string, Record<string, unknown>> } | undefined)?.ur;
      const seedUr = (seed.i18n as { ur?: Record<string, Record<string, unknown>> } | undefined)?.ur;
      if (ur?.contact && seedUr?.contact) merged.i18n = { ...(merged.i18n as object), ur: { ...ur, contact: { ...ur.contact, address: seedUr.contact.address } } };
    }
    // v8: new hero poster and wording, if the old defaults were never edited
    const hero = merged.hero as Record<string, string>;
    if (hero.heading === "Serving the Nation with") {
      merged.hero = { ...(seed.hero as object), background: hero.background?.includes("1705609312569") ? (seed.hero as Record<string, string>).background : hero.background };
      const ur = (merged.i18n as { ur?: Record<string, unknown> } | undefined)?.ur;
      const seedUr = (seed.i18n as { ur?: Record<string, unknown> } | undefined)?.ur;
      if (ur && seedUr) merged.i18n = { ...(merged.i18n as object), ur: { ...ur, hero: seedUr.hero } };
    } else if (hero.background === "/brand/hero-awam-ka-pakistan.webp") {
      // v9: party banner becomes the full-screen hero; the framed poster is retired
      merged.hero = { ...hero, background: (seed.hero as Record<string, string>).background };
      const b = merged.banner as { image?: string } | undefined;
      if (b?.image === "/brand/banner-pml-qayyum.webp") merged.banner = { ...b, image: "/brand/hero-awam-ka-pakistan.webp" };
      merged.homeSections = ((merged.homeSections as { id: string; visible: boolean }[]) ?? []).map((x) => (x.id === "banner" ? { ...x, visible: false } : x));
    } else if (hero.background?.includes("1705609312569")) merged.hero = { ...hero, background: (seed.hero as Record<string, string>).background };
    // v7: new party slogan replaces the old one if it was never customised
    if (merged.slogan === "Serve • Integrity • Progress") merged.slogan = seed.slogan;
    if (merged.urduTagline === "ہم سب کا پاکستان") merged.urduTagline = seed.urduTagline;
    const ur = (merged.i18n as { ur?: Record<string, unknown> } | undefined)?.ur;
    if (ur && (ur.slogan === "خدمت • دیانت • ترقی" || ur.urduTagline === "ہم سب کا پاکستان")) {
      const seedUr = (seed.i18n as { ur: Record<string, unknown> }).ur;
      merged.i18n = { ...(merged.i18n as object), ur: { ...ur, slogan: ur.slogan === "خدمت • دیانت • ترقی" ? seedUr.slogan : ur.slogan, urduTagline: ur.urduTagline === "ہم سب کا پاکستان" ? seedUr.urduTagline : ur.urduTagline } };
    }
    const sections = (merged.homeSections as { id: string }[]) ?? [];
    const seedSections = (seed.homeSections as { id: string }[]) ?? [];
    const missing = seedSections.filter((x) => !sections.some((y) => y.id === x.id));
    if (missing.length) {
      const list = [...sections];
      for (const m of missing) {
        const at = seedSections.findIndex((x) => x.id === m.id); // place it where the seed has it
        const prev = seedSections[at - 1]?.id;
        const idx = prev ? list.findIndex((x) => x.id === prev) : -1;
        list.splice(idx >= 0 ? idx + 1 : list.length, 0, m);
      }
      merged.homeSections = list;
    }
    // v5: replace the generic placeholder social links from earlier builds with the official accounts
    const PLACEHOLDERS = ["https://www.facebook.com/", "https://x.com/", "https://www.youtube.com/", "https://www.whatsapp.com/channel/"];
    const social = { ...(merged.social as Record<string, string>) };
    const seedSocial = seed.social as Record<string, string>;
    for (const k of Object.keys(seedSocial)) if (PLACEHOLDERS.includes(social[k])) social[k] = seedSocial[k];
    merged.social = social;
  }
  return merged as unknown as DataMap[K];
}

