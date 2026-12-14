/* ==========================================================================
   [TEAMMATE A MODULE] Private Messages & Notification Center
   --------------------------------------------------------------------------
   Owner      : Teammate A (私信聊天与消息通知中心)
   Files Owned: js/modules/messages.js, css/messages.css
   Public API : window.SZUPulseAPI  (see TEAM_GUIDE.md for full docs)
                window.SZUUI        (escapeHtml, renderAvatar, formatRelativeTime)

   Starter scaffold is pre-wired into the navigation bar, top bell badge,
   and the "Message" button on every user's profile page.
   Complete TODO 1 ~ TODO 5 below to finish your independent module!
   ========================================================================== */

(function () {
  const recallKey = "szu_pulse_message_recalls_v1";
  const notificationFilters = [
    ["all", "All", "全部"], ["comment", "Comments", "评论"],
    ["like", "Likes", "点赞"], ["follow", "New followers", "新增关注"]
  ];
  const notificationIcons = { like: "♥", comment: "·", follow: "+" };
  const activityText = {
    like: ["liked your post", "赞了你的动态"],
    comment: ["commented on your post", "评论了你的动态"],
    follow: ["started following you", "开始关注你"]
  };
  let state = {};
  let activeView = "dm";

  function label(english, chinese) {
    return window.SZUI18n.getLang() === "zh" ? chinese : english;
  }

  function readRecalls() {
    try {
      const values = JSON.parse(localStorage.getItem(recallKey) || "[]");
      return new Set(Array.isArray(values) ? values : []);
    } catch {
      return new Set();
    }
  }

  function messageKey(message) {
    return JSON.stringify([message.id, message.senderId, message.createdAt]);
  }

  function peerId(thread, myId) {
    return thread.participants.find((id) => id !== myId);
  }

  function sharedPostId(message) {
    // This in-chat reference is stored as regular message text.
    return /^#post\/([a-zA-Z0-9_-]+)$/.exec(message.text)?.[1];
  }

  function messagePreview(message, recalls, posts) {
    if (!message) return label("Start chatting", "开始聊天");
    if (recalls.has(messageKey(message))) return label("Message recalled", "消息已撤回");
    const postId = sharedPostId(message);
    if (!postId) return message.text;
    const post = posts.get(postId);
    return post ? label("Post", "动态") + " · " + post.title
      : label("Shared post is unavailable.", "分享的动态已不可用。");
  }

  function renderPage(container, context = {}) {
    const api = window.SZUPulseAPI;
    const ui = window.SZUUI;
    const me = api.getCurrentUser();

    if (state.userId !== me?.id) {
      state = {
        userId: me?.id, filter: "all",
        peerId: null, showChat: false, search: "", unreadOnly: false, drafts: new Map()
      };
    }

    if (!me) {
      container.innerHTML = `
        <section class="card empty-state" data-msg-view="${activeView}">
          <div class="empty-state-icon" aria-hidden="true">${activeView === "dm" ? "💬" : "🔔"}</div>
          <h3>${viewTitle()}</h3>
          <p>${activeView === "dm" ? label("Sign in to chat with classmates.", "登录后可以与同学聊天。")
            : label("Sign in to see your notifications.", "登录后可以查看通知。")}</p>
          <button type="button" class="btn btn-primary" id="msgLoginBtn">${label("Log in", "登录")}</button>
        </section>`;
      container.querySelector("#msgLoginBtn").addEventListener("click", () => api.openAuth());
      syncNavigation();
      return;
    }

    const notifications = api.getNotifications(me.id);
    const unread = notifications.filter((item) => !item.read).length;
    const store = window.SZUStore;
    const posts = new Map(store.getVisiblePosts().map((post) => [post.id, post]));
    const threads = api.getThreads(me.id).sort((first, second) =>
      (second.messages.at(-1)?.createdAt || 0) - (first.messages.at(-1)?.createdAt || 0)
    );
    const classmates = api.getAllUsers().filter((user) => user.id !== me.id && user.role !== "admin");
    if (context.targetUserId && classmates.some((user) => user.id === context.targetUserId)) {
      activeView = "dm";
      state.peerId = context.targetUserId;
      state.showChat = true;
      state.search = "";
    }
    const availablePeers = new Map(classmates.map((user) => [user.id, user]));
    const defaultPeerId = threads.map((thread) => peerId(thread, me.id)).find((id) => availablePeers.has(id));
    const peer = availablePeers.get(state.peerId) || availablePeers.get(defaultPeerId);
    state.peerId = peer?.id;
    const activeThread = threads.find((thread) => peerId(thread, me.id) === state.peerId);
    const recalls = readRecalls();

    container.innerHTML = `
      <section class="msg-shell" data-msg-view="${activeView}">
        <header class="msg-workspace-bar">
          <h1>${viewTitle()}</h1>
        </header>
        ${activeView === "notifications"
          ? renderNotifications(notifications, unread, { api, ui, store, posts, me })
          : renderChat(threads, activeThread, peer, { classmates, availablePeers, me, recalls, api, ui, posts })}
      </section>`;

    const shell = container.querySelector(".msg-shell");
    syncNavigation();
    if (activeView === "notifications") {
      bindNotifications(container, shell, notifications, { api, ui, store, posts, me });
    } else {
      bindChat(container, shell, { api, me, activeThread, posts });
    }
  }

  function renderNotifications(notifications, unread, { api, ui, store, posts, me }) {
    const visible = notifications.filter((item) =>
      (state.filter === "all" || item.type === state.filter) && (!state.unreadOnly || !item.read)
    );
    return `
      <section class="msg-activity" aria-label="${label("Notifications", "通知")}">
        <div class="msg-activity-inner">
          <header class="msg-notif-toolbar">
            <div class="msg-filters" role="group" aria-label="${label("Filter notifications", "筛选通知")}">
              ${notificationFilters.map(([key, en, zh]) => `
                <button type="button" class="chip" data-notif-filter="${key}"
                  aria-pressed="${state.filter === key}">${label(en, zh)}</button>`).join("")}
            </div>
            <div class="msg-notif-tools">
              <button type="button" class="btn btn-secondary btn-sm" id="msgUnreadOnly"
                aria-pressed="${state.unreadOnly}">${label("Unread only", "仅看未读")}</button>
              <button type="button" class="btn btn-secondary btn-sm" id="markAllReadBtn" ${unread ? "" : "disabled"}>
                ${label("Mark all read", "全部已读")}
              </button>
            </div>
          </header>
          <div class="msg-notif-list">
            ${visible.length ? visible.map((item) => {
              const actor = api.getUserById(item.fromUserId);
              const post = posts.get(item.postId);
              const action = activityText[item.type];
              const caption = action && actor ? label(...action) : item.text;
              const canFollow = item.type === "follow" && actor && !actor.banned && actor.id !== me.id;
              const following = canFollow && store.isFollowing(actor.id);
              const id = ui.escapeHtml(item.id);
              return `
                <article class="msg-notif-row">
                  <div class="msg-notif-avatar">
                    ${ui.renderAvatar(actor, "avatar-md")}
                    <span class="msg-activity-icon" aria-hidden="true">${notificationIcons[item.type] || "·"}</span>
                  </div>
                  <div class="msg-notif-copy">
                    <button type="button" class="msg-notif-name" data-notif-id="${id}" data-notif-actor>
                      ${ui.escapeHtml(actor?.nickname || label("Unavailable user", "用户不可用"))}
                    </button>
                    <div class="msg-notif-meta">
                      <span>${ui.escapeHtml(caption)}</span>
                      <span>· ${ui.formatRelativeTime(item.createdAt)}</span>
                      ${item.read ? "" : `<span class="msg-unread-dot" role="img" aria-label="${label("Unread", "未读")}"></span>`}
                    </div>
                    ${post ? `<button type="button" class="msg-notif-post" data-notif-id="${id}">${ui.escapeHtml(post.title)}</button>` : ""}
                  </div>
                  ${post?.images?.[0] ? `
                    <button type="button" class="msg-notif-thumb" data-notif-id="${id}" aria-label="${label("View post", "查看动态")}">
                      <img src="${ui.escapeHtml(post.images[0])}" alt="" loading="lazy">
                    </button>` : ""}
                  ${canFollow ? `
                    <button type="button" class="btn btn-secondary btn-sm msg-follow" data-msg-follow="${id}"
                      aria-pressed="${following}">${following ? label("Mutual follow", "互相关注") : label("Follow back", "回关")}</button>` : ""}
                </article>`;
            }).join("") : `<p class="msg-empty">${state.unreadOnly
              ? label("No unread notifications in this view.", "这个分类没有未读通知。")
              : label("No notifications in this view.", "这个分类还没有通知。")}</p>`}
          </div>
        </div>
      </section>`;
  }

  function bindNotifications(container, shell, notifications, { api, ui, store, posts, me }) {
    const currentFilter = () => container.querySelector('[data-notif-filter][aria-pressed="true"]');
    const items = new Map(notifications.map((item) => [item.id, item]));
    shell.querySelectorAll("[data-notif-filter]").forEach((button) => {
      button.addEventListener("click", () => {
        state.filter = button.dataset.notifFilter;
        renderPage(container);
        currentFilter().focus({ preventScroll: true });
      });
    });

    shell.querySelector("#msgUnreadOnly").addEventListener("click", () => {
      state.unreadOnly = !state.unreadOnly;
      renderPage(container);
      container.querySelector("#msgUnreadOnly").focus({ preventScroll: true });
    });

    shell.querySelector("#markAllReadBtn").addEventListener("click", () => {
      api.markAllNotificationsRead(me.id);
      ui.renderAll();
      currentFilter().focus({ preventScroll: true });
    });

    shell.querySelectorAll("[data-notif-id]").forEach((button) => {
      button.addEventListener("click", () => {
        const item = items.get(button.dataset.notifId);
        if (!item) return;
        if (!item.read) {
          api.markNotificationRead(item.id);
          ui.renderAll();
          currentFilter().focus({ preventScroll: true });
        }
        const actor = api.getUserById(item.fromUserId);
        if (button.hasAttribute("data-notif-actor")) {
          if (actor && !actor.banned) api.openProfile(actor.id);
        } else if (posts.has(item.postId)) {
          api.openPost(item.postId);
        }
      });
    });

    shell.querySelectorAll("[data-msg-follow]").forEach((button) => {
      button.addEventListener("click", () => {
        const item = items.get(button.dataset.msgFollow);
        const actor = api.getUserById(item?.fromUserId);
        if (!actor || actor.banned || !store.toggleFollow(actor.id).ok) {
          api.toast(label("Could not update follow status.", "关注状态更新失败。"), "error");
          return;
        }
        if (!item.read) api.markNotificationRead(item.id);
        ui.renderAll();
        const updated = [...container.querySelectorAll("[data-msg-follow]")]
          .find((control) => control.dataset.msgFollow === item.id);
        (updated || currentFilter()).focus({ preventScroll: true });
      });
    });
  }

  function renderChat(threads, activeThread, peer, { classmates, availablePeers, me, recalls, api, ui, posts }) {
    const messages = activeThread?.messages || [];
    const emojis = window.SZUSeed.QUICK_EMOJIS;
    return `
      <div class="msg-split ${state.showChat && peer ? "msg-show-chat" : ""}">
        <aside class="msg-thread-list" aria-label="${label("Conversations", "会话")}">
          <div class="msg-thread-tools">
            <div class="msg-header-bar">
              <strong>${label("Conversations", "会话")}</strong>
              <button type="button" class="btn btn-secondary btn-sm" id="msgNewChat" aria-haspopup="dialog">＋ ${label("New chat", "新聊天")}</button>
            </div>
            <input type="search" class="input" id="msgThreadSearch" aria-label="${label("Search conversations", "搜索会话")}"
              placeholder="${label("Search by nickname", "按昵称搜索")}" value="${ui.escapeHtml(state.search)}">
          </div>
          <div class="msg-threads">
            ${threads.map((thread) => {
              const id = peerId(thread, me.id);
              const classmate = availablePeers.get(id);
              const user = classmate || api.getUserById(id);
              const last = thread.messages.at(-1);
              const preview = (last?.senderId === me.id ? label("You: ", "你：") : "") + messagePreview(last, recalls, posts);
              return `
                <button type="button" class="msg-thread-item ${id === state.peerId ? "active" : ""}"
                  data-select-peer="${ui.escapeHtml(id)}" ${classmate ? "" : "disabled"}
                  aria-pressed="${id === state.peerId}">
                  ${ui.renderAvatar(user, "avatar-md")}
                  <span class="msg-thread-copy">
                    <span class="msg-thread-line">
                      <strong>${ui.escapeHtml(user?.nickname || label("Unavailable user", "用户不可用"))}</strong>
                      ${last ? `<time>${ui.formatRelativeTime(last.createdAt)}</time>` : ""}
                    </span>
                    <small>${ui.escapeHtml(preview)}</small>
                  </span>
                </button>`;
            }).join("")}
            <p class="msg-empty" id="msgNoThreads" hidden>${threads.length
              ? label("No matching conversations.", "没有匹配的会话。")
              : label("No conversations yet. Start a new chat.", "还没有会话，可以发起新聊天。")}</p>
          </div>
        </aside>
        <section class="msg-chat-pane" aria-label="${ui.escapeHtml(peer ? label(`Chat with ${peer.nickname}`, `与 ${peer.nickname} 的会话`) : label("Chat", "聊天"))}">
          <header class="msg-chat-top">
            <button type="button" class="btn btn-ghost btn-sm msg-chat-back" id="msgBack">${label("← Chats", "← 会话")}</button>
            ${peer ? `
              <div class="msg-chat-person">
                ${ui.renderAvatar(peer, "avatar-sm")}
                <div class="msg-thread-copy">
                  <strong>${ui.escapeHtml(peer.nickname)}</strong>
                  <small>${ui.escapeHtml(peer.major)}</small>
                </div>
              </div>
              <button type="button" class="btn btn-secondary btn-sm" data-open-profile="${ui.escapeHtml(peer.id)}">${label("Profile", "同学资料")}</button>
            ` : `<strong>${label("Select a classmate", "选择一位同学")}</strong>`}
          </header>
          <div class="msg-bubble-list" id="msgBubbleList" tabindex="0" aria-label="${label("Conversation history", "聊天记录")}">
            ${messages.length ? renderHistory(messages, { me, peer, recalls, posts, ui }) : `<p class="msg-empty">${peer
              ? label("Send a message to start the conversation.", "发一条消息开始聊天。")
              : label("Choose a conversation or start a new one.", "选择一个会话或发起新聊天。")}</p>`}
          </div>
          ${peer ? `
            <div class="msg-compose-area">
              <form class="msg-composer" id="msgSendForm">
                <details class="msg-emoji-picker">
                  <summary aria-label="${label("Quick emoji", "快捷表情")}" title="${label("Quick emoji", "快捷表情")}">☺</summary>
                  <div class="msg-emojis" role="group" aria-label="${label("Quick emoji", "快捷表情")}">
                    ${emojis.map((emoji) => `<button type="button" data-msg-emoji="${ui.escapeHtml(emoji)}"
                      aria-label="${label("Insert", "插入")} ${ui.escapeHtml(emoji)}">${ui.escapeHtml(emoji)}</button>`).join("")}
                  </div>
                </details>
                <button type="button" class="btn btn-ghost btn-sm" id="msgShare" aria-haspopup="dialog">${label("Share", "分享")}</button>
                <input class="input" id="msgInput" aria-label="${label("Write a message", "输入消息")}"
                  placeholder="${label("Write a message…", "写一条消息…")}" autocomplete="off" maxlength="1000"
                  required value="${ui.escapeHtml(state.drafts.get(state.peerId) || "")}">
                <button type="submit" class="btn btn-primary">${label("Send", "发送")}</button>
              </form>
            </div>` : ""}
        </section>
      </div>
      <dialog class="msg-picker" id="msgPicker" aria-labelledby="msgPickerTitle">
        <div class="msg-header-bar">
          <h3 id="msgPickerTitle">${label("New chat", "新聊天")}</h3>
          <form method="dialog"><button class="btn btn-ghost btn-sm" aria-label="${label("Close", "关闭")}">✕</button></form>
        </div>
        <div class="msg-picker-list">
          ${classmates.length ? classmates.map((user) => `
            <button type="button" class="msg-thread-item" data-select-peer="${ui.escapeHtml(user.id)}">
              ${ui.renderAvatar(user, "avatar-sm")}
              <span class="msg-thread-copy">
                <strong>${ui.escapeHtml(user.nickname)}</strong>
                <small>${ui.escapeHtml(user.major)}</small>
              </span>
            </button>`).join("") : `<p class="msg-empty">${label("No classmates available.", "暂无可选同学。")}</p>`}
        </div>
      </dialog>
      ${peer ? renderSharePicker(posts, ui) : ""}`;
  }

  function renderSharePicker(posts, ui) {
    const shareable = [...posts.values()].filter((post) => post.visibility === "public");
    return `
      <dialog class="msg-picker" id="msgSharePicker" aria-labelledby="msgShareTitle">
        <div class="msg-header-bar">
          <h3 id="msgShareTitle">${label("Share a campus post", "分享校园动态")}</h3>
          <form method="dialog"><button class="btn btn-ghost btn-sm" aria-label="${label("Close", "关闭")}">✕</button></form>
        </div>
        <div class="msg-picker-list">
          ${shareable.length ? shareable.map((post) => `
            <button type="button" class="msg-thread-item" data-share-post="${ui.escapeHtml(post.id)}">
              ${post.images?.[0] ? `<img class="msg-share-cover" src="${ui.escapeHtml(post.images[0])}" alt="" loading="lazy">` : ""}
              <span class="msg-thread-copy"><strong>${ui.escapeHtml(post.title)}</strong></span>
            </button>`).join("") : `<p class="msg-empty">${label("No public posts available.", "暂无可分享的公开动态。")}</p>`}
        </div>
      </dialog>`;
  }

  function renderHistory(messages, { me, peer, recalls, posts, ui }) {
    const locale = document.documentElement.lang;
    const clock = new Intl.DateTimeFormat(locale, { hour: "numeric", minute: "2-digit" });
    const dateLabel = new Intl.DateTimeFormat(locale, { day: "numeric", month: "short", year: "numeric" });
    const today = new Date().toDateString();
    let previousDay;
    return messages.map((message) => {
      const date = new Date(message.createdAt);
      const day = date.toDateString();
      const separator = previousDay === day ? "" : `<div class="msg-day">${day === today
        ? label("Today", "今天") : ui.escapeHtml(dateLabel.format(date))}</div>`;
      previousDay = day;
      const outgoing = message.senderId === me.id;
      if (recalls.has(messageKey(message))) {
        const text = outgoing ? label("You recalled a message", "你撤回了一条消息")
          : label(`${peer.nickname} recalled a message`, `${peer.nickname} 撤回了一条消息`);
        return `${separator}<p class="msg-recall-notice">${ui.escapeHtml(text)}</p>`;
      }
      const post = posts.get(sharedPostId(message));
      return `
        ${separator}
        <div class="msg-bubble ${outgoing ? "outgoing" : "incoming"}"
          data-message-id="${ui.escapeHtml(message.id)}">
          ${ui.renderAvatar(outgoing ? me : peer, "avatar-sm")}
          <div class="msg-bubble-content">
            ${post ? `
              <button type="button" class="msg-post-card" data-open-post="${ui.escapeHtml(post.id)}">
                ${post.images?.[0] ? `<img src="${ui.escapeHtml(post.images[0])}" alt="" loading="lazy">` : ""}
                <strong>${ui.escapeHtml(post.title)}</strong>
                <small>${label("Campus post", "校园动态")}</small>
              </button>` : `<div class="msg-bubble-text">${ui.escapeHtml(messagePreview(message, recalls, posts))}</div>`}
            <div class="msg-bubble-meta">
              <time datetime="${date.toISOString()}">${ui.escapeHtml(clock.format(date))}</time>
              ${outgoing ? `<button type="button" class="msg-recall" data-recall="${ui.escapeHtml(message.id)}">${label("Recall", "撤回")}</button>` : ""}
            </div>
          </div>
        </div>`;
    }).join("");
  }

  function bindChat(container, shell, { api, me, activeThread, posts }) {
    const bubbleList = shell.querySelector("#msgBubbleList");
    const search = shell.querySelector("#msgThreadSearch");
    const threadButtons = [...shell.querySelectorAll(".msg-threads [data-select-peer]")];

    function filterThreads() {
      const query = search.value.trim().toLocaleLowerCase();
      state.search = search.value;
      for (const button of threadButtons) {
        const nickname = button.querySelector("strong").textContent.toLocaleLowerCase();
        button.hidden = !nickname.includes(query);
      }
      shell.querySelector("#msgNoThreads").hidden = threadButtons.some((button) => !button.hidden);
    }

    search.addEventListener("input", filterThreads);
    filterThreads();
    bubbleList.scrollTop = bubbleList.scrollHeight;

    shell.querySelector("#msgNewChat").addEventListener("click", () => shell.querySelector("#msgPicker").showModal());
    shell.querySelectorAll("[data-select-peer]").forEach((button) => {
      button.addEventListener("click", () => {
        state.peerId = button.dataset.selectPeer;
        state.showChat = true;
        if (button.closest("dialog")) state.search = "";
        renderPage(container);
        container.querySelector("#msgBubbleList").focus({ preventScroll: true });
      });
    });
    shell.querySelector("#msgBack").addEventListener("click", () => {
      state.showChat = false;
      renderPage(container);
      container.querySelector("#msgThreadSearch").focus({ preventScroll: true });
    });

    const input = shell.querySelector("#msgInput");
    if (!input) return;
    const emojiPicker = shell.querySelector(".msg-emoji-picker");
    const sharePicker = shell.querySelector("#msgSharePicker");
    input.addEventListener("input", () => state.drafts.set(state.peerId, input.value));
    shell.querySelectorAll("[data-msg-emoji]").forEach((button) => {
      button.addEventListener("click", () => {
        const emoji = button.dataset.msgEmoji;
        const start = input.selectionStart;
        const end = input.selectionEnd;
        if (input.value.length - (end - start) + emoji.length <= input.maxLength) {
          input.setRangeText(emoji, start, end, "end");
          state.drafts.set(state.peerId, input.value);
        }
        emojiPicker.open = false;
        input.focus();
      });
    });

    function send(text, keepDraft = false) {
      const result = api.sendMessage(state.peerId, text);
      if (!result.ok) {
        api.toast(label("Could not send your message.", "发送失败，请重试。"), "error");
        return;
      }
      if (!keepDraft) state.drafts.delete(state.peerId);
      renderPage(container);
      container.querySelector("#msgBubbleList").lastElementChild.classList.add("msg-bubble-enter");
      container.querySelector("#msgInput").focus({ preventScroll: true });
    }

    input.form.addEventListener("submit", (event) => {
      event.preventDefault();
      const text = input.value.trim();
      if (!text) {
        api.toast(label("Write a message first.", "请先输入消息。"), "info");
        input.focus();
        return;
      }
      send(text);
    });
    shell.querySelector("#msgShare").addEventListener("click", () => {
      emojiPicker.open = false;
      sharePicker.showModal();
    });
    sharePicker.querySelectorAll("[data-share-post]").forEach((button) => {
      button.addEventListener("click", () => {
        const post = posts.get(button.dataset.sharePost);
        if (!post || post.visibility !== "public") return;
        sharePicker.close();
        send("#post/" + post.id, true);
      });
    });

    shell.querySelectorAll("[data-recall]").forEach((button) => {
      button.addEventListener("click", () => {
        const message = activeThread?.messages.find((item) =>
          item.id === button.dataset.recall && item.senderId === me.id
        );
        if (!message || !window.confirm(label("Recall this message from the conversation?", "确定撤回这条消息吗？"))) return;
        const recalls = readRecalls();
        recalls.add(messageKey(message));
        try {
          localStorage.setItem(recallKey, JSON.stringify([...recalls]));
        } catch {
          api.toast(label("Could not save the recall.", "保存撤回状态失败。"), "error");
          return;
        }
        const scrollTop = bubbleList.scrollTop;
        renderPage(container);
        const history = container.querySelector("#msgBubbleList");
        history.scrollTop = scrollTop;
        history.focus({ preventScroll: true });
        api.toast(label("Message recalled.", "消息已撤回。"), "success");
      });
    });
  }

  function viewTitle() {
    return activeView === "dm" ? label("Messages", "私信") : label("Notifications", "通知");
  }

  function syncNavigation() {
    const visibleView = document.querySelector("#mainContent > [data-msg-view]")?.dataset.msgView;
    const api = window.SZUPulseAPI;
    const me = api.getCurrentUser();
    const unread = me ? api.getNotifications(me.id).filter((item) => !item.read).length : 0;
    for (const menuId of ["leftNavMenu", "mobileNav"]) {
      const menu = document.getElementById(menuId);
      const messages = menu?.querySelector('[data-nav="messages"]');
      if (!messages) continue;

      const mobile = menuId === "mobileNav";
      const alertsLabel = label("Notifications", "通知");
      messages.children[1].textContent = label("Messages", "私信");
      messages.querySelector(".nav-badge, .nav-tag")?.remove();
      let notifications = menu.querySelector("[data-msg-notifications]");
      if (!notifications) {
        notifications = document.createElement("button");
        notifications.type = "button";
        notifications.className = mobile ? "mobile-nav-btn" : "nav-item";
        notifications.dataset.msgNotifications = "";
        const icon = document.createElement("span");
        icon.textContent = "🔔";
        icon.setAttribute("aria-hidden", "true");
        const title = document.createElement("span");
        const badge = document.createElement("span");
        badge.className = mobile ? "msg-mobile-badge" : "nav-badge";
        badge.setAttribute("aria-hidden", "true");
        notifications.append(icon, title, badge);
        messages.after(notifications);
        notifications.addEventListener("click", () => {
          activeView = "notifications";
          window.SZUUI.navigate("messages");
          menu.querySelector("[data-msg-notifications]")?.focus({ preventScroll: true });
        });
      }
      notifications.children[1].textContent = mobile ? label("Alerts", "通知") : alertsLabel;
      const badge = notifications.children[2];
      badge.hidden = !unread;
      badge.textContent = unread > 9 && mobile ? "9+" : unread;
      notifications.setAttribute("aria-label", unread ? `${alertsLabel} (${unread} ${label("unread", "条未读")})` : alertsLabel);

      for (const [button, isActive] of [[messages, visibleView === "dm"], [notifications, visibleView === "notifications"]]) {
        button.classList.toggle("active", isActive);
        if (isActive) button.setAttribute("aria-current", "page");
        else button.removeAttribute("aria-current");
      }
    }
  }

  // The app rebuilds these menus on navigation, login and language changes.
  for (const menuId of ["leftNavMenu", "mobileNav"]) {
    const menu = document.getElementById(menuId);
    if (menu) new MutationObserver(syncNavigation).observe(menu, { childList: true });
  }

  document.addEventListener("click", (event) => {
    if (!(event.target instanceof Element)) return;
    if (event.target.closest("#topNotifBtn")) {
      activeView = "notifications";
      state.filter = "all";
      state.unreadOnly = false;
    } else if (event.target.closest('[data-nav="messages"]')) {
      activeView = "dm";
      state.showChat = false;
    }
  }, { capture: true });

  window.SZUMessagesModule = { renderPage };
})();
