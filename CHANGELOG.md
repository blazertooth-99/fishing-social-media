# Changelog

All notable changes to the **Fishman** (`fishing-social-media`) web application are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and adheres to clear grouping across `Added`, `Changed`, `Fixed`, and `Documentation`.

---

## [Unreleased]

### Added
- **Dedicated Post Detail & Thread Page (`/post/[id]`)**:
  - Created `app/post/[id]/page.tsx` and `app/components/shared/post/post-detail-view.tsx` replacing the pop-up post/comment modal with a full-page experience.
  - Added a focused desktop layout keeping the fixed Left Side Navigation (`DesktopSidebar`) visible while hiding the Right Side Panel for breathing room.
  - Added a sticky top header with a `← Back` navigation button (`router.back()` with fallback to `/feed`) and `Post` title.
  - Added a **sticky comment composer** pinned at the bottom of the viewport (above `MobileBottomNav` on mobile) with active reply target banner (`Replying to ...`) and cancel control.
  - Added **vertical thread connector lines** with curved branch elbows connecting parent comments to nested replies.
  - Added cursor-based comment pagination (`Load more comments`), comment deep-link highlighting/scrolling (`?comment=...&highlight=1`), and owner Edit/Delete post controls.
- **Theme System & Persistence (`Light` / `Dark` / `System`)**:
  - Added `app/components/providers/theme-provider.tsx` persisting theme preference to both `localStorage` (`fishman-theme`) and cookie (`fishman-theme`) with live `prefers-color-scheme` sync.
  - Added a synchronous pre-paint theme initialization script and `suppressHydrationWarning` in `app/layout.tsx` to prevent FOUC and hydration mismatches.
- **Full Backend API Integration (`FRONTEND_API_GUIDE.md`)**:
  - `lib/api/fishing.ts`: Complete Fishing Logbook client covering Trips (`createTrip`, `getTripDetail`, `updateTrip`, `deleteTrip`), Trip Members (`listTripMembers`, `addTripMember`, `removeTripMember`), Catches (`recordCatch`, `getCatchDetail`, `listMyCatches`, `updateCatch`, `deleteCatch`), Gear Library (`addGearItem`, `listMyGear`, `updateGearItem`, `deleteGearItem`), Fishing History (`getFishingHistory`), and Species Taxonomy (`listFishSpecies`).
  - `lib/api/fishing-places.ts`: Commercial fishing venues client (`createFishingPlace`, `queryPlacesBounds`, `submitPlaceReview`).
  - `lib/api/profile.ts`: Added `checkUsernameAvailability` (`GET /users/check-username`) and `deleteMyAccount` (`DELETE /users/me`).
  - `lib/api/social.ts`: Added `getRelationshipStatus` (`GET /users/{username}/relationship`), `blockUser` (`POST /users/{username}/block`), `unblockUser` (`DELETE /users/{username}/block`), and `listBlockedUsers` (`GET /users/blocks`).
  - `lib/preferences.ts`: Added persistent client preferences (`defaultPostPrivacy`, `defaultLocationPrivacy`, `hideLikeCounts`, `unitSystem`, `browserNotifications`) and catch unit formatters (`formatCatchWeight`, `formatCatchLength`).
  - `app/components/shared/profile/fishing-logbook-tabs.tsx`: Added interactive `Catches`, `Gear`, and `Stats` (with Trips & Trip Members management) tabs inside user profiles.
  - `app/components/shared/fishing-places-panel.tsx`: Added commercial fishing venues panel inside `/fishing-spots` with venue creation, WhatsApp contact links, and 1-5 star reviews.
  - Added Block/Unblock controls in `app/components/shared/profile/public-profile-view.tsx` and Delete Post confirmation dialogs in `DesktopFishingPost` and `MobileFishingPost`.
- **GSAP Motion Utilities**:
  - Added `lib/gsap.ts` with GPU-accelerated (`transform`, `opacity`) helpers (`prefersReducedMotion`, `animateSubtleEntrance`, `animatePanelSwap`) honoring `prefers-reduced-motion`.
- **Documentation & App Previews**:
  - Rewrote `README.md` with project badges, feature matrix, Light/Dark design token table, architecture tree, setup guide, and scripts.
  - Added live dark-mode application preview screenshots in `docs/previews/` (`login-dark.png`, `community-dark.png`, `explore-dark.png`).

### Changed
- **Fishman Color Palette & Threads-Inspired Redesign**:
  - `app/globals.css`: Implemented the Light Theme palette (`#F5F9F7` background, `#123C50` primary, `#0B2937` primary-hover, `#16708C` link, `#FFFFFF` navigation/cards, `#E5F9FF` card-section, `#168A68` icon, `#172B2A` text, `#E8F4F8` text-hover, `#D6E2E7` border) and harmonized Deep Ocean Slate Dark Theme tokens.
  - `app/layout.tsx`: Configured `Plus_Jakarta_Sans` and `Geist_Mono` fonts and updated Fishman metadata.
  - Redesigned desktop and mobile navigation shells, feed cards, explore views, fishing spots, notifications, post composer pages, and profile views with flat borders, responsive grids, and 44px+ touch targets.
- **Post Navigation & Action Bar Consistency**:
  - Updated `DesktopFishingPost`, `MobileFishingPost`, `PostActions`, `NotificationDeepLink`, `DesktopExplore`, `MobileExplore`, and `DesktopRightSidebar` to route post clicks, comment icon clicks, share URLs, trending posts, and notification deep links directly to `/post/[id]`.
  - Aligned Like, Comment, and Share buttons consistently to the left on both Home Feed cards and `/post/[id]`.
- **Home Feed Composer Cleanup**:
  - Updated `app/components/shared/post/create-post.tsx` so `Spot name`, `Latitude`, `Longitude`, and `Location privacy` are collapsed by default and revealed on demand via the `Location` toggle button (auto-expanding if coordinate validation is triggered on submit).
- **Login & Auth Pages**:
  - Preserved the split-panel login structure across `login-form-layout.tsx`, `login-form.tsx`, and `register-form.tsx` while applying Fishman palette tokens, mobile responsiveness refinements, and optimized non-infinite GSAP transitions.
- **Functional Settings Menu (`/settings`)**:
  - `desktop-settings.tsx` & `mobile-settings.tsx`: Migrated to semantic Light/Dark tokens, proper `gsap.context()` cleanup, and shadcn `Dialog` modals.
  - `privacy-section.tsx`: Wired Blocked Accounts to `/users/blocks` and `/users/{username}/block`, plus persistent default post/location privacy and hide-like-count toggles.
  - `account-status-section.tsx`: Wired to `/auth/session`, `/users/me`, `/fishing/history`, `/users/check-username`, and permanent account deletion (`DELETE /users/me`).
  - `more-settings-section.tsx`: Wired `Light` / `Dark` / `System` Theme Switcher, browser notifications, mark-all-read (`POST /notifications/read-all`), Metric/Imperial unit switcher, and Google OAuth sign-out.
  - `help-section.tsx`: Wired moderation reports (`POST /reports`), searchable FAQs, and session cache reset.

### Fixed
- **Dark Theme WCAG AA+ Contrast & Surface Alignment**:
  - Brightened dark theme typography and alert tokens in `app/globals.css` (`--foreground: #F1F5F9`, `--muted-foreground: #94A3B8`, `--tinactive: #94A3B8`, `--destructive: #F87171`) for clear readability against dark surfaces.
  - Fixed low-contrast `AvatarFallback` labels (`text-primary` -> `text-secondary-foreground` on `bg-card-section`) across `post-detail-view.tsx`, `create-post.tsx`, `desktop-fishing-post.tsx`, `mobile-fishing-post.tsx`, and `desktop-right-sidebar.tsx`.
  - Replaced hardcoded light surfaces (`bg-white`, `bg-slate-*`, `text-slate-*`, `border-slate-*`) with semantic Light/Dark tokens across:
    - **Community**: `desktop-community.tsx`, `mobile-community.tsx`, `desktop-community-right-sidebar.tsx`, `mobile-community-card.tsx`, `desktop-community-detail.tsx`, `mobile-community-detail.tsx`, `community-detail-tabs.tsx`, `community-detail-widgets.tsx`, `community-detail-controller.tsx`, `community-post-composer.tsx`, `create-community-dialog.tsx`, `create-community-event-dialog.tsx`, `hashtag-posts-dialog.tsx`, `report-dialog.tsx`.
    - **Notifications**: `notification-widgets.tsx`, `notification-deep-link.tsx`.
    - **Explore**: `trending-searches.tsx`, `trending-posts.tsx`, `explore-search-results.tsx`, `desktop-explore.tsx`.
    - **Post Dialogs & Comments**: `post-actions.tsx`, `edit-post-dialog.tsx` (replaced hardcoded `bg-emerald-600` with `bg-primary`).
  - Fixed vertical text alignment on `All visibility` and `Sort: Most members` `<select>` controls in `desktop-community.tsx` (`min-h-11` -> `h-11`).
- **Mobile Bottom Navigation Routing**:
  - Fixed `mobile-bottom-nav.tsx` Menu dropdown items (`Profile`, `Notifications`, `Community`, `Settings`) by switching from `onSelect` to `onClick` for `@base-ui/react/menu` compatibility and highlighting the Menu trigger when visiting those routes.
- **Home Feed Right Sidebar Error Handling**:
  - Replaced raw bounding-box technical error output under `Recommended spots` in `desktop-right-sidebar.tsx` with a user-friendly fallback message (`"No recommended spots available in this area right now"`).
- **Post Detail Reliability & React 19 Compliance**:
  - Reordered `postError` check ahead of `postNotFound || !post` in `post-detail-view.tsx` so network/500 failures properly show the Retry state instead of "Post not found".
  - Added Strict Mode-safe `takePendingCommentFocus` caching, request sequence cancellation guards, and keyed `<PostDetailView key={id} />` remounting to prevent stale async updates and `react-hooks/set-state-in-effect` cascades.
  - Refined nested reply thread connector lines so the vertical trunk terminates cleanly at the last reply's elbow without overhanging.
- **GSAP, Performance & Functional Fixes**:
  - Eliminated uncleaned GSAP `fromTo` tweens in `desktop-settings.tsx` and heavy infinite blur/floating animations in `login-form-layout.tsx`.
  - Replaced heavy per-card `ScrollTrigger` loops in `desktop-fishing-spots.tsx` with lightweight reduced-motion-safe staggered transitions.
  - Connected `/post` desktop and mobile pages (`desktop-post.tsx`, `mobile-post.tsx`) to the real `<CreatePost />` API composer instead of static form inputs.
  - Wired `CreatePost` and `PostActions` to honor saved default privacy and hide-like-count user preferences.

---

## [0.1.0] - Initial Foundation

### Added
- Google Identity Services (GIS) authentication flow, session handling, logout action, and `/login` + `/register` pages.
- Core Home Feed (`/feed`) with post creation, media upload, post editing, likes, comments, and right-sidebar discovery widgets.
- Angler Profile (`/profile`, `/users/[username]`) with `/users/me` profile editing, followers/following list dialogs, and public profile previews.
- Community Hub & Detail (`/community`, `/community/[slug]`) with community posts, events, and member directory.
- Fishing Spots (`/fishing-spots`) API integration and spot creation dialogs.
- Explore (`/explore`) unified search page and trending widgets.
- Notifications (`/notifications`, `/notifications/[id]`) page and deep-link routing.

### Fixed
- Fixed hydration mismatch on button elements inside Settings (`more-settings-section`).
- Fixed auth session handling on the profile page and notification route redirects.
- Adjusted desktop sidebar and profile layout padding.
