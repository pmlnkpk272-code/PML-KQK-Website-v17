# Changelog — PML (KQK) Website

**Developed by [Syed Muhammad Tayyab](https://syed-m-tayyab-portfolio.netlify.app/)**

Every delivery is numbered: `PML-KQK-Website-vN.zip`.

## v17 — Deploy from GitHub with no setup
- **Only a database is needed**: connect Neon in Vercel's Storage tab and redeploy — no environment variables to type
- **Uploaded pictures, videos and documents are stored in the database** (2 MB chunks, streamed back with video seeking and CDN caching); Vercel Blob is now optional
- The **encryption key is generated automatically** on first start (`DATA_ENCRYPTION_KEY` optional)
- **Starting admin login Admin / PMLKQK@2027**, and the dashboard requires choosing a new password before anything else
- Sign-in page shows a clear **“Database not connected”** guide when the database is missing; the public site still shows its content meanwhile
- Works with the database variables set by Neon, Vercel Postgres, Supabase or Prisma Postgres; connection settings in the URL (sslmode, channel_binding) handled automatically
- v16 databases upgrade automatically

## v16 — Full-stack: live shared data, real security
- **Every change is now live for every visitor.** Content, membership applications, messages, Talent Bank entries, page views and the admin account are stored in a PostgreSQL database (Neon on Vercel); pictures, videos and documents in Vercel Blob storage. No more “data stored in this browser” — the “Frontend demo” wording is gone everywhere
- Database tables and the party's current content are created automatically on first start; deployment guide in `DEPLOY-VERCEL.md`
- **Admin sign-in checked on the server** (scrypt-hashed password, no password hash in the website code any more). After **5 wrong attempts sign-in is locked for 15 minutes** (30 min, 1 h … up to 24 h on repeats), with attempts-left warnings and a countdown; failed attempts per network are limited too
- Optional **two-step verification** (Google/Microsoft Authenticator) with replay protection; emergency switch `ADMIN_DISABLE_2FA`
- HttpOnly, Secure, SameSite=Strict session cookie, 8-hour limit and 2-hour idle timeout; password change signs out other devices; **sign-in history** and **signed-in devices** in Settings
- Strict Content-Security-Policy with per-request nonces, HSTS, frame blocking, Permissions-Policy, CSRF protection on every change
- Applicants' personal data **encrypted (AES-256-GCM)**; full CNIC never stored; **one application per CNIC**; applicant photos visible only to admins; status checks show the status only
- Server re-validates every admin change (rejects `javascript:` and other unsafe links); public forms rate-limited with honeypots; uploads admin-only with type/size allow-lists
- Dashboard shows “Saving… / All changes saved”; views summary now counts every visitor (Pakistan time)
- **Settings → “Content saved in this browser” → Upload to server**: publishes edits made in the earlier version (with their pictures and files) in one click
- Backup downloads/restores website content from the server
- **Syed Faqir Hussain Bukhari**: full biography — “Leader of the People · Leader of the Muslim League · Leader of the Laborers” — MSF, Youth Wing, Labor Wing (25 years), PML-Q, revival of PML (Qayyum), with timeline and closing prayer; English on the English site, Urdu on the Urdu site
- Order of precedence: **Overseas Branch Presidents and Overseas Branch Secretaries removed** (10 ranks now)

## v15 — "PML Qayyum — Major Key Role for Pakistan"
- New section pinned directly under the home-page hero, and shown on the History page: Khan-e-Azam Khan Abdul Qayyum Khan's six milestones under the leadership of Quaid-e-Azam — 1947 KP accession, liberation of Azad Kashmir, Gilgit-Baltistan, Chief Minister of NWFP (1947–1953), Federal Minister for Industries (1954, Atomic Energy Research Organization) and Federal Minister for Interior (1972–1977: passports, ID cards, FIA)
- Portraits of the Quaid and Khan Abdul Qayyum Khan with a link to the full biography; English on the English site, Urdu on the Urdu site
- Editable in Admin → About, Heritage & Constitution (title, subtitle, milestones, icons, order, Urdu); can be moved or hidden in Admin → Homepage Sections

## v14 — Views summary, new admin address, Qayyum Khan biography
- Admin dashboard: **Views summary** — page views and visits for today, the last 7 days, the last 30 days and the last 12 months, with trend vs. the previous period, a daily (30 days) / monthly (12 months) chart and the most viewed pages. In this frontend version counts are kept in the browser; connect a server or analytics service to count every visitor
- Admin address changed to `/PML!@dm!n73` (typing `PML!@dm!n73` on any page also opens it); `/!@dm!n` and `/admin` now return "page not found"
- Removed the mobile numbers 0300-9471796 and 0321-9471796 from the site; the office landline 051-2758311 remains
- Khan-e-Azam Khan Abdul Qayyum Khan: full biography with a seven-point timeline (1947 KP referendum, Azad Kashmir, Gilgit-Baltistan, Chief Minister of NWFP, Atomic Energy Research Organization, Interior Minister — passports, ID cards, FIA — and party leadership 1958–1981) — English on the English site, Urdu on the Urdu site
- Heritage cards now open a full-biography window; admin can add a timeline and closing paragraph for any heritage leader

## v13 — YouTube, WhatsApp Channel & Instagram
- Official YouTube (@pmlqayyumofficial3102), WhatsApp Channel (PML Qayyum Official) and Instagram (@pmlqayyumofficial) added alongside Facebook and X — in the footer and page icons, the home page "Follow Us" cards, and the Social Media page
- Instagram added as a full platform: icon, colour, admin link and handle fields, and an Instagram-style post preview
- Social Media page: YouTube and Instagram columns with a "Subscribe / Follow" card until posts are added in Admin → Social
- WhatsApp Channel post using the channel's own description (English & Urdu)
- Tracking parameters removed from the links you shared (YouTube `si=`, Instagram `dmpr=`)
- One shared list of accounts now feeds the header, footer, home page and Social Media page

## v12 — Developer link
- "Syed Muhammad Tayyab" in the website footer, the admin footer, the README and this changelog now links to the portfolio: https://syed-m-tayyab-portfolio.netlify.app/ (opens in a new tab)

## v11 — Fix: hydration warning
- Fixed the "attributes of the server rendered HTML didn't match" console error: the opening-screen script marks `<html>` before React loads, so `<html>` now has `suppressHydrationWarning`
- Added `metadataBase` (NEXT_PUBLIC_SITE_URL, default https://www.pmlkqk.com.pk) so share previews use absolute links and the dev warning is gone

## v10 — Manifesto, Constitution, President's biography & opening screen
- Manifesto page rebuilt from the official Urdu manifesto (منشور): the Quaid's 11 August 1947 principles, then 23 sections — agriculture, industry & energy, workers' rights, communications, education, health, social welfare, women's rights, minorities, financial policy, local government, police & justice, district, provincial and federal government, technocracy, military service, foreign & defence policy, public–private partnership, gender equality, the National Action Plan, media and corruption — in English and Urdu, with the full manifesto as a PDF download
- Constitution page now summarises the official PML (KQK) Constitution 2021–2022 chapter by chapter (18 chapters, English and Urdu), with the full scanned constitution as a PDF download
- Both PDFs reduced in size for the web (constitution 13.9 MB → 4.2 MB, manifesto 5.8 MB → 1.9 MB)
- President Syed Saqlain Abbas Bukhari's biography: politics since 2010, Central Senior Vice President, Youth President and Social Media Head (21 Jan 2022 – 4 May 2024), elected President by the CWC on 5 May 2024
- Official office address and numbers from the constitution: Office No. 10, 5th Floor, Trade Centre, Gulberg Green, Islamabad · 0300-9471796 · 0321-9471796 · 051-2758311 · info@pmlkqk.com.pk
- Opening screen (about 4 seconds, once per visit): party seal, name, the leadership poster, a waving flag, the slogan and "اتحاد، ایمان، نظم و ضبط، خدمت"; Skip button and Esc to close
- Manifesto menu shows the first six sections plus "All manifesto sections"

## v9 — Full-screen hero, heritage portraits & post attachments
- Hero back to the full-screen layout: the Pakistan Muslim League (Qayyum) banner fills the screen with the text on top; the framed poster is removed
- Sardar Abdur Rab Nishtar's portrait added; heritage cards now use a portrait frame so heads and caps are never cut off
- Social posts: optional thumbnail for text posts, and optional document attachments in any common format (PDF, Word, Excel, CSV, PowerPoint, ZIP, images…, up to 25 MB each) with download buttons on the Social Media page. Files that could run code (.html, .js, .exe…) are blocked
- Post avatars use the party seal; X posts show the real handle @PMLQayyumofcial

## v8 — Hidden admin, new hero & party banner
- Admin link removed from the website; the dashboard now lives at `/!@dm!n` (typing `!@dm!n` on any page also opens it). `/admin` no longer exists
- New admin login; the login screen no longer shows any credentials, and only a password hash is kept in the code
- Hero: the "Awam Ka Pakistan, Hum Sab Ka Pakistan" poster replaces the night photo, shown in full beside rewritten, plainer hero text (English and Urdu)
- New "Party Banner" section under the hero with the Pakistan Muslim League (Qayyum) artwork; editable and reorderable in Admin

## v7 — President photo & new slogan
- President portrait re-framed on the home page and Leadership page (full head and shoulders, no cropping)
- New slogan everywhere: Awam Ka Pakistan • Hum Sab Ka Pakistan (عوام کا پاکستان • ہم سب کا پاکستان), replacing "Serve • Integrity • Progress"
- Portraits across the site now favour the face when cropped

## v6 — Office-bearers, wings & party structure
- Central body with official photos, in order of precedence: President Syed M. Saqlain Abbas Bukhari, Senior Vice President, Vice Presidents, Secretary General, Finance Secretary, Information & Deputy Information Secretaries, Joint Secretaries, Coordinator & Legal Advisor to the President
- Ranks follow the party order: President → Senior VP → VP → Secretary General → Chief Organizer → Additional Secretaries → Finance → Information → Organizing → Overseas Branch Presidents → Overseas Branch Secretaries → Joint Secretaries
- Party structure: Central, Provincial, Divisional, District, Tehsil and Union Council bodies for Punjab, KP, Sindh, Balochistan, GB, AJK and ICT
- Wings page rebuilt with the 13 wings (Women, Youth, Lawyers, Labour, Ulema & Mashaikh, Medical, Kisan, Students, Minorities, Human Rights, Traders, Social Service, Cultural), each with central and provincial bodies
- Heritage portraits: Quaid-e-Azam, Allama Iqbal, Liaquat Ali Khan, Chaudhry Khaliquzzaman, Khan Abdul Qayyum Khan, Syed Faqir Hussain Bukhari
- Admin → Leadership: rank, body/level, province, division/district/tehsil/UC name and wing for every office-bearer
- Chairman placeholder removed

## v5 — Official social media
- Official Facebook page and X account (@PMLQayyumofcial) linked in the header, footer, home social section and Social Media page
- Platforms without an account (YouTube, WhatsApp channel) are hidden until a link is added in Admin
- Real posts from the party's accounts: 3 Dec 2026 press release, 2 Dec 2026 new-provinces statement, page profiles (English + Urdu)
- 3 Dec 2026 Media Cell press release added to News
- Contact address from the Facebook page: Trade Centre, Gulberg Green, Islamabad
- Admin: Facebook page name, X handle and social intro fields (with Urdu)
- Parliamentarians section removed (page, menu, footer link, admin); old links redirect to Leadership

## v4 — Official identity & history
- Official party seal used as the logo (navbar, footer, favicon, admin, membership form)
- Election symbol (Gun / بندوق) spotlight, "Seal, Symbol & Motto" section, campaign emblem
- Monuments skyline illustration above the footer
- Official history timeline (1906 → ECP notification, 14 Nov 2024) and heritage presidents
- President Syed Saqlain Abbas Bukhari; party names, 1970/1977 results, motto ہم سب کا پاکستان
- ECP and CWC news items; all new content in English and Urdu

## v3 — Bilingual English / اردو
- EN ⇄ اردو switch, right-to-left layout, Noto Nastaliq Urdu
- All UI strings, forms, validation and dates translated; Urdu versions of all content
- اردو tab with RTL live preview in every admin editor; English fallback
- Fix: editor fields no longer lose focus while typing

## v2 — Party-portal sections
- News ticker, quick links, photo carousel (English + Urdu captions), manifesto tiles, press updates & publications, featured initiative
- New pages: Manifesto, Party Wings, Parliamentarians, Publications, Constitution, Talent Bank; press conferences & party anthems in Media
- Heritage leaders (Quaid-e-Azam → Khan Abdul Qayyum Khan) and history from 1906
- Admin modules for every new section; Talent Bank inbox with CSV export

## v1 — Initial build
- Next.js public website (10 pages) built on the original membership form's colours
- Centralised admin CMS with draft/publish workflow and live preview
- Membership system with approval, membership numbers and CSV export
- Walkthrough video
