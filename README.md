# Fubrio Landing Page

The Fubrio studio site. Fubrio is an independent software studio and digital technology company in India. We build websites, apps, games, Discord bots and AI tools for clients, and we run our own products: FubriOne, Deoid and Bloom.

Live at https://fubrio.in

## What is in the site

- Hero with project and partnership calls to action, stats from the database
- Two service pillars and an interactive five step process
- Products and services tabs: FubriOne, Deoid, Bloom, and eight service areas
- Product detail dialog and full product list
- Studio journal carousel with a reader dialog and full notes wall
- Mission, vision, values, founder and team dialog
- Project and partnership inquiry form, stored in Supabase, with an automatic confirmation email
- Newsletter signup in the footer, stored in Supabase
- Unsubscribe page at `/unsubscribe` for every newsletter email

## Admin dashboard

Admin sign in is at https://fubrio.in/admin with `hello@fubrio.in` or `nithincrazy081563@gmail.com`.
Staff sign in is at https://fubrio.in/staff and only shows the sections and actions the admin allows.

Sections: Overview, Emails, Orders and inquiries, Notes, Products, Services, Team, Subscribers, Newsletter, Staff, Audit log, Settings.

### Emails (Gmail inbox)

- Mail sent to @fubrio.in addresses still lands in the owner's Gmail through ImprovMX.
- Settings, then Email, holds the Gmail connection: Google OAuth client ID and secret, a Connect Gmail button and the redirect URI `https://fubrio.in/api/gmail/callback`.
- The API reads Gmail with read only access and keeps only messages sent to @fubrio.in addresses. A sync runs on inbox open, every 60 seconds while the inbox is open, and every 2 minutes from pg_cron.
- Replies go out through Resend from `hello@fubrio.in` with `In-Reply-To` and `References` headers and the same thread ID, so they arrive as real replies in the same conversation. Sent replies are saved in Sent.
- Inbox tools: labels, star, archive, unread and starred filters, search, bulk read or unread, bulk archive, bulk delete and thread grouping.
- Attachments: received files come from Gmail on demand; sent files are stored in the private Supabase Storage bucket `attachments` and served by the API after an auth check.
- Compose supports To, Cc, Bcc, attachments, the AI writer, reply mode and improving a draft.
- Orders and inquiries has a Reply button on each order. It opens Compose prefilled and marks the order as replied after the send.

### Newsletter

- New newsletter section in the admin: write a subject, preview text and letter, save a draft, send a test to one address, then send to every active subscriber.
- Formatting: blank line for paragraphs, `##` heading, `-` list, `>` quote, `**bold**`, `[text](url)` links.
- Every send includes a personal unsubscribe link and `List-Unsubscribe` headers.
- Campaign history keeps sent newsletters with date, delivered count and failed count. Drafts can be edited and deleted. Sent letters can be deleted and their saved copy edited, but not sent again.

### Alerts

- Settings, then Alerts: Telegram bot token and chat ID (with Find chat ID after sending /start to the bot) and an optional Discord webhook. Send test buttons for both.
- Alerts fire on new orders with full details, new received mail, new newsletter subscribers and sent newsletter campaigns. Toggles turn each type off.
- Orders, subscribers and mail reach `/api/notify` through database triggers (`notify_row_change`); the API formats the message and calls Telegram and Discord.

### Audit log

- New Audit log section shows who changed which record and when, with filters by record type, person and text.
- Database triggers on notes, products, services, team, orders, subscribers, emails, staff and newsletters write to `audit_log`. Read and star changes on emails are skipped to keep the log useful.
- The actor is the signed in admin or staff email, or `system` for service work.

### Staff

- Admin adds staff with email, passkey and per section permissions, including read only presets.
- New permission sections: Newsletter (view, create, edit, delete, send) and Audit log (view).
- Staff can reply from Orders only when they have email send permission.

## Stack

- Next.js App Router with `output: "export"`
- React 19, TypeScript, Tailwind CSS 3
- Supabase Postgres with row level security, Supabase Storage for sent attachments
- Netlify static hosting plus one Netlify function for `/api/*`
- Resend for sending, Google Gmail API for reading the studio inbox

## Local setup

```bash
npm install
cp .env.example .env
npm run dev
```

Open http://localhost:3000.

Set these values in `.env`:

```bash
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
```

The build reads products, services, journal posts and team members from Supabase at build time. If the database is not reachable, it falls back to the seed data in `src/lib/seed.ts`.

## Database

Run `supabase/schema.sql` on a new project, then `supabase/migrations/20261219_admin_upgrade.sql`.
The migration needs the `staff`, `emails`, `app_settings`, `internal_config` tables and the `is_admin` and `staff_can` helpers that were added for the admin dashboard.

| Table | Public access |
| --- | --- |
| `products` | read |
| `services` | read |
| `posts` | read |
| `team_members` | read |
| `inquiries` | insert only |
| `subscribers` | insert only |
| `newsletters` | signed in admin or permitted staff |
| `audit_log` | signed in admin or permitted staff, read only |

Inquiry fields: `handle` stores the company or project name, `audience_scale` stores the project or partnership type, and `budget` stores the project budget.

## API function

`netlify/functions/api.mjs` is a classic handler that serves all `/api/*` routes through `public/_redirects`. The handler is split into small modules next to it: `lib.mjs` (shared helpers), `email.mjs`, `gmail.mjs`, `alerts.mjs`, `newsletters.mjs` and `admin.mjs`. Put every `.mjs` file from `netlify/functions/` in the function zip.

Routes: health, email send, sync, inbound, confirm, attachment, gmail connect, callback, sync, disconnect, newsletters, unsubscribe, notify, alerts test, alerts chat id, ai, staff, settings.

Netlify site env: `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` (non secret variables). Resend, Google and Telegram secrets live in the Supabase `app_settings` table and are only read by the function.

## Build and deploy

```bash
npm run build
```

The static site is written to `out/`. The Fubrio Netlify project is not linked to GitHub; deploys are uploaded from `out/`.

```bash
cd netlify/functions && python3 -c "import zipfile,glob; z=zipfile.ZipFile('/tmp/api.zip','w',zipfile.ZIP_DEFLATED); [z.write(f,f) for f in sorted(glob.glob('*.mjs'))]; z.close()" && cd ../..
node scripts/deploy.mjs /tmp/api.zip
```

`scripts/deploy.mjs` needs `NETLIFY_ACCESS_TOKEN`.

## Content updates

Edit rows in the admin dashboard or Supabase table editor, then run a new build and deploy for products, services, posts and team members. Inquiries, subscribers, newsletters and email are live without a rebuild.
