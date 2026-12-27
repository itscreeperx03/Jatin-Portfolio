# Jatin Rabha Portfolio

A responsive developer portfolio built with **React**, **Vite**, and **Framer Motion**, featuring an isolated portrait + rotating sci-fi planet Hero centerpiece, interactive space-journey About section, **Space Bubble Shooter** mini-game, and a contact form backed by **Cloudflare Workers** + **Cloudflare D1**.

## Run locally

Install dependencies and start the Vite development server (includes `/api/contact` storing test submissions locally in `.vite/contact-messages.json`):

```bash
npm install
npm run dev
```

Preview the production build locally via Vite (`npm run preview`) or the standalone Node server (`npm start`):

```bash
npm run build
npm start
```

If you have Wrangler installed, you can test the Cloudflare Worker with local D1 persistence:

```bash
npm run build
npx wrangler d1 migrations apply portfolio-contact-db --local
npx wrangler dev
```

## Deploying to Cloudflare Workers + D1 (GitHub Integration)

1. **Create your Cloudflare D1 Database:**
   - In the [Cloudflare Dashboard](https://dash.cloudflare.com/) → **Storage & Databases** → **D1 SQL Database** → **Create** → name it `portfolio-contact-db` (or run `npx wrangler d1 create portfolio-contact-db`).
   - Copy the generated **Database ID** into `wrangler.toml` (`database_id = "..."`).
2. **Apply the Database Migration (`migrations/0001_create_contact_messages.sql`):**
   - Via CLI:
     ```bash
     npx wrangler d1 migrations apply portfolio-contact-db --remote
     ```
   - Or open **portfolio-contact-db → Console** in the Cloudflare Dashboard and execute the SQL in `migrations/0001_create_contact_messages.sql`.
3. **Connect GitHub Repository to Cloudflare Workers:**
   - Open **Workers & Pages** → **Create** → **Import a repository** (GitHub) and select `Jatin-Portfolio`.
   - **Production branch:** `main`
   - **Build command:** `npm run build`
   - **Deploy command:** `npx wrangler deploy`
   - **Root directory:** `/` (leave empty)
4. **Verify Binding:**
   - `wrangler.toml` binds `portfolio-contact-db` as `DB` automatically. In **Worker → Settings → Bindings**, confirm `DB` is bound to `portfolio-contact-db`.

### Reading Saved Messages in the Cloudflare Dashboard
1. Log in to the [Cloudflare Dashboard](https://dash.cloudflare.com/).
2. Navigate to **Storage & Databases** → **D1 SQL Database** → **`portfolio-contact-db`**.
3. Use either option:
   - **Visual Table Browser:** Click the **Tables** tab → select **`contact_messages`** to browse visitor names, emails, subjects, messages, and `submitted_at` timestamps.
   - **SQL Console:** Open the **Console** tab and run:
     ```sql
     SELECT id, name, email, subject, message, submitted_at
     FROM contact_messages
     ORDER BY submitted_at DESC;
     ```

### How Cloudflare Workers Routing & Caching Work
- **`wrangler.toml`**: Configures `main = "worker/index.js"`, `migrations_dir = "migrations"`, `[[d1_databases]]` (`binding = "DB"`), `[assets]` (`directory = "./dist"`, `binding = "ASSETS"`), `not_found_handling = "single-page-application"`, and `run_worker_first = ["/api/*"]`.
- **`worker/index.js`**: Handles `POST /api/contact` (via `server/contactCore.js`, validating payloads and inserting into `contact_messages` on `env.DB`), `GET /api/health` (`d1Configured` check), API `404`s, and asset delegation to `env.ASSETS.fetch(request)`.
- **`public/_headers`**: Applies 1-year immutable caching to hashed `/assets/*` bundles, `must-revalidate` to `/` and `/index.html`, and standard security headers.

## Project structure

```text
Jatin-Portfolio/
├── index.html                  # HTML entry point for Vite
├── package.json                # npm scripts and React / Framer Motion dependencies
├── vite.config.js              # Vite build chunking & dev/preview API middleware
├── wrangler.toml               # Cloudflare Workers + Static Assets + D1 binding config
├── server.js                   # Optional standalone Node preview server
├── migrations/
│   └── 0001_create_contact_messages.sql # D1 schema for `contact_messages`
├── worker/
│   └── index.js                # Cloudflare Worker (`fetch` handler for `/api/*`, `env.DB`, `env.ASSETS`)
├── public/
│   └── _headers                # Edge caching & security headers for Workers Static Assets
├── server/
│   ├── contactCore.js          # Pure Web-runtime validation, spam guard, & D1 insert logic
│   └── contactService.js       # Node/Vite wrapper with local JSON D1 test adapter
├── assets/
│   └── images/                 # WebP portrait cutout, favicon, & SVG illustrations
├── styles/
│   ├── tokens.css              # Design tokens (colors, spacing, radii, motion)
│   ├── base.css                # Reset, typography, focus states, layout wrap
│   ├── components.css          # Navigation, hero, cards, modal, arcade, form, footer
│   ├── animations.css          # Shared motion styling & layered portrait/planet styles
│   └── responsive.css          # Responsive mobile/tablet/landscape & reduced-motion rules
└── src/
    ├── main.jsx                # React root mount & stylesheet imports
    ├── App.jsx                 # App layout with lazy-loaded modals & MotionConfig
    ├── data/                   # Portfolio profile, project data, & journey milestones
    ├── game/                   # Pure bubble shooter engine & Web Audio synth effects
    ├── motion/                 # Shared Framer Motion springs, easings, & variants
    ├── utils/                  # Device performance helpers
    └── components/             # UI sections, hologram planet, cockpit loader, modals, & form
```
