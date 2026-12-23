# Changelog

All notable changes to the Fishman (`fishing-social-media`) frontend application are documented in this file.

## [Unreleased]

### Added
- **Theme System & Persistence**:
  - `app/components/providers/theme-provider.tsx`: Persistent `Light`, `Dark`, and `System` theme switcher backed by `localStorage` (`fishman-theme`) and cookie (`fishman-theme`), with live `prefers-color-scheme` sync.
  - Pre-paint synchronous theme initialization script and `suppressHydrationWarning` in `app/layout.tsx` to prevent FOUC and hydration mismatches.
- **GSAP Motion Utilities**:
  - `lib/gsap.ts`: Shared GPU-accelerated (`transform`, `opacity`) helpers (`prefersReducedMotion`, `animateSubtleEntrance`, `animatePanelSwap`) respecting `prefers-reduced-motion`.
- **Full Backend API Integration (`FRONTEND_API_GUIDE.md`)**:
  - `lib/api/fishing.ts`: Complete Fishing Logbook client covering Trips (`createTrip`, `getTripDetail`, `updateTrip`, `deleteTrip`), Trip Members (`listTripMembers`, `addTripMember`, `removeTripMember`), Catches (`recordCatch`, `getCatchDetail`, `listMyCatches`, `updateCatch`, `deleteCatch`), Gear Library (`addGearItem`, `listMyGear`, `updateGearItem`, `deleteGearItem`), Fishing History (`getFishingHistory`), and Species Taxonomy (`listFishSpecies`).
  - `lib/api/fishing-places.ts`: Commercial fishing venues client (`createFishingPlace`, `queryPlacesBounds`, `submitPlaceReview`).
  - `lib/api/profile.ts`: Added `checkUsernameAvailability` (`GET /users/check-username`) and `deleteMyAccount` (`DELETE /users/me`).
  - `lib/api/social.ts`: Added `getRelationshipStatus` (`GET /users/{username}/relationship`), `blockUser` (`POST /users/{username}/block`), `unblockUser` (`DELETE /users/{username}/block`), and `listBlockedUsers` (`GET /users/blocks`).
  - `lib/preferences.ts`: Persistent client preferences (`defaultPostPrivacy`, `defaultLocationPrivacy`, `hideLikeCounts`, `unitSystem`, `browserNotifications`) with unit formatting helpers (`formatCatchWeight`, `formatCatchLength`).
  - `app/components/shared/profile/fishing-logbook-tabs.tsx`: Interactive `Catches`, `Gear`, and `Stats` (with Trips & Trip Members management) tabs inside user profile.
  - `app/components/shared/fishing-places-panel.tsx`: Commercial fishing venues view inside `/fishing-spots` with venue creation, WhatsApp contact links, and 1-5 star reviews.
  - Block/Unblock controls in `app/components/shared/profile/public-profile-view.tsx` and Delete Post confirmation in `DesktopFishingPost` and `MobileFishingPost`.

### Changed
- **Fishman Color Palette & Threads-Inspired Redesign**:
  - `app/globals.css`: Applied exact Light Theme palette (`#F5F9F7` background, `#123C50` primary, `#0B2937` primary-hover, `#16708C` link, `#FFFFFF` navigation/cards, `#E5F9FF` card-section, `#168A68` icon, `#172B2A` text, `#E8F4F8` text-hover, `#D6E2E7` border) and harmonized Dark Theme tokens.
  - `app/layout.tsx`: Enabled `Plus_Jakarta_Sans` and `Geist_Mono` typography and Fishman metadata.
  - Redesigned desktop and mobile navigation shells, feeds, post cards, explore, fishing spots, notifications, post composer pages, and profile views with clean flat borders, responsive multi-breakpoint grids, and 44px+ mobile touch targets.
- **Login & Auth Pages**:
  - `app/components/auth/login-form-layout.tsx`, `app/components/auth/login-form.tsx`, `app/components/auth/register-form.tsx`: Preserved the 2-column layout structure while applying the Fishman palette, mobile responsiveness improvements, and optimized non-infinite GSAP animations.
- **Functional Settings Menu**:
  - `app/components/desktop/settings/desktop-settings.tsx` & `app/components/mobile/settings/mobile-settings.tsx`: Updated to semantic Light/Dark tokens, proper `gsap.context()` cleanup, and shadcn `Dialog` modals.
  - `app/components/shared/settings/sections/privacy-section.tsx`: Wired Blocked Accounts to `/users/blocks`, `/users/{username}/block`, plus persistent default post/location privacy and hide-like-counts settings.
  - `app/components/shared/settings/sections/account-status-section.tsx`: Wired to `/auth/session`, `/users/me`, `/fishing/history`, `/users/check-username`, and permanent account deletion (`DELETE /users/me`).
  - `app/components/shared/settings/sections/more-settings-section.tsx`: Wired Theme Switcher (`Light` / `Dark` / `System`), browser notification permission, mark-all-read (`POST /notifications/read-all`), Metric/Imperial unit switcher, and Google OAuth sign-out.
  - `app/components/shared/settings/sections/help-section.tsx`: Wired moderation report form to `POST /reports` alongside searchable FAQs and session cache clearing.

### Fixed
- Eliminated uncleaned GSAP `fromTo` tween in `desktop-settings.tsx` and heavy infinite blur/floating animations in `login-form-layout.tsx`.
- Replaced heavy per-card `ScrollTrigger` loops in `desktop-fishing-spots.tsx` with lightweight staggered transitions gated on `prefers-reduced-motion`.
- Connected `/post` desktop and mobile pages (`desktop-post.tsx`, `mobile-post.tsx`) to the real `<CreatePost />` API composer instead of static non-functional form inputs.
- Wired `CreatePost` and `PostActions` to honor saved default privacy and hide-like-count preferences.
- Aligned Community (`desktop-community.tsx`, `mobile-community.tsx`, `desktop-community-right-sidebar.tsx`, `mobile-community-card.tsx`, `desktop-community-detail.tsx`, `mobile-community-detail.tsx`, `community-detail-tabs.tsx`, `community-detail-widgets.tsx`, `community-detail-controller.tsx`, `community-post-composer.tsx`, `create-community-dialog.tsx`, `create-community-event-dialog.tsx`, `hashtag-posts-dialog.tsx`, `report-dialog.tsx`) and Notifications (`notification-widgets.tsx`, `notification-deep-link.tsx`) surfaces with semantic Light/Dark theme tokens.
- Fixed mobile bottom navigation Menu dropdown items (`Profile`, `Notifications`, `Community`, `Settings`) in `mobile-bottom-nav.tsx` by switching from `onSelect` to `onClick` for `@base-ui/react/menu` routing and highlighting the Menu trigger when visiting those routes.
- Aligned Explore side panel (`trending-searches.tsx`, `trending-posts.tsx`, `desktop-explore.tsx`) and search results (`explore-search-results.tsx`) with semantic Light/Dark theme tokens.
- Replaced the pop-up Post/Comment modal with a dedicated `/post/[id]` detail page (`app/post/[id]/page.tsx`, `app/components/shared/post/post-detail-view.tsx`) featuring a fixed Left Side Navigation, hidden Right Side Panel, sticky Back header, left-aligned action bar, sticky bottom comment input, and vertical thread connector lines for nested replies.
- Updated `DesktopFishingPost`, `MobileFishingPost`, `PostActions`, `NotificationDeepLink`, and Explore trending post navigation to route directly to `/post/[id]`.
- Improved Dark Theme WCAG AA+ text contrast in `app/globals.css` (`--foreground: #F1F5F9`, `--muted-foreground: #94A3B8`) and updated comment/dialog text tokens (`post-actions.tsx`, `edit-post-dialog.tsx`).
- Cleaned up Home Feed UX: collapsed location fields (`Spot name`, `Latitude`, `Longitude`, `Location privacy`) behind the `Location` toggle in `create-post.tsx`, and replaced raw bounding-box errors under `Recommended spots` in `desktop-right-sidebar.tsx` with a friendly fallback message.
- Added a comprehensive `README.md` with architecture documentation, theme token matrix, and live dark-mode application previews in `docs/previews/`.
