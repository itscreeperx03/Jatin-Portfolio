# Jatin Rabha Portfolio

A responsive developer portfolio built with **React**, **Vite**, and **Framer Motion**, featuring an isolated portrait + rotating sci-fi planet Hero centerpiece, interactive space-journey About section, **Space Bubble Shooter** mini-game, and a contact form submitting directly to **Formspree** (`https://formspree.io/f/mwlbazwa`) deployed on **Cloudflare Workers**.

## Run locally

Install dependencies and start the Vite development server:

```bash
npm install
npm run dev
```

Preview the production build locally via Vite (`npm run preview`) or the standalone Node server (`npm start`):

```bash
npm run build
npm start
```

## Deploying to Cloudflare Workers

1. **Authenticate Wrangler (one-time if not already logged in):**
   ```bash
   npx wrangler login
   ```
2. **Build and deploy to your existing Cloudflare Worker (`jatin-portfolio`):**
   ```bash
   npm run deploy
   ```
   *(This runs `vite build && wrangler deploy`, uploading `./dist` static assets and updating [worker/index.js](worker/index.js).)*
3. **GitHub Integration Settings (if deploying from GitHub):**
   - **Production branch:** `main`
   - **Build command:** `npm run build`
   - **Deploy command:** `npx wrangler deploy`
   - **Root directory:** `/`

### How Cloudflare Workers Routing & Caching Work
- **`wrangler.toml`**: Configures `main = "worker/index.js"`, `[assets]` (`directory = "./dist"`, `binding = "ASSETS"`), `not_found_handling = "single-page-application"`, and `run_worker_first = ["/api/*"]`.
- **`worker/index.js`**: Handles `GET /api/health` (`contactMode: "formspree"`), API `404`s, and delegates page/asset requests to `env.ASSETS.fetch(request)`.
- **`public/_headers`**: Applies 1-year immutable caching to hashed `/assets/*` bundles, `must-revalidate` to `/` and `/index.html`, and standard security headers.
- **Formspree Delivery:** Contact submissions (`name`, `email`, `subject`, `message`) post directly from the browser to `https://formspree.io/f/mwlbazwa` with `Accept: application/json`. Existing historical records stored in your Cloudflare D1 database (`portfolio-contact-db`) remain untouched in your Cloudflare account.

## Project structure

```text
Jatin-Portfolio/
├── index.html                  # HTML entry point for Vite
├── package.json                # npm scripts and React / Framer Motion dependencies
├── vite.config.js              # Vite build chunking configuration
├── wrangler.toml               # Cloudflare Workers + Static Assets config
├── server.js                   # Optional standalone Node preview server
├── worker/
│   └── index.js                # Cloudflare Worker (`fetch` handler for `env.ASSETS` & `/api/health`)
├── public/
│   └── _headers                # Edge caching & security headers for Workers Static Assets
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
