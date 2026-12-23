<div align="center">
  <img src="./assets/image/logo/logo_black_500px.png" alt="Fishman Logo" width="84" />

  <h1>Fishman</h1>
  <p>
    <strong>Every cast has a story.</strong><br />
    A modern, ocean-inspired social platform for anglers to log catches, discover verified fishing spots, join regional communities, and share water conditions.
  </p>

  <p>
    <img src="https://img.shields.io/badge/Next.js-16.3-000000?style=flat-square&logo=nextdotjs&logoColor=white" alt="Next.js 16" />
    <img src="https://img.shields.io/badge/React-19.2-149ECA?style=flat-square&logo=react&logoColor=white" alt="React 19" />
    <img src="https://img.shields.io/badge/TypeScript-5.x-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript" />
    <img src="https://img.shields.io/badge/Tailwind_CSS-v4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white" alt="Tailwind CSS v4" />
    <img src="https://img.shields.io/badge/shadcn%2Fui-Base_UI-123C50?style=flat-square" alt="shadcn/ui" />
    <img src="https://img.shields.io/badge/GSAP-3.15-88CE02?style=flat-square&logo=greensock&logoColor=black" alt="GSAP" />
  </p>
</div>

---

## App Previews

<table>
  <tr>
    <td align="center" width="50%">
      <img src="./docs/previews/login-dark.png" alt="Fishman Sign In Dark Mode" />
      <br />
      <sub><b>Authentication</b> (Split-panel sign-in with Google OAuth)</sub>
    </td>
    <td align="center" width="50%">
      <img src="./docs/previews/community-dark.png" alt="Fishman Communities Hub Dark Mode" />
      <br />
      <sub><b>Communities Hub</b> (Regional angler groups, discovery & rankings)</sub>
    </td>
  </tr>
  <tr>
    <td align="center" colspan="2">
      <img src="./docs/previews/explore-dark.png" alt="Fishman Explore Dark Mode" width="80%" />
      <br />
      <sub><b>Explore</b> (Unified search, trending hashtags, and recommended catches)</sub>
    </td>
  </tr>
</table>

---

## Key Features

| Module | Capabilities |
| :--- | :--- |
| **Home Feed & Post Threads (`/feed`, `/post/[id]`)** | Clean Threads-inspired feed with collapsible location fields in the post composer, dedicated `/post/[id]` detail pages with left-rail focus layout, sticky comment composer, and vertical thread connector lines for nested replies. |
| **Explore (`/explore`)** | Unified search across posts, anglers, communities, spots, venues, species, gear, events, and hashtags, paired with trending searches and trending posts sidebars. |
| **Fishing Spots & Venues (`/fishing-spots`)** | Browse public fishing spots and commercial fishing venues, submit 1-5 star reviews, create new spots/venues, and inspect water-type metadata. |
| **Communities (`/community`, `/community/[slug]`)** | Discover, join, or create public/private angler communities with tabbed Posts, Events, Members directory, moderation actions, and hashtag drill-down dialogs. |
| **Angler Profile & Logbook (`/profile`, `/users/[username]`)** | Public and personal angler profiles with Trips, Trip Members, Catches logbook, Gear library, species stats, and follow/block relationship controls. |
| **Notifications (`/notifications`, `/notifications/[id]`)** | Live unread badge sync, All/Unread/Read filtering, mark-all-read, and deep links directly to `/post/[id]` with comment highlight & scroll. |
| **Settings & Theme Engine (`/settings`)** | Persistent `Light` / `Dark` / `System` theme switcher (zero FOUC, zero hydration mismatch), privacy & blocked users management, metric/imperial units, browser notifications, moderation reports, and account management. |

---

## Design System & Theme Tokens

Fishman uses semantic CSS custom properties defined in [`app/globals.css`](./app/globals.css) supporting both **Light (Soft Mint)** and **Dark (Deep Ocean Slate)** modes with WCAG AA+ text contrast.

| Token | Light Mode | Dark Mode | Role |
| :--- | :---: | :---: | :--- |
| `--background` | `#F5F9F7` | `#09141A` | Page canvas |
| `--card` | `#FFFFFF` | `#0F1F27` | Elevated content cards & panels |
| `--navigation` | `#FFFFFF` | `#0D1B22` | Desktop sidebar & mobile bottom nav |
| `--primary` | `#123C50` | `#16708C` | Primary CTA buttons |
| `--link` | `#16708C` | `#5CC4E0` | Links, active states & highlights |
| `--icon` | `#168A68` | `#34B892` | Accent icons & verification states |
| `--foreground` | `#172B2A` | `#F1F5F9` | Primary headings, captions & comment body |
| `--muted-foreground` | `#4E6667` | `#94A3B8` | Handles, timestamps & placeholders |
| `--border` | `#D6E2E7` | `#1E3540` | Crisp flat hairline dividers |

---

## Architecture & Project Structure

```text
fishing-social-media/
├── app/
│   ├── (auth)/              # /login, /register, /feed
│   ├── community/           # /community hub & /community/[slug] detail
│   ├── explore/             # /explore search & discovery
│   ├── fishing-spots/       # /fishing-spots & commercial venues
│   ├── notifications/       # /notifications & deep-link resolver
│   ├── post/                # /post composer & /post/[id] thread view
│   ├── profile/             # /profile personal logbook & posts
│   ├── settings/            # /settings privacy, account, theme & help
│   ├── users/[username]/    # Public angler profiles
│   ├── components/
│   │   ├── auth/            # Split-panel login & registration UI
│   │   ├── desktop/         # Desktop multi-column shells & sidebars
│   │   ├── mobile/          # Mobile headers, bottom nav & cards
│   │   ├── providers/       # AuthProvider & ThemeProvider
│   │   └── shared/          # Reusable domain controllers, dialogs & widgets
│   ├── globals.css          # Tailwind v4 theme tokens (Light & Dark)
│   └── layout.tsx           # Root layout with pre-paint theme script
├── components/ui/           # shadcn/ui primitives (@base-ui/react)
├── lib/
│   ├── api/                 # Typed REST clients (posts, fishing, spots, social, profile, notifications)
│   ├── gsap.ts              # GPU-accelerated motion helpers (reduced-motion aware)
│   └── preferences.ts       # Persistent client preferences & unit formatters
├── docs/previews/           # Application preview screenshots
└── CHANGELOG.md             # Structured release & change history
```

---

## Getting Started

### Prerequisites

- **Node.js** `>= 20.x`
- **npm** `>= 10.x` (or `pnpm` / `bun`)

### Environment Variables

Create a `.env.local` file in the project root:

```env
NEXT_PUBLIC_API_BASE_URL=https://api-fishing.janissaryid.com/api/v1
NEXT_PUBLIC_GOOGLE_CLIENT_ID=your-google-oauth-client-id
```

### Local Development

```bash
# 1. Install dependencies
npm install

# 2. Start the development server (Turbopack)
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## Available Scripts

| Command | Description |
| :--- | :--- |
| `npm run dev` | Starts the Next.js 16 Turbopack dev server |
| `npm run build` | Creates an optimized production build & runs TypeScript checks |
| `npm run start` | Serves the production build locally |
| `npm run lint` | Runs ESLint across the codebase |
| `npx tsc --noEmit` | Runs strict TypeScript typechecking without emitting files |

---

## License

Private repository. All rights reserved.
