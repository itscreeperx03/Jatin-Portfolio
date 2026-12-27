# Jatin Rabha Portfolio

A responsive developer portfolio built with **React**, **Vite**, and **Framer Motion**, featuring an isolated portrait + rotating sci-fi planet Hero centerpiece, interactive space-journey About section, **Space Bubble Shooter** mini-game, and direct email delivery via **Cloudflare Workers** + **Resend**.

## Run locally

Install dependencies and start the Vite development server (includes `/api/contact` and `/api/health` middleware):

```bash
npm install
npm run dev
```

Preview the production build locally via Vite (`npm run preview`) or the built-in Node server (`npm start`):

```bash
npm run build
npm start
```

If you have Wrangler installed, you can test the exact Cloudflare Workers build (`worker/index.js` + `dist/` Static Assets) locally:

```bash
npm run build
npx wrangler dev
```

## Deploying to Cloudflare Workers (GitHub Integration)

This repository is configured for **Cloudflare Workers with Static Assets** (`wrangler.toml` + `worker/index.js`):

1. **Connect Repository:**
   - Open the [Cloudflare Dashboard](https://dash.cloudflare.com/) → **Workers & Pages** → **Create** → **Import a repository** (GitHub).
   - Select your GitHub account and choose `Jatin-Portfolio`.
2. **Configure Build & Deploy Commands:**
   - **Production branch:** `main`
   - **Build command:** `npm run build`
   - **Deploy command:** `npx wrangler deploy`
   - **Root directory:** `/` (leave empty)
3. **Configure Secrets & Environment Variables (Contact Form Email Delivery):**
   In **Worker → Settings → Variables and Secrets**:
   - `RESEND_API_KEY` *(Secret)*: Your Resend API key from [resend.com/api-keys](https://resend.com/api-keys).
   - `CONTACT_FROM_EMAIL` *(Text variable)*: Sender address verified in Resend (for example `Portfolio Contact <contact@yourdomain.com>`, or `Portfolio Contact <onboarding@resend.dev>` for initial Resend testing).
   - `CONTACT_TO_EMAIL` *(Text variable)*: `itscreeperx03@gmail.com`.
4. **Deploy:**
   - Click **Save and Deploy**. Every future push to `main` builds `dist/`, uploads static edge assets, and publishes `worker/index.js`.

### How Cloudflare Workers Routing & Caching Are Configured
- **`wrangler.toml`**: Configures `main = "worker/index.js"`, `[assets]` (`directory = "./dist"`, `binding = "ASSETS"`), `not_found_handling = "single-page-application"` for client-side SPA refreshes, and `run_worker_first = ["/api/*"]` so API routes invoke the Worker directly while static HTML, JS, CSS, and WebP/SVG assets serve directly from Cloudflare’s edge network.
- **`worker/index.js`**: Handles `POST /api/contact` (via `server/contactCore.js`, zero `node:*` built-ins), `GET /api/health`, API 404s, and fallback asset delegation to `env.ASSETS.fetch(request)`.
- **`public/_headers`**: Applies 1-year immutable caching to hashed `/assets/*` bundles, `must-revalidate` to `/` and `/index.html`, and standard security headers (`X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options`).

## Local Email Configuration (`.env`)

Copy `.env.example` to `.env` for local testing (`npm run dev`, `npm run preview`, or `npm start`):

```env
RESEND_API_KEY=re_xxxxxxxxx
CONTACT_FROM_EMAIL="Portfolio Contact <onboarding@resend.dev>"
CONTACT_TO_EMAIL=itscreeperx03@gmail.com
```

- Visitor messages are delivered to `CONTACT_TO_EMAIL` (`itscreeperx03@gmail.com` by default) with the visitor's email set as `reply_to`.
- Never expose `RESEND_API_KEY` in client code or `VITE_*` variables.
- If `RESEND_API_KEY` is missing, `/api/contact` returns `503 Service Unavailable` and the UI shows an explicit configuration notice instead of a false success message.

## Project structure

```text
Jatin-Portfolio/
├── index.html                  # HTML entry point for Vite
├── package.json                # npm scripts and React / Framer Motion dependencies
├── vite.config.js              # Vite build chunking & dev/preview API middleware
├── wrangler.toml               # Cloudflare Workers + Static Assets (`dist`) configuration
├── server.js                   # Optional standalone Node production server
├── worker/
│   └── index.js                # Cloudflare Worker (`fetch` handler for `/api/*` & `env.ASSETS`)
├── public/
│   └── _headers                # Edge caching & security headers for Workers Static Assets
├── server/
│   ├── contactCore.js          # Pure Web-runtime validation, spam guard, & Resend builder
│   └── contactService.js       # Node/Vite wrapper around contactCore.js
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
