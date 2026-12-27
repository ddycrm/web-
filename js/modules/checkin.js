/* ==========================================================================
   [TEAMMATE B MODULE] Daily Check-in & Campus Streaks / Achievements
   --------------------------------------------------------------------------
   Owned files: js/modules/checkin.js, css/checkin.css
   Public API : window.SZUPulseAPI, window.SZUUI, window.SZUI18n

   This module is mounted in two places:
     1) Right Sidebar Compact Widget -> renderSidebarWidget(container)
     2) Full Check-in Page          -> renderPage(container)
   ========================================================================== */

(function () {
  const MOODS = [
    { id: "grinding", icon: "☕", en: "Grinding in Library", zh: "图书馆专心学习中" },
    { id: "chilling", icon: "🌸", en: "Chilling by Litchi Lake", zh: "荔枝湖畔放松" },
    { id: "foodie", icon: "🍜", en: "Exploring Canteen", zh: "食堂探店" },
    { id: "hyped", icon: "🔥", en: "Hyped for Demo Day", zh: "期待展示日" },
    { id: "energetic", icon: "⚡", en: "Feeling Energized", zh: "元气满满" },
    { id: "creative", icon: "🎨", en: "Feeling Creative", zh: "灵感迸发" },
    { id: "social", icon: "💬", en: "Ready to Connect", zh: "想认识新朋友" },
    { id: "calm", icon: "🌿", en: "Calm & Recharging", zh: "平静充电中" },
    { id: "tired", icon: "😴", en: "Taking a Slow Day", zh: "今天慢一点" },
    { id: "celebrating", icon: "🎉", en: "Celebrating a Win", zh: "今天值得庆祝" }
  ];

  const CHALLENGES = [
    {
      id: "focus-25",
      icon: "📚",
      en: "Finish one 25-minute focus session",
      zh: "完成一个 25 分钟专注时段"
    },
    {
      id: "campus-walk",
      icon: "🚶",
      en: "Take a 10-minute campus walk",
      zh: "在校园里散步 10 分钟"
    },
    {
      id: "kind-message",
      icon: "🤝",
      en: "Send a kind message to a classmate",
      zh: "给同学发一条鼓励消息"
    },
    {
      id: "new-dish",
      icon: "🍜",
      en: "Try a dish you have never tried",
      zh: "尝试一种没吃过的食堂菜品"
    },
    {
      id: "campus-photo",
      icon: "📷",
      en: "Capture one campus moment",
      zh: "拍下一处校园瞬间"
    },
    {
      id: "tidy-desk",
      icon: "🧹",
      en: "Tidy your desk for 5 minutes",
      zh: "花 5 分钟整理桌面"
    },
    {
      id: "hydration",
      icon: "💧",
      en: "Drink water and stretch your body",
      zh: "喝水并伸展身体"
    },
    {
      id: "gratitude",
      icon: "✍️",
      en: "Write down one thing you appreciate today",
      zh: "写下今天值得感谢的一件事"
    }
  ];

  const CUSTOM_MOOD_ICONS = ["✨", "🚀", "📚", "🎧", "🏀", "🎮", "🍀", "💻", "🎸", "✈️"];
  const CUSTOM_MOOD_TONES = [
    { id: "crimson", en: "Crimson", zh: "荔红" },
    { id: "ocean", en: "Ocean", zh: "海蓝" },
    { id: "forest", en: "Forest", zh: "森绿" },
    { id: "amber", en: "Amber", zh: "暖橙" },
    { id: "violet", en: "Violet", zh: "暮紫" }
  ];

  const QUOTES = [
    {
      zh: "今天也是勇敢的小羊。",
      en: "You are a brave little sheep today, too.",
      authorEn: "SZU Pulse · Little Sheep Club",
      authorZh: "SZU Pulse · 小羊加油站"
    },
    {
      zh: "慢一点，也是在认真长大。",
      en: "Going slowly is still a serious way of growing.",
      authorEn: "SZU Pulse · Slow Growth Club",
      authorZh: "SZU Pulse · 慢慢长大俱乐部"
    },
    {
      zh: "今天只完成一点点，也已经很好。",
      en: "Finishing just a little today is already enough.",
      authorEn: "SZU Pulse · Healing Notes",
      authorZh: "SZU Pulse · 荔园疗愈所"
    },
    {
      zh: "累了就靠岸一会儿，世界会等你。",
      en: "Rest at the shore for a while. The world will wait for you.",
      authorEn: "SZU Pulse · Soft Landing",
      authorZh: "SZU Pulse · 温柔降落区"
    },
    {
      zh: "你已经很棒，只是忘了夸夸自己。",
      en: "You are already wonderful; you just forgot to tell yourself.",
      authorEn: "SZU Pulse · Rest Stop",
      authorZh: "SZU Pulse · 休息补给站"
    },
    {
      zh: "坏情绪是在提醒你：该抱抱自己了。",
      en: "A bad mood is only reminding you to hug yourself.",
      authorEn: "SZU Pulse · Inner Child Club",
      authorZh: "SZU Pulse · 小朋友守护站"
    },
    {
      zh: "不用比较，你有自己的花期。",
      en: "There is no need to compare. You have your own season.",
      authorEn: "SZU Pulse · Self Praise Club",
      authorZh: "SZU Pulse · 夸夸自己俱乐部"
    },
    {
      zh: "把今天过好，就已经很了不起。",
      en: "Living today well is already something remarkable.",
      authorEn: "SZU Pulse · Everyday Answers",
      authorZh: "SZU Pulse · 今日份答案"
    },
    {
      zh: "千里之行，始于足下。",
      en: "A journey of a thousand miles begins with one step.",
      authorEn: "Laozi · Dao De Jing",
      authorZh: "老子《道德经》"
    },
    {
      zh: "不积跬步，无以至千里。",
      en: "Small steps build every thousand-mile journey.",
      authorEn: "Xunzi · Encouraging Learning",
      authorZh: "荀子《劝学》"
    },
    {
      zh: "纸上得来终觉浅，绝知此事要躬行。",
      en: "What we learn from books becomes clear through practice.",
      authorEn: "Lu You · Reading with My Son",
      authorZh: "陆游《冬夜读书示子聿》"
    },
    {
      zh: "博观而约取，厚积而薄发。",
      en: "Read widely, choose wisely, and let steady work ripen.",
      authorEn: "Su Shi · On Farming and Learning",
      authorZh: "苏轼《稼说送张琥》"
    },
    {
      zh: "天行健，君子以自强不息。",
      en: "Strive forward steadily, day after day.",
      authorEn: "I Ching · Qian",
      authorZh: "《周易·乾卦》"
    },
    {
      zh: "长风破浪会有时，直挂云帆济沧海。",
      en: "One day the wind will rise and carry your sail across the sea.",
      authorEn: "Li Bai · Hard Is the Road",
      authorZh: "李白《行路难》"
    },
    {
      zh: "唯一的出路，就是穿过去。",
      en: "The best way out is always through.",
      authorEn: "Robert Frost · A Servant to Servants",
      authorZh: "罗伯特·弗罗斯特《仆人的仆人》"
    },
    {
      zh: "这一切都会过去。",
      en: "This too shall pass.",
      authorEn: "Persian Proverb",
      authorZh: "波斯谚语"
    },
    {
      zh: "你寻找的，也在寻找你。",
      en: "What you seek is seeking you.",
      authorEn: "Rumi",
      authorZh: "鲁米"
    },
    {
      zh: "善意再小，也不会被浪费。",
      en: "No act of kindness is ever wasted.",
      authorEn: "Aesop · Fables",
      authorZh: "伊索《伊索寓言》"
    }
  ];

  const CHALLENGE_REWARD = 5;
  const MOOD_IDS = new Set(MOODS.map((mood) => mood.id));
  const CHALLENGE_IDS = new Set(CHALLENGES.map((challenge) => challenge.id));
  const CUSTOM_MOOD_TONE_IDS = new Set(CUSTOM_MOOD_TONES.map((tone) => tone.id));
  let calendarOffset = 0;
  let customMoodEditorOpen = false;
  let selectedCalendarDate = null;
  let activeCalendarUserId = null;

  function isChinese() {
    return Boolean(window.SZUI18n && window.SZUI18n.getLang() === "zh");
  }

  function text(en, zh) {
    return isChinese() ? zh : en;
  }

  function pad2(number) {
    return String(number).padStart(2, "0");
  }

  function hashSeed(value) {
    const seed = String(value || "");
    let hash = 0;
    for (let i = 0; i < seed.length; i += 1) {
      hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
    }
    return hash;
  }

  function getTodayKey(date) {
    const target = date instanceof Date ? date : new Date();
    return `${target.getFullYear()}-${pad2(target.getMonth() + 1)}-${pad2(target.getDate())}`;
  }

  function isValidDateKey(key) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(key || ""))) return false;
    const parts = key.split("-").map(Number);
    const date = new Date(Date.UTC(parts[0], parts[1] - 1, parts[2]));
    return (
      date.getUTCFullYear() === parts[0] &&
      date.getUTCMonth() === parts[1] - 1 &&
      date.getUTCDate() === parts[2]
    );
  }

  function shiftDateKey(key, numberOfDays) {
    const parts = key.split("-").map(Number);
    const date = new Date(Date.UTC(parts[0], parts[1] - 1, parts[2] + numberOfDays));
    return `${date.getUTCFullYear()}-${pad2(date.getUTCMonth() + 1)}-${pad2(date.getUTCDate())}`;
  }

  function normalizeMoodValue(rawValue) {
    if (typeof rawValue === "string") {
      return MOOD_IDS.has(rawValue) ? rawValue : null;
    }
    if (!rawValue || typeof rawValue !== "object" || rawValue.type !== "custom") {
      return null;
    }

    const iconParts = Array.from(String(rawValue.icon || "").trim());
    const textParts = Array.from(String(rawValue.text || "").trim()).slice(0, 16);
    if (iconParts.length === 0 || textParts.length === 0) return null;

    return {
      type: "custom",
      icon: iconParts[0],
      text: textParts.join(""),
      tone: CUSTOM_MOOD_TONE_IDS.has(rawValue.tone) ? rawValue.tone : "crimson"
    };
  }

  function getMoodDisplay(rawValue) {
    const value = normalizeMoodValue(rawValue);
    if (!value) return null;
    if (typeof value === "string") {
      const preset = MOODS.find((mood) => mood.id === value);
      return preset
        ? {
            key: preset.id,
            icon: preset.icon,
            en: preset.en,
            zh: preset.zh,
            isCustom: false,
            tone: ""
          }
        : null;
    }
    return {
      key: `custom:${value.icon}:${value.text}`,
      icon: value.icon,
      en: value.text,
      zh: value.text,
      isCustom: true,
      tone: value.tone
    };
  }

  function normalizeCheckinData(rawData) {
    const raw = rawData && typeof rawData === "object" ? rawData : {};
    const dates = Array.from(
      new Set(
        (Array.isArray(raw.dates) ? raw.dates : []).filter((key) => isValidDateKey(key))
      )
    ).sort();

    const moods = {};
    if (raw.moods && typeof raw.moods === "object") {
      Object.keys(raw.moods).forEach((key) => {
        const normalizedMood = normalizeMoodValue(raw.moods[key]);
        if (isValidDateKey(key) && normalizedMood) moods[key] = normalizedMood;
      });
    }

    const challenges = {};
    if (raw.challenges && typeof raw.challenges === "object") {
      Object.keys(raw.challenges).forEach((key) => {
        const entry = raw.challenges[key];
        if (
          isValidDateKey(key) &&
          entry &&
          typeof entry === "object" &&
          CHALLENGE_IDS.has(entry.id)
        ) {
          const completedAt = Number(entry.completedAt);
          challenges[key] = {
            id: entry.id,
            completedAt: Number.isFinite(completedAt) ? completedAt : 0
          };
        }
      });
    }

    const quotes = {};
    if (raw.quotes && typeof raw.quotes === "object") {
      Object.keys(raw.quotes).forEach((key) => {
        const quoteIndex = Number(raw.quotes[key]);
        if (
          isValidDateKey(key) &&
          Number.isInteger(quoteIndex) &&
          quoteIndex >= 0 &&
          quoteIndex < QUOTES.length
        ) {
          quotes[key] = quoteIndex;
        }
      });
    }

    const numericPoints = Number(raw.points);
    const points = Number.isFinite(numericPoints) ? Math.max(0, Math.floor(numericPoints)) : 0;

    return { dates, points, moods, challenges, quotes };
  }

  /**
   * Calculates both the active streak and the longest historical streak.
   * The active streak is preserved when the latest check-in was yesterday,
   * because the user still has the rest of today to continue it.
   */
  function calculateStreak(rawDates, referenceDateKey) {
    const dates = Array.from(
      new Set(
        (Array.isArray(rawDates) ? rawDates : []).filter((key) => isValidDateKey(key))
      )
    ).sort();

    let longest = 0;
    let run = 0;
    let previous = null;

    dates.forEach((key) => {
      run = previous && shiftDateKey(previous, 1) === key ? run + 1 : 1;
      longest = Math.max(longest, run);
      previous = key;
    });

    const today = isValidDateKey(referenceDateKey) ? referenceDateKey : getTodayKey();
    const yesterday = shiftDateKey(today, -1);
    const lastDate = dates[dates.length - 1];
    let current = 0;

    if (lastDate === today || lastDate === yesterday) {
      const checkedDates = new Set(dates);
      let cursor = lastDate;
      while (checkedDates.has(cursor)) {
        current += 1;
        cursor = shiftDateKey(cursor, -1);
      }
    }

    return { current, longest };
  }

  function getMonthKey(date) {
    return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}`;
  }

  function getCalendarModel(data, todayKey) {
    const now = new Date();
    const currentMonthIndex = now.getFullYear() * 12 + now.getMonth();
    const viewedDate = new Date(now.getFullYear(), now.getMonth() + calendarOffset, 1);
    const year = viewedDate.getFullYear();
    const month = viewedDate.getMonth();
    const viewedMonthIndex = year * 12 + month;
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const firstWeekday = new Date(year, month, 1).getDay();
    const monthKey = `${year}-${pad2(month + 1)}`;
    const checkedSet = new Set(data.dates);
    const monthDates = data.dates.filter((key) => key.startsWith(`${monthKey}-`));
    const eligibleDays =
      viewedMonthIndex === currentMonthIndex
        ? now.getDate()
        : viewedMonthIndex < currentMonthIndex
          ? daysInMonth
          : 0;
    const eligibleChecked =
      eligibleDays > 0 ? monthDates.filter((key) => key <= todayKey).length : 0;
    const attendancePercent =
      eligibleDays > 0 ? Math.min(100, Math.round((eligibleChecked / eligibleDays) * 100)) : 0;

    const cells = [];
    for (let i = 0; i < firstWeekday; i += 1) {
      cells.push({ blank: true, id: `blank-start-${i}` });
    }
    for (let day = 1; day <= daysInMonth; day += 1) {
      const key = `${monthKey}-${pad2(day)}`;
      const mood = getMoodDisplay(data.moods[key]);
      cells.push({
        blank: false,
        id: key,
        key,
        day,
        checked: checkedSet.has(key),
        isToday: key === todayKey,
        future: key > todayKey,
        moodId: mood ? mood.key : "",
        moodIcon: mood ? mood.icon : "",
        moodLabel: mood ? (isChinese() ? mood.zh : mood.en) : "",
        moodTone: mood ? mood.tone : "",
        moodCustom: Boolean(mood && mood.isCustom)
      });
    }
    while (cells.length % 7 !== 0) {
      cells.push({ blank: true, id: `blank-end-${cells.length}` });
    }

    const locale = isChinese() ? "zh-CN" : "en-US";
    const monthLabel = viewedDate.toLocaleDateString(locale, {
      year: "numeric",
      month: "long"
    });

    return {
      year,
      month,
      monthKey,
      monthLabel,
      daysInMonth,
      monthDates,
      eligibleDays,
      eligibleChecked,
      attendancePercent,
      cells,
      isCurrentMonth: viewedMonthIndex === currentMonthIndex,
      isPastMonth: viewedMonthIndex < currentMonthIndex
    };
  }

  function buildBadges(data, streak) {
    const moodCount = Object.keys(data.moods).length;
    const challengeCount = Object.keys(data.challenges).length;
    const definitions = [
      {
        id: "first-pulse",
        icon: "🌱",
        name: text("First Pulse", "初次脉动"),
        description: text("Complete your first check-in", "完成第一次签到"),
        value: data.dates.length,
        target: 1
      },
      {
        id: "three-day",
        icon: "🔥",
        name: text("3-Day Scholar", "三日学者"),
        description: text("Reach a 3-day streak", "历史连续签到达到 3 天"),
        value: streak.longest,
        target: 3
      },
      {
        id: "seven-day",
        icon: "🏆",
        name: text("Litchi Star", "荔园之星"),
        description: text("Reach a 7-day streak", "历史连续签到达到 7 天"),
        value: streak.longest,
        target: 7
      },
      {
        id: "fourteen-day",
        icon: "🎯",
        name: text("Fortnight Flow", "双周节奏"),
        description: text("Reach a 14-day streak", "历史连续签到达到 14 天"),
        value: streak.longest,
        target: 14
      },
      {
        id: "thirty-checks",
        icon: "🗓️",
        name: text("Campus Regular", "校园常客"),
        description: text("Collect 30 total check-ins", "累计完成 30 次签到"),
        value: data.dates.length,
        target: 30
      },
      {
        id: "points-100",
        icon: "💎",
        name: text("Campus Legend", "校园传奇"),
        description: text("Earn 100 campus points", "累计获得 100 校园积分"),
        value: data.points,
        target: 100
      },
      {
        id: "mood-3",
        icon: "🎭",
        name: text("Mood Explorer", "心情记录家"),
        description: text("Log 3 campus moods", "记录 3 次校园心情"),
        value: moodCount,
        target: 3
      },
      {
        id: "mood-7",
        icon: "🌈",
        name: text("Mood Curator", "心情收藏家"),
        description: text("Log 7 campus moods", "记录 7 次校园心情"),
        value: moodCount,
        target: 7
      },
      {
        id: "challenge-7",
        icon: "🌟",
        name: text("Challenge Runner", "挑战达人"),
        description: text("Complete 7 daily challenges", "完成 7 次每日校园挑战"),
        value: challengeCount,
        target: 7
      },
      {
        id: "challenge-15",
        icon: "🚀",
        name: text("Challenge Champion", "挑战冠军"),
        description: text("Complete 15 daily challenges", "完成 15 次每日校园挑战"),
        value: challengeCount,
        target: 15
      }
    ];

    return definitions.map((badge) => {
      const shownValue = Math.min(badge.value, badge.target);
      const percent = badge.target > 0 ? Math.round((shownValue / badge.target) * 100) : 0;
      return {
        ...badge,
        unlocked: badge.value >= badge.target,
        shownValue,
        percent
      };
    });
  }

  function getPersonalizedQuoteBaseIndex(userId, dateKey) {
    const users =
      window.SZUPulseAPI && typeof window.SZUPulseAPI.getAllUsers === "function"
        ? window.SZUPulseAPI.getAllUsers().filter((user) => user.role !== "admin")
        : [];
    const rosterIndex = users.findIndex((user) => user.id === userId);
    const personalOffset =
      rosterIndex >= 0 ? (rosterIndex * 5) % QUOTES.length : hashSeed(userId) % QUOTES.length;
    const parts = dateKey.split("-").map(Number);
    const daySerial = Math.floor(Date.UTC(parts[0], parts[1] - 1, parts[2]) / 86400000);
    return (daySerial + personalOffset) % QUOTES.length;
  }

  function getStoredQuoteIndex(userId, dateKey, data) {
    const storedIndex =
      data && data.quotes && Number.isInteger(data.quotes[dateKey])
        ? data.quotes[dateKey]
        : null;
    if (storedIndex !== null && storedIndex >= 0 && storedIndex < QUOTES.length) {
      return storedIndex;
    }
    return getPersonalizedQuoteBaseIndex(userId || "guest", dateKey);
  }

  function getDailyQuoteRecord(userId, dateKey, data) {
    const index = getStoredQuoteIndex(userId, dateKey, data);
    return { index, quote: QUOTES[index] };
  }

  function chooseNewQuote(userId, dateKey, data, salt) {
    const previousIndex = getStoredQuoteIndex(userId, dateKey, data);
    const excluded = new Set([previousIndex]);
    const previousDates = Object.keys((data && data.quotes) || {})
      .filter((key) => key < dateKey)
      .sort();
    const lastUsedKey = previousDates[previousDates.length - 1];
    if (lastUsedKey) excluded.add(data.quotes[lastUsedKey]);

    let index = (getPersonalizedQuoteBaseIndex(userId || "guest", dateKey) + 1) % QUOTES.length;
    while (excluded.has(index) && excluded.size < QUOTES.length) {
      index = (index + 1) % QUOTES.length;
    }
    return { index, quote: QUOTES[index] };
  }

  function showQuotePopup(userId, dateKey, data) {
    const record = getDailyQuoteRecord(userId, dateKey, data);
    const previousPopup = document.querySelector(".checkin-quote-popup-layer");
    if (previousPopup) previousPopup.remove();

    const layer = document.createElement("div");
    layer.className = "checkin-quote-popup-layer";
    layer.setAttribute("role", "dialog");
    layer.setAttribute("aria-modal", "true");
    layer.setAttribute("aria-labelledby", "checkinQuotePopupTitle");

    const card = document.createElement("section");
    card.className = "checkin-quote-popup";
    card.innerHTML = `
      <button type="button" class="checkin-quote-popup-close" aria-label="${text("Close quote", "关闭摘抄")}">×</button>
      <span class="checkin-quote-popup-eyebrow">${text("TODAY'S HEALING NOTE", "今日签到疗愈签")}</span>
      <div class="checkin-quote-popup-mark" aria-hidden="true">❝</div>
      <h3 id="checkinQuotePopupTitle">${text("A gentle note for you", "今天也送你一句温柔的话")}</h3>
      <blockquote>${window.SZUUI.escapeHtml(isChinese() ? record.quote.zh : record.quote.en)}</blockquote>
      <cite>— ${window.SZUUI.escapeHtml(isChinese() ? record.quote.authorZh : record.quote.authorEn)}</cite>
      <button type="button" class="btn btn-primary btn-sm checkin-quote-popup-ok">${text("Keep this kindness", "收下这份温柔")}</button>
    `;
    layer.appendChild(card);
    document.body.appendChild(layer);

    const close = () => {
      document.removeEventListener("keydown", onKeyDown);
      layer.remove();
    };
    const onKeyDown = (event) => {
      if (event.key === "Escape") close();
    };
    card.querySelector(".checkin-quote-popup-close").addEventListener("click", close);
    card.querySelector(".checkin-quote-popup-ok").addEventListener("click", close);
    layer.addEventListener("click", (event) => {
      if (event.target === layer) close();
    });
    document.addEventListener("keydown", onKeyDown);
    card.querySelector(".checkin-quote-popup-ok").focus();
  }

  function getDailyChallenge(userId, todayKey) {
    return CHALLENGES[
      hashSeed(`${userId || "guest"}|challenge|${todayKey}`) % CHALLENGES.length
    ];
  }

  function getMondayKey(referenceDateKey) {
    const weekday = new Date(`${referenceDateKey}T00:00:00Z`).getUTCDay();
    return shiftDateKey(referenceDateKey, weekday === 0 ? -6 : 1 - weekday);
  }

  function getWeeklyRecap(data, todayKey, weekdayLabels, badges) {
    const startKey = getMondayKey(todayKey);
    const endKey = shiftDateKey(startKey, 6);
    const checkedSet = new Set(data.dates);
    const days = [];
    const moodCounts = {};

    for (let i = 0; i < 7; i += 1) {
      const key = shiftDateKey(startKey, i);
      const mood = getMoodDisplay(data.moods[key]);
      if (mood) moodCounts[mood.key] = (moodCounts[mood.key] || 0) + 1;
      days.push({
        key,
        day: Number(key.slice(8, 10)),
        weekday: weekdayLabels[i],
        checked: checkedSet.has(key),
        isToday: key === todayKey,
        future: key > todayKey,
        moodId: mood ? mood.key : "",
        moodIcon: mood ? mood.icon : "",
        moodLabel: mood ? (isChinese() ? mood.zh : mood.en) : "",
        moodTone: mood ? mood.tone : "",
        moodCustom: Boolean(mood && mood.isCustom)
      });
    }

    const favoriteMoodKey = Object.keys(moodCounts).sort((a, b) => {
      return moodCounts[b] - moodCounts[a] || a.localeCompare(b);
    })[0];
    const favoriteMood = favoriteMoodKey
      ? getMoodDisplay(data.moods[days.find((day) => day.moodId === favoriteMoodKey).key])
      : null;
    const checkedDays = days.filter((day) => day.checked).length;
    const lockedBadges = badges
      .filter((badge) => !badge.unlocked)
      .slice()
      .sort((a, b) => b.percent - a.percent || a.target - a.shownValue - (b.target - b.shownValue));

    return {
      startKey,
      endKey,
      days,
      checkedDays,
      favoriteMood,
      nextBadge: lockedBadges[0] || null
    };
  }

  function getLeaderboard(api, currentUser) {
    return api
      .getAllUsers()
      .filter((user) => user.role !== "admin")
      .map((user) => {
        const data = normalizeCheckinData(api.getCheckinData(user.id));
        const streak = calculateStreak(data.dates);
        return {
          user,
          data,
          streak
        };
      })
      .sort((a, b) => {
        return (
          b.data.points - a.data.points ||
          b.streak.longest - a.streak.longest ||
          b.data.dates.length - a.data.dates.length ||
          a.user.nickname.localeCompare(b.user.nickname)
        );
      })
      .slice(0, 10)
      .map((entry, index) => ({
        ...entry,
        rank: index + 1,
        isCurrentUser: Boolean(currentUser && currentUser.id === entry.user.id)
      }));
  }

  function launchConfetti() {
    if (
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }

    const colors = ["#9b1c31", "#e11d48", "#d97706", "#f59e0b", "#059669", "#2563eb"];
    const layer = document.createElement("div");
    layer.className = "checkin-confetti-layer";
    layer.setAttribute("aria-hidden", "true");

    for (let i = 0; i < 28; i += 1) {
      const piece = document.createElement("span");
      piece.className = "checkin-confetti-piece";
      piece.style.setProperty("--checkin-confetti-x", `${Math.random() * 100}%`);
      piece.style.setProperty("--checkin-confetti-delay", `${Math.random() * 0.35}s`);
      piece.style.setProperty("--checkin-confetti-duration", `${0.95 + Math.random() * 0.65}s`);
      piece.style.setProperty("--checkin-confetti-drift", `${-45 + Math.random() * 90}px`);
      piece.style.setProperty("--checkin-confetti-rotate", `${Math.random() * 520}deg`);
      piece.style.setProperty("--checkin-confetti-color", colors[i % colors.length]);
      layer.appendChild(piece);
    }

    document.body.appendChild(layer);
    window.setTimeout(() => layer.remove(), 1900);
  }

  /**
   * Compact widget mounted in the Right Sidebar of the Home Feed.
   */
  function renderSidebarWidget(container) {
    if (!container) return;

    const api = window.SZUPulseAPI;
    const me = api.getCurrentUser();
    const data = me
      ? normalizeCheckinData(api.getCheckinData(me.id))
      : { dates: [], points: 0, moods: {}, challenges: {} };
    const today = getTodayKey();
    const checkedToday = data.dates.includes(today);
    const streak = calculateStreak(data.dates, today);

    container.innerHTML = `
      <div class="checkin-widget-top">
        <div class="checkin-widget-copy">
          <span class="checkin-widget-kicker">${text("DAILY RITUAL", "每日仪式")}</span>
          <strong class="checkin-widget-title">📅 ${text("Campus Check-in", "校园打卡")}</strong>
          <span class="checkin-widget-meta">
            ${me ? `${data.points} ${text("Campus Points", "校园积分")}` : text("Sign in to start your streak", "登录后开启连续记录")}
          </span>
        </div>
        <span class="checkin-streak-pill" aria-label="${text(`${streak.current} day streak`, `连续 ${streak.current} 天`)}">
          🔥 ${streak.current}${text("d", "天")}
        </span>
      </div>
      <button type="button" class="btn ${checkedToday ? "btn-secondary" : "btn-primary"} btn-sm checkin-widget-btn" id="sidebarOpenCheckinBtn">
        ${
          checkedToday
            ? `✓ ${text("Checked In · View Calendar", "今日已签 · 查看日历")}`
            : `✨ ${text("Open Check-in Center", "进入打卡中心")}`
        }
      </button>
    `;

    const button = container.querySelector("#sidebarOpenCheckinBtn");
    if (button) {
      button.addEventListener("click", () => window.SZUUI.navigate("checkin"));
    }
  }

  /**
   * Full Daily Check-in & Achievements Page mounted inside #mainContent.
   */
  function renderPage(container) {
    if (!container) return;

    const api = window.SZUPulseAPI;
    const me = api.getCurrentUser();

    if (!me) {
      container.innerHTML = `
        <section class="card empty-state checkin-guest-state">
          <div class="empty-state-icon">📅</div>
          <h3>${text("Daily Campus Check-in", "每日校园签到")}</h3>
          <p>
            ${text(
              "Sign in with your Student ID to build a streak, log campus moods, unlock badges, and join the leaderboard.",
              "使用学号登录，记录每日签到、校园心情与成就徽章，并参与校园积分榜。"
            )}
          </p>
          <button type="button" class="btn btn-primary" id="checkinLoginBtn">
            ${text("Log In Now", "立即登录")}
          </button>
        </section>
      `;
      const loginButton = container.querySelector("#checkinLoginBtn");
      if (loginButton) loginButton.addEventListener("click", () => api.openAuth());
      return;
    }

    const data = normalizeCheckinData(api.getCheckinData(me.id));
    const today = getTodayKey();
    if (activeCalendarUserId !== me.id) {
      activeCalendarUserId = me.id;
      calendarOffset = 0;
      selectedCalendarDate = today;
      customMoodEditorOpen = false;
    }
    const yesterday = shiftDateKey(today, -1);
    const checkedToday = data.dates.includes(today);
    const streak = calculateStreak(data.dates, today);
    const calendar = getCalendarModel(data, today);
    const badges = buildBadges(data, streak);
    const leaderboard = getLeaderboard(api, me);
    const currentMoodValue = data.moods[today] || "";
    const currentMoodId =
      typeof currentMoodValue === "string" && MOOD_IDS.has(currentMoodValue)
        ? currentMoodValue
        : "";
    const currentCustomMood =
      currentMoodValue &&
      typeof currentMoodValue === "object" &&
      currentMoodValue.type === "custom"
        ? currentMoodValue
        : null;
    const todayChallenge = getDailyChallenge(me.id, today);
    const challengeRecord = data.challenges[today] || null;
    const challengeCompleted = Boolean(
      challengeRecord && challengeRecord.id === todayChallenge.id
    );
    const currentMonthCheckins = data.dates.filter((key) =>
      key.startsWith(`${getMonthKey(new Date())}-`)
    ).length;

    const streakMessage = checkedToday
      ? text(
          `You checked in today. Your ${streak.current}-day rhythm is safe.`,
          `今天已签到，连续 ${streak.current} 天的节奏稳稳延续。`
        )
      : data.dates.includes(yesterday)
        ? text(
            `You have ${streak.current} active day${streak.current === 1 ? "" : "s"}. Check in today to continue.`,
            `已连续 ${streak.current} 天，今天签到即可继续延续。`
          )
        : text(
            "Start a new campus rhythm today with one small check-in.",
            "从今天的一次签到开始，建立你的校园节奏。"
          );

    const weekdayLabels = isChinese()
      ? ["日", "一", "二", "三", "四", "五", "六"]
      : ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
    const weeklyWeekdayLabels = isChinese()
      ? ["一", "二", "三", "四", "五", "六", "日"]
      : ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
    const weeklyRecap = getWeeklyRecap(data, today, weeklyWeekdayLabels, badges);

    const weeklyDayCells = weeklyRecap.days
      .map((day) => {
        const classNames = [
          "checkin-week-day",
          day.checked ? "is-checked" : "",
          day.isToday ? "is-today" : "",
          day.future ? "is-future" : ""
        ]
          .filter(Boolean)
          .join(" ");
        return `
          <div class="${classNames}">
            <span class="checkin-week-day-name">${day.weekday}</span>
            <span class="checkin-week-day-dot" aria-hidden="true">
              ${day.checked ? "✓" : day.day}
            </span>
            <span class="checkin-week-day-mood ${day.moodCustom ? `checkin-mood-tone-${day.moodTone}` : ""}" aria-hidden="true">${day.moodIcon ? window.SZUUI.escapeHtml(day.moodIcon) : "·"}</span>
          </div>
        `;
      })
      .join("");

    const weeklyFavoriteMood = weeklyRecap.favoriteMood
      ? `${window.SZUUI.escapeHtml(weeklyRecap.favoriteMood.icon)} ${window.SZUUI.escapeHtml(
          isChinese() ? weeklyRecap.favoriteMood.zh : weeklyRecap.favoriteMood.en
        )}`
      : text("No mood yet", "暂无记录");
    const weeklyNextBadge = weeklyRecap.nextBadge
      ? `${
          weeklyRecap.nextBadge.icon
        } ${weeklyRecap.nextBadge.name} · ${text(
          `${weeklyRecap.nextBadge.target - weeklyRecap.nextBadge.shownValue} left`,
          `还差 ${weeklyRecap.nextBadge.target - weeklyRecap.nextBadge.shownValue}`
        )}`
      : `🎉 ${text("All badges unlocked", "全部徽章已解锁")}`;
    const weeklySummary =
      weeklyRecap.checkedDays === 0
        ? text(
            "No check-ins yet this week. One small step today can start the page.",
            "本周还没有签到，今天迈出第一步，就能为这周写下新的记录。"
          )
        : text(
            `You checked in ${weeklyRecap.checkedDays} day${weeklyRecap.checkedDays === 1 ? "" : "s"} this week. ${
              weeklyRecap.nextBadge
                ? `Your nearest badge is ${weeklyRecap.nextBadge.name}.`
                : "You have unlocked every badge!"
            }`,
            `本周已签到 ${weeklyRecap.checkedDays} 天。${
              weeklyRecap.nextBadge
                ? `距离「${weeklyRecap.nextBadge.name}」还差 ${weeklyRecap.nextBadge.target - weeklyRecap.nextBadge.shownValue}。`
                : "你已经解锁了全部徽章！"
            }`
          );

    const calendarCells = calendar.cells
      .map((cell) => {
        if (cell.blank) {
          return `<div class="checkin-day-cell checkin-day-blank" aria-hidden="true"></div>`;
        }

        const classNames = [
          "checkin-day-cell",
          cell.checked ? "is-checked" : "",
          cell.isToday ? "is-today" : "",
          cell.future ? "is-future" : "",
          cell.key === selectedCalendarDate ? "is-selected" : ""
        ]
          .filter(Boolean)
          .join(" ");
        const baseLabel = text(
          `${calendar.monthLabel} ${cell.day}, ${cell.checked ? "checked in" : cell.future ? "upcoming" : "not checked in"}`,
          `${calendar.monthLabel}${cell.day}日，${cell.checked ? "已签到" : cell.future ? "尚未到来" : "未签到"}`
        );
        const label = cell.moodLabel
          ? `${baseLabel}${text(", mood: ", "，心情：")}${cell.moodLabel}`
          : baseLabel;

        return `
          <button
            type="button"
            class="${classNames}"
            data-checkin-date="${cell.key}"
            ${cell.isToday ? 'aria-current="date"' : ""}
            aria-pressed="${cell.key === selectedCalendarDate ? "true" : "false"}"
            aria-label="${window.SZUUI.escapeHtml(label)}"
          >
            ${cell.moodIcon ? `<span class="checkin-day-mood ${cell.moodCustom ? `checkin-mood-tone-${cell.moodTone}` : ""}" aria-hidden="true">${window.SZUUI.escapeHtml(cell.moodIcon)}</span>` : ""}
            <span class="checkin-day-number">${cell.day}</span>
            <span class="checkin-day-mark" aria-hidden="true">${cell.checked ? "✓" : cell.isToday ? "•" : ""}</span>
          </button>
        `;
      })
      .join("");

    const selectedDayKey =
      selectedCalendarDate && selectedCalendarDate.startsWith(`${calendar.monthKey}-`)
        ? selectedCalendarDate
        : calendar.isCurrentMonth
          ? today
          : null;
    const selectedDayCell = selectedDayKey
      ? calendar.cells.find((cell) => !cell.blank && cell.key === selectedDayKey) || null
      : null;
    let selectedDayDetail = null;

    if (selectedDayCell) {
      const detailMood = getMoodDisplay(data.moods[selectedDayKey]);
      const detailChallengeRecord = data.challenges[selectedDayKey] || null;
      const detailChallenge = detailChallengeRecord
        ? CHALLENGES.find((challenge) => challenge.id === detailChallengeRecord.id) || null
        : null;
      const detailFuture = selectedDayKey > today;
      const detailStreak = calculateStreak(
        data.dates.filter((key) => key <= selectedDayKey),
        selectedDayKey
      ).current;
      const detailPoints =
        (selectedDayCell.checked ? 10 : 0) +
        (selectedDayCell.checked && detailStreak === 7 ? 20 : 0) +
        (detailChallenge ? CHALLENGE_REWARD : 0);
      const detailDate = new Date(`${selectedDayKey}T00:00:00Z`);
      const detailDateLabel = detailDate.toLocaleDateString(
        isChinese() ? "zh-CN" : "en-US",
        {
          timeZone: "UTC",
          month: "long",
          day: "numeric",
          weekday: "long"
        }
      );
      const detailCheckinLabel = selectedDayCell.checked
        ? text("Checked in", "已签到")
        : detailFuture
          ? text("Upcoming", "尚未到来")
          : text("Not checked in", "未签到");
      const detailMoodLabel = detailMood
        ? `${detailMood.icon} ${isChinese() ? detailMood.zh : detailMood.en}`
        : text("Not recorded", "未记录");
      let detailChallengeLabel;
      if (detailChallenge) {
        detailChallengeLabel = `${detailChallenge.icon} ${
          isChinese() ? detailChallenge.zh : detailChallenge.en
        }`;
      } else if (detailFuture) {
        detailChallengeLabel = text("Not available yet", "尚未到来");
      } else if (selectedDayKey === today) {
        detailChallengeLabel = selectedDayCell.checked
          ? text("Waiting to be completed", "待完成")
          : text("Unlocks after check-in", "签到后解锁");
      } else {
        detailChallengeLabel = text("Not completed", "未完成");
      }

      selectedDayDetail = {
        key: selectedDayKey,
        dateLabel: window.SZUUI.escapeHtml(detailDateLabel),
        checked: selectedDayCell.checked,
        future: detailFuture,
        checkinLabel: window.SZUUI.escapeHtml(detailCheckinLabel),
        moodIcon: detailMood ? window.SZUUI.escapeHtml(detailMood.icon) : "🎭",
        moodLabel: window.SZUUI.escapeHtml(detailMoodLabel),
        challengeIcon: detailChallenge
          ? window.SZUUI.escapeHtml(detailChallenge.icon)
          : detailFuture
            ? "⏳"
            : "🚀",
        challengeLabel: window.SZUUI.escapeHtml(detailChallengeLabel),
        points: detailPoints
      };
    }

    const moodButtons = MOODS.map((mood) => {
      const selected = currentMoodId === mood.id;
      return `
        <button
          type="button"
          class="checkin-mood-btn ${selected ? "is-selected" : ""}"
          data-checkin-mood="${mood.id}"
          aria-pressed="${selected ? "true" : "false"}"
        >
          <span class="checkin-mood-icon" aria-hidden="true">${mood.icon}</span>
          <span>${isChinese() ? mood.zh : mood.en}</span>
        </button>
      `;
    }).join("");

    const customIconValue = currentCustomMood ? currentCustomMood.icon : CUSTOM_MOOD_ICONS[0];
    const customTextValue = currentCustomMood ? currentCustomMood.text : "";
    const customToneValue = currentCustomMood ? currentCustomMood.tone : CUSTOM_MOOD_TONES[0].id;
    const customTextLength = Array.from(customTextValue).length;
    const customToggleLabel = currentCustomMood
      ? `${currentCustomMood.icon} ${window.SZUUI.escapeHtml(currentCustomMood.text)}`
      : text("Create my own status", "自定义今日状态");
    const customIconButtons = CUSTOM_MOOD_ICONS.map(
      (icon) => `
        <button
          type="button"
          class="checkin-custom-icon-option ${icon === customIconValue ? "is-selected" : ""}"
          data-custom-mood-icon="${window.SZUUI.escapeHtml(icon)}"
          aria-label="${text("Use icon", "选择图标")} ${window.SZUUI.escapeHtml(icon)}"
          aria-pressed="${icon === customIconValue ? "true" : "false"}"
        >
          ${window.SZUUI.escapeHtml(icon)}
        </button>
      `
    ).join("");
    const customToneButtons = CUSTOM_MOOD_TONES.map(
      (tone) => `
        <button
          type="button"
          class="checkin-custom-tone-option checkin-custom-tone-${tone.id} ${tone.id === customToneValue ? "is-selected" : ""}"
          data-custom-mood-tone="${tone.id}"
          aria-label="${isChinese() ? tone.zh : tone.en}"
          aria-pressed="${tone.id === customToneValue ? "true" : "false"}"
        >
          <span aria-hidden="true"></span>
          <em>${isChinese() ? tone.zh : tone.en}</em>
        </button>
      `
    ).join("");

    const badgeCards = badges
      .map(
        (badge) => `
          <article class="checkin-badge-card ${badge.unlocked ? "is-unlocked" : ""}">
            <div class="checkin-badge-icon" aria-hidden="true">${badge.unlocked ? badge.icon : "🔒"}</div>
            <h4>${badge.name}</h4>
            <p>${badge.description}</p>
            <div
              class="checkin-badge-progress"
              role="progressbar"
              aria-valuemin="0"
              aria-valuemax="${badge.target}"
              aria-valuenow="${badge.shownValue}"
              aria-label="${badge.name}"
            >
              <span style="width:${badge.percent}%"></span>
            </div>
            <div class="checkin-badge-status">
              ${
                badge.unlocked
                  ? `✓ ${text("Unlocked", "已解锁")}`
                  : `${badge.shownValue}/${badge.target}`
              }
            </div>
          </article>
        `
      )
      .join("");

    const leaderboardRows =
      leaderboard.length > 0
        ? leaderboard
            .map(
              (entry) => `
                <li class="checkin-leader-row ${entry.isCurrentUser ? "is-current-user" : ""}">
                  <span class="checkin-leader-rank checkin-rank-${entry.rank}" aria-label="${text(`Rank ${entry.rank}`, `第 ${entry.rank} 名`)}">
                    ${entry.rank}
                  </span>
                  <button
                    type="button"
                    class="checkin-leader-user"
                    data-checkin-profile="${window.SZUUI.escapeHtml(entry.user.id)}"
                  >
                    ${window.SZUUI.renderAvatar(entry.user, "avatar-sm")}
                    <span class="checkin-leader-copy">
                      <strong>
                        ${window.SZUUI.escapeHtml(entry.user.nickname)}
                        ${entry.isCurrentUser ? `<em>${text("You", "我")}</em>` : ""}
                      </strong>
                      <span>
                        🔥 ${entry.streak.current}${text("d", "天")} ·
                        ${entry.data.dates.length} ${text("checks", "次签到")}
                      </span>
                    </span>
                  </button>
                  <div class="checkin-leader-score">
                    <strong>${entry.data.points}</strong>
                    <span>${text("pts", "分")}</span>
                  </div>
                </li>
              `
            )
            .join("")
        : `<li class="checkin-leader-empty">${text("No student records yet.", "暂无学生签到记录。")}</li>`;

    const quoteRecord = getDailyQuoteRecord(me.id, today, data);
    const unlockedBadgeCount = badges.filter((badge) => badge.unlocked).length;

    container.innerHTML = `
      <section class="checkin-page" aria-labelledby="checkinPageTitle">
        <header class="checkin-hero">
          <div class="checkin-hero-copy">
            <span class="checkin-hero-kicker">${text("SZU PULSE · DAILY RITUAL", "SZU PULSE · 每日仪式")}</span>
            <h2 id="checkinPageTitle">📅 ${text("Daily Campus Check-in", "每日校园签到")}</h2>
            <p>${streakMessage}</p>
            <div class="checkin-hero-meta">
              <span>🔥 ${text(`${streak.current}-day streak`, `连续 ${streak.current} 天`)}</span>
              <span>💎 ${data.points} ${text("points", "积分")}</span>
            </div>
          </div>
          <div class="checkin-hero-action">
            <button
              type="button"
              class="btn btn-light checkin-action-btn ${checkedToday ? "is-done" : ""}"
              id="doCheckinBtn"
            >
              ${
                checkedToday
                  ? `✓ ${text("Checked In Today", "今日已签到")}`
                  : `✨ ${text("Check In Today · +10", "今日签到 · +10")}`
              }
            </button>
            <span>${text("7-day milestone bonus: +20", "连续满 7 天额外奖励 +20")}</span>
          </div>
        </header>

        <section class="checkin-stats-grid" aria-label="${text("Check-in statistics", "签到统计")}">
          <article class="card checkin-stat-card">
            <span class="checkin-stat-icon" aria-hidden="true">🔥</span>
            <div>
              <strong>${streak.current}</strong>
              <span>${text("Current Streak", "当前连续")}</span>
            </div>
          </article>
          <article class="card checkin-stat-card">
            <span class="checkin-stat-icon" aria-hidden="true">🏔️</span>
            <div>
              <strong>${streak.longest}</strong>
              <span>${text("Longest Streak", "历史最长")}</span>
            </div>
          </article>
          <article class="card checkin-stat-card">
            <span class="checkin-stat-icon" aria-hidden="true">📆</span>
            <div>
              <strong>${currentMonthCheckins}</strong>
              <span>${text("This Month", "本月签到")}</span>
            </div>
          </article>
          <article class="card checkin-stat-card">
            <span class="checkin-stat-icon" aria-hidden="true">💎</span>
            <div>
              <strong>${data.points}</strong>
              <span>${text("Campus Points", "校园积分")}</span>
            </div>
          </article>
        </section>

        <details class="card checkin-card checkin-weekly-card checkin-collapsible" id="checkinWeeklyPanel">
          <summary class="checkin-collapsible-summary">
            <span class="checkin-collapsible-heading">
              <span class="checkin-section-eyebrow">${text("WEEKLY RECAP", "每周回顾")}</span>
              <span class="checkin-collapsible-title" id="checkinWeeklyTitle">🗓️ ${text("Your week at a glance", "本周签到回顾")}</span>
            </span>
            <span class="checkin-collapsible-meta">
              <span class="checkin-collapsible-hint">
                <span class="checkin-collapsible-hint-closed">${text("Click to view weekly recap", "点击查看每周回顾")}</span>
                <span class="checkin-collapsible-hint-open">${text("Click to collapse", "点击收起")}</span>
              </span>
              <span class="checkin-section-count">
                ${text(`${weeklyRecap.checkedDays}/7 days`, `本周 ${weeklyRecap.checkedDays}/7 天`)}
              </span>
              <span class="checkin-collapsible-chevron" aria-hidden="true">⌄</span>
            </span>
          </summary>

          <div class="checkin-collapsible-body">
            <div class="checkin-week-range">
              ${weeklyRecap.startKey.slice(5).replace("-", "/")} — ${weeklyRecap.endKey.slice(5).replace("-", "/")}
            </div>
            <div class="checkin-week-strip" aria-label="${text("Current week check-in progress", "本周签到进度")}">
              ${weeklyDayCells}
            </div>

            <div class="checkin-weekly-metrics">
              <article class="checkin-weekly-metric">
                <span class="checkin-weekly-metric-icon" aria-hidden="true">✓</span>
                <div>
                  <strong>${weeklyRecap.checkedDays}/7</strong>
                  <span>${text("Days checked in", "本周签到天数")}</span>
                </div>
              </article>
              <article class="checkin-weekly-metric">
                <span class="checkin-weekly-metric-icon" aria-hidden="true">🎭</span>
                <div>
                  <strong>${weeklyFavoriteMood}</strong>
                  <span>${text("Most logged mood", "本周最常心情")}</span>
                </div>
              </article>
              <article class="checkin-weekly-metric">
                <span class="checkin-weekly-metric-icon" aria-hidden="true">🏅</span>
                <div>
                  <strong>${weeklyNextBadge}</strong>
                  <span>${text("Nearest achievement", "最接近的成就")}</span>
                </div>
              </article>
            </div>

            <p class="checkin-weekly-summary">${weeklySummary}</p>
          </div>
        </details>

        <section class="card card-pad checkin-card checkin-challenge-card ${checkedToday ? "" : "is-locked"} ${challengeCompleted ? "is-complete" : ""}" aria-labelledby="checkinChallengeTitle">
          <div class="checkin-section-heading">
            <div>
              <span class="checkin-section-eyebrow">${text("DAILY CAMPUS QUEST", "每日校园挑战")}</span>
              <h3 id="checkinChallengeTitle">🚀 ${text("Today's micro challenge", "今天的校园微挑战")}</h3>
            </div>
            <span class="checkin-section-count checkin-challenge-reward">
              +${CHALLENGE_REWARD} ${text("pts", "积分")}
            </span>
          </div>

          <div class="checkin-challenge-body">
            <span class="checkin-challenge-icon" aria-hidden="true">${todayChallenge.icon}</span>
            <div class="checkin-challenge-copy">
              <strong>${isChinese() ? todayChallenge.zh : todayChallenge.en}</strong>
              <p>
                ${
                  challengeCompleted
                    ? text(
                        "Challenge completed today. A new one arrives tomorrow.",
                        "今日挑战已完成，明天会解锁新的校园微挑战。"
                      )
                    : checkedToday
                      ? text(
                          "Complete it in real life, then mark it as finished.",
                          "在生活中完成后，回来点击按钮记录挑战成果。"
                        )
                      : text(
                          "Check in first to unlock today's challenge.",
                          "先完成今日签到，再解锁今天的校园微挑战。"
                        )
                }
              </p>
            </div>
            <button
              type="button"
              class="btn ${challengeCompleted ? "btn-secondary" : "btn-primary"} checkin-challenge-btn"
              id="completeChallengeBtn"
              ${!checkedToday || challengeCompleted ? "disabled" : ""}
            >
              ${
                challengeCompleted
                  ? `✓ ${text("Challenge completed", "今日挑战已完成")}`
                  : checkedToday
                    ? `✅ ${text("Complete challenge", "完成挑战")} · +${CHALLENGE_REWARD}`
                    : `🔒 ${text("Check in first", "签到后解锁")}`
              }
            </button>
          </div>

          <div class="checkin-challenge-footer">
            <span>
              ${text(
                `${Object.keys(data.challenges).length} challenges completed all-time`,
                `累计完成 ${Object.keys(data.challenges).length} 次校园微挑战`
              )}
            </span>
            <span>
              ${text(
                "Complete 7 to unlock Challenge Runner",
                "累计完成 7 次可解锁「挑战达人」徽章"
              )}
            </span>
          </div>
        </section>

        <section class="card card-pad checkin-card checkin-calendar-card" aria-labelledby="checkinCalendarTitle">
          <div class="checkin-section-heading">
            <div>
              <span class="checkin-section-eyebrow">${text("MONTHLY RHYTHM", "每月轨迹")}</span>
              <h3 id="checkinCalendarTitle">📆 ${calendar.monthLabel}</h3>
            </div>
            <div class="checkin-month-controls" aria-label="${text("Calendar month controls", "日历月份控制")}">
              <button
                type="button"
                class="checkin-calendar-btn"
                data-calendar-shift="-1"
                aria-label="${text("Previous month", "上个月")}"
              >
                ‹
              </button>
              ${
                calendarOffset !== 0
                  ? `<button type="button" class="checkin-calendar-today" data-calendar-shift="today">${text("This month", "回到本月")}</button>`
                  : ""
              }
              <button
                type="button"
                class="checkin-calendar-btn"
                data-calendar-shift="1"
                aria-label="${text("Next month", "下个月")}"
                ${!calendar.isPastMonth ? "disabled" : ""}
              >
                ›
              </button>
            </div>
          </div>

          <div class="checkin-attendance-row">
            <div>
              <strong>${calendar.attendancePercent}%</strong>
              <span>
                ${text(
                  `${calendar.eligibleChecked} of ${calendar.eligibleDays} eligible days`,
                  `本月截至今日已签到 ${calendar.eligibleChecked}/${calendar.eligibleDays} 天`
                )}
              </span>
            </div>
            <div
              class="checkin-progress-track checkin-attendance-track"
              role="progressbar"
              aria-valuemin="0"
              aria-valuemax="100"
              aria-valuenow="${calendar.attendancePercent}"
              aria-label="${text("Monthly attendance", "本月出勤率")}"
            >
              <span style="width:${calendar.attendancePercent}%"></span>
            </div>
          </div>

          <div class="checkin-weekdays" aria-hidden="true">
            ${weekdayLabels.map((label) => `<span>${label}</span>`).join("")}
          </div>
          <div class="checkin-calendar-grid" role="grid" aria-label="${calendar.monthLabel}">
            ${calendarCells}
          </div>
          <div class="checkin-calendar-legend" aria-hidden="true">
            <span><i class="checkin-legend-dot is-checked"></i>${text("Checked", "已签到")}</span>
            <span><i class="checkin-legend-dot is-today"></i>${text("Today", "今天")}</span>
            <span><i class="checkin-legend-dot is-future"></i>${text("Upcoming", "未到来")}</span>
            <span><i class="checkin-legend-dot is-mood"></i>${text("Mood recorded", "已记录心情")}</span>
          </div>

          ${
            selectedDayDetail
              ? `
                  <div class="checkin-day-detail" aria-live="polite">
                    <div class="checkin-day-detail-heading">
                      <div>
                        <span class="checkin-section-eyebrow">${text("DAY DETAILS", "当日详情")}</span>
                        <strong>${selectedDayDetail.dateLabel}</strong>
                      </div>
                      <span class="checkin-day-detail-status ${selectedDayDetail.checked ? "is-checked" : selectedDayDetail.future ? "is-future" : "is-missed"}">
                        ${selectedDayDetail.checked ? "✓" : selectedDayDetail.future ? "⏳" : "·"}
                        ${selectedDayDetail.checkinLabel}
                      </span>
                    </div>
                    <div class="checkin-day-detail-grid">
                      <article>
                        <span aria-hidden="true">📅</span>
                        <div>
                          <em>${text("Check-in", "签到状态")}</em>
                          <strong>${selectedDayDetail.checkinLabel}</strong>
                        </div>
                      </article>
                      <article>
                        <span aria-hidden="true">${selectedDayDetail.moodIcon}</span>
                        <div>
                          <em>${text("Mood", "当日心情")}</em>
                          <strong>${selectedDayDetail.moodLabel}</strong>
                        </div>
                      </article>
                      <article>
                        <span aria-hidden="true">${selectedDayDetail.challengeIcon}</span>
                        <div>
                          <em>${text("Challenge", "校园挑战")}</em>
                          <strong>${selectedDayDetail.challengeLabel}</strong>
                        </div>
                      </article>
                      <article>
                        <span aria-hidden="true">💎</span>
                        <div>
                          <em>${text("Points earned", "当日积分")}</em>
                          <strong>+${selectedDayDetail.points}</strong>
                        </div>
                      </article>
                    </div>
                  </div>
                `
              : `
                  <div class="checkin-day-detail is-empty">
                    <span aria-hidden="true">👆</span>
                    <strong>${text("Click a date to view its details", "点击月历中的日期查看当天详情")}</strong>
                  </div>
                `
          }
        </section>

        <div class="checkin-insight-grid">
          <section class="card card-pad checkin-card checkin-mood-card" aria-labelledby="checkinMoodTitle">
            <div class="checkin-section-heading">
              <div>
                <span class="checkin-section-eyebrow">${text("CAMPUS MOOD", "校园心情")}</span>
                <h3 id="checkinMoodTitle">🎭 ${text("How is your day?", "今天感觉如何？")}</h3>
              </div>
              <span class="checkin-mood-scroll-label">↕ ${text("Scroll for more", "上下滑动查看更多")}</span>
            </div>
            <div class="checkin-mood-grid" aria-label="${text("Scrollable campus mood choices", "可滑动的校园心情选项")}">${moodButtons}</div>
            <button
              type="button"
              class="checkin-custom-mood-toggle ${currentCustomMood ? "is-selected" : ""} ${currentCustomMood ? `checkin-mood-tone-${customToneValue}` : ""}"
              id="toggleCustomMoodBtn"
              aria-expanded="${customMoodEditorOpen ? "true" : "false"}"
              aria-controls="customMoodEditor"
            >
              <span class="checkin-custom-mood-toggle-icon" aria-hidden="true">${currentCustomMood ? window.SZUUI.escapeHtml(currentCustomMood.icon) : "＋"}</span>
              <span class="checkin-custom-mood-toggle-copy">
                <strong>${customToggleLabel}</strong>
                <span>${currentCustomMood ? text("My custom campus status", "我的自定义校园状态") : text("Icon + text + color", "图标 + 文字 + 颜色")}</span>
              </span>
              <span class="checkin-custom-mood-chevron" aria-hidden="true">${customMoodEditorOpen ? "⌃" : "⌄"}</span>
            </button>

            <form class="checkin-custom-mood-editor ${customMoodEditorOpen ? "is-open" : ""}" id="customMoodEditor" ${customMoodEditorOpen ? "" : "hidden"}>
              <div class="checkin-custom-status-preview checkin-mood-tone-${customToneValue}" id="customMoodPreview">
                <span class="checkin-custom-preview-icon" id="customMoodPreviewIcon" aria-hidden="true">${window.SZUUI.escapeHtml(customIconValue)}</span>
                <span class="checkin-custom-preview-copy">
                  <em>${text("LIVE PREVIEW", "实时预览")}</em>
                  <strong id="customMoodPreviewText">
                    ${customTextValue ? window.SZUUI.escapeHtml(customTextValue) : text("Your status preview", "你的状态预览")}
                  </strong>
                </span>
              </div>

              <div class="checkin-custom-field">
                <span class="checkin-custom-label">${text("Choose an icon", "选择状态图标")}</span>
                <div class="checkin-custom-icon-grid">
                  ${customIconButtons}
                  <label class="checkin-custom-icon-input">
                    <span class="sr-only">${text("Custom icon", "自定义图标")}</span>
                    <input
                      type="text"
                      id="customMoodIcon"
                      maxlength="4"
                      value="${window.SZUUI.escapeHtml(customIconValue)}"
                      autocomplete="off"
                      aria-label="${text("Type a custom emoji", "输入自定义表情")}"
                    />
                  </label>
                </div>
              </div>

              <label class="checkin-custom-field" for="customMoodText">
                <span class="checkin-custom-label">${text("Write your status", "写下自己的状态")}</span>
                <span class="checkin-custom-text-wrap">
                  <input
                    type="text"
                    id="customMoodText"
                    maxlength="16"
                    value="${window.SZUUI.escapeHtml(customTextValue)}"
                    placeholder="${text("e.g. Building the final project", "例如：正在赶 Web 大作业")}"
                    autocomplete="off"
                  />
                  <span class="checkin-custom-counter" id="customMoodCounter">${customTextLength}/16</span>
                </span>
              </label>

              <div class="checkin-custom-field">
                <span class="checkin-custom-label">${text("Pick a status color", "选择状态颜色")}</span>
                <div class="checkin-custom-tone-grid">${customToneButtons}</div>
                <input type="hidden" id="customMoodTone" value="${customToneValue}" />
              </div>

              <div class="checkin-custom-actions">
                <button type="button" class="btn btn-ghost btn-sm" id="cancelCustomMoodBtn">
                  ${text("Cancel", "取消")}
                </button>
                <button type="submit" class="btn btn-primary btn-sm" id="saveCustomMoodBtn">
                  ${text("Save custom status", "保存自定义状态")}
                </button>
              </div>
            </form>
          </section>

          <section class="card card-pad checkin-card checkin-quote-card ${checkedToday ? "" : "is-locked"}" aria-labelledby="checkinQuoteTitle">
            <div class="checkin-section-heading">
              <div>
                <span class="checkin-section-eyebrow">${text("DAILY HEALING", "每日疗愈")}</span>
                <h3 id="checkinQuoteTitle">✨ ${text("A gentle note for today", "今天也抱抱自己")}</h3>
              </div>
            </div>
            ${
              checkedToday
                ? `
                    <blockquote class="checkin-quote">
                      <span>“${window.SZUUI.escapeHtml(isChinese() ? quoteRecord.quote.zh : quoteRecord.quote.en)}”</span>
                      <cite>— ${window.SZUUI.escapeHtml(isChinese() ? quoteRecord.quote.authorZh : quoteRecord.quote.authorEn)}</cite>
                    </blockquote>
                  `
                : `
                    <div class="checkin-quote-locked">
                      <span aria-hidden="true">🔒</span>
                      <strong>${text("Your note is waiting", "今日语录等待解锁")}</strong>
                      <p>${text("Check in today to reveal it.", "完成今天的签到后即可查看。")}</p>
                    </div>
                  `
            }

            <div class="checkin-oracle" aria-labelledby="checkinOracleTitle">
              <div class="checkin-oracle-heading">
                <span>✦ ${text("MYSTIC LITTLE TOOL", "玄学小工具")}</span>
                <strong id="checkinOracleTitle">🪙 ${text("Yes / No Coin", "是否币")}</strong>
              </div>
              <div class="checkin-oracle-body">
                <button
                  type="button"
                  class="checkin-oracle-coin"
                  id="flipOracleCoin"
                  aria-label="${text("Flip the Yes or No coin", "点击是否币，随机得到 YES 或 NO")}"
                >
                  <span class="checkin-oracle-coin-shine" aria-hidden="true"></span>
                  <span class="checkin-oracle-coin-text" id="oracleCoinText">?</span>
                </button>
                <div class="checkin-oracle-copy">
                  <strong>${text("Cannot decide? Give it a flip.", "遇事不决，就抛一下")}</strong>
                  <p id="oracleMessage" aria-live="polite">
                    ${text("Let today's little luck decide for you.", "交给今天的随机好运，硬币停下就是答案。")}
                  </p>
                  <span>${text("Tap the coin · For fun", "点击硬币 · 仅供娱乐")}</span>
                </div>
              </div>
            </div>
          </section>
        </div>

        <details class="card checkin-card checkin-collapsible" id="checkinBadgesPanel">
          <summary class="checkin-collapsible-summary">
            <span class="checkin-collapsible-heading">
              <span class="checkin-section-eyebrow">${text("ACHIEVEMENT WALL", "校园成就墙")}</span>
              <span class="checkin-collapsible-title" id="checkinBadgesTitle">🏅 ${text("Campus Achievements", "校园成就徽章")}</span>
            </span>
            <span class="checkin-collapsible-meta">
              <span class="checkin-collapsible-hint">
                <span class="checkin-collapsible-hint-closed">${text("Click to view achievements", "点击查看成就墙")}</span>
                <span class="checkin-collapsible-hint-open">${text("Click to collapse", "点击收起")}</span>
              </span>
              <span class="checkin-section-count">
                ${unlockedBadgeCount}/${badges.length} ${text("unlocked", "已解锁")}
              </span>
              <span class="checkin-collapsible-chevron" aria-hidden="true">⌄</span>
            </span>
          </summary>
          <div class="checkin-collapsible-body">
            <div class="checkin-badge-shelf">${badgeCards}</div>
          </div>
        </details>

        <details class="card checkin-card checkin-collapsible" id="checkinLeaderboardPanel">
          <summary class="checkin-collapsible-summary">
            <span class="checkin-collapsible-heading">
              <span class="checkin-section-eyebrow">${text("CAMPUS STREAK BOARD", "校园全勤榜")}</span>
              <span class="checkin-collapsible-title" id="checkinLeaderboardTitle">🏆 ${text("Campus Leaderboard", "校园签到积分榜")}</span>
            </span>
            <span class="checkin-collapsible-meta">
              <span class="checkin-collapsible-hint">
                <span class="checkin-collapsible-hint-closed">${text("Click to view leaderboard", "点击查看排行榜")}</span>
                <span class="checkin-collapsible-hint-open">${text("Click to collapse", "点击收起")}</span>
              </span>
              <span class="checkin-section-count">${text("Top 10", "前 10 名")}</span>
              <span class="checkin-collapsible-chevron" aria-hidden="true">⌄</span>
            </span>
          </summary>
          <div class="checkin-collapsible-body">
            <ol class="checkin-leaderboard">${leaderboardRows}</ol>
          </div>
        </details>
      </section>
    `;

    const moodScroller = container.querySelector(".checkin-mood-grid");
    const selectedMoodButton = moodScroller
      ? moodScroller.querySelector(".checkin-mood-btn.is-selected")
      : null;
    if (moodScroller && selectedMoodButton) {
      moodScroller.scrollTop = Math.max(0, selectedMoodButton.offsetTop - 6);
    }

    const oracleCoin = container.querySelector("#flipOracleCoin");
    if (oracleCoin) {
      const oracleCoinText = oracleCoin.querySelector("#oracleCoinText");
      const oracleMessage = container.querySelector("#oracleMessage");
      const reducedMotion =
        typeof window.matchMedia === "function" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      let oracleFlipping = false;

      oracleCoin.addEventListener("click", () => {
        if (oracleFlipping) return;
        oracleFlipping = true;
        oracleCoin.disabled = true;
        oracleCoin.classList.remove("is-yes", "is-no");
        oracleCoin.classList.add("is-flipping");
        oracleCoinText.textContent = "?";
        oracleMessage.textContent = text(
          "The coin is spinning...",
          "硬币正在旋转，答案马上揭晓……"
        );

        let randomBit = Math.floor(Math.random() * 2);
        if (window.crypto && typeof window.crypto.getRandomValues === "function") {
          const randomValue = new Uint32Array(1);
          window.crypto.getRandomValues(randomValue);
          randomBit = randomValue[0] % 2;
        }
        const answer = randomBit === 0 ? "YES" : "NO";

        window.setTimeout(() => {
          if (!oracleCoin.isConnected) return;
          oracleCoin.classList.remove("is-flipping");
          oracleCoin.classList.add(answer === "YES" ? "is-yes" : "is-no");
          oracleCoinText.textContent = answer;
          oracleMessage.textContent =
            answer === "YES"
              ? text(
                  "YES · Give it a try. Be a brave little sheep today.",
                  "YES · 那就去试试看，今天继续做勇敢的小羊。"
                )
              : text(
                  "NO · Take a pause. Not deciding yet is also okay.",
                  "NO · 先缓一缓，暂时不做决定也没关系。"
                );
          oracleCoin.disabled = false;
          oracleCoin.setAttribute(
            "aria-label",
            text(
              `The coin answered ${answer}. Tap to flip again.`,
              `硬币结果是 ${answer}，点击可再抛一次。`
            )
          );
          oracleFlipping = false;
        }, reducedMotion ? 80 : 1150);
      });
    }

    const checkinButton = container.querySelector("#doCheckinBtn");
    if (checkinButton) {
      checkinButton.addEventListener("click", () => {
        const latestData = normalizeCheckinData(api.getCheckinData(me.id));
        if (latestData.dates.includes(today)) {
          api.toast(
            text("You already checked in today. Come back tomorrow!", "今天已经签到过了，明天再来吧！"),
            "info"
          );
          return;
        }

        const beforeStreak = calculateStreak(latestData.dates, today);
        const beforeBadges = buildBadges(latestData, beforeStreak);
        const nextDates = Array.from(new Set([...latestData.dates, today])).sort();
        const afterStreak = calculateStreak(nextDates, today);
        const bonus = afterStreak.current === 7 && beforeStreak.current < 7 ? 20 : 0;
        const newQuote = chooseNewQuote(me.id, today, latestData, `${Date.now()}-${nextDates.length}`);
        const nextData = {
          dates: nextDates,
          points: latestData.points + 10 + bonus,
          moods: { ...latestData.moods },
          challenges: { ...latestData.challenges },
          quotes: {
            ...latestData.quotes,
            [today]: newQuote.index
          }
        };
        const afterBadges = buildBadges(nextData, afterStreak);
        const newlyUnlocked = afterBadges.filter(
          (badge) => badge.unlocked && !beforeBadges.some((before) => before.id === badge.id && before.unlocked)
        );

        calendarOffset = 0;
        selectedCalendarDate = today;
        api.saveCheckinData(me.id, nextData);
        launchConfetti();
        api.toast(
          bonus > 0
            ? text("Checked in! +10 points and a 7-day bonus of +20.", "签到成功！+10 积分，并解锁连续 7 天额外 +20。")
            : text("Checked in! +10 campus points.", "签到成功！获得 10 校园积分。"),
          "success"
        );

        if (newlyUnlocked.length > 0) {
          api.toast(
            `${text("Badge unlocked", "解锁徽章")}：${newlyUnlocked.map((badge) => badge.name).join("、")}`,
            "info"
          );
        }

        window.SZUUI.renderAll();
        window.setTimeout(() => showQuotePopup(me.id, today, nextData), 140);
      });
    }

    const challengeButton = container.querySelector("#completeChallengeBtn");
    if (challengeButton) {
      challengeButton.addEventListener("click", () => {
        const latestData = normalizeCheckinData(api.getCheckinData(me.id));
        if (!latestData.dates.includes(today)) {
          api.toast(
            text("Check in today before completing the daily challenge.", "请先完成今日签到，再完成校园微挑战。"),
            "info"
          );
          return;
        }

        const currentChallenge = getDailyChallenge(me.id, today);
        const existing = latestData.challenges[today];
        if (existing && existing.id === currentChallenge.id) {
          api.toast(
            text("Today's challenge is already completed!", "今天的校园微挑战已经完成了！"),
            "info"
          );
          return;
        }

        const beforeStreak = calculateStreak(latestData.dates, today);
        const beforeBadges = buildBadges(latestData, beforeStreak);
        const nextData = {
          dates: [...latestData.dates],
          points: latestData.points + CHALLENGE_REWARD,
          moods: { ...latestData.moods },
          quotes: { ...latestData.quotes },
          challenges: {
            ...latestData.challenges,
            [today]: {
              id: currentChallenge.id,
              completedAt: Date.now()
            }
          }
        };
        const afterBadges = buildBadges(nextData, beforeStreak);
        const newlyUnlocked = afterBadges.filter(
          (badge) => badge.unlocked && !beforeBadges.some((before) => before.id === badge.id && before.unlocked)
        );

        api.saveCheckinData(me.id, nextData);
        launchConfetti();
        api.toast(
          text(
            `Challenge complete! +${CHALLENGE_REWARD} campus points.`,
            `校园微挑战完成！获得 ${CHALLENGE_REWARD} 校园积分。`
          ),
          "success"
        );
        if (newlyUnlocked.length > 0) {
          api.toast(
            `${text("Badge unlocked", "解锁徽章")}：${newlyUnlocked.map((badge) => badge.name).join("、")}`,
            "info"
          );
        }
        window.SZUUI.renderAll();
      });
    }

    container.querySelectorAll("[data-checkin-mood]").forEach((button) => {
      button.addEventListener("click", () => {
        const moodId = button.dataset.checkinMood;
        if (!MOOD_IDS.has(moodId)) return;

        const latestData = normalizeCheckinData(api.getCheckinData(me.id));
        customMoodEditorOpen = false;
        latestData.moods[today] = moodId;
        api.saveCheckinData(me.id, latestData);
        api.toast(text("Today's campus mood has been saved.", "今日校园心情已保存。"), "success");
        window.SZUUI.renderAll();
      });
    });

    const customMoodToggle = container.querySelector("#toggleCustomMoodBtn");
    if (customMoodToggle) {
      customMoodToggle.addEventListener("click", () => {
        customMoodEditorOpen = !customMoodEditorOpen;
        window.SZUUI.renderAll();
        if (customMoodEditorOpen) {
          const textInput = document.getElementById("customMoodText");
          if (textInput) {
            textInput.focus();
            textInput.setSelectionRange(textInput.value.length, textInput.value.length);
          }
        }
      });
    }

    const customMoodForm = container.querySelector("#customMoodEditor");
    if (customMoodForm) {
      const iconInput = customMoodForm.querySelector("#customMoodIcon");
      const textInput = customMoodForm.querySelector("#customMoodText");
      const counter = customMoodForm.querySelector("#customMoodCounter");
      const toneInput = customMoodForm.querySelector("#customMoodTone");
      const preview = customMoodForm.querySelector("#customMoodPreview");
      const previewIcon = customMoodForm.querySelector("#customMoodPreviewIcon");
      const previewText = customMoodForm.querySelector("#customMoodPreviewText");
      const previewPlaceholder = text("Your status preview", "你的状态预览");

      const updatePreview = () => {
        if (!preview || !previewIcon || !previewText) return;
        const iconParts = Array.from((iconInput && iconInput.value.trim()) || "");
        previewIcon.textContent = iconParts[0] || "✨";
        previewText.textContent = (textInput && textInput.value.trim()) || previewPlaceholder;
        CUSTOM_MOOD_TONES.forEach((toneOption) => {
          preview.classList.remove(`checkin-mood-tone-${toneOption.id}`);
        });
        const tone = toneInput && CUSTOM_MOOD_TONE_IDS.has(toneInput.value)
          ? toneInput.value
          : CUSTOM_MOOD_TONES[0].id;
        preview.classList.add(`checkin-mood-tone-${tone}`);
      };

      const updateCounter = () => {
        if (!counter || !textInput) return;
        counter.textContent = `${Array.from(textInput.value).length}/16`;
        updatePreview();
      };

      if (textInput) textInput.addEventListener("input", updateCounter);

      customMoodForm.querySelectorAll("[data-custom-mood-icon]").forEach((button) => {
        button.addEventListener("click", () => {
          const icon = button.dataset.customMoodIcon;
          if (!iconInput || !icon) return;
          iconInput.value = icon;
          customMoodForm.querySelectorAll("[data-custom-mood-icon]").forEach((option) => {
            const selected = option === button;
            option.classList.toggle("is-selected", selected);
            option.setAttribute("aria-pressed", selected ? "true" : "false");
          });
          updatePreview();
        });
      });

      if (iconInput) {
        iconInput.addEventListener("input", () => {
          customMoodForm.querySelectorAll("[data-custom-mood-icon]").forEach((option) => {
            option.classList.remove("is-selected");
            option.setAttribute("aria-pressed", "false");
          });
          updatePreview();
        });
      }

      customMoodForm.querySelectorAll("[data-custom-mood-tone]").forEach((button) => {
        button.addEventListener("click", () => {
          const tone = button.dataset.customMoodTone;
          if (!toneInput || !CUSTOM_MOOD_TONE_IDS.has(tone)) return;
          toneInput.value = tone;
          customMoodForm.querySelectorAll("[data-custom-mood-tone]").forEach((option) => {
            const selected = option === button;
            option.classList.toggle("is-selected", selected);
            option.setAttribute("aria-pressed", selected ? "true" : "false");
          });
          updatePreview();
        });
      });

      const cancelCustomMood = customMoodForm.querySelector("#cancelCustomMoodBtn");
      if (cancelCustomMood) {
        cancelCustomMood.addEventListener("click", () => {
          customMoodEditorOpen = false;
          window.SZUUI.renderAll();
        });
      }

      customMoodForm.addEventListener("submit", (event) => {
        event.preventDefault();

        const iconParts = Array.from((iconInput && iconInput.value.trim()) || "");
        const textValue = ((textInput && textInput.value) || "").trim();
        const textParts = Array.from(textValue);
        const tone = toneInput && CUSTOM_MOOD_TONE_IDS.has(toneInput.value)
          ? toneInput.value
          : CUSTOM_MOOD_TONES[0].id;

        if (iconParts.length === 0) {
          api.toast(text("Choose or type an icon first.", "请先选择或输入一个状态图标。"), "error");
          if (iconInput) iconInput.focus();
          return;
        }
        if (textParts.length === 0) {
          api.toast(text("Write a short status first.", "请填写自定义状态内容。"), "error");
          if (textInput) textInput.focus();
          return;
        }
        if (textParts.length > 16) {
          api.toast(text("Keep the status within 16 characters.", "自定义状态最多 16 个字。"), "error");
          if (textInput) textInput.focus();
          return;
        }

        const latestData = normalizeCheckinData(api.getCheckinData(me.id));
        latestData.moods[today] = {
          type: "custom",
          icon: iconParts[0],
          text: textParts.join(""),
          tone
        };
        api.saveCheckinData(me.id, latestData);
        customMoodEditorOpen = false;
        api.toast(text("Your custom campus status has been saved.", "自定义校园状态已保存。"), "success");
        window.SZUUI.renderAll();
      });
    }

    container.querySelectorAll("[data-checkin-date]").forEach((button) => {
      button.addEventListener("click", () => {
        const dateKey = button.dataset.checkinDate;
        if (!isValidDateKey(dateKey)) return;
        selectedCalendarDate = dateKey;
        window.SZUUI.renderAll();
      });
    });

    container.querySelectorAll("[data-calendar-shift]").forEach((button) => {
      button.addEventListener("click", () => {
        if (button.dataset.calendarShift === "today") {
          calendarOffset = 0;
          selectedCalendarDate = today;
        } else {
          const delta = Number(button.dataset.calendarShift);
          calendarOffset = Math.min(0, calendarOffset + delta);
          selectedCalendarDate = calendarOffset === 0 ? today : null;
        }
        window.SZUUI.renderAll();
      });
    });

    container.querySelectorAll("[data-checkin-profile]").forEach((button) => {
      button.addEventListener("click", () => {
        const userId = button.dataset.checkinProfile;
        if (userId) api.openProfile(userId);
      });
    });
  }

  window.SZUCheckinModule = {
    renderSidebarWidget,
    renderPage,
    calculateStreak
  };
})();
