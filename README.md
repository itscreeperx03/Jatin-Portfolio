# Jatin Rabha Portfolio

A responsive developer portfolio built with **React**, **Vite**, and **Framer Motion** animations.

## Run locally

Install dependencies and start the development server:

```bash
npm install
npm run dev
```

Build and run with the built-in Node server (serves `dist/` and `/api/contact`):

```bash
npm run build
npm start
```

## Contact Form Email Delivery Setup

The **Send Me a Message** form posts to `POST /api/contact` (handled by `server/contactService.js`, exposed via Vite middleware in dev/preview, `server.js` in Node production, and `api/contact.js` for Vercel serverless deployments).

Copy `.env.example` to `.env` and set your server-side credentials:

```env
RESEND_API_KEY=re_xxxxxxxxx
CONTACT_FROM_EMAIL="Portfolio Contact <onboarding@resend.dev>"
CONTACT_TO_EMAIL=itscreeperx03@gmail.com
```

- Messages are delivered to `CONTACT_TO_EMAIL` (`itscreeperx03@gmail.com` by default) with the visitor's email set as `reply_to`.
- Never expose `RESEND_API_KEY` in client code or `VITE_*` variables.
- If `RESEND_API_KEY` is missing, `/api/contact` returns `503 Service Unavailable` and the UI displays an explicit configuration error rather than a false success state.

## Project structure

```text
Jatin-Portfolio/
├── index.html                  # HTML entry point for Vite
├── package.json                # npm scripts and React / Framer Motion dependencies
├── vite.config.js              # Vite + React plugin configuration
├── README.md                   # Documentation
├── assets/
│   └── images/                 # Favicon and SVG illustrations
├── styles/
│   ├── tokens.css              # Design tokens (colors, spacing, radii, motion)
│   ├── base.css                # Reset, typography, focus states, layout wrap
│   ├── components.css          # Navigation, hero, cards, modal, footer
│   ├── animations.css          # Shared motion styling & hover sheen
│   └── responsive.css          # Mobile breakpoints and reduced-motion rules
└── src/
    ├── main.jsx                # React root mount & stylesheet imports
    ├── App.jsx                 # App layout wrapped in MotionConfig
    ├── data/
    │   └── profile.js          # Email, GitHub, and LinkedIn configuration
    ├── motion/
    │   └── variants.js         # Shared Framer Motion springs, easings, & variants
    └── components/
        ├── Navbar.jsx          # Sticky scroll header & animated active section indicator
        ├── Hero.jsx            # Staggered entrance, pointer spotlight, & orbital parallax
        ├── ProjectsSection.jsx # Scroll-triggered project & skill cards
        ├── AboutSection.jsx    # About & validated contact action buttons
        ├── ProjectModal.jsx    # AnimatePresence project details modal
        └── Footer.jsx          # Dynamic copyright year & back-to-top link
```

## Customize

Add your real email and full HTTPS profile links in `src/data/profile.js`. Edit project descriptions and the About section in `src/components/ProjectsSection.jsx` and `src/components/AboutSection.jsx`. Illustrations live in `assets/images/`.
