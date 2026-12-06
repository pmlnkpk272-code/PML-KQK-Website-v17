<div align="center">

# 🕊️ Pakistan Muslim League (KQK) — Official Digital Platform

**Developed by [Syed Muhammad Tayyab](https://syed-m-tayyab-portfolio.netlify.app/)**

*Awam Ka Pakistan • Hum Sab Ka Pakistan* &nbsp;·&nbsp; پاکستان زندہ باد

Next.js 16 · React 19 · TypeScript · Tailwind CSS 4 · PostgreSQL (Neon) · Vercel Blob · Framer Motion · GSAP · Three.js / R3F

**Full-stack website:** public site + secure admin CMS, one shared database — every edit is live for every visitor.

</div>

---

## ✨ What's inside

| Area | Highlights |
|---|---|
| **Public website** | Home, About, Vision & Principles, History (1906 → today), Leadership, Party Wings, Party Constitution, Manifesto, News (+ article pages), Media Gallery (photos, videos, press conferences, party anthems), Publications, Social Media, Membership, Talent Bank, Contact |
| **Homepage** | 15 sections, each reorderable or hideable from the admin: cinematic hero, news ticker, quick links, leadership intro, photo carousel with English and Urdu captions, about, manifesto priority tiles, vision, historical journey with heritage leaders, latest news, press updates and publications, featured initiative, media highlights, membership CTA (3D emblem), social |
| **Heritage** | Quaid-e-Azam Muhammad Ali Jinnah, Allama Iqbal, Liaquat Ali Khan and Khan Abdul Qayyum Khan, plus a dated timeline from the founding of the All-India Muslim League (Dhaka, 1906) to PML (Qayyum) in 1970 and today |
| **Admin `/PML!@dm!n73`** | Dashboard with charts · Website settings (live hero preview, ticker, featured initiative) · Homepage sections · About, Heritage & Constitution · Leadership · History · News · Media · Social Media CMS · Publications (PDF upload) · Manifesto · Party Wings · Membership review · Talent Bank inbox (CSV) · Messages inbox · Settings |
| **Publishing workflow** | Draft → Published → Unpublished → Archived, with a live preview in every editor. The public site shows **published content only** |
| **Bilingual (English / اردو)** | One-click EN ⇄ اردو switch in the header (remembered per visitor). Urdu switches the whole site to right-to-left with Noto Nastaliq Urdu: every label, button, form, validation message and date, plus all content. Admin editors have an **اردو tab** with an RTL live preview; any field left blank falls back to English |
| **Single source of truth** | Every page reads from one central store, so changing the President's photo once updates the homepage, Leadership page and modals. Changes also sync across open browser tabs |
| **Membership** | Validated form (CNIC auto-format, age ≥ 18, photo preview), Application ID, status tracker, admin approve/reject with auto-generated `PML-KQK-YYYY-0001` numbers, CSV export |

## 🏛️ Party identity

- **Name:** Pakistan Muslim League – KQK, also known as Pakistan Muslim League (Qayyum), PML (Qayyum), Qayyum League and PML (Q)
- **President:** Syed Saqlain Abbas Bukhari (elected by the CWC on 5 May 2024; notified by the ECP on 14 November 2024)
- **Election symbol:** Gun (بندوق) · **Motto:** ہم سب کا پاکستان
- **Brand assets** (`public/brand/`): `logo.webp/png` (party seal, also used as the favicon), `election-symbol.webp`, `campaign-emblem.webp`, `monuments-skyline.webp`. Replace them from Admin → Website Settings, or swap the files.
- The history timeline and heritage leaders follow the official party record, in English and Urdu.

## 🎨 Design system — taken from the original form

The original `index.html` membership form is the source of truth:

| Token | Value | Use |
|---|---|---|
| `--green-deep` | `#0a3d1f` | Primary · headers, nav, footer |
| `--green-mid` | `#155d30` | Buttons, focus rings |
| `--green-light` | `#1e7d40` | Logo ring gradient |
| `--gold` | `#c8993a` | Secondary · borders, accents |
| `--gold-light` | `#e8bc60` | Highlights on dark |
| `--gold-pale` | `#f5e9cc` | Declaration box, chips |
| `--cream` | `#faf7f0` | Page background + Islamic geometric pattern |
| Fonts | Playfair Display · EB Garamond · Noto Nastaliq Urdu · Inter (admin UI) | |

The tokens live in `src/app/globals.css`. Primary and secondary colors can be changed in **Admin → Website Settings**; the lighter tints are derived automatically with `color-mix()`.

## 🚀 Deploy & run

**Deploy on Vercel:** push to GitHub → import in Vercel → **Storage → Neon → Connect** → Redeploy. No environment variables
to type. Tables, the party's content and the encryption key are created automatically on first start; first sign-in is
**Admin / PMLKQK@2027** and must be changed immediately. Full steps: **[DEPLOY-VERCEL.md](DEPLOY-VERCEL.md)**.

Run locally (Node.js 20.9+, any PostgreSQL):

```bash
npm install
echo DATABASE_URL=postgres://user:pass@localhost:5432/pmlkqk > .env.local   # any PostgreSQL
npm run dev                  # http://localhost:3000
npm run build && npm start   # production
```

## 🗄️ How data works

- **Database (PostgreSQL):** website content (`items`, `singletons`), membership applications, messages, Talent Bank,
  admin account, sessions, sign-in history, activity log, page views. Created and seeded on first start (`src/lib/server/db.ts`).
- **Public pages** are rendered on the server with the published content (cached, refreshed the instant an admin saves).
- **Admin dashboard** loads everything after sign-in and saves each change to the server in the background
  (“Saving… / All changes saved”). If the server rejects a change, the dashboard reloads the server's copy.
- **Files** (pictures, videos, documents) are stored in the database in 2 MB chunks and streamed back (with range support for
  video), cached by Vercel's CDN. Connect a Vercel Blob store instead if you prefer (optional).
- **Views summary** counts every visitor's page views on the server (Pakistan time; robots not counted).

## 🔐 Admin access & security

The admin dashboard is not linked anywhere on the public site. Open it at `/PML!@dm!n73`, or type `PML!@dm!n73` on any
page. The first account is **Admin / PMLKQK@2027** (or `ADMIN_PASSWORD` if set); only its hash is in the code, and the
dashboard refuses to open until a new password is chosen.

- Password checked on the server (scrypt hash); **5 wrong attempts lock sign-in for 15 minutes** (doubling on repeat, max 24 h);
  failed attempts per network are limited too.
- Optional **two-step verification** with an authenticator app.
- HttpOnly, Secure, SameSite=Strict session cookie; 8 h limit, 2 h idle timeout; “sign out other devices”.
- CSRF protection (Origin check + custom header), strict **Content-Security-Policy with nonces**, HSTS, frame blocking.
- Applicants' personal data **encrypted with AES-256-GCM**; full CNIC never stored; duplicate CNIC blocked with a keyed fingerprint;
  applicant photos private to admins; status checks reveal no personal data.
- Server-side validation of every change (no `javascript:` links), rate-limited public forms with honeypots, upload type/size allow-lists.
- Sign-in history and activity log in Admin → Settings / Dashboard.

Full list: [DEPLOY-VERCEL.md → Security built in](DEPLOY-VERCEL.md#security-built-in).

## 🌐 Languages

- UI strings: `t("English text")` → `src/lib/i18n-ur.ts`. To translate a new string, add a line to that dictionary.
- Content: each record carries `i18n.ur` with Urdu versions of its fields, and `localize()` merges it over English. Admins edit it from the **اردو** tab in each editor, from Website Settings → *Urdu version*, and from About, Heritage & Constitution → *Urdu version*.
- The admin dashboard itself stays in English (LTR).

## 🗂️ Project structure

```
src/
├── app/
│   ├── (site)/              # Public routes + shared Navbar/Footer
│   ├── PML!@dm!n73/         # Admin routes (hidden, sign-in required)
│   ├── api/v1/              # Server API: auth, public forms, admin (snapshot, sync, uploads, security, backup)
│   └── layout.tsx           # Loads live content from the database
├── proxy.ts                 # Content-Security-Policy with a per-request nonce
├── components/              # admin / home / site / views / ui
└── lib/
    ├── server/              # Server only: db, auth, crypto, rate limits, content, public forms, uploads
    ├── data/                # types, seed (initial content), store (client cache), sync, repository, hooks, migrate
    ├── api/client.ts        # fetch wrapper for the site's API
    ├── storage/media.ts     # uploads to Vercel Blob (+ reading files saved by older versions)
    └── auth/                # client session + role/permission matrix
```

## ℹ️ Notes

- **Social media.** "Publish" updates this website only. Posting to Facebook, X or YouTube needs their official APIs.
- **Photos** that are not the party's own still load from Unsplash (free licence); replace them with party photography over time.

## ✅ Tested (v16)

- All public routes at 1440 px and 375 px: no console errors, no horizontal overflow, no CSP violations.
- End-to-end against PostgreSQL: membership stored encrypted, duplicate CNIC refused, status check without personal data;
  contact/Talent Bank saved; admin edits visible to another browser immediately; approval reaches the applicant.
- Security: 401 without session, 403 for cross-site and header-less requests, lock after 5 wrong passwords (423),
  HttpOnly/SameSite cookie, 2FA on/off with replay protection, weak passwords refused, `javascript:` links rejected,
  `.html` attachments refused, private applicant photos.
- Old-version browser content uploaded to the server and shown to every visitor.

---

<div align="center"><sub>Developed by <b><a href="https://syed-m-tayyab-portfolio.netlify.app/">Syed Muhammad Tayyab</a></b> · <a href="https://github.com/Syed-Muhammad-Tayyab">github.com/Syed-Muhammad-Tayyab</a></sub></div>
