# SZU Pulse — Project Architecture & Team Module Guide

> **Course**: Web-Based Programming (`1502880001`) — Final Group Project (Topic 1: Campus Social Platform)  
> **Team**: TEAM11 — Chenming Duan (`2024150185`), Wenjing Liu (`2024273011`), Donghua Yuan (`2024150212`)  
> **Tech Stack**: Vanilla `HTML5 + CSS3 + ES6 JavaScript` (no external frameworks or build tools required)  
> **Live Demo**: `https://ddycrm.github.io/web-/`

---

## 1. How to Run Locally

1. Open **`index.html`** directly in Chrome or Microsoft Edge (double-click). Because the app uses `defer`-loaded IIFE namespaces and local SVG assets under `assets/posts/`, it runs offline over `file:///` without CORS restrictions.
2. Alternatively, serve the folder with any static web server (such as VS Code Live Server or `python -m http.server`).
3. Application data is stored in browser `localStorage` (with `sessionStorage` used when *Remember Me* is unchecked). The left sidebar provides **Quick Demo Accounts** and a **Reset Demo Data** button for testing.

### Built-in Demo Accounts

| Role | Student ID / Account | Password | Notes |
| :--- | :--- | :--- | :--- |
| Student (Default) | `2024150185` | `Szu@2026` | Alex Lin — sample moments, follows, bookmarks, messages, and check-ins |
| Student | `2024150102` | `Szu@2026` | Maya Chen — active campus contributor with photo posts |
| Flagged Demo Account | `2024150999` | `Szu@2026` | AdPromo_Test99 — test account for Admin Console ban and profile reset flows |
| Administrator | `admin` | `Admin@2026` | Unlocks the **Admin Console** in the left navigation rail |

---

## 2. Team Module Ownership & File Structure

Each team member owns a dedicated set of files connected through a shared public API (`window.SZUPulseAPI`) and shared UI helpers (`window.SZUUI`):

| Member | Module Scope | Owned Files | Status |
| :--- | :--- | :--- | :--- |
| **Chenming Duan** (`2024150185`) | Core application shell, state store & `SZUPulseAPI`, guest browsing & hot-score ranking, Student ID authentication & password reset, post composer with Canvas image compression, profile & photo wall, Admin Console, bilingual i18n, and Light/Dark themes | `index.html`, `css/theme.css`, `css/main.css`, `js/i18n.js`, `js/seed-data.js`, `js/store.js`, `js/app.js`, `assets/posts/*.svg` | Completed |
| **Wenjing Liu** (`2024273011`) | **Extension Module A — Messages & Notification Center**: dual sidebar/mobile entries, notification category filters, unread-only toggle, follow-back & mark-all-read, searchable dual-pane DMs, `<dialog>` new-chat picker, emoji insertion, public post share cards, persistent recall, and mobile layout fixes | `js/modules/messages.js`, `css/messages.css` (plus mobile responsive adjustments via PR #1 & PR #3) | Completed |
| **Donghua Yuan** (`2024150212`) | **Extension Module B — Daily Check-in & Campus Achievements**: duplicate-safe daily check-in, consecutive streak & milestone bonuses, monthly calendar & Day Details, preset & custom campus moods, bilingual Healing Notes, `crypto.getRandomValues()` Yes/No Decision Coin, weekly recap, daily micro-challenges, 10 achievement badges, and Top-10 leaderboard | `js/modules/checkin.js`, `css/checkin.css` (PR #2) | Completed |

---

## 3. Extension Module Summaries

### Extension Module A: Private Messages & Notification Center (`js/modules/messages.js`, `css/messages.css`)
- Injects a dedicated **Notifications** entry alongside **Messages** in both desktop and mobile navigation using a `MutationObserver`, keeping unread badges synchronized with the topbar bell.
- Supports notification filtering (`All`, `Comments`, `Likes`, `New Followers`), `Unread only` toggle, one-click `Mark all read`, and inline `Follow back`.
- Provides a dual-pane messaging workspace with conversation search, `<dialog>` new-chat user selector, per-conversation unsent drafts, cursor-aware emoji picker, public post preview sharing (`#post/<id>`), and persistent message recall.
- Adapts to narrow mobile viewports via CSS Container Queries (`@container msg-center (max-width: 540px)`).

### Extension Module B: Daily Check-in & Campus Achievements (`js/modules/checkin.js`, `css/checkin.css`)
- Mounts both a compact streak card in the right sidebar (`renderSidebarWidget`) and the full **Daily Campus Check-in** view (`renderPage`).
- Prevents duplicate same-day check-ins, tracks current and longest streaks, awards `+10` daily points plus a `+20` 7-day milestone bonus, and renders a monthly attendance calendar with clickable Day Details.
- Includes 10 preset moods plus a Custom Status Editor, bilingual Healing Note modal, Yes/No Decision Coin, Weekly Recap, Daily Micro-Challenge, 10 progress-based achievement badges, and a clickable Top-10 Campus Leaderboard.

---

## 4. Shared Public API Reference (`window.SZUPulseAPI` & `window.SZUUI`)

```javascript
// 1. Data & Navigation Facade (window.SZUPulseAPI)
const me = SZUPulseAPI.getCurrentUser();           // Current user object (or null in Guest Mode)
const users = SZUPulseAPI.getAllUsers();           // All active (non-banned) users
const user = SZUPulseAPI.getUserById(userId);      // Look up a user by ID

// Notifications & Direct Messages (Module A)
const notifs = SZUPulseAPI.getNotifications(me.id);
SZUPulseAPI.markNotificationRead(notifId);
SZUPulseAPI.markAllNotificationsRead(me.id);
const threads = SZUPulseAPI.getThreads(me.id);
SZUPulseAPI.sendMessage(peerUserId, "Hello!");

// Daily Check-in Data (Module B)
const checkin = SZUPulseAPI.getCheckinData(me.id); // { dates: ["2026-12-29"], points: 20, moods: {} }
SZUPulseAPI.saveCheckinData(me.id, checkin);

// Navigation & Feedback Helpers
SZUPulseAPI.toast("Saved successfully", "success"); // "success" | "info" | "error"
SZUPulseAPI.openAuth();                             // Open the Login / Sign Up modal
SZUPulseAPI.openProfile(userId);                    // Navigate to a user's profile page
SZUPulseAPI.openPost(postId);                       // Open a post detail modal

// 2. Shared UI Utilities (window.SZUUI)
SZUUI.escapeHtml(text);                             // Escape user-generated text before HTML rendering
SZUUI.renderAvatar(user, "avatar-sm");              // Render consistent avatar markup
SZUUI.formatRelativeTime(timestamp);                // Format relative timestamps (e.g., "5m ago")
SZUUI.renderAll();                                  // Trigger a synchronized UI refresh
```

---

## 5. GitHub Collaboration History

- **PR #1** (`Lllhhaaa/feat/messages-notifications`): Implemented Extension Module A (Messages & Notification Center).
- **PR #2** (`Yuan-lab-dev/feat/checkin`): Implemented Extension Module B (Daily Check-in & Campus Achievements).
- **Commit `f106a24`**: Aligned Weekly Recap weekday labels to Monday-first ordering and added `escapeHtml()` escaping for custom mood icons.
- **PR #3** (`Lllhhaaa/fix/mobile-layout`): Improved mobile viewport layout (`320px–580px`), adjusted toast clearance, and unified mobile bottom navigation labels.
