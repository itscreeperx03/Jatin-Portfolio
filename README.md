# Jatin Rabha Portfolio

A responsive developer portfolio built with **React**, **Vite**, and **Framer Motion** animations, featuring an interactive space-journey About section, **Space Bubble Shooter** mini-game, and direct contact form powered by **Cloudflare Pages Functions** + **Resend**.

## Run locally

Install dependencies and start the Vite development server (includes `/api/contact` and `/api/health` middleware):

```bash
npm install
npm run dev
```

Preview the production build locally via Vite (`npm run preview`) or the Node server (`npm start`):

```bash
npm run build
npm start
```

If you have Wrangler installed, you can also test the exact Cloudflare Pages build and Functions locally:

```bash
npm run build
npx wrangler pages dev dist
```

## Deploying to Cloudflare Pages (GitHub Integration)

This repository is ready for zero-config **Cloudflare Pages** deployment via GitHub:

1. **Connect Repository:**
   - Open the [Cloudflare Dashboard](https://dash.cloudflare.com/) → **Workers & Pages** → **Create** → **Pages** → **Connect to Git**.
   - Select your GitHub account and choose `Jatin-Portfolio`.
2. **Configure Build Settings:**
   - **Framework preset:** `None` (or `Vite`)
   - **Production branch:** `main`
   - **Build command:** `npm run build`
   - **Build output directory:** `dist`
   - **Root directory:** `/` (leave empty)
3. **Configure Environment Variables (Contact Form Email Delivery):**
   In **Settings → Environment variables** (add for both **Production** and **Preview** if desired):
   - `RESEND_API_KEY` *(Secret)*: Your Resend API key from [resend.com/api-keys](https://resend.com/api-keys).
   - `CONTACT_FROM_EMAIL`: Sender address verified in Resend (for example `Portfolio Contact <contact@yourdomain.com>`, or `Portfolio Contact <onboarding@resend.dev>` for initial Resend testing).
   - `CONTACT_TO_EMAIL`: Recipient inbox (`itscreeperx03@gmail.com`).
4. **Deploy:**
   - Click **Save and Deploy**. Every future `git push` to `main` automatically triggers a new production build, updates static edge assets (`dist/`), and publishes the Cloudflare Pages Functions (`functions/api/contact.js` and `functions/api/health.js`).

### How Cloudflare Pages Routing & Caching Are Configured
- **`functions/api/contact.js`**: Cloudflare Pages Function handling `POST /api/contact` using Web-standard `Request`/`Response` APIs (`server/contactCore.js`) for validation, honeypot/timing spam checks, rate limiting (`CF-Connecting-IP`), and Resend API delivery.
- **`functions/api/health.js`**: Cloudflare Pages Function handling `GET /api/health` (`emailConfigured` status check).
- **`public/_routes.json`**: Routes only `/api/*` through Pages Functions so static HTML, JS, CSS, and SVG assets serve directly from Cloudflare’s edge cache.
- **`public/_headers`**: Applies immutable 1-year caching to hashed `/assets/*` bundles, `must-revalidate` caching to `/` and `/index.html`, and standard security headers (`X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options`).
- **SPA Refreshes:** Because `dist/` intentionally omits a static `404.html`, Cloudflare Pages automatically serves `/index.html` cleanly on unknown paths and page refreshes while keeping root-relative `/assets/*` URLs working reliably.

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
├── wrangler.toml               # Cloudflare Pages configuration (`dist` output)
├── server.js                   # Optional standalone Node production server
├── public/
│   ├── _headers                # Cloudflare Pages cache & security headers
│   └── _routes.json            # Route only `/api/*` through Pages Functions
├── functions/
│   └── api/
│       ├── contact.js          # Cloudflare Pages Function (`POST /api/contact`)
│       └── health.js           # Cloudflare Pages Function (`GET /api/health`)
├── server/
│   ├── contactCore.js          # Pure Web-runtime validation, spam guard, & Resend builder
│   └── contactService.js       # Node/Vite wrapper around contactCore.js
├── assets/
│   └── images/                 # Favicon and SVG illustrations
├── styles/
│   ├── tokens.css              # Design tokens (colors, spacing, radii, motion)
│   ├── base.css                # Reset, typography, focus states, layout wrap
│   ├── components.css          # Navigation, hero, cards, modal, arcade, form, footer
│   ├── animations.css          # Shared motion styling & hover sheen
│   └── responsive.css          # Responsive mobile/tablet/landscape & reduced-motion rules
└── src/
    ├── main.jsx                # React root mount & stylesheet imports
    ├── App.jsx                 # App layout with lazy-loaded modals & MotionConfig
    ├── data/                   # Portfolio profile, project data, & journey milestones
    ├── game/                   # Pure bubble shooter engine & Web Audio synth effects
    ├── motion/                 # Shared Framer Motion springs, easings, & variants
    ├── utils/                  # Device performance helpers
    └── components/             # UI sections, 3D cosmic orb, loader, modals, & form
```
