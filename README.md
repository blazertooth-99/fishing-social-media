<div align="center">
  <img src="./assets/image/logo/logo_black_500px.png" alt="Fishman Logo" width="88" />

  <h1>Fishman</h1>
  <p>
    <strong>Every cast has a story.</strong><br />
    An ocean-inspired social platform for anglers to log catches, discover verified fishing spots, collaborate in regional communities, and share live water conditions.
  </p>

  <p>
    <img src="https://img.shields.io/badge/Next.js-16.3-000000?style=flat-square&logo=nextdotjs&logoColor=white" alt="Next.js 16.3" />
    <img src="https://img.shields.io/badge/React-19.2-149ECA?style=flat-square&logo=react&logoColor=white" alt="React 19.2" />
    <img src="https://img.shields.io/badge/TypeScript-5.x-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript 5" />
    <img src="https://img.shields.io/badge/Tailwind_CSS-v4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white" alt="Tailwind CSS v4" />
    <img src="https://img.shields.io/badge/shadcn%2Fui-Base_UI-123C50?style=flat-square" alt="shadcn/ui" />
    <img src="https://img.shields.io/badge/GSAP-3.15-88CE02?style=flat-square&logo=greensock&logoColor=black" alt="GSAP 3.15" />
    <img src="https://img.shields.io/badge/Theme-Light_%7C_Dark_%7C_System-16708C?style=flat-square" alt="Theme Support" />
  </p>

  <p>
    <a href="#app-previews">Previews</a> &nbsp;·&nbsp;
    <a href="#core-capabilities">Features</a> &nbsp;·&nbsp;
    <a href="#system-architecture">Architecture</a> &nbsp;·&nbsp;
    <a href="#design-system--accessibility">Design System</a> &nbsp;·&nbsp;
    <a href="#getting-started">Getting Started</a> &nbsp;·&nbsp;
    <a href="#contributors">Contributors</a>
  </p>
</div>

---

## Overview

**Fishman** (`fishing-social-media`) is a full-featured, responsive Next.js App Router web application built for fishing enthusiasts. Inspired by modern content-first social networks, it combines a clean Threads-like feed and dedicated post-thread pages with domain-specific angler tooling: fishing spot discovery, commercial venue reviews, regional community hubs, and a personal catch & gear logbook.

---

## App Previews

<table>
  <tr>
    <td align="center" width="50%">
      <img src="./docs/previews/login-dark.png" alt="Fishman Sign In Dark Mode" />
      <br />
      <sub><b>Authentication</b> — Split-panel sign-in with Google Identity Services (OAuth)</sub>
    </td>
    <td align="center" width="50%">
      <img src="./docs/previews/community-dark.png" alt="Fishman Communities Hub Dark Mode" />
      <br />
      <sub><b>Communities Hub</b> — Regional angler groups, visibility filters & live rankings</sub>
    </td>
  </tr>
  <tr>
    <td align="center" colspan="2">
      <img src="./docs/previews/explore-dark.png" alt="Fishman Explore Dark Mode" width="82%" />
      <br />
      <sub><b>Explore</b> — Unified cross-entity search, trending hashtags, and recommended catches</sub>
    </td>
  </tr>
</table>

---

## Core Capabilities

| Module | Route(s) | Highlights |
| :--- | :--- | :--- |
| **Home Feed & Post Threads** | `/feed`, `/post`, `/post/[id]` | Content-first feed with collapsible location fields in the composer, dedicated `/post/[id]` thread pages (fixed left nav, focused reading column without right-panel clutter), left-aligned action bar, sticky bottom comment input, and vertical thread connector lines for nested replies. |
| **Explore & Unified Search** | `/explore` | Multi-entity search across posts, anglers, communities, spots, commercial venues, fish species, gear, events, and hashtags, paired with trending searches and trending posts sidebars. |
| **Fishing Spots & Venues** | `/fishing-spots` | Public spot discovery and commercial fishing venue directory with bounding-box queries, spot/venue creation, WhatsApp contact integration, and 1-5 star community reviews. |
| **Communities & Events** | `/community`, `/community/[slug]` | Create, join, or moderate public/private angler groups featuring tabbed Posts, Events scheduling, Members directory, role badges, and hashtag drill-down dialogs. |
| **Angler Profile & Logbook** | `/profile`, `/users/[username]` | Personal and public profiles with Catch Logbook, Gear Library, Trips & Trip Members management, species stats, and follow/block relationship controls. |
| **Notifications** | `/notifications`, `/notifications/[id]` | Real-time unread badge synchronization, All/Unread/Read filters, mark-all-read, and deep links directly into `/post/[id]` with automatic comment highlight & scroll. |
| **Settings & Theme Engine** | `/settings` | Persistent `Light` / `Dark` / `System` switcher (zero FOUC, zero hydration mismatch), blocked accounts management, default post/location privacy, hide-like-counts toggle, metric/imperial units, moderation reports, and account management. |

---

## System Architecture

```mermaid
flowchart LR
  UI["Next.js 16 App Router<br/>Desktop & Mobile Shells"] --> Providers["Context Providers<br/>AuthProvider · ThemeProvider"]
  UI --> Motion["GSAP Motion Layer<br/>GPU-only · prefers-reduced-motion"]
  UI --> Client["Typed API Clients<br/>lib/api/*"]
  Client --> Backend["Fishman REST API<br/>/api/v1/*"]
  Providers --> Storage["Client Persistence<br/>localStorage · Cookie · Preferences"]
  Providers --> OAuth["Google Identity Services<br/>OAuth 2.0"]
```

- **Dual Responsive Shells**: Dedicated desktop multi-column layouts and touch-first mobile layouts (`44px+` interactive targets, safe-area inset bottom navigation, zero horizontal overflow).
- **Strict Type Safety**: End-to-end typed REST clients under `lib/api/` aligned with backend DTO contracts (`snake_case` envelopes, cursor pagination, and structured error extraction).
- **Zero-Flicker Theming**: Synchronous pre-paint `<script>` in `app/layout.tsx` hydrates `.dark` before first paint, synced across `localStorage`, cookies, and `prefers-color-scheme`.

---

## Design System & Accessibility

Fishman uses semantic CSS custom properties in [`app/globals.css`](./app/globals.css) calibrated to meet **WCAG AA+** contrast ratios in both **Light (Soft Mint)** and **Dark (Deep Ocean Slate)** modes.

| Token | Light Mode | Dark Mode | Purpose |
| :--- | :---: | :---: | :--- |
| `--background` | `#F5F9F7` | `#09141A` | Application canvas |
| `--card` | `#FFFFFF` | `#0F1F27` | Cards, dialogs & elevated surfaces |
| `--navigation` | `#FFFFFF` | `#0D1B22` | Desktop sidebar & mobile bottom bar |
| `--primary` | `#123C50` | `#16708C` | Primary interactive buttons |
| `--link` | `#16708C` | `#5CC4E0` | Links, hashtags & active highlights |
| `--icon` | `#168A68` | `#34B892` | Accent iconography & status indicators |
| `--foreground` | `#172B2A` | `#F1F5F9` | Primary headings, captions & comment text |
| `--muted-foreground` | `#4E6667` | `#94A3B8` | Handles, timestamps & input placeholders |
| `--destructive` | `#C93A3A` | `#F87171` | Destructive actions & alert banners |
| `--border` | `#D6E2E7` | `#1E3540` | Crisp flat hairline dividers |

- **Typography**: `Plus Jakarta Sans` (UI & content) paired with `Geist Mono` (handles & technical identifiers).
- **Motion**: Subtle GPU-accelerated (`transform`, `opacity`) GSAP transitions with proper `gsap.context()` cleanup and `prefers-reduced-motion` support.

---

## Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Framework** | Next.js 16.3 (App Router + Turbopack) |
| **UI Runtime** | React 19.2 & TypeScript 5 |
| **Styling** | Tailwind CSS v4 (`@theme inline`) |
| **Components** | shadcn/ui (`@base-ui/react`) & Lucide React |
| **Animations** | GSAP 3.15 & Lenis Smooth Scroll |
| **Authentication** | Google Identity Services (GIS) & Session Cookies |

---

## Getting Started

### Prerequisites

- **Node.js** `>= 20.x`
- **npm** `>= 10.x` (or `pnpm` / `bun`)

### 1. Clone the Repository

```bash
git clone https://github.com/blazertooth-99/fishing-social-media.git
cd fishing-social-media
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Configure Environment Variables

Create a `.env.local` file in the repository root:

| Variable | Required | Description | Example |
| :--- | :---: | :--- | :--- |
| `NEXT_PUBLIC_API_BASE_URL` | Yes | Base URL of the Fishman backend REST API | `https://api-fishing.janissaryid.com/api/v1` |
| `NEXT_PUBLIC_GOOGLE_CLIENT_ID` | Yes | Google OAuth 2.0 Client ID for GIS Sign-In | `your-client-id.apps.googleusercontent.com` |

```env
NEXT_PUBLIC_API_BASE_URL=https://api-fishing.janissaryid.com/api/v1
NEXT_PUBLIC_GOOGLE_CLIENT_ID=your-google-oauth-client-id
```

### 4. Start the Development Server

```bash
npm run dev
```

Visit [http://localhost:3000](http://localhost:3000) in your browser.

---

## Project Structure

```text
fishing-social-media/
├── app/
│   ├── (auth)/                  # /login, /register, /feed
│   ├── community/               # /community hub & /community/[slug] detail
│   ├── explore/                 # /explore search & discovery
│   ├── fishing-spots/           # /fishing-spots & commercial venues
│   ├── notifications/           # /notifications & deep-link resolver
│   ├── post/                    # /post composer & /post/[id] thread view
│   ├── profile/                 # /profile personal logbook & posts
│   ├── settings/                # /settings privacy, account, theme & help
│   ├── users/[username]/        # Public angler profiles
│   ├── components/
│   │   ├── auth/                # Split-panel authentication UI
│   │   ├── desktop/             # Desktop multi-column shells & sidebars
│   │   ├── mobile/              # Mobile headers, bottom nav & cards
│   │   ├── providers/           # AuthProvider & ThemeProvider
│   │   └── shared/              # Domain controllers, dialogs & reusable widgets
│   ├── globals.css              # Tailwind v4 semantic Light & Dark theme tokens
│   └── layout.tsx               # Root layout with pre-paint theme script
├── components/ui/               # shadcn/ui primitives (@base-ui/react)
├── lib/
│   ├── api/                     # Typed REST clients (posts, fishing, spots, social, profile, notifications)
│   ├── gsap.ts                  # GPU-accelerated motion utilities
│   └── preferences.ts           # Persistent user preferences & unit formatters
├── docs/previews/               # Application preview screenshots
├── types/                       # Shared TypeScript definitions
└── CHANGELOG.md                 # Structured change history
```

---

## Available Scripts & Quality Gate

| Command | Description |
| :--- | :--- |
| `npm run dev` | Starts the Next.js 16 Turbopack development server |
| `npm run build` | Builds the optimized production bundle and runs TypeScript validation |
| `npm run start` | Serves the production build locally |
| `npm run lint` | Runs ESLint across the codebase |
| `npx tsc --noEmit` | Runs strict TypeScript typechecking without emitting build artifacts |

Before opening a Pull Request, verify all checks pass with zero errors:

```bash
npx tsc --noEmit && npm run lint && npm run build
```

---

## Release History

Detailed release notes covering added features, UI/UX refinements, and bug fixes are maintained in [`CHANGELOG.md`](./CHANGELOG.md).

---

## Contributors

Thank you to the engineers building and maintaining **Fishman**:

<table>
  <tr>
    <td align="center" width="50%">
      <a href="https://github.com/blazertooth-99">
        <img src="https://github.com/blazertooth-99.png?size=96" width="72" style="border-radius: 50%;" alt="Lancea" />
        <br />
        <sub><b>Lancea (@blazertooth-99)</b></sub>
      </a>
      <br />
      <sub>Project Creator & Repository Maintainer</sub>
    </td>
    <td align="center" width="50%">
      <img src="./assets/image/logo/logo_black_500px.png" width="72" alt="Christian Satrio Setyo Aji Bere" />
      <br />
      <sub><b>Christian Satrio Setyo Aji Bere</b></sub>
      <br />
      <sub>Core Frontend Engineer & UI/UX Architecture</sub>
    </td>
  </tr>
</table>

### Contributing

1. Fork or branch from `dev` (`git checkout -b feat/your-feature dev`).
2. Follow [Conventional Commits](https://www.conventionalcommits.org/) (`feat:`, `fix:`, `docs:`, `refactor:`).
3. Ensure `npx tsc --noEmit`, `npm run lint`, and `npm run build` pass with zero errors.
4. Open a Pull Request targeting `dev` (stable releases are promoted from `dev` to `main`).

---

## License

This project is a private repository. All rights reserved.
