# Deploying to Vercel — PML (KQK) Website v17

Developed by Syed Muhammad Tayyab

A full-stack website: content, membership applications, messages, Talent Bank, page views, uploaded
pictures/documents and the admin account are all stored in **one Postgres database**. Whatever the admin
changes is saved on the server and shown to every visitor immediately.

**The only thing to set up is the database — no environment variables to type.**

---

## Step 1 — Put the code on GitHub

1. Unzip `PML-KQK-Website-v17.zip`.
2. Upload the **contents** of the folder to a GitHub repository, so that `package.json` is at the top
   level of the repository (not inside another folder).
   - If `package.json` ends up inside a sub-folder, set Vercel → Settings → Build and Deployment →
     **Root Directory** to that folder.

## Step 2 — Import into Vercel

Vercel → **Add New → Project** → choose the repository → **Deploy** (all settings stay default; Vercel
detects Next.js).

## Step 3 — Connect the database (one time, about 1 minute)

1. Open the project → **Storage** tab → **Create Database** → **Neon** (Serverless Postgres) → **Continue**.
2. Choose the **Free** plan, region **Singapore (ap-southeast-1)** — closest to Pakistan → **Create**.
3. On the next screen keep all environments ticked → **Connect**.
4. **Deployments** → the latest deployment → **⋯ → Redeploy**.

That's all. On the first visit the website creates its tables, loads the party's content (leaders,
history, manifesto, constitution, news, media, social posts, wings, settings) and generates its own
encryption key.

> Already connected a database for v16? Nothing to do — v17 upgrades it automatically on first start.

## Step 4 — First sign-in

1. Open `https://<your-site>/PML!@dm!n73` (or type `PML!@dm!n73` on any page).
2. Sign in with username **Admin** and password **PMLKQK@2027**.
3. The website asks you to **choose your own password** before the dashboard opens. After that the
   starting password no longer works.
4. Recommended: **Settings → Two-step verification** (Google/Microsoft Authenticator).
5. Edits you made in the old browser-only version? Open **Settings** in that same browser and click
   **Content saved in this browser → Upload to server**.

## Step 5 — Domain

Settings → Domains → add `www.pmlkqk.com.pk` and follow the DNS instructions. HTTPS is automatic.

---

## Check it works

| Check | Expected |
|---|---|
| Sign-in page shows a red **“Database not connected”** box | Step 3 not done, or not redeployed after it |
| Edit something in the admin, open the site on your phone | The change is there |
| Dashboard top bar | **All changes saved** |
| Upload a picture in Media | It appears on the public site |

## Optional settings (Settings → Environment Variables)

| Name | When |
|---|---|
| `DATA_ENCRYPTION_KEY` | Extra protection: keeps the encryption key outside the database. Set it **before the first start** (or never), because data encrypted with the generated key can't be read with a different key. Generate: `node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"` |
| `ADMIN_PASSWORD` | Use your own starting password instead of the default (only read when no admin exists yet). |
| `BLOB_READ_WRITE_TOKEN` | Connect a **Vercel Blob** store (Storage → Blob → Public) to keep files on Vercel's file CDN instead of the database — useful if you upload many large videos (Neon Free has 0.5 GB). |
| `ADMIN_DISABLE_2FA=true` | Emergency only, if the authenticator phone is lost. Remove it again afterwards. |

## Security built in

- Password checked on the server (scrypt hash); **5 wrong attempts lock sign-in for 15 minutes** (30 min,
  1 h … up to 24 h on repeats); failed attempts from one network are limited too; the starting password must
  be replaced on first sign-in.
- Optional two-step verification (authenticator codes, no replay).
- HttpOnly, Secure, SameSite=Strict session cookie; 8-hour limit, 2-hour idle timeout; password change
  signs out other devices; sign-in history and signed-in devices in Settings.
- CSRF protection, strict Content-Security-Policy with per-request nonces, HSTS, frame blocking.
- Applicants' personal data encrypted (AES-256-GCM); full CNIC never stored; one application per CNIC;
  applicant photos visible only to admins; status checks show the status only.
- Server-side validation of every admin change; rate-limited public forms with honeypots; upload type and
  size allow-lists (images 8 MB, videos 60 MB, documents 25 MB; `.html`, `.js`, `.exe` etc. refused).

## Forgot the admin password?
Neon console → **SQL Editor** → run `DELETE FROM admins;` → sign in again with **Admin / PMLKQK@2027** and
choose a new password. Content is not affected.

## Running locally
```bash
npm install
echo DATABASE_URL=postgres://user:pass@localhost:5432/pmlkqk > .env.local
npm run dev
```
