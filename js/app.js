/* ==========================================================================
   SZU Pulse — Core Application Controller & UI Renderer
   Implements: Guest & Home Feed, Trending Auto-Ranking, Search & Topics,
   Student Auth (Register / Login / Remember Me / Forgot Password),
   Profile & Photo Wall, Post Publishing & Editing, Detail & Comments,
   Social Follow / Following Feed, and Admin Moderation Console.
   ========================================================================== */

(function () {
  const THEME_KEY = "szu_pulse_theme";

  const ui = {
    view: "home", // home | profile | admin | messages | checkin
    feedTab: "all", // all | following | trending
    topic: "ALL",
    sort: "latest",
    query: "",
    profileUserId: null,
    profileSubTab: "posts", // posts | photos | bookmarks
    adminSubTab: "users", // users | posts | logs
    adminSearch: "",
    messageTargetUserId: null,
    draftImages: [],
    draftTags: [],
    pendingForgotCode: null,
    pendingForgotSid: null
  };

  // ---------- Utility Helpers ----------
  function escapeHtml(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function t(key, params) {
    return window.SZUI18n.t(key, params);
  }

  function formatRelativeTime(ts) {
    const diff = Math.max(0, Date.now() - ts);
    const mins = Math.floor(diff / 60000);
    const isZh = window.SZUI18n.getLang() === "zh";
    if (mins < 1) return isZh ? "刚刚" : "Just now";
    if (mins < 60) return isZh ? `${mins} 分钟前` : `${mins}m ago`;
    const hours = Math.floor(mins / 60);
    if (hours < 24) return isZh ? `${hours} 小时前` : `${hours}h ago`;
    const days = Math.floor(hours / 24);
    if (days < 30) return isZh ? `${days} 天前` : `${days}d ago`;
    return new Date(ts).toLocaleDateString();
  }

  function formatExactTime(ts) {
    return new Date(ts).toLocaleString(window.SZUI18n.getLang() === "zh" ? "zh-CN" : "en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit"
    });
  }

  function renderAvatar(user, sizeClass = "avatar-md") {
    if (!user) {
      return `<span class="avatar ${sizeClass}" style="background:#64748b">?</span>`;
    }
    const av = user.avatar || { type: "preset", bg: "linear-gradient(135deg,#9b1c31,#e11d48)", emoji: "🎓" };
    if (av.type === "image" && av.src) {
      return `<span class="avatar ${sizeClass}"><img src="${escapeHtml(av.src)}" alt="${escapeHtml(user.nickname)}" /></span>`;
    }
    const emoji = av.emoji || user.nickname.slice(0, 1).toUpperCase();
    return `<span class="avatar ${sizeClass}" style="background:${escapeHtml(av.bg || "#9b1c31")}">${escapeHtml(emoji)}</span>`;
  }

  function showToast(message, type = "info") {
    const container = document.getElementById("toastContainer");
    if (!container) return;
    const el = document.createElement("div");
    el.className = `toast toast-${type}`;
    const icon = type === "success" ? "✅" : type === "error" ? "⚠️" : "💡";
    el.innerHTML = `<span>${icon}</span><span>${escapeHtml(message)}</span>`;
    container.appendChild(el);
    setTimeout(() => {
      el.style.opacity = "0";
      el.style.transform = "translateY(8px)";
      setTimeout(() => el.remove(), 220);
    }, 3200);
  }

  function compressImageFile(file, maxWidth = 900) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = reject;
      reader.onload = () => {
        const img = new Image();
        img.onerror = reject;
        img.onload = () => {
          const scale = Math.min(1, maxWidth / img.width);
          const canvas = document.createElement("canvas");
          canvas.width = Math.round(img.width * scale);
          canvas.height = Math.round(img.height * scale);
          const ctx = canvas.getContext("2d");
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          resolve(canvas.toDataURL("image/jpeg", 0.78));
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  // ---------- Theme Handling ----------
  function applyTheme(theme) {
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem(THEME_KEY, theme);
    const btn = document.getElementById("themeToggleBtn");
    if (btn) btn.textContent = theme === "dark" ? "☀️" : "🌙";
  }

  function initTheme() {
    const saved = localStorage.getItem(THEME_KEY) || "light";
    applyTheme(saved);
  }

  function toggleTheme() {
    const cur = document.documentElement.getAttribute("data-theme") || "light";
    applyTheme(cur === "dark" ? "light" : "dark");
  }

  // ---------- Navigation & Rendering Orchestration ----------
  function navigate(view, opts = {}) {
    const me = window.SZUStore.getCurrentUser();
    if (view === "admin" && (!me || me.role !== "admin")) {
      showToast("Admin access required.", "error");
      return;
    }
    if (view === "profile") {
      const targetId = opts.userId || (me && me.id);
      if (!targetId) {
        showToast(t("guestActionWarn"), "info");
        openAuthModal("login");
        return;
      }
      ui.profileUserId = targetId;
      ui.profileSubTab = opts.subTab || "posts";
      window.SZUStore.incrementProfileView(targetId);
    }
    if (view === "messages" && opts.targetUserId) {
      ui.messageTargetUserId = opts.targetUserId;
    }
    if (view === "trending") {
      ui.view = "home";
      ui.feedTab = "trending";
    } else {
      ui.view = view;
      if (opts.feedTab) ui.feedTab = opts.feedTab;
    }
    renderAll();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function renderAll() {
    renderTicker();
    renderTopbar();
    renderLeftRail();
    renderMobileNav();
    renderMainView();
    renderRightRail();
  }

  // ---------- Top Campus Live Ticker ----------
  function renderTicker() {
    const label = document.getElementById("tickerLabel");
    const track = document.getElementById("tickerTrack");
    if (label) label.textContent = t("liveTicker");
    if (!track) return;

    const hot = window.SZUStore.getTrendingPosts(4);
    const latest = window.SZUStore.getVisiblePosts({ tab: "all", sort: "latest" }).slice(0, 2);
    const items = [];
    latest.forEach((p) => {
      const author = window.SZUStore.getUserById(p.authorId);
      items.push(
        `<span class="ticker-item">✨ <strong>NEW</strong> ${escapeHtml(author ? author.nickname : "")}: <button type="button" data-open-post="${p.id}">${escapeHtml(p.title)}</button></span>`
      );
    });
    hot.forEach((p) => {
      items.push(
        `<span class="ticker-item">🔥 <strong>HOT (${p.likes.length}❤)</strong> <button type="button" data-open-post="${p.id}">${escapeHtml(p.title)}</button></span>`
      );
    });
    const html = items.join("");
    // Duplicate sequence for seamless continuous CSS marquee loop
    track.innerHTML = html + html;
  }

  // ---------- Topbar ----------
  function renderTopbar() {
    const brandName = document.getElementById("brandNameText");
    const brandSub = document.getElementById("brandSubText");
    const searchInput = document.getElementById("globalSearchInput");
    const langBtn = document.getElementById("langToggleBtn");
    const authSlot = document.getElementById("authHeaderSlot");
    const notifBadge = document.getElementById("topNotifBadge");

    if (brandName) brandName.textContent = t("brandName");
    if (brandSub) brandSub.textContent = t("brandSub");
    if (searchInput) searchInput.placeholder = t("searchPlaceholder");
    if (langBtn) langBtn.textContent = window.SZUI18n.getLang() === "en" ? "中" : "EN";

    const me = window.SZUStore.getCurrentUser();
    const unreadCount = me
      ? window.SZUPulseAPI.getNotifications(me.id).filter((n) => !n.read).length
      : 0;
    if (notifBadge) {
      notifBadge.textContent = unreadCount > 9 ? "9+" : String(unreadCount);
      notifBadge.classList.toggle("hidden", unreadCount === 0);
    }

    if (!authSlot) return;
    if (!me) {
      authSlot.innerHTML = `
        <button type="button" class="btn btn-secondary btn-sm" data-open-auth="login">${t("btnLogin")}</button>
        <button type="button" class="btn btn-primary btn-sm" data-open-auth="register">${t("btnRegister")}</button>
      `;
    } else {
      authSlot.innerHTML = `
        <button type="button" class="btn btn-primary btn-sm" id="topPublishBtn">＋ ${t("btnPublish")}</button>
        <button type="button" class="user-chip" data-open-profile="${me.id}">
          ${renderAvatar(me, "avatar-sm")}
          <span>${escapeHtml(me.nickname)}</span>
        </button>
        <button type="button" class="btn btn-ghost btn-sm" id="topLogoutBtn">${t("btnLogout")}</button>
      `;
    }
  }

  // ---------- Left Rail Navigation + Demo Switcher ----------
  function renderLeftRail() {
    const nav = document.getElementById("leftNavMenu");
    const demoCard = document.getElementById("demoSwitcherCard");
    const me = window.SZUStore.getCurrentUser();
    const unread = me ? window.SZUPulseAPI.getNotifications(me.id).filter((n) => !n.read).length : 0;

    if (nav) {
      const isHome = ui.view === "home" && ui.feedTab !== "trending";
      const isTrending = ui.view === "home" && ui.feedTab === "trending";
      nav.innerHTML = `
        <button type="button" class="nav-item ${isHome ? "active" : ""}" data-nav="home">
          <span>🏠</span><span>${t("navHome")}</span>
        </button>
        <button type="button" class="nav-item ${isTrending ? "active" : ""}" data-nav="trending">
          <span>🔥</span><span>${t("navTrending")}</span>
        </button>
        <button type="button" class="nav-item" id="leftPublishBtn">
          <span>✍️</span><span>${t("navPublish")}</span>
        </button>
        <div class="nav-divider"></div>
        <button type="button" class="nav-item ${ui.view === "messages" ? "active" : ""}" data-nav="messages">
          <span>💬</span><span>${t("navMessages")}</span>
          ${unread > 0 ? `<span class="nav-badge">${unread}</span>` : `<span class="nav-tag">${t("teammateATag")}</span>`}
        </button>
        <button type="button" class="nav-item ${ui.view === "checkin" ? "active" : ""}" data-nav="checkin">
          <span>📅</span><span>${t("navCheckin")}</span>
          <span class="nav-tag">${t("teammateBTag")}</span>
        </button>
        <div class="nav-divider"></div>
        <button type="button" class="nav-item ${ui.view === "profile" && me && ui.profileUserId === me.id ? "active" : ""}" data-nav="profile">
          <span>👤</span><span>${t("navProfile")}</span>
        </button>
        ${
          me && me.role === "admin"
            ? `<button type="button" class="nav-item ${ui.view === "admin" ? "active" : ""}" data-nav="admin">
                <span>🛡️</span><span>${t("navAdmin")}</span>
              </button>`
            : ""
        }
      `;
    }

    if (demoCard) {
      demoCard.innerHTML = `
        <h4>
          <span>⚡ ${t("demoQuickTitle")}</span>
        </h4>
        <div class="demo-accounts">
          <button type="button" class="demo-acct-btn" data-quick-login="2024150185|Szu@2026">
            <span>🦊 Alex Lin</span><span>Student</span>
          </button>
          <button type="button" class="demo-acct-btn" data-quick-login="2024150102|Szu@2026">
            <span>🦉 Maya Chen</span><span>Student</span>
          </button>
          <button type="button" class="demo-acct-btn" data-quick-login="admin|Admin@2026">
            <span>🛡️ SZU Admin</span><span>Admin</span>
          </button>
          <button type="button" class="demo-acct-btn" id="switchGuestBtn">
            <span>👀 Guest Mode</span><span>Read-Only</span>
          </button>
          <button type="button" class="btn btn-ghost btn-sm" id="resetDemoBtn" style="margin-top:4px;justify-content:flex-start;padding-left:6px;">
            ↺ ${t("btnResetDemo")}
          </button>
        </div>
      `;
    }
  }

  function renderMobileNav() {
    const mobileNav = document.getElementById("mobileNav");
    if (!mobileNav) return;
    mobileNav.innerHTML = `
      <button type="button" class="mobile-nav-btn ${ui.view === "home" ? "active" : ""}" data-nav="home">
        <span>🏠</span><span>${t("navHome")}</span>
      </button>
      <button type="button" class="mobile-nav-btn" id="mobilePublishBtn">
        <span>➕</span><span>${t("btnPublish")}</span>
      </button>
      <button type="button" class="mobile-nav-btn ${ui.view === "messages" ? "active" : ""}" data-nav="messages">
        <span>💬</span><span>${t("navMessages")}</span>
      </button>
      <button type="button" class="mobile-nav-btn ${ui.view === "checkin" ? "active" : ""}" data-nav="checkin">
        <span>📅</span><span>${t("navCheckin")}</span>
      </button>
      <button type="button" class="mobile-nav-btn ${ui.view === "profile" ? "active" : ""}" data-nav="profile">
        <span>👤</span><span>${t("navProfile")}</span>
      </button>
    `;
  }

  // ---------- Right Sidebar Widgets ----------
  function renderRightRail() {
    // 1. Teammate B Check-in Sidebar Slot
    const checkinSlot = document.getElementById("checkinWidgetSlot");
    if (checkinSlot && window.SZUCheckinModule) {
      window.SZUCheckinModule.renderSidebarWidget(checkinSlot);
    }

    // 2. Dynamic Trending Ranking Top 5
    const hotWidget = document.getElementById("hotRankingWidget");
    if (hotWidget) {
      const topPosts = window.SZUStore.getTrendingPosts(5);
      hotWidget.innerHTML = `
        <h3 class="widget-title">
          <span>🔥 ${t("hotWidgetTitle")}</span>
        </h3>
        <p class="form-hint" style="margin:-8px 0 10px;">${t("hotAutoHint")}</p>
        <div class="hot-list">
          ${topPosts
            .map((p, idx) => {
              const author = window.SZUStore.getUserById(p.authorId);
              return `
                <button type="button" class="hot-item" data-open-post="${p.id}">
                  <span class="hot-rank ${idx < 3 ? `rank-${idx + 1}` : ""}">${idx + 1}</span>
                  <span class="hot-item-info">
                    <span class="hot-item-title">${escapeHtml(p.title)}</span>
                    <span class="hot-item-meta">${escapeHtml(author ? author.nickname : "")} · ❤ ${p.likes.length} · 💬 ${p.comments.length}</span>
                  </span>
                </button>
              `;
            })
            .join("")}
        </div>
      `;
    }

    // 3. Personalized Recommended People
    const recWidget = document.getElementById("recommendedUsersWidget");
    if (recWidget) {
      const recs = window.SZUStore.getRecommendedUsers(4);
      recWidget.innerHTML = `
        <h3 class="widget-title">
          <span>✨ ${t("recWidgetTitle")}</span>
        </h3>
        ${
          recs.length === 0
            ? `<p class="form-hint">You are following everyone active on campus!</p>`
            : `<div class="rec-user-list">
                ${recs
                  .map(({ user, overlap }) => {
                    const reason =
                      overlap.length > 0
                        ? `${t("recMatchReason")} ${overlap.slice(0, 2).join(", ")}`
                        : `${user.major || t("recGeneralReason")}`;
                    return `
                      <div class="rec-user-row">
                        <button type="button" class="post-author-btn" data-open-profile="${user.id}">
                          ${renderAvatar(user, "avatar-sm")}
                        </button>
                        <div class="rec-user-info">
                          <div class="rec-user-name" data-open-profile="${user.id}">${escapeHtml(user.nickname)}</div>
                          <div class="rec-user-reason">${escapeHtml(reason)}</div>
                        </div>
                        <button type="button" class="btn btn-secondary btn-sm" data-toggle-follow="${user.id}">+ ${t("btnFollow")}</button>
                      </div>
                    `;
                  })
                  .join("")}
              </div>`
        }
      `;
    }
  }

  // ---------- Main View Switcher ----------
  function renderMainView() {
    const main = document.getElementById("mainContent");
    if (!main) return;
    if (ui.view === "home") {
      renderHomeFeed(main);
    } else if (ui.view === "profile") {
      renderProfileView(main);
    } else if (ui.view === "admin") {
      renderAdminView(main);
    } else if (ui.view === "messages") {
      if (window.SZUMessagesModule) {
        window.SZUMessagesModule.renderPage(main, { targetUserId: ui.messageTargetUserId });
        ui.messageTargetUserId = null;
      }
    } else if (ui.view === "checkin") {
      if (window.SZUCheckinModule) {
        window.SZUCheckinModule.renderPage(main);
      }
    }
  }

  // ---------- Home Feed View ----------
  function renderHomeFeed(container) {
    const me = window.SZUStore.getCurrentUser();
    const posts = window.SZUStore.getVisiblePosts({
      tab: ui.feedTab,
      topic: ui.topic,
      query: ui.query,
      sort: ui.sort
    });
    const hotTopIds = new Set(window.SZUStore.getTrendingPosts(2).map((p) => p.id));

    const allTopics = ["ALL", ...window.SZUSeed.INTEREST_OPTIONS];

    container.innerHTML = `
      ${
        !me
          ? `<section class="guest-banner">
              <div>
                <h2>${t("guestTitle")}</h2>
                <p>${t("guestDesc")}</p>
              </div>
              <div class="guest-banner-actions">
                <button type="button" class="btn btn-light" data-open-auth="register">${t("btnRegister")}</button>
                <button type="button" class="btn btn-outline-light" data-open-auth="login">${t("btnLogin")}</button>
              </div>
            </section>`
          : `<div class="card quick-compose" id="quickComposeBar" role="button" tabindex="0">
              ${renderAvatar(me, "avatar-md")}
              <div class="quick-compose-input">${t("quickCompose")}</div>
              <button type="button" class="btn btn-primary btn-sm">✍️ ${t("btnPublish")}</button>
            </div>`
      }

      <div class="feed-controls">
        <div class="feed-toolbar">
          <div class="segmented-tabs" role="tablist">
            <button type="button" class="seg-tab ${ui.feedTab === "all" ? "active" : ""}" data-feed-tab="all">${t("tabAll")}</button>
            <button type="button" class="seg-tab ${ui.feedTab === "following" ? "active" : ""}" data-feed-tab="following">${t("tabFollowing")}</button>
            <button type="button" class="seg-tab ${ui.feedTab === "trending" ? "active" : ""}" data-feed-tab="trending">🔥 ${t("tabTrending")}</button>
          </div>
          ${
            ui.feedTab !== "trending"
              ? `<select class="sort-select" id="feedSortSelect" aria-label="Sort posts">
                  <option value="latest" ${ui.sort === "latest" ? "selected" : ""}>${t("sortLatest")}</option>
                  <option value="hot" ${ui.sort === "hot" ? "selected" : ""}>${t("sortHot")}</option>
                </select>`
              : ""
          }
        </div>

        <div class="topic-strip" role="list">
          ${allTopics
            .map(
              (tp) =>
                `<button type="button" class="chip ${ui.topic === tp ? "active" : ""}" data-topic="${escapeHtml(tp)}">${
                  tp === "ALL" ? t("topicAll") : escapeHtml(tp)
                }</button>`
            )
            .join("")}
        </div>
      </div>

      ${renderPostListSection(posts, hotTopIds, me)}
    `;
  }

  function renderPostListSection(posts, hotTopIds, me) {
    if (ui.feedTab === "following" && !me) {
      return `
        <div class="card empty-state">
          <div class="empty-state-icon">🔒</div>
          <h3>${t("loginToSeeFollowing")}</h3>
          <p style="margin-bottom:14px;">${t("guestDesc")}</p>
          <button type="button" class="btn btn-primary" data-open-auth="login">${t("btnLogin")}</button>
        </div>
      `;
    }

    if (posts.length === 0) {
      const isFollowing = ui.feedTab === "following";
      return `
        <div class="card empty-state">
          <div class="empty-state-icon">${isFollowing ? "🧭" : "📭"}</div>
          <h3>${isFollowing ? t("followingEmptyTitle") : t("noPostsTitle")}</h3>
          <p>${isFollowing ? t("followingEmptyDesc") : t("noPostsDesc")}</p>
        </div>
      `;
    }

    return `<div class="feed-list">${posts.map((p) => renderPostCard(p, hotTopIds, me)).join("")}</div>`;
  }

  function renderPostCard(post, hotTopIds, me) {
    const author = window.SZUStore.getUserById(post.authorId);
    const isLiked = me ? post.likes.includes(me.id) : false;
    const isSaved = me && Array.isArray(me.bookmarks) ? me.bookmarks.includes(post.id) : false;
    const isMine = me && post.authorId === me.id;
    const isAdmin = me && me.role === "admin";
    const isNew = Date.now() - post.createdAt < 20 * 60 * 1000;
    const isHot = hotTopIds && hotTopIds.has(post.id) && post.likes.length >= 3;
    const following = author && me && me.id !== author.id ? window.SZUStore.isFollowing(author.id) : false;

    const visLabel =
      post.visibility === "private"
        ? `<span class="pill-badge pill-private">🔒 ${t("visPrivate")}</span>`
        : post.visibility === "followers"
        ? `<span class="pill-badge pill-private">👥 ${t("visFollowers")}</span>`
        : "";

    const galleryCols = post.images.length === 1 ? "cols-1" : post.images.length === 2 ? "cols-2" : "cols-3";

    return `
      <article class="card post-card" data-post-id="${post.id}">
        <div class="post-header">
          <div class="post-author">
            <button type="button" class="post-author-btn" data-open-profile="${author ? author.id : ""}">
              ${renderAvatar(author, "avatar-md")}
              <div>
                <div class="post-author-name">
                  <span>${escapeHtml(author ? author.nickname : "Unknown")}</span>
                  ${author && author.role === "admin" ? `<span class="pill-badge pill-admin">Admin</span>` : ""}
                </div>
                <div class="post-meta">
                  <span>${escapeHtml(author ? author.major : "")}</span>
                  <span>·</span>
                  <time title="${escapeHtml(formatExactTime(post.createdAt))}">${formatRelativeTime(post.createdAt)}</time>
                  ${post.editedAt ? `<span>(edited)</span>` : ""}
                </div>
              </div>
            </button>
          </div>
          <div class="post-header-right">
            ${post.pinned ? `<span class="pill-badge pill-admin">📌 ${t("postPinnedBadge")}</span>` : ""}
            ${isHot ? `<span class="pill-badge pill-hot">🔥 ${t("postHotBadge")}</span>` : ""}
            ${isNew ? `<span class="pill-badge pill-new">✨ ${t("postNewBadge")}</span>` : ""}
            ${visLabel}
            ${
              author && (!me || me.id !== author.id)
                ? `<button type="button" class="btn ${following ? "btn-secondary" : "btn-primary"} btn-sm" data-toggle-follow="${author.id}">
                    ${following ? t("btnFollowing") : `+ ${t("btnFollow")}`}
                  </button>`
                : ""
            }
          </div>
        </div>

        <h3 class="post-title" data-open-post="${post.id}">${escapeHtml(post.title)}</h3>
        <p class="post-body" data-open-post="${post.id}">${escapeHtml(post.content)}</p>

        ${
          post.images && post.images.length > 0
            ? `<div class="post-gallery ${galleryCols}">
                ${post.images
                  .map(
                    (src) => `
                  <div class="post-img-wrap" data-lightbox="${escapeHtml(src)}">
                    <img src="${escapeHtml(src)}" alt="${escapeHtml(post.title)}" loading="lazy" />
                  </div>
                `
                  )
                  .join("")}
              </div>`
            : ""
        }

        <div class="post-tags">
          ${post.tags
            .map((tg) => `<button type="button" class="tag-link" data-topic="${escapeHtml(tg)}">${escapeHtml(tg)}</button>`)
            .join("")}
        </div>

        <div class="post-footer">
          <div class="post-actions">
            <button type="button" class="action-btn ${isLiked ? "liked" : ""}" data-like-post="${post.id}" aria-label="Like">
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path>
              </svg>
              <span>${post.likes.length}</span>
            </button>

            <button type="button" class="action-btn" data-open-post="${post.id}" aria-label="Comments">
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path>
              </svg>
              <span>${post.comments.length}</span>
            </button>

            <button type="button" class="action-btn ${isSaved ? "bookmarked" : ""}" data-bookmark-post="${post.id}" title="Save">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"></path>
              </svg>
            </button>

            <button type="button" class="action-btn" data-repost-post="${post.id}" title="Repost">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <polyline points="17 1 21 5 17 9"></polyline>
                <path d="M3 11V9a4 4 0 0 1 4-4h14"></path>
                <polyline points="7 23 3 19 7 15"></polyline>
                <path d="M21 13v2a4 4 0 0 1-4 4H3"></path>
              </svg>
            </button>
          </div>

          <div class="post-actions">
            ${
              isMine
                ? `<button type="button" class="btn btn-ghost btn-sm" data-edit-post="${post.id}">✏️ ${t("btnEdit")}</button>`
                : ""
            }
            ${
              isMine || isAdmin
                ? `<button type="button" class="btn btn-danger btn-sm" data-delete-post="${post.id}">🗑️ ${t("btnDelete")}</button>`
                : ""
            }
          </div>
        </div>
      </article>
    `;
  }

  // ---------- Profile View (Own & Others + Photo Wall + Social Lists) ----------
  function renderProfileView(container) {
    const me = window.SZUStore.getCurrentUser();
    const user = window.SZUStore.getUserById(ui.profileUserId);
    if (!user) {
      navigate("home");
      return;
    }

    const isOwn = me && me.id === user.id;
    const followers = window.SZUStore.getFollowers(user.id);
    const followingList = window.SZUStore.getFollowing(user.id);
    const isFollowingThis = me && !isOwn ? window.SZUStore.isFollowing(user.id) : false;

    const allUserPosts = window.SZUStore.getVisiblePosts({ tab: "all", sort: "latest" }).filter(
      (p) => p.authorId === user.id
    );
    const photoItems = [];
    allUserPosts.forEach((p) => {
      p.images.forEach((src) => photoItems.push({ postId: p.id, title: p.title, src }));
    });
    const bookmarkedPosts =
      isOwn && Array.isArray(user.bookmarks)
        ? user.bookmarks
            .map((pid) => window.SZUStore.getPostById(pid))
            .filter((p) => p != null)
        : [];
    const totalLikes = allUserPosts.reduce((sum, p) => sum + p.likes.length, 0);

    let tabBody = "";
    if (ui.profileSubTab === "photos") {
      tabBody =
        photoItems.length === 0
          ? `<div class="card empty-state"><div class="empty-state-icon">🖼️</div><h3>No photos shared yet</h3></div>`
          : `<div class="card card-pad"><div class="photo-wall">
              ${photoItems
                .map(
                  (item) => `
                <div class="photo-wall-item" data-open-post="${item.postId}">
                  <img src="${escapeHtml(item.src)}" alt="${escapeHtml(item.title)}" />
                  <div class="photo-wall-cap">${escapeHtml(item.title)}</div>
                </div>
              `
                )
                .join("")}
            </div></div>`;
    } else if (ui.profileSubTab === "bookmarks" && isOwn) {
      tabBody =
        bookmarkedPosts.length === 0
          ? `<div class="card empty-state"><div class="empty-state-icon">🔖</div><h3>No saved moments yet</h3></div>`
          : `<div class="feed-list">${bookmarkedPosts.map((p) => renderPostCard(p, null, me)).join("")}</div>`;
    } else {
      tabBody =
        allUserPosts.length === 0
          ? `<div class="card empty-state"><div class="empty-state-icon">📝</div><h3>No moments published yet</h3></div>`
          : `<div class="feed-list">${allUserPosts.map((p) => renderPostCard(p, null, me)).join("")}</div>`;
    }

    container.innerHTML = `
      <section class="card profile-hero">
        <div class="profile-cover"></div>
        <div class="profile-hero-body">
          <div class="profile-top-row">
            ${renderAvatar(user, "avatar-xl")}
            <div class="profile-actions">
              ${
                isOwn
                  ? `<button type="button" class="btn btn-secondary" id="openEditProfileBtn">✏️ ${t("btnEditProfile")}</button>
                     <button type="button" class="btn btn-primary" id="profilePublishBtn">＋ ${t("btnPublish")}</button>`
                  : `<button type="button" class="btn ${isFollowingThis ? "btn-secondary" : "btn-primary"}" data-toggle-follow="${user.id}">
                      ${isFollowingThis ? t("btnFollowing") : `+ ${t("btnFollow")}`}
                     </button>
                     <button type="button" class="btn btn-secondary" data-message-user="${user.id}">💬 ${t("btnMessage")}</button>`
              }
            </div>
          </div>

          <h2 class="profile-name">
            <span>${escapeHtml(user.nickname)}</span>
            ${user.role === "admin" ? `<span class="pill-badge pill-admin">Admin</span>` : ""}
            ${user.banned ? `<span class="pill-badge pill-banned">${t("statusBanned")}</span>` : ""}
          </h2>
          <div class="profile-sid">ID: ${escapeHtml(user.studentId)} · ${escapeHtml(user.major || "")} · ${t("lastActiveLabel")}: ${formatRelativeTime(user.lastActiveAt || user.createdAt)}</div>
          <p class="profile-bio">${escapeHtml(user.bio || "")}</p>

          <div class="post-tags" style="margin-bottom:0;">
            ${(user.interests || [])
              .map((tag) => `<span class="tag-link" data-topic="${escapeHtml(tag)}">${escapeHtml(tag)}</span>`)
              .join("")}
          </div>

          <div class="profile-stats">
            <span class="stat-btn"><strong>${allUserPosts.length}</strong> ${t("postsLabel")}</span>
            <button type="button" class="stat-btn" data-show-social="followers|${user.id}">
              <strong>${followers.length}</strong> ${t("followersLabel")}
            </button>
            <button type="button" class="stat-btn" data-show-social="following|${user.id}">
              <strong>${followingList.length}</strong> ${t("followingLabel")}
            </button>
            <span class="stat-btn"><strong>${totalLikes}</strong> ${t("likesLabel")}</span>
            <span class="stat-btn"><strong>${user.profileViews || 0}</strong> ${t("viewsLabel")}</span>
          </div>
        </div>
      </section>

      <div class="feed-toolbar">
        <div class="segmented-tabs">
          <button type="button" class="seg-tab ${ui.profileSubTab === "posts" ? "active" : ""}" data-profile-tab="posts">📝 ${t("tabUserPosts")} (${allUserPosts.length})</button>
          <button type="button" class="seg-tab ${ui.profileSubTab === "photos" ? "active" : ""}" data-profile-tab="photos">🖼️ ${t("tabUserPhotos")} (${photoItems.length})</button>
          ${
            isOwn
              ? `<button type="button" class="seg-tab ${ui.profileSubTab === "bookmarks" ? "active" : ""}" data-profile-tab="bookmarks">🔖 ${t("tabUserBookmarks")} (${bookmarkedPosts.length})</button>`
              : ""
          }
        </div>
      </div>

      ${tabBody}
    `;
  }

  // ---------- Admin Moderation Console ----------
  function renderAdminView(container) {
    const state = window.SZUStore.getState();
    const totalInteractions = state.posts.reduce((acc, p) => acc + p.likes.length + p.comments.length, 0);
    const bannedCount = state.users.filter((u) => u.banned).length;

    const filteredUsers = state.users.filter((u) => {
      const q = ui.adminSearch.trim().toLowerCase();
      if (!q) return true;
      return `${u.studentId} ${u.nickname} ${u.major}`.toLowerCase().includes(q);
    });

    let tabContent = "";
    if (ui.adminSubTab === "users") {
      tabContent = `
        <div class="form-group">
          <input type="search" class="input" id="adminUserSearchInput" value="${escapeHtml(ui.adminSearch)}" placeholder="Filter by Student ID or nickname..." />
        </div>
        <div class="admin-table-wrap">
          <table class="admin-table">
            <thead>
              <tr>
                <th>Student</th>
                <th>Student ID</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              ${filteredUsers
                .map(
                  (u) => `
                <tr>
                  <td>
                    <div style="display:flex;align-items:center;gap:9px;">
                      ${renderAvatar(u, "avatar-sm")}
                      <div>
                        <strong style="cursor:pointer;" data-open-profile="${u.id}">${escapeHtml(u.nickname)}</strong>
                        <div class="form-hint" style="margin:0;">${escapeHtml(u.bio.slice(0, 48))}</div>
                      </div>
                    </div>
                  </td>
                  <td><code>${escapeHtml(u.studentId)}</code></td>
                  <td>
                    ${
                      u.role === "admin"
                        ? `<span class="pill-badge pill-admin">Admin</span>`
                        : u.banned
                        ? `<span class="pill-badge pill-banned">${t("statusBanned")}</span>`
                        : `<span class="pill-badge pill-new">${t("statusActive")}</span>`
                    }
                  </td>
                  <td>
                    ${
                      u.role === "admin"
                        ? `<span class="form-hint">Protected</span>`
                        : `<div style="display:flex;gap:6px;flex-wrap:wrap;">
                            <button type="button" class="btn btn-sm ${u.banned ? "btn-success" : "btn-danger"}" data-admin-ban="${u.id}">
                              ${u.banned ? t("btnUnban") : t("btnBan")}
                            </button>
                            <button type="button" class="btn btn-secondary btn-sm" data-admin-reset="${u.id}">
                              ↺ ${t("btnResetProfile")}
                            </button>
                          </div>`
                    }
                  </td>
                </tr>
              `
                )
                .join("")}
            </tbody>
          </table>
        </div>
      `;
    } else if (ui.adminSubTab === "posts") {
      tabContent = `
        <div class="admin-table-wrap">
          <table class="admin-table">
            <thead>
              <tr>
                <th>Moment</th>
                <th>Author</th>
                <th>Engagement</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              ${state.posts
                .map((p) => {
                  const author = window.SZUStore.getUserById(p.authorId);
                  return `
                    <tr>
                      <td>
                        <strong style="cursor:pointer;" data-open-post="${p.id}">${escapeHtml(p.title)}</strong>
                        ${p.pinned ? `<span class="pill-badge pill-admin" style="margin-left:6px;">PINNED</span>` : ""}
                      </td>
                      <td>${escapeHtml(author ? author.nickname : "Unknown")}</td>
                      <td>❤ ${p.likes.length} · 💬 ${p.comments.length}</td>
                      <td>
                        <div style="display:flex;gap:6px;">
                          <button type="button" class="btn btn-secondary btn-sm" data-admin-pin="${p.id}">
                            ${p.pinned ? t("btnUnpin") : t("btnPin")}
                          </button>
                          <button type="button" class="btn btn-danger btn-sm" data-delete-post="${p.id}">
                            ${t("btnDelete")}
                          </button>
                        </div>
                      </td>
                    </tr>
                  `;
                })
                .join("")}
            </tbody>
          </table>
        </div>
      `;
    } else {
      tabContent = `
        <div class="audit-log-list">
          ${(state.auditLogs || [])
            .map(
              (log) => `
            <div class="audit-log-item">
              <span><strong>${escapeHtml(log.adminName)}</strong> — ${escapeHtml(log.action)}</span>
              <span class="form-hint" style="margin:0;white-space:nowrap;">${formatRelativeTime(log.createdAt)}</span>
            </div>
          `
            )
            .join("")}
        </div>
      `;
    }

    container.innerHTML = `
      <section class="card card-pad" style="margin-bottom:16px;">
        <h2 style="margin:0 0 4px;">🛡️ ${t("adminTitle")}</h2>
        <p class="form-hint" style="margin:0 0 16px;">${t("adminSubtitle")}</p>
        <div class="stats-grid">
          <div class="card stat-card">
            <div class="stat-card-label">${t("adminStatUsers")}</div>
            <div class="stat-card-value">${state.users.length}</div>
          </div>
          <div class="card stat-card">
            <div class="stat-card-label">${t("adminStatPosts")}</div>
            <div class="stat-card-value">${state.posts.length}</div>
          </div>
          <div class="card stat-card">
            <div class="stat-card-label">${t("adminStatBanned")}</div>
            <div class="stat-card-value" style="color:var(--color-danger);">${bannedCount}</div>
          </div>
          <div class="card stat-card">
            <div class="stat-card-label">${t("adminStatInteractions")}</div>
            <div class="stat-card-value">${totalInteractions}</div>
          </div>
        </div>

        <div class="segmented-tabs" style="margin-bottom:16px;">
          <button type="button" class="seg-tab ${ui.adminSubTab === "users" ? "active" : ""}" data-admin-tab="users">${t("adminTabUsers")}</button>
          <button type="button" class="seg-tab ${ui.adminSubTab === "posts" ? "active" : ""}" data-admin-tab="posts">${t("adminTabPosts")}</button>
          <button type="button" class="seg-tab ${ui.adminSubTab === "logs" ? "active" : ""}" data-admin-tab="logs">${t("adminTabLogs")}</button>
        </div>

        ${tabContent}
      </section>
    `;
  }

  // ---------- Modal Manager ----------
  function closeModal() {
    const root = document.getElementById("modalRoot");
    if (root) root.innerHTML = "";
  }

  function openModal(html, sizeClass = "") {
    const root = document.getElementById("modalRoot");
    if (!root) return;
    root.innerHTML = `
      <div class="modal-backdrop" id="modalBackdrop">
        <div class="modal-card ${sizeClass}" role="dialog" aria-modal="true">
          ${html}
        </div>
      </div>
    `;
  }

  function openLightbox(src) {
    const root = document.getElementById("lightboxRoot");
    if (!root) return;
    root.innerHTML = `
      <div class="modal-backdrop" id="lightboxBackdrop" style="cursor:zoom-out;">
        <img class="lightbox-img" src="${escapeHtml(src)}" alt="Preview" />
      </div>
    `;
  }

  function closeLightbox() {
    const root = document.getElementById("lightboxRoot");
    if (root) root.innerHTML = "";
  }

  // ---------- Auth Modal (Login / Register / Forgot Password) ----------
  function openAuthModal(activeTab = "login") {
    ui.pendingForgotCode = null;
    ui.pendingForgotSid = null;
    renderAuthModal(activeTab);
  }

  function renderAuthModal(tab = "login") {
    const presets = window.SZUSeed.AVATAR_PRESETS;
    const interests = window.SZUSeed.INTEREST_OPTIONS;

    let bodyHtml = "";
    if (tab === "login") {
      bodyHtml = `
        <form id="loginForm" novalidate>
          <div class="form-group">
            <label class="form-label" for="loginSid">${t("fieldStudentId")}</label>
            <input class="input" id="loginSid" name="studentId" placeholder="e.g. 2024150185 or admin" required />
          </div>
          <div class="form-group">
            <label class="form-label" for="loginPwd">
              <span>${t("fieldPassword")}</span>
              <button type="button" class="btn-ghost" style="border:none;padding:0;font-size:0.78rem;color:var(--brand-primary);" data-auth-tab="forgot">${t("linkForgotPwd")}</button>
            </label>
            <div class="input-password-wrap">
              <input class="input" type="password" id="loginPwd" name="password" placeholder="••••••••" required />
              <button type="button" class="password-toggle" data-toggle-pwd="loginPwd" aria-label="Toggle password">👁️</button>
            </div>
          </div>
          <div class="form-group" style="display:flex;align-items:center;justify-content:space-between;">
            <label style="display:inline-flex;align-items:center;gap:8px;font-size:0.84rem;cursor:pointer;">
              <input type="checkbox" id="loginRemember" checked />
              <span>${t("fieldRememberMe")}</span>
            </label>
          </div>
          <div id="loginErrorBox" class="form-error hidden" style="margin-bottom:10px;"></div>
          <button type="submit" class="btn btn-primary" style="width:100%;padding:11px;">${t("btnSubmitLogin")}</button>
        </form>
        <div style="margin-top:16px;padding-top:14px;border-top:1px solid var(--border-subtle);">
          <div class="form-hint" style="margin-bottom:8px;">⚡ One-click fill for demo:</div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button type="button" class="btn btn-secondary btn-sm" data-fill-login="2024150185|Szu@2026">Alex (Student)</button>
            <button type="button" class="btn btn-secondary btn-sm" data-fill-login="admin|Admin@2026">Admin</button>
            <button type="button" class="btn btn-secondary btn-sm" data-fill-login="2024150999|Szu@2026">AdPromo_Test99</button>
          </div>
        </div>
      `;
    } else if (tab === "register") {
      bodyHtml = `
        <form id="registerForm" novalidate>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;">
            <div class="form-group">
              <label class="form-label" for="regSid">${t("fieldStudentId")} *</label>
              <input class="input" id="regSid" placeholder="10-digit e.g. 2024150188" maxlength="10" required />
              <div class="form-error hidden" id="regSidErr"></div>
            </div>
            <div class="form-group">
              <label class="form-label" for="regNick">${t("fieldNickname")} *</label>
              <input class="input" id="regNick" placeholder="2–20 chars" maxlength="20" required />
              <div class="form-error hidden" id="regNickErr"></div>
            </div>
          </div>

          <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;">
            <div class="form-group">
              <label class="form-label" for="regPwd">${t("fieldPassword")} *</label>
              <div class="input-password-wrap">
                <input class="input" type="password" id="regPwd" placeholder="Min 6 characters" required />
                <button type="button" class="password-toggle" data-toggle-pwd="regPwd">👁️</button>
              </div>
              <div class="strength-bar"><div class="strength-fill" id="regStrengthFill"></div></div>
              <div class="form-error hidden" id="regPwdErr"></div>
            </div>
            <div class="form-group">
              <label class="form-label" for="regPwd2">${t("fieldConfirmPwd")} *</label>
              <div class="input-password-wrap">
                <input class="input" type="password" id="regPwd2" placeholder="Repeat password" required />
                <button type="button" class="password-toggle" data-toggle-pwd="regPwd2">👁️</button>
              </div>
              <div class="form-error hidden" id="regPwd2Err"></div>
            </div>
          </div>

          <div class="form-group">
            <label class="form-label" for="regMajor">${t("fieldMajor")}</label>
            <input class="input" id="regMajor" placeholder="e.g. CSSE · Junior" />
          </div>

          <div class="form-group">
            <label class="form-label" for="regBio">${t("fieldBio")}</label>
            <textarea class="textarea" id="regBio" style="min-height:66px;" placeholder="Tell classmates what you're into..."></textarea>
          </div>

          <div class="form-group">
            <label class="form-label">${t("fieldAvatar")}</label>
            <div class="avatar-picker" id="regAvatarPicker">
              ${presets
                .map(
                  (p, i) => `
                <button type="button" class="avatar-option ${i === 0 ? "selected" : ""}" data-avatar-idx="${i}">
                  <span class="avatar avatar-sm" style="background:${p.bg};width:36px;height:36px;">${p.emoji}</span>
                </button>
              `
                )
                .join("")}
              <label class="btn btn-secondary btn-sm" style="cursor:pointer;">
                📷 Upload
                <input type="file" id="regAvatarUpload" accept="image/*" class="hidden" />
              </label>
              <span id="regAvatarUploadHint" class="form-hint" style="margin:0;"></span>
            </div>
          </div>

          <div class="form-group">
            <label class="form-label">${t("fieldInterests")}</label>
            <div class="interest-grid" id="regInterestGrid">
              ${interests
                .map(
                  (tag, i) =>
                    `<button type="button" class="interest-chip ${i < 2 ? "selected" : ""}" data-interest="${tag}">${tag}</button>`
                )
                .join("")}
            </div>
          </div>

          <button type="submit" class="btn btn-primary" style="width:100%;padding:11px;">${t("btnSubmitRegister")}</button>
        </form>
      `;
    } else {
      bodyHtml = `
        <p class="form-hint" style="margin-top:0;">${t("forgotStep1Hint")}</p>
        <form id="forgotForm" novalidate>
          <div class="form-group">
            <label class="form-label" for="forgotSid">${t("fieldStudentId")}</label>
            <div style="display:flex;gap:8px;">
              <input class="input" id="forgotSid" placeholder="e.g. 2024150185" required />
              <button type="button" class="btn btn-secondary" id="sendForgotCodeBtn">${t("btnGetCode")}</button>
            </div>
          </div>
          <div id="forgotCodePreview" class="module-todo-banner hidden" style="margin-bottom:12px;"></div>
          <div class="form-group">
            <label class="form-label" for="forgotCode">${t("fieldVerifyCode")}</label>
            <input class="input" id="forgotCode" placeholder="Enter 6-digit code" maxlength="6" />
          </div>
          <div class="form-group">
            <label class="form-label" for="forgotNewPwd">${t("fieldNewPassword")}</label>
            <div class="input-password-wrap">
              <input class="input" type="password" id="forgotNewPwd" placeholder="Min 6 characters" />
              <button type="button" class="password-toggle" data-toggle-pwd="forgotNewPwd">👁️</button>
            </div>
          </div>
          <div id="forgotErrBox" class="form-error hidden" style="margin-bottom:10px;"></div>
          <button type="submit" class="btn btn-primary" style="width:100%;padding:11px;">${t("btnResetPwd")}</button>
        </form>
      `;
    }

    openModal(`
      <div class="modal-header">
        <div class="segmented-tabs">
          <button type="button" class="seg-tab ${tab === "login" ? "active" : ""}" data-auth-tab="login">${t("authLoginTab")}</button>
          <button type="button" class="seg-tab ${tab === "register" ? "active" : ""}" data-auth-tab="register">${t("authRegisterTab")}</button>
          <button type="button" class="seg-tab ${tab === "forgot" ? "active" : ""}" data-auth-tab="forgot">${t("authForgotTab")}</button>
        </div>
        <button type="button" class="btn-icon" data-close-modal>&times;</button>
      </div>
      <div class="modal-body">${bodyHtml}</div>
    `, tab === "register" ? "modal-lg" : "");

    bindAuthModalEvents();
  }

  function bindAuthModalEvents() {
    let customAvatarSrc = null;

    const loginForm = document.getElementById("loginForm");
    if (loginForm) {
      loginForm.addEventListener("submit", (e) => {
        e.preventDefault();
        const sid = document.getElementById("loginSid").value;
        const pwd = document.getElementById("loginPwd").value;
        const remember = document.getElementById("loginRemember").checked;
        const res = window.SZUStore.loginUser(sid, pwd, remember);
        const errBox = document.getElementById("loginErrorBox");
        if (!res.ok) {
          errBox.textContent = res.error;
          errBox.classList.remove("hidden");
          return;
        }
        closeModal();
        showToast(t("toastLoginOk", { name: res.user.nickname }), "success");
        renderAll();
      });
    }

    const regPwd = document.getElementById("regPwd");
    if (regPwd) {
      regPwd.addEventListener("input", () => {
        const val = regPwd.value;
        const fill = document.getElementById("regStrengthFill");
        let score = 0;
        if (val.length >= 6) score += 35;
        if (/[A-Z]/.test(val) && /[a-z]/.test(val)) score += 30;
        if (/\d/.test(val)) score += 20;
        if (/[^A-Za-z0-9]/.test(val)) score += 15;
        fill.style.width = `${Math.min(100, score)}%`;
        fill.style.backgroundColor = score < 45 ? "#ef4444" : score < 75 ? "#f59e0b" : "#10b981";
      });
    }

    const regAvatarUpload = document.getElementById("regAvatarUpload");
    if (regAvatarUpload) {
      regAvatarUpload.addEventListener("change", async (e) => {
        const file = e.target.files[0];
        if (!file) return;
        customAvatarSrc = await compressImageFile(file, 240);
        document.querySelectorAll("#regAvatarPicker .avatar-option").forEach((b) => b.classList.remove("selected"));
        document.getElementById("regAvatarUploadHint").textContent = `✓ ${file.name}`;
      });
    }

    const registerForm = document.getElementById("registerForm");
    if (registerForm) {
      registerForm.addEventListener("submit", (e) => {
        e.preventDefault();
        ["regSidErr", "regNickErr", "regPwdErr", "regPwd2Err"].forEach((id) => {
          document.getElementById(id).classList.add("hidden");
        });
        const sid = document.getElementById("regSid").value.trim();
        const nick = document.getElementById("regNick").value.trim();
        const pwd = document.getElementById("regPwd").value;
        const pwd2 = document.getElementById("regPwd2").value;
        const major = document.getElementById("regMajor").value.trim();
        const bio = document.getElementById("regBio").value.trim();

        let hasErr = false;
        if (!/^\d{10}$/.test(sid)) {
          const el = document.getElementById("regSidErr");
          el.textContent = t("errStudentIdFormat");
          el.classList.remove("hidden");
          hasErr = true;
        }
        if (nick.length < 2 || nick.length > 20) {
          const el = document.getElementById("regNickErr");
          el.textContent = t("errNicknameReq");
          el.classList.remove("hidden");
          hasErr = true;
        }
        if (pwd.length < 6) {
          const el = document.getElementById("regPwdErr");
          el.textContent = t("errPwdShort");
          el.classList.remove("hidden");
          hasErr = true;
        }
        if (pwd !== pwd2) {
          const el = document.getElementById("regPwd2Err");
          el.textContent = t("errPwdMismatch");
          el.classList.remove("hidden");
          hasErr = true;
        }
        if (hasErr) return;

        const selAvatarBtn = document.querySelector("#regAvatarPicker .avatar-option.selected");
        const presetIdx = selAvatarBtn ? Number(selAvatarBtn.dataset.avatarIdx) : 0;
        const preset = window.SZUSeed.AVATAR_PRESETS[presetIdx] || window.SZUSeed.AVATAR_PRESETS[0];
        const avatar = customAvatarSrc
          ? { type: "image", src: customAvatarSrc }
          : { type: "preset", bg: preset.bg, emoji: preset.emoji };

        const interests = Array.from(document.querySelectorAll("#regInterestGrid .interest-chip.selected")).map(
          (el) => el.dataset.interest
        );

        const res = window.SZUStore.registerUser({
          studentId: sid,
          password: pwd,
          nickname: nick,
          major,
          bio,
          avatar,
          interests
        });
        if (!res.ok) {
          const el = document.getElementById("regSidErr");
          el.textContent = res.error;
          el.classList.remove("hidden");
          return;
        }
        closeModal();
        showToast(t("toastRegisterOk", { name: res.user.nickname }), "success");
        renderAll();
      });
    }

    const sendForgotBtn = document.getElementById("sendForgotCodeBtn");
    if (sendForgotBtn) {
      sendForgotBtn.addEventListener("click", () => {
        const sid = document.getElementById("forgotSid").value.trim();
        const err = document.getElementById("forgotErrBox");
        const user = window.SZUStore.getUserByStudentId(sid);
        if (!user) {
          err.textContent = "Student ID not found.";
          err.classList.remove("hidden");
          return;
        }
        err.classList.add("hidden");
        const code = String(Math.floor(100000 + Math.random() * 900000));
        ui.pendingForgotCode = code;
        ui.pendingForgotSid = user.studentId;
        const preview = document.getElementById("forgotCodePreview");
        preview.innerHTML = `<strong>Simulated Campus Email:</strong> Verification code for <code>${escapeHtml(
          user.studentId
        )}</code> is <strong>${code}</strong>`;
        preview.classList.remove("hidden");
      });
    }

    const forgotForm = document.getElementById("forgotForm");
    if (forgotForm) {
      forgotForm.addEventListener("submit", (e) => {
        e.preventDefault();
        const sid = document.getElementById("forgotSid").value.trim();
        const code = document.getElementById("forgotCode").value.trim();
        const newPwd = document.getElementById("forgotNewPwd").value;
        const err = document.getElementById("forgotErrBox");
        if (!ui.pendingForgotCode || sid !== ui.pendingForgotSid || code !== ui.pendingForgotCode) {
          err.textContent = "Invalid verification code. Click Send Verification Code first.";
          err.classList.remove("hidden");
          return;
        }
        const res = window.SZUStore.resetPassword(sid, newPwd);
        if (!res.ok) {
          err.textContent = res.error;
          err.classList.remove("hidden");
          return;
        }
        showToast("Password reset! Please log in with your new password.", "success");
        renderAuthModal("login");
      });
    }
  }

  // ---------- Publish / Edit Post Modal ----------
  function openPublishModal(editPostId = null) {
    const me = window.SZUStore.getCurrentUser();
    if (!me) {
      showToast(t("guestActionWarn"), "info");
      openAuthModal("login");
      return;
    }

    const editing = editPostId ? window.SZUStore.getPostById(editPostId) : null;
    ui.draftImages = editing ? editing.images.slice() : [];
    ui.draftTags = editing ? editing.tags.slice() : ["#CampusWalk"];

    openModal(
      `
      <div class="modal-header">
        <h3>${editing ? `✏️ ${t("editModalTitle")}` : `✍️ ${t("publishModalTitle")}`}</h3>
        <button type="button" class="btn-icon" data-close-modal>&times;</button>
      </div>
      <form id="publishForm">
        <div class="modal-body">
          <div class="form-group">
            <label class="form-label" for="postTitleInput">${t("fieldPostTitle")} *</label>
            <input class="input" id="postTitleInput" value="${escapeHtml(editing ? editing.title : "")}" placeholder="Give your campus moment a crisp headline..." required maxlength="90" />
          </div>

          <div class="form-group">
            <label class="form-label" for="postBodyInput">${t("fieldPostBody")} *</label>
            <textarea class="textarea" id="postBodyInput" placeholder="Write your story, review, or study check-in..." required>${escapeHtml(
              editing ? editing.content : ""
            )}</textarea>
          </div>

          <div class="form-group">
            <label class="form-label">${t("fieldPostImages")}</label>
            <label class="upload-box" for="postImageFileInput" style="display:block;">
              <div>📷 ${t("uploadClickHint")}</div>
              <input type="file" id="postImageFileInput" accept="image/*" multiple class="hidden" />
            </label>
            <div style="display:flex;gap:8px;margin-top:8px;">
              <input class="input" id="postImageUrlInput" placeholder="Or paste an image URL (https://... or assets/posts/litchi-lake.svg)" />
              <button type="button" class="btn btn-secondary" id="addImageUrlBtn">${t("btnAddImgUrl")}</button>
            </div>
            <div class="preview-strip" id="draftPreviewStrip"></div>
          </div>

          <div class="form-group">
            <label class="form-label">${t("fieldPostTags")}</label>
            <div class="interest-grid" id="postTagGrid">
              ${window.SZUSeed.INTEREST_OPTIONS.map(
                (tg) =>
                  `<button type="button" class="interest-chip ${ui.draftTags.includes(tg) ? "selected" : ""}" data-draft-tag="${tg}">${tg}</button>`
              ).join("")}
            </div>
            <div style="display:flex;gap:8px;margin-top:8px;">
              <input class="input" id="customTagInput" placeholder="Add custom topic e.g. #FinalsWeek" />
              <button type="button" class="btn btn-secondary btn-sm" id="addCustomTagBtn">+ Tag</button>
            </div>
          </div>

          <div class="form-group">
            <label class="form-label" for="postVisSelect">${t("fieldPostVisibility")}</label>
            <select class="select" id="postVisSelect">
              <option value="public" ${!editing || editing.visibility === "public" ? "selected" : ""}>🌍 ${t("visPublic")}</option>
              <option value="followers" ${editing && editing.visibility === "followers" ? "selected" : ""}>👥 ${t("visFollowers")}</option>
              <option value="private" ${editing && editing.visibility === "private" ? "selected" : ""}>🔒 ${t("visPrivate")}</option>
            </select>
          </div>
        </div>
        <div class="modal-footer">
          <button type="button" class="btn btn-secondary" data-close-modal>${t("btnCancel")}</button>
          <button type="submit" class="btn btn-primary">${editing ? t("btnSave") : t("btnPublishNow")}</button>
        </div>
      </form>
      `,
      "modal-lg"
    );

    renderDraftPreviews();

    document.getElementById("postImageFileInput").addEventListener("change", async (e) => {
      const files = Array.from(e.target.files || []).slice(0, 6);
      for (const f of files) {
        if (ui.draftImages.length >= 6) break;
        const dataUrl = await compressImageFile(f);
        ui.draftImages.push(dataUrl);
      }
      renderDraftPreviews();
    });

    document.getElementById("addImageUrlBtn").addEventListener("click", () => {
      const input = document.getElementById("postImageUrlInput");
      const url = input.value.trim();
      if (!url) return;
      if (ui.draftImages.length >= 6) {
        showToast("Up to 6 images per moment.", "info");
        return;
      }
      ui.draftImages.push(url);
      input.value = "";
      renderDraftPreviews();
    });

    document.getElementById("addCustomTagBtn").addEventListener("click", () => {
      const input = document.getElementById("customTagInput");
      let val = input.value.trim();
      if (!val) return;
      if (!val.startsWith("#")) val = "#" + val;
      if (!ui.draftTags.includes(val)) {
        ui.draftTags.push(val);
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "interest-chip selected";
        btn.dataset.draftTag = val;
        btn.textContent = val;
        document.getElementById("postTagGrid").appendChild(btn);
      }
      input.value = "";
    });

    document.getElementById("publishForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const title = document.getElementById("postTitleInput").value.trim();
      const content = document.getElementById("postBodyInput").value.trim();
      const visibility = document.getElementById("postVisSelect").value;
      if (!title || !content) {
        showToast("Please fill in both headline and content.", "error");
        return;
      }
      if (editing) {
        window.SZUStore.updatePost(editing.id, {
          title,
          content,
          images: ui.draftImages,
          tags: ui.draftTags,
          visibility
        });
        showToast(t("toastPostUpdated"), "success");
      } else {
        window.SZUStore.createPost({
          title,
          content,
          images: ui.draftImages,
          tags: ui.draftTags,
          visibility
        });
        showToast(t("toastPostCreated"), "success");
        ui.view = "home";
        ui.feedTab = "all";
      }
      closeModal();
      renderAll();
    });
  }

  function renderDraftPreviews() {
    const strip = document.getElementById("draftPreviewStrip");
    if (!strip) return;
    strip.innerHTML = ui.draftImages
      .map(
        (src, i) => `
      <div class="preview-thumb">
        <img src="${escapeHtml(src)}" alt="Preview ${i + 1}" />
        <button type="button" class="preview-remove" data-remove-draft-img="${i}">&times;</button>
      </div>
    `
      )
      .join("");
  }

  // ---------- Post Detail Modal (Full Text, Exact Time, Emoji & Image Comments) ----------
  function openPostDetailModal(postId) {
    const post = window.SZUStore.getPostById(postId);
    if (!post) return;
    const author = window.SZUStore.getUserById(post.authorId);
    const me = window.SZUStore.getCurrentUser();
    const isLiked = me ? post.likes.includes(me.id) : false;
    const following = author && me && me.id !== author.id ? window.SZUStore.isFollowing(author.id) : false;

    const galleryCols = post.images.length === 1 ? "cols-1" : post.images.length === 2 ? "cols-2" : "cols-3";

    openModal(
      `
      <div class="modal-header">
        <h3>${t("detailTitle")}</h3>
        <button type="button" class="btn-icon" data-close-modal>&times;</button>
      </div>
      <div class="modal-body">
        <div class="post-header">
          <button type="button" class="post-author-btn" data-open-profile="${author ? author.id : ""}">
            ${renderAvatar(author, "avatar-md")}
            <div>
              <div class="post-author-name">${escapeHtml(author ? author.nickname : "Unknown")}</div>
              <div class="post-meta">
                <span>${escapeHtml(author ? author.major : "")}</span>
                <span>·</span>
                <time>${formatExactTime(post.createdAt)}</time>
              </div>
            </div>
          </button>
          ${
            author && (!me || me.id !== author.id)
              ? `<button type="button" class="btn ${following ? "btn-secondary" : "btn-primary"} btn-sm" data-detail-follow="${author.id}|${post.id}">
                  ${following ? t("btnFollowing") : `+ ${t("btnFollow")}`}
                </button>`
              : ""
          }
        </div>

        <h2 style="margin:6px 0 10px;font-size:1.25rem;">${escapeHtml(post.title)}</h2>
        <p style="white-space:pre-line;color:var(--text-secondary);margin:0 0 14px;">${escapeHtml(post.content)}</p>

        ${
          post.images.length > 0
            ? `<div class="post-gallery ${galleryCols}">
                ${post.images
                  .map(
                    (src) => `
                  <div class="post-img-wrap" data-lightbox="${escapeHtml(src)}">
                    <img src="${escapeHtml(src)}" alt="${escapeHtml(post.title)}" />
                  </div>
                `
                  )
                  .join("")}
              </div>`
            : ""
        }

        <div class="post-tags">
          ${post.tags.map((tg) => `<span class="tag-link">${escapeHtml(tg)}</span>`).join("")}
        </div>

        <div class="post-footer" style="margin-bottom:16px;">
          <div class="post-actions">
            <button type="button" class="action-btn ${isLiked ? "liked" : ""}" data-detail-like="${post.id}">
              ❤️ <span>${post.likes.length} ${t("likesLabel")}</span>
            </button>
            <span class="action-btn">💬 ${post.comments.length} ${t("commentsLabel")}</span>
          </div>
          <span class="form-hint" style="margin:0;">${formatExactTime(post.createdAt)}</span>
        </div>

        ${
          me
            ? `<form id="commentForm" data-post-id="${post.id}">
                <div class="emoji-bar">
                  ${window.SZUSeed.QUICK_EMOJIS.map(
                    (em) => `<button type="button" class="emoji-btn" data-insert-emoji="${em}">${em}</button>`
                  ).join("")}
                </div>
                <textarea class="textarea" id="commentTextInput" style="min-height:70px;margin-bottom:8px;" placeholder="${t(
                  "addCommentPlaceholder"
                )}"></textarea>
                <div style="display:flex;gap:8px;align-items:center;">
                  <input class="input" id="commentImgInput" placeholder="${t("commentImgPlaceholder")}" />
                  <button type="submit" class="btn btn-primary">${t("btnSendComment")}</button>
                </div>
              </form>`
            : `<div class="module-todo-banner" style="display:flex;align-items:center;justify-content:space-between;gap:12px;">
                <span>🔒 ${t("guestCommentLock")}</span>
                <button type="button" class="btn btn-primary btn-sm" data-open-auth="login">${t("btnLogin")}</button>
              </div>`
        }

        <div class="comment-list">
          ${
            post.comments.length === 0
              ? `<p class="form-hint" style="text-align:center;padding:16px 0;">${t("noCommentsYet")}</p>`
              : post.comments
                  .slice()
                  .reverse()
                  .map((c) => {
                    const cAuthor = window.SZUStore.getUserById(c.authorId);
                    const canDel = me && (c.authorId === me.id || post.authorId === me.id || me.role === "admin");
                    return `
                      <div class="comment-item">
                        <button type="button" class="post-author-btn" data-open-profile="${cAuthor ? cAuthor.id : ""}">
                          ${renderAvatar(cAuthor, "avatar-sm")}
                        </button>
                        <div class="comment-body-wrap">
                          <div class="comment-head">
                            <div>
                              <strong style="cursor:pointer;" data-open-profile="${cAuthor ? cAuthor.id : ""}">${escapeHtml(
                      cAuthor ? cAuthor.nickname : "Student"
                    )}</strong>
                              <span class="form-hint" style="margin-left:8px;">${formatExactTime(c.createdAt)}</span>
                            </div>
                            ${
                              canDel
                                ? `<button type="button" class="btn btn-ghost btn-sm" data-del-comment="${post.id}|${c.id}">&times;</button>`
                                : ""
                            }
                          </div>
                          <p class="comment-text">${escapeHtml(c.text)}</p>
                          ${
                            c.imageUrl
                              ? `<img class="comment-attach-img" src="${escapeHtml(c.imageUrl)}" data-lightbox="${escapeHtml(
                                  c.imageUrl
                                )}" alt="Comment attachment" />`
                              : ""
                          }
                        </div>
                      </div>
                    `;
                  })
                  .join("")
          }
        </div>
      </div>
      `,
      "modal-lg"
    );

    const commentForm = document.getElementById("commentForm");
    if (commentForm) {
      commentForm.addEventListener("submit", (e) => {
        e.preventDefault();
        const text = document.getElementById("commentTextInput").value;
        const imageUrl = document.getElementById("commentImgInput").value;
        const res = window.SZUStore.addComment(post.id, { text, imageUrl });
        if (!res.ok) {
          showToast("Please write a comment or add an image URL.", "error");
          return;
        }
        showToast(t("toastCommentAdded"), "success");
        renderAll();
        openPostDetailModal(post.id);
      });
    }
  }

  // ---------- Edit Profile Modal ----------
  function openEditProfileModal() {
    const me = window.SZUStore.getCurrentUser();
    if (!me) return;
    let customAvatarSrc = me.avatar && me.avatar.type === "image" ? me.avatar.src : null;
    const presets = window.SZUSeed.AVATAR_PRESETS;

    openModal(`
      <div class="modal-header">
        <h3>✏️ ${t("btnEditProfile")}</h3>
        <button type="button" class="btn-icon" data-close-modal>&times;</button>
      </div>
      <form id="editProfileForm">
        <div class="modal-body">
          <div class="form-group">
            <label class="form-label">${t("fieldAvatar")}</label>
            <div class="avatar-picker" id="editAvatarPicker">
              ${presets
                .map(
                  (p, i) => `
                <button type="button" class="avatar-option ${
                  me.avatar && me.avatar.emoji === p.emoji ? "selected" : ""
                }" data-avatar-idx="${i}">
                  <span class="avatar avatar-sm" style="background:${p.bg};width:36px;height:36px;">${p.emoji}</span>
                </button>
              `
                )
                .join("")}
              <label class="btn btn-secondary btn-sm" style="cursor:pointer;">
                📷 Upload
                <input type="file" id="editAvatarUpload" accept="image/*" class="hidden" />
              </label>
            </div>
          </div>
          <div class="form-group">
            <label class="form-label" for="editNickInput">${t("fieldNickname")}</label>
            <input class="input" id="editNickInput" value="${escapeHtml(me.nickname)}" required maxlength="20" />
          </div>
          <div class="form-group">
            <label class="form-label" for="editMajorInput">${t("fieldMajor")}</label>
            <input class="input" id="editMajorInput" value="${escapeHtml(me.major || "")}" maxlength="50" />
          </div>
          <div class="form-group">
            <label class="form-label" for="editBioInput">${t("fieldBio")}</label>
            <textarea class="textarea" id="editBioInput" style="min-height:78px;">${escapeHtml(me.bio || "")}</textarea>
          </div>
          <div class="form-group">
            <label class="form-label">${t("fieldInterests")}</label>
            <div class="interest-grid" id="editInterestGrid">
              ${window.SZUSeed.INTEREST_OPTIONS.map(
                (tag) =>
                  `<button type="button" class="interest-chip ${
                    (me.interests || []).includes(tag) ? "selected" : ""
                  }" data-interest="${tag}">${tag}</button>`
              ).join("")}
            </div>
          </div>
        </div>
        <div class="modal-footer">
          <button type="button" class="btn btn-secondary" data-close-modal>${t("btnCancel")}</button>
          <button type="submit" class="btn btn-primary">${t("btnSave")}</button>
        </div>
      </form>
    `);

    document.getElementById("editAvatarUpload").addEventListener("change", async (e) => {
      const f = e.target.files[0];
      if (!f) return;
      customAvatarSrc = await compressImageFile(f, 240);
      document.querySelectorAll("#editAvatarPicker .avatar-option").forEach((b) => b.classList.remove("selected"));
      showToast("Custom avatar loaded!", "info");
    });

    document.getElementById("editProfileForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const selBtn = document.querySelector("#editAvatarPicker .avatar-option.selected");
      let avatar = me.avatar;
      if (customAvatarSrc && !selBtn) {
        avatar = { type: "image", src: customAvatarSrc };
      } else if (selBtn) {
        const p = presets[Number(selBtn.dataset.avatarIdx)];
        avatar = { type: "preset", bg: p.bg, emoji: p.emoji };
      }
      const interests = Array.from(document.querySelectorAll("#editInterestGrid .interest-chip.selected")).map(
        (el) => el.dataset.interest
      );
      window.SZUStore.updateProfile(me.id, {
        nickname: document.getElementById("editNickInput").value,
        major: document.getElementById("editMajorInput").value,
        bio: document.getElementById("editBioInput").value,
        avatar,
        interests
      });
      closeModal();
      showToast(t("toastProfileSaved"), "success");
      renderAll();
    });
  }

  // ---------- Followers / Following List Modal ----------
  function openSocialListModal(type, userId) {
    const list =
      type === "followers" ? window.SZUStore.getFollowers(userId) : window.SZUStore.getFollowing(userId);
    const me = window.SZUStore.getCurrentUser();
    openModal(`
      <div class="modal-header">
        <h3>${type === "followers" ? t("followersLabel") : t("followingLabel")} (${list.length})</h3>
        <button type="button" class="btn-icon" data-close-modal>&times;</button>
      </div>
      <div class="modal-body">
        ${
          list.length === 0
            ? `<p class="form-hint" style="text-align:center;">No users in this list yet.</p>`
            : `<div class="rec-user-list">
                ${list
                  .map((u) => {
                    const isMe = me && me.id === u.id;
                    const fol = me ? window.SZUStore.isFollowing(u.id) : false;
                    return `
                      <div class="rec-user-row">
                        <button type="button" class="post-author-btn" data-open-profile="${u.id}">
                          ${renderAvatar(u, "avatar-sm")}
                        </button>
                        <div class="rec-user-info">
                          <div class="rec-user-name" data-open-profile="${u.id}">${escapeHtml(u.nickname)}</div>
                          <div class="rec-user-reason">${escapeHtml(u.major || u.studentId)}</div>
                        </div>
                        ${
                          !isMe
                            ? `<button type="button" class="btn ${fol ? "btn-secondary" : "btn-primary"} btn-sm" data-toggle-follow="${u.id}">
                                ${fol ? t("btnFollowing") : `+ ${t("btnFollow")}`}
                              </button>`
                            : ""
                        }
                      </div>
                    `;
                  })
                  .join("")}
              </div>`
        }
      </div>
    `);
  }

  // ---------- Admin Ban Reason Modal ----------
  function openBanModal(targetUserId) {
    const target = window.SZUStore.getUserById(targetUserId);
    if (!target) return;
    if (target.banned) {
      window.SZUStore.adminToggleBan(target.id);
      showToast(`Unbanned ${target.nickname}.`, "success");
      renderAll();
      return;
    }
    openModal(`
      <div class="modal-header">
        <h3>🚫 ${t("btnBan")}: ${escapeHtml(target.nickname)}</h3>
        <button type="button" class="btn-icon" data-close-modal>&times;</button>
      </div>
      <form id="banUserForm">
        <div class="modal-body">
          <div class="form-group">
            <label class="form-label" for="banReasonInput">Suspension Reason</label>
            <input class="input" id="banReasonInput" value="Spam or inappropriate campus content" required />
          </div>
        </div>
        <div class="modal-footer">
          <button type="button" class="btn btn-secondary" data-close-modal>${t("btnCancel")}</button>
          <button type="submit" class="btn btn-danger">Confirm Ban</button>
        </div>
      </form>
    `);
    document.getElementById("banUserForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const reason = document.getElementById("banReasonInput").value.trim();
      window.SZUStore.adminToggleBan(target.id, reason);
      closeModal();
      showToast(`Account ${target.studentId} has been banned.`, "info");
      renderAll();
    });
  }

  // ---------- Global Delegated Event Handlers ----------
  function bindGlobalEvents() {
    document.getElementById("brandHomeLink").addEventListener("click", (e) => {
      e.preventDefault();
      ui.topic = "ALL";
      ui.query = "";
      document.getElementById("globalSearchInput").value = "";
      navigate("home", { feedTab: "all" });
    });

    document.getElementById("langToggleBtn").addEventListener("click", () => {
      window.SZUI18n.toggleLang();
      renderAll();
    });

    document.getElementById("themeToggleBtn").addEventListener("click", toggleTheme);

    document.getElementById("topNotifBtn").addEventListener("click", () => navigate("messages"));

    const searchInput = document.getElementById("globalSearchInput");
    const clearSearchBtn = document.getElementById("clearSearchBtn");
    searchInput.addEventListener("input", () => {
      ui.query = searchInput.value;
      clearSearchBtn.classList.toggle("hidden", !ui.query);
      if (ui.view !== "home") ui.view = "home";
      renderMainView();
    });
    clearSearchBtn.addEventListener("click", () => {
      ui.query = "";
      searchInput.value = "";
      clearSearchBtn.classList.add("hidden");
      renderMainView();
    });

    // Global click delegation
    document.addEventListener("click", (e) => {
      const target = e.target;

      // Close modal / lightbox
      if (target.id === "modalBackdrop" || target.closest("[data-close-modal]")) {
        closeModal();
        return;
      }
      if (target.id === "lightboxBackdrop") {
        closeLightbox();
        return;
      }

      // Lightbox trigger
      const lb = target.closest("[data-lightbox]");
      if (lb) {
        openLightbox(lb.dataset.lightbox);
        return;
      }

      // Auth modal triggers
      const authBtn = target.closest("[data-open-auth]");
      if (authBtn) {
        openAuthModal(authBtn.dataset.openAuth);
        return;
      }
      const authTab = target.closest("[data-auth-tab]");
      if (authTab) {
        renderAuthModal(authTab.dataset.authTab);
        return;
      }

      // Password eye toggle
      const pwdToggle = target.closest("[data-toggle-pwd]");
      if (pwdToggle) {
        const input = document.getElementById(pwdToggle.dataset.togglePwd);
        if (input) {
          input.type = input.type === "password" ? "text" : "password";
          pwdToggle.textContent = input.type === "password" ? "👁️" : "🙈";
        }
        return;
      }

      // Fill demo login inside modal
      const fillBtn = target.closest("[data-fill-login]");
      if (fillBtn) {
        const [sid, pwd] = fillBtn.dataset.fillLogin.split("|");
        const sidEl = document.getElementById("loginSid");
        const pwdEl = document.getElementById("loginPwd");
        if (sidEl && pwdEl) {
          sidEl.value = sid;
          pwdEl.value = pwd;
        }
        return;
      }

      // Instant demo switcher in left rail
      const quickLogin = target.closest("[data-quick-login]");
      if (quickLogin) {
        const [sid, pwd] = quickLogin.dataset.quickLogin.split("|");
        const res = window.SZUStore.loginUser(sid, pwd, true);
        if (res.ok) {
          showToast(t("toastLoginOk", { name: res.user.nickname }), "success");
          navigate(res.user.role === "admin" ? "admin" : "home");
        } else {
          showToast(res.error, "error");
        }
        return;
      }

      if (target.closest("#switchGuestBtn") || target.closest("#topLogoutBtn")) {
        window.SZUStore.logoutUser();
        showToast(t("toastLogoutOk"), "info");
        navigate("home", { feedTab: "all" });
        return;
      }

      if (target.closest("#resetDemoBtn")) {
        window.SZUStore.resetDemoData();
        showToast(t("toastDemoReset"), "success");
        navigate("home", { feedTab: "all" });
        return;
      }

      // Navigation buttons
      const navBtn = target.closest("[data-nav]");
      if (navBtn) {
        navigate(navBtn.dataset.nav);
        return;
      }

      // Publish triggers
      if (
        target.closest("#topPublishBtn") ||
        target.closest("#leftPublishBtn") ||
        target.closest("#mobilePublishBtn") ||
        target.closest("#quickComposeBar") ||
        target.closest("#profilePublishBtn")
      ) {
        openPublishModal();
        return;
      }

      // Feed sub-tabs & topic chips
      const feedTabBtn = target.closest("[data-feed-tab]");
      if (feedTabBtn) {
        ui.feedTab = feedTabBtn.dataset.feedTab;
        renderMainView();
        renderLeftRail();
        return;
      }

      const topicBtn = target.closest("[data-topic]");
      if (topicBtn) {
        ui.topic = topicBtn.dataset.topic;
        if (ui.view !== "home") {
          ui.view = "home";
          renderLeftRail();
          renderMobileNav();
        }
        renderMainView();
        return;
      }

      // Profile sub-tabs & edit
      const profileTabBtn = target.closest("[data-profile-tab]");
      if (profileTabBtn) {
        ui.profileSubTab = profileTabBtn.dataset.profileTab;
        renderMainView();
        return;
      }
      if (target.closest("#openEditProfileBtn")) {
        openEditProfileModal();
        return;
      }

      // Open profile
      const openProf = target.closest("[data-open-profile]");
      if (openProf && openProf.dataset.openProfile) {
        closeModal();
        navigate("profile", { userId: openProf.dataset.openProfile });
        return;
      }

      // Message user (hooks directly into Teammate A's module!)
      const msgUser = target.closest("[data-message-user]");
      if (msgUser) {
        const me = window.SZUStore.getCurrentUser();
        if (!me) {
          showToast(t("guestActionWarn"), "info");
          openAuthModal("login");
          return;
        }
        navigate("messages", { targetUserId: msgUser.dataset.messageUser });
        return;
      }

      // Open post detail
      const openPost = target.closest("[data-open-post]");
      if (openPost && openPost.dataset.openPost) {
        openPostDetailModal(openPost.dataset.openPost);
        return;
      }

      // Post interactions (guarded against Guest Mode)
      const likeBtn = target.closest("[data-like-post]");
      if (likeBtn) {
        if (!window.SZUStore.getCurrentUser()) {
          showToast(t("guestActionWarn"), "info");
          openAuthModal("login");
          return;
        }
        window.SZUStore.toggleLike(likeBtn.dataset.likePost);
        renderAll();
        return;
      }

      const detailLike = target.closest("[data-detail-like]");
      if (detailLike) {
        if (!window.SZUStore.getCurrentUser()) {
          showToast(t("guestActionWarn"), "info");
          openAuthModal("login");
          return;
        }
        window.SZUStore.toggleLike(detailLike.dataset.detailLike);
        renderAll();
        openPostDetailModal(detailLike.dataset.detailLike);
        return;
      }

      const bmBtn = target.closest("[data-bookmark-post]");
      if (bmBtn) {
        if (!window.SZUStore.getCurrentUser()) {
          showToast(t("guestActionWarn"), "info");
          openAuthModal("login");
          return;
        }
        const res = window.SZUStore.toggleBookmark(bmBtn.dataset.bookmarkPost);
        showToast(res.saved ? "Saved to your bookmarks!" : "Removed from bookmarks.", "info");
        renderAll();
        return;
      }

      const repostBtn = target.closest("[data-repost-post]");
      if (repostBtn) {
        if (!window.SZUStore.getCurrentUser()) {
          showToast(t("guestActionWarn"), "info");
          openAuthModal("login");
          return;
        }
        window.SZUStore.repostPost(repostBtn.dataset.repostPost);
        showToast(t("toastReposted"), "success");
        renderAll();
        return;
      }

      const editPostBtn = target.closest("[data-edit-post]");
      if (editPostBtn) {
        openPublishModal(editPostBtn.dataset.editPost);
        return;
      }

      const delPostBtn = target.closest("[data-delete-post]");
      if (delPostBtn) {
        const pid = delPostBtn.dataset.deletePost;
        openModal(`
          <div class="modal-header">
            <h3>🗑️ ${t("btnDelete")}</h3>
            <button type="button" class="btn-icon" data-close-modal>&times;</button>
          </div>
          <div class="modal-body">Are you sure you want to permanently delete this moment?</div>
          <div class="modal-footer">
            <button type="button" class="btn btn-secondary" data-close-modal>${t("btnCancel")}</button>
            <button type="button" class="btn btn-danger" id="confirmDeletePostBtn">${t("btnDelete")}</button>
          </div>
        `);
        document.getElementById("confirmDeletePostBtn").addEventListener("click", () => {
          window.SZUStore.deletePost(pid);
          closeModal();
          showToast(t("toastPostDeleted"), "info");
          renderAll();
        });
        return;
      }

      // Follow / Unfollow
      const followBtn = target.closest("[data-toggle-follow]");
      if (followBtn) {
        if (!window.SZUStore.getCurrentUser()) {
          showToast(t("guestActionWarn"), "info");
          openAuthModal("login");
          return;
        }
        const uid = followBtn.dataset.toggleFollow;
        const userObj = window.SZUStore.getUserById(uid);
        const res = window.SZUStore.toggleFollow(uid);
        if (res.ok && userObj) {
          showToast(
            res.following
              ? t("toastFollowed", { name: userObj.nickname })
              : t("toastUnfollowed", { name: userObj.nickname }),
            "info"
          );
        }
        renderAll();
        return;
      }

      const detailFollow = target.closest("[data-detail-follow]");
      if (detailFollow) {
        if (!window.SZUStore.getCurrentUser()) {
          showToast(t("guestActionWarn"), "info");
          openAuthModal("login");
          return;
        }
        const [uid, pid] = detailFollow.dataset.detailFollow.split("|");
        window.SZUStore.toggleFollow(uid);
        renderAll();
        openPostDetailModal(pid);
        return;
      }

      // Social list modal
      const showSocial = target.closest("[data-show-social]");
      if (showSocial) {
        const [type, uid] = showSocial.dataset.showSocial.split("|");
        openSocialListModal(type, uid);
        return;
      }

      // Emoji insert in comments
      const emojiBtn = target.closest("[data-insert-emoji]");
      if (emojiBtn) {
        const ta = document.getElementById("commentTextInput");
        if (ta) {
          ta.value += emojiBtn.dataset.insertEmoji;
          ta.focus();
        }
        return;
      }

      // Delete comment
      const delCmt = target.closest("[data-del-comment]");
      if (delCmt) {
        const [pid, cid] = delCmt.dataset.delComment.split("|");
        window.SZUStore.deleteComment(pid, cid);
        renderAll();
        openPostDetailModal(pid);
        return;
      }

      // Picker selections inside modals
      const avOpt = target.closest(".avatar-option");
      if (avOpt) {
        const parent = avOpt.parentElement;
        parent.querySelectorAll(".avatar-option").forEach((b) => b.classList.remove("selected"));
        avOpt.classList.add("selected");
        return;
      }
      const intChip = target.closest("[data-interest]");
      if (intChip) {
        intChip.classList.toggle("selected");
        return;
      }
      const draftTagChip = target.closest("[data-draft-tag]");
      if (draftTagChip) {
        const tg = draftTagChip.dataset.draftTag;
        draftTagChip.classList.toggle("selected");
        if (ui.draftTags.includes(tg)) {
          ui.draftTags = ui.draftTags.filter((x) => x !== tg);
        } else {
          ui.draftTags.push(tg);
        }
        return;
      }
      const rmImg = target.closest("[data-remove-draft-img]");
      if (rmImg) {
        ui.draftImages.splice(Number(rmImg.dataset.removeDraftImg), 1);
        renderDraftPreviews();
        return;
      }

      // Admin actions
      const adminTab = target.closest("[data-admin-tab]");
      if (adminTab) {
        ui.adminSubTab = adminTab.dataset.adminTab;
        renderMainView();
        return;
      }
      const adminBan = target.closest("[data-admin-ban]");
      if (adminBan) {
        openBanModal(adminBan.dataset.adminBan);
        return;
      }
      const adminReset = target.closest("[data-admin-reset]");
      if (adminReset) {
        const uid = adminReset.dataset.adminReset;
        window.SZUStore.adminResetUserProfile(uid);
        showToast("User profile reset to compliant defaults.", "success");
        renderAll();
        return;
      }
      const adminPin = target.closest("[data-admin-pin]");
      if (adminPin) {
        window.SZUStore.adminTogglePinPost(adminPin.dataset.adminPin);
        showToast("Post pin status updated.", "info");
        renderAll();
        return;
      }
    });

    // Change events (sort dropdown & admin filter)
    document.addEventListener("change", (e) => {
      if (e.target.id === "feedSortSelect") {
        ui.sort = e.target.value;
        renderMainView();
      }
    });
    document.addEventListener("input", (e) => {
      if (e.target.id === "adminUserSearchInput") {
        ui.adminSearch = e.target.value;
        renderMainView();
        const inp = document.getElementById("adminUserSearchInput");
        if (inp) {
          inp.focus();
          inp.setSelectionRange(inp.value.length, inp.value.length);
        }
      }
    });

    // Keyboard Escape closes modals/lightbox
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        closeLightbox();
        closeModal();
      }
    });

    // Store extension bus events
    window.SZUStore.subscribe("toast", ({ message, type }) => showToast(message, type));
    window.SZUStore.subscribe("open-auth", () => openAuthModal("login"));
    window.SZUStore.subscribe("open-profile", (uid) => navigate("profile", { userId: uid }));
    window.SZUStore.subscribe("open-post", (pid) => openPostDetailModal(pid));
    window.SZUStore.subscribe("open-messages-with", (uid) => navigate("messages", { targetUserId: uid }));
  }

  // Expose helper utilities so teammate modules can reuse avatars & formatting cleanly
  window.SZUUI = {
    escapeHtml,
    renderAvatar,
    formatRelativeTime,
    formatExactTime,
    navigate,
    renderAll
  };

  // Boot application
  document.addEventListener("DOMContentLoaded", () => {
    initTheme();
    bindGlobalEvents();
    renderAll();
  });
})();
