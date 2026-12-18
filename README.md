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
- Project and partnership inquiry form, stored in Supabase
- Newsletter signup in the footer, stored in Supabase

## Stack

- Next.js App Router with `output: "export"`
- React 19, TypeScript, Tailwind CSS 3
- Supabase Postgres with row level security
- Netlify static hosting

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

Open the Supabase SQL editor and run `supabase/schema.sql`. It creates the tables and their policies. The project database is already populated with the same data that lives in `src/lib/seed.ts`.

| Table | Public access |
| --- | --- |
| `products` | read |
| `services` | read |
| `posts` | read |
| `team_members` | read |
| `inquiries` | insert only |
| `subscribers` | insert only |

The anon key can insert inquiries and subscribers, and cannot read them back. The contact form writes to `inquiries` with role `project` or `partnership`. The footer form writes to `subscribers`.

Inquiry fields: `handle` stores the company or project name, `audience_scale` stores the project or partnership type, and `budget` stores the project budget.

## Build and deploy

```bash
npm run build
```

The static site is written to `out/`. Upload that folder to Netlify. The Fubrio Netlify project is not linked to GitHub; deploys are uploaded from `out/`.

## Content updates

Edit rows in the Supabase table editor, then run a new build and deploy. Changes to products, services, posts and team members appear after the next deploy. Inquiries and subscribers are written live without a rebuild.
