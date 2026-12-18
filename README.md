# Fubrio Landing Page

The Fubrio creator partnerships site. Built with Next.js 15 (static export), Tailwind CSS and Supabase.

Live at https://fubrio.in

## What is in the site

- Hero with creator and brand calls to action, live stats from the database
- Two service pillars, an interactive five step process
- Creator roster and brand list with search, niche filters and full roster dialog
- Collaboration model, verified review carousel with full review wall
- Mission, vision, values, founder and team dialog
- Contact form for creators and brands, stored in Supabase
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

The build reads creators, brands, reviews and team members from Supabase at build time. If the database is not reachable, it falls back to the seed data in `src/lib/seed.ts`.

## Database

Open the Supabase SQL editor and run `supabase/schema.sql`. It creates the tables and their policies. Seed rows are already inside `src/lib/seed.ts`, and the project database is populated with the same data:

| Table | Public access |
| --- | --- |
| `creators` | read approved rows |
| `brands` | read |
| `reviews` | read approved rows |
| `team_members` | read |
| `inquiries` | insert only |
| `subscribers` | insert only |

The anon key can insert inquiries and subscribers, and cannot read them back. The contact form writes to `inquiries`. The footer form writes to `subscribers`.

## Build and deploy

```bash
npm run build
```

The static site is written to `out/`. Upload that folder to Netlify, or deploy it with the Netlify CLI. The Fubrio Netlify project is not linked to GitHub; deploys are uploaded from `out/`.

## Content updates

Edit rows in the Supabase table editor, then run a new build and deploy. Changes to creators, brands, reviews and team members appear after the next deploy. Inquiries and subscribers are written live without a rebuild.
