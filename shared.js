(function () {
  if (!('scrollRestoration' in history)) return;
  history.scrollRestoration = 'manual';
  const key = 'isa-scroll:' + location.pathname + location.search;
  const save = () => { try { sessionStorage.setItem(key, String(window.scrollY)); } catch (e) {} };
  window.addEventListener('pagehide', save);
  document.addEventListener('click', e => { if (e.target.closest('a[href]')) save(); }, true);
  const nav = performance.getEntriesByType('navigation')[0];
  let y = 0;
  try { y = parseInt(sessionStorage.getItem(key), 10) || 0; } catch (e) {}
  if (!y || !nav || nav.type !== 'back_forward') return;
  const t0 = Date.now();
  (function try_() {
    const maxY = document.documentElement.scrollHeight - window.innerHeight;
    if (maxY >= y - 2 || Date.now() - t0 > 4000) { window.scrollTo(0, Math.min(y, Math.max(maxY, 0))); return; }
    setTimeout(try_, 80);
  })();
})();

const GUILD_ID = '1507774799194099903';
const INVITE_CODE = 'CMDSKwTBnm';

async function injectInclude(placeholderId, url) {
  const placeholder = document.getElementById(placeholderId);
  if (!placeholder) return;
  try {
    const res = await fetch(url);
    placeholder.outerHTML = await res.text();
  } catch (e) {
    console.warn(`${url} failed to load`, e);
  }
}

(async function injectLayout() {
  // nav.html and footer.html are shared across every page, so both are
  // fetched and injected here before any code that depends on their
  // markup (navbar scroll state, footer links, etc.) runs.
  await Promise.all([
    injectInclude('nav-placeholder', '/nav.html'),
    injectInclude('footer-placeholder', '/footer.html'),
  ]);

  const navbar = document.getElementById('navbar');
  if (navbar) {
    function updateNavbar() {
      navbar.classList.toggle('scrolled', window.scrollY > 30);
    }
    window.addEventListener('scroll', updateNavbar, { passive: true });
    updateNavbar();
  }

  const burger = document.getElementById('burger');
  const navLinks = document.getElementById('nav-links');
  if (burger && navLinks) {
    burger.addEventListener('click', () => navLinks.classList.toggle('open'));
    navLinks.querySelectorAll('a').forEach(a => {
      a.addEventListener('click', () => navLinks.classList.remove('open'));
    });
  }

  initNavLaunches();
  initNavOpportunities();
  initNavStarship();
  initNavNewDots();
  initLogoCursorEgg();

  const currentPath = new URL(window.location.href).pathname.replace(/\/$/, '/index.html');
  document.querySelectorAll('.nav-links a').forEach(a => {
    const href = a.getAttribute('href');
    if (!href || href.startsWith('http') || href.startsWith('#')) return;
    const targetPath = new URL(href, window.location.href).pathname.replace(/\/$/, '/index.html');
    if (targetPath === currentPath && !a.id) a.classList.add('active');
  });

  // footer.html has just been injected above, so footer-link population
  // and the credit line must run here, not at top-level script scope.
  injectSocialLinks();
  injectFooterCredit();
})();

const LAUNCH_SB_URL = 'https://fqvghuvmgswegirgitom.supabase.co';
const LAUNCH_SB_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZxdmdodXZtZ3N3ZWdpcmdpdG9tIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODExMTI4MTAsImV4cCI6MjA5NjY4ODgxMH0.7tKrak3ANnnhp4pISK2ythPdCt557vMACUhpQsqWn0s';
const NAV_LAUNCHES_LIMIT = 3;

// ---------------------------------------------------------------------
// "New" badge tracking — no created_at column exists on missions/
// launches/news, so recency is inferred from auto-increment `id`
// (rows are always created with `order=id` ascending, same as every
// list on the site already sorts by). Per visitor, per category
// (missions/launches/news), we remember the highest id seen so far in
// localStorage; anything with a bigger id than that is "new" and gets
// badged. If nothing has ever been marked seen yet (fresh browser, or
// right after this feature shipped), everything counts as unseen —
// that's what actually surfaces a just-added item as "New" the first
// time someone checks. Call isaGetNewIds(category, ids) once per page
// load, right after fetching a list — it both returns the new ones AND
// marks them seen for next time.
// ---------------------------------------------------------------------
function isaGetNewIds(category, ids) {
  const key = `isa_seen_v2_${category}_maxid`;
  let lastSeen = 0;
  try {
    const raw = localStorage.getItem(key);
    if (raw !== null && raw !== '') {
      const parsed = parseInt(raw, 10);
      if (!isNaN(parsed)) lastSeen = parsed;
    }
  } catch (e) {}

  const numericIds = (ids || [])
    .map(id => Number(id))
    .filter(id => !isNaN(id));
  const maxId = numericIds.length ? Math.max(...numericIds) : null;

  const newIds = new Set();
  numericIds.forEach(id => { if (id > lastSeen) newIds.add(id); });

  if (maxId !== null) {
    const nextSeen = Math.max(lastSeen, maxId);
    try { localStorage.setItem(key, String(nextSeen)); } catch (e) {}
  }

  return newIds;
}

// Non-destructive version for the nav dots below: checks whether a
// category has anything newer than what's already been marked seen,
// WITHOUT updating the seen marker (only actually visiting the page,
// via isaGetNewIds above, marks things seen).
function isaPeekHasNew(category, ids) {
  const key = `isa_seen_v2_${category}_maxid`;
  let lastSeen = 0;
  try {
    const raw = localStorage.getItem(key);
    if (raw !== null && raw !== '') {
      const parsed = parseInt(raw, 10);
      if (!isNaN(parsed)) lastSeen = parsed;
    }
  } catch (e) {}
  return (ids || []).some(id => Number(id) > lastSeen);
}

// Small dot on the Projects/Launches/News nav links when that section
// has something new the visitor hasn't opened yet. Skips the section
// matching the current page, since you're already looking at it there.
const NAV_NEW_SECTIONS = [
  { table: 'missions', selector: '[data-nav-new-for="missions"]', selfPaths: ['/', '/index.html', '/hardware.html'] },
  { table: 'programs', selector: '[data-nav-new-for="programs"]', selfPaths: ['/missions.html'] },
  { table: 'launches', selector: '[data-nav-new-for="launches"]', selfPaths: ['/launches.html'] },
  { table: 'news',     selector: '[data-nav-new-for="news"]',     selfPaths: ['/news.html'] },
];

async function initNavNewDots() {
  const path = window.location.pathname.replace(/\/$/, '/index.html') || '/index.html';
  const headers = { apikey: LAUNCH_SB_KEY, Authorization: `Bearer ${LAUNCH_SB_KEY}` };

  await Promise.all(NAV_NEW_SECTIONS.map(async (cfg) => {
    const dot = document.querySelector(cfg.selector);
    if (!dot) return;
    if (cfg.selfPaths.includes(path)) return;

    try {
      const rows = await fetch(`${LAUNCH_SB_URL}/rest/v1/${cfg.table}?select=id`, { headers })
        .then(r => r.ok ? r.json() : []);
      const ids = (Array.isArray(rows) ? rows : []).map(r => r.id);
      if (isaPeekHasNew(cfg.table, ids)) dot.classList.add('show');
    } catch (e) {}
  }));
}

function navEscHtml(str) {
  return String(str || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

function navLaunchStatusClass(s) {
  const map = { scheduled:'nav-launch-status-scheduled', upcoming:'nav-launch-status-upcoming',
                delayed:'nav-launch-status-delayed', completed:'nav-launch-status-completed', scrubbed:'nav-launch-status-scrubbed' };
  return map[s] || 'nav-launch-status-scheduled';
}

function navPad2(n) { return String(n).padStart(2, '0'); }

/** Parse free-text launch dates: ISO, "Q1 2027", "2027", "H1 2027", etc. */
function navParseFlexibleDate(raw) {
  if (!raw) return { sortKey: null, isExact: false, label: '' };
  const s = String(raw).trim();
  const d = new Date(s);
  if (!isNaN(d.getTime()) && /^\d{4}/.test(s) && (s.includes('-') || s.includes('T') || s.length >= 10)) {
    return { sortKey: d.getTime(), isExact: /T|\d{1,2}:\d{2}/.test(s) || s.length >= 10, label: s };
  }
  let m = s.match(/^(?:NET\s+)?(\d{4})$/i);
  if (m) return { sortKey: Date.UTC(+m[1], 0, 1), isExact: false, label: s };
  m = s.match(/^(?:NET\s+)?(?:Q([1-4])\s*(\d{4})|(\d{4})\s*Q([1-4])|Q([1-4]))$/i);
  if (m) {
    const q = +(m[1] || m[4] || m[5]);
    const y = +(m[2] || m[3] || new Date().getUTCFullYear());
    return { sortKey: Date.UTC(y, (q - 1) * 3, 1), isExact: false, label: s };
  }
  m = s.match(/^(?:NET\s+)?H([12])\s*(\d{4})$/i);
  if (m) return { sortKey: Date.UTC(+m[2], +m[1] === 1 ? 0 : 6, 1), isExact: false, label: s };
  return { sortKey: null, isExact: false, label: s };
}

function navFormatDateLabel(raw) {
  const parsed = navParseFlexibleDate(raw);
  if (!parsed.label && !raw) return 'TBD';
  if (!parsed.isExact) return parsed.label || String(raw);
  const d = new Date(parsed.sortKey);
  if (isNaN(d.getTime())) return parsed.label || String(raw);
  return d.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
}

function navCountdownStr(dateIso) {
  if (!dateIso) return null;
  const parsed = navParseFlexibleDate(dateIso);
  if (!parsed.isExact || parsed.sortKey == null) return null;
  const target = parsed.sortKey;
  if (isNaN(target)) return null;
  const diffMs = target - Date.now();
  const sign = diffMs >= 0 ? 'T-' : 'T+';
  const abs = Math.abs(diffMs);
  const totalHours = Math.floor(abs / 3600000);
  const mins = Math.floor((abs % 3600000) / 60000);
  const secs = Math.floor((abs % 60000) / 1000);
  return `${sign}${navPad2(totalHours)}:${navPad2(mins)}:${navPad2(secs)}`;
}

function updateNavCountdowns() {
  document.querySelectorAll('[data-nav-countdown]').forEach(el => {
    const str = navCountdownStr(el.dataset.navCountdown);
    if (str) el.textContent = str;
  });
}
setInterval(updateNavCountdowns, 1000);

function setNavLaunchesVisible(listEl, on) {
  const widget = listEl && listEl.closest('#nav-launches');
  if (!widget) return;
  widget.hidden = !on;
  if (!on) widget.classList.remove('open');
}

function renderNavLaunches(listEl, launches) {
  if (!launches.length) {
    listEl.innerHTML = '';
    setNavLaunchesVisible(listEl, false);
    return;
  }
  setNavLaunchesVisible(listEl, true);
  listEl.innerHTML = launches.map(l => {
    const parsed = navParseFlexibleDate(l.date);
    const dateStr = navFormatDateLabel(l.date);
    let timeStr = '';
    let tzStr = '';
    if (parsed.isExact && parsed.sortKey != null) {
      const date = new Date(parsed.sortKey);
      if (!isNaN(date.getTime())) {
        timeStr = date.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', hour12: false });
        try {
          tzStr = Intl.DateTimeFormat('en-US', { timeZoneName: 'long' }).formatToParts(date)
            .find(p => p.type === 'timeZoneName')?.value || '';
        } catch { tzStr = ''; }
      }
    }
    const glyph = l.image
      ? `<span class="nav-launch-glyph nav-launch-glyph-img" style="background-image:url('${navEscHtml(l.image)}')"></span>`
      : `<span class="nav-launch-glyph">🚀</span>`;
    const msLeft = (parsed.isExact && parsed.sortKey != null) ? parsed.sortKey - Date.now() : NaN;
    const soon = !isNaN(msLeft) && msLeft >= 0 && msLeft < 86400000;
    const cd = ((l.status === 'scheduled' || l.status === 'upcoming') && soon) ? navCountdownStr(l.date) : null;
    const showBadge = cd || (l.status && !['scheduled', 'upcoming'].includes(l.status));
    const href = l.id ? `/launch.html?id=${encodeURIComponent(l.id)}` : '/launches.html';
    return `
      <a class="nav-launch-item" href="${href}">
        ${glyph}
        <span class="nav-launch-info">
          <span class="nav-launch-name">${navEscHtml(l.name || 'Unnamed Launch')}</span>
          <span class="nav-launch-date">${navEscHtml(dateStr)}${timeStr ? ` ${timeStr}` : ''}</span>
          ${tzStr ? `<span class="nav-launch-tz">${navEscHtml(tzStr)}</span>` : ''}
        </span>
        ${cd
          ? `<span class="nav-launch-status ${navLaunchStatusClass(l.status)}" data-nav-countdown="${navEscHtml(l.date)}">${cd}</span>`
          : (showBadge ? `<span class="nav-launch-status ${navLaunchStatusClass(l.status)}">${navEscHtml(l.status)}</span>` : '')}
      </a>`;
  }).join('');
}

async function loadNavLaunches(listEl) {
  try {
    // No server-side date filter — date may be free text like "Q1 2027".
    // Filter completed/scrubbed and past exact times on the client.
    const url = `${LAUNCH_SB_URL}/rest/v1/launches?select=id,name,status,date,image&published=eq.true&order=date.asc&limit=50`;
    const res = await fetch(url, { headers: { apikey: LAUNCH_SB_KEY, Authorization: `Bearer ${LAUNCH_SB_KEY}` } });
    if (!res.ok) throw new Error(`API ${res.status}`);
    const all = await res.json();
    const now = Date.now();
    const upcoming = (Array.isArray(all) ? all : []).filter(l => {
      if (l.status === 'completed' || l.status === 'scrubbed') return false;
      const p = navParseFlexibleDate(l.date);
      if (p.isExact && p.sortKey != null && p.sortKey < now) return false;
      return true;
    }).sort((a, b) => {
      const ta = navParseFlexibleDate(a.date).sortKey ?? Infinity;
      const tb = navParseFlexibleDate(b.date).sortKey ?? Infinity;
      return ta - tb;
    }).slice(0, typeof NAV_LAUNCHES_LIMIT === 'number' ? NAV_LAUNCHES_LIMIT : 5);
    renderNavLaunches(listEl, upcoming);
  } catch (e) {
    console.warn('nav launches failed to load', e);
    listEl.innerHTML = '';
    setNavLaunchesVisible(listEl, false);
  }
}

function initNavLaunches() {
  const widget  = document.getElementById('nav-launches');
  const toggle  = document.getElementById('nav-launches-toggle');
  const listEl  = document.getElementById('nav-launches-list');
  if (!widget || !toggle || !listEl) return;

  let closeTimer = null;

  function openPanel() {
    if (closeTimer) {
      clearTimeout(closeTimer);
      closeTimer = null;
    }
    widget.classList.add('open');
    toggle.setAttribute('aria-expanded', 'true');
  }

  function closePanel() {
    widget.classList.remove('open');
    toggle.setAttribute('aria-expanded', 'false');
  }

  function scheduleClose() {
    if (closeTimer) clearTimeout(closeTimer);
    closeTimer = setTimeout(() => {
      closeTimer = null;
      closePanel();
    }, 150);
  }

  function cancelClose() {
    if (closeTimer) {
      clearTimeout(closeTimer);
      closeTimer = null;
    }
  }

  const panel = document.getElementById('nav-launches-panel');

  const isMouse = (e) => e.pointerType === 'mouse';
  widget.addEventListener('pointerenter', (e) => { if (isMouse(e)) openPanel(); });
  widget.addEventListener('pointerleave', (e) => { if (isMouse(e)) scheduleClose(); });
  panel?.addEventListener('pointerenter', (e) => { if (isMouse(e)) cancelClose(); });
  panel?.addEventListener('pointerleave', (e) => { if (isMouse(e)) scheduleClose(); });
  toggle.addEventListener('click', () => {
    widget.classList.contains('open') ? closePanel() : openPanel();
  });
  document.addEventListener('click', (e) => {
    if (!widget.contains(e.target)) closePanel();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closePanel();
  });

  loadNavLaunches(listEl);
  setInterval(() => loadNavLaunches(listEl), 300000);
}

// Careers / Astronauts / Launchshare, grouped under a single "Opportunities"
// hover/click dropdown — same open/close behavior as the Upcoming Launches
// widget above, just without any data fetching (the panel content is static
// markup already in nav.html).
function initNavOpportunities() {
  const widget = document.getElementById('nav-opportunities');
  const toggle = document.getElementById('nav-opportunities-toggle');
  const panel  = document.getElementById('nav-opportunities-panel');
  if (!widget || !toggle || !panel) return;

  let closeTimer = null;

  function openPanel() {
    if (closeTimer) {
      clearTimeout(closeTimer);
      closeTimer = null;
    }
    widget.classList.add('open');
    toggle.setAttribute('aria-expanded', 'true');
  }

  function closePanel() {
    widget.classList.remove('open');
    toggle.setAttribute('aria-expanded', 'false');
  }

  function scheduleClose() {
    if (closeTimer) clearTimeout(closeTimer);
    closeTimer = setTimeout(() => {
      closeTimer = null;
      closePanel();
    }, 150);
  }

  function cancelClose() {
    if (closeTimer) {
      clearTimeout(closeTimer);
      closeTimer = null;
    }
  }

  const isMouse = (e) => e.pointerType === 'mouse';
  widget.addEventListener('pointerenter', (e) => { if (isMouse(e)) openPanel(); });
  widget.addEventListener('pointerleave', (e) => { if (isMouse(e)) scheduleClose(); });
  panel.addEventListener('pointerenter', (e) => { if (isMouse(e)) cancelClose(); });
  panel.addEventListener('pointerleave', (e) => { if (isMouse(e)) scheduleClose(); });
  toggle.addEventListener('click', () => {
    widget.classList.contains('open') ? closePanel() : openPanel();
  });
  document.addEventListener('click', (e) => {
    if (!widget.contains(e.target)) closePanel();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closePanel();
  });
}

function initLogoCursorEgg() {
  const logoLink = document.querySelector('.nav-logo-link');
  if (!logoLink) return;

  const HOVER_STREAK_TARGET = 3;
  const STREAK_WINDOW_MS = 2500; // must re-hover within this gap to count as "in a row"
  const EGG_DURATION_MS = 6000;  // how long the custom cursor stays active

  let hoverStreak = 0;
  let streakResetTimer = null;
  let eggEndTimer = null;

  function resetStreak() {
    hoverStreak = 0;
  }

  function activateEgg() {
    document.documentElement.classList.add('isa-cursor-egg');
    clearTimeout(eggEndTimer);
    eggEndTimer = setTimeout(() => {
      document.documentElement.classList.remove('isa-cursor-egg');
    }, EGG_DURATION_MS);
  }

  logoLink.addEventListener('mouseenter', () => {
    hoverStreak += 1;
    clearTimeout(streakResetTimer);
    streakResetTimer = setTimeout(resetStreak, STREAK_WINDOW_MS);

    if (hoverStreak >= HOVER_STREAK_TARGET) {
      activateEgg();
      hoverStreak = 0;
    }
  });
}

const DISCORD_STATS_FALLBACK = {
  guild_name: 'ISA- community server',
  invite_url: `https://discord.gg/${INVITE_CODE}`,
  member_count: 16,
  online_count: 8,
  icon: '08113c0188539b6cadaf1245b896bc25',
};

function formatCount(value) {
  return value != null ? value.toLocaleString() : '—';
}

function guildIconUrl(stats) {
  if (!stats.icon) return null;
  return `https://cdn.discordapp.com/icons/${GUILD_ID}/${stats.icon}.png?size=64`;
}

function applyDiscordStats(stats) {
  document.querySelectorAll('.discord-member-count').forEach(el => {
    el.textContent = formatCount(stats.member_count);
  });
  document.querySelectorAll('.discord-online-count').forEach(el => {
    el.textContent = formatCount(stats.online_count);
  });
  document.querySelectorAll('.discord-guild-name').forEach(el => {
    el.textContent = stats.guild_name || 'ISA Discord';
  });
  document.querySelectorAll('.discord-stats-line').forEach(el => {
    el.textContent = `${formatCount(stats.member_count)} Members · ${formatCount(stats.online_count)} Online`;
  });

  const iconUrl = guildIconUrl(stats);
  document.querySelectorAll('.discord-guild-icon').forEach(el => {
    if (iconUrl) {
      el.src = iconUrl;
      el.alt = stats.guild_name || 'Discord server';
      el.hidden = false;
    }
  });

  document.querySelectorAll('a[data-discord-invite]').forEach(el => {
    el.href = stats.invite_url || `https://discord.gg/${INVITE_CODE}`;
  });
}

async function fetchDiscordStats() {
  try {
    const res = await fetch('/api/discord-stats');
    if (!res.ok) throw new Error(`API ${res.status}`);
    applyDiscordStats(await res.json());
  } catch {
    applyDiscordStats(DISCORD_STATS_FALLBACK);
  }
}

const ISA_SOCIAL = {
  tiktok: 'https://www.tiktok.com/@isa.space',
  youtube: 'https://www.youtube.com/@isa-space-agency',
  source: 'https://github.com/SkillichSE/ISA-site',
};

function addLink(container, label, href, className) {
  if (container.querySelector(`a[href="${href}"]`)) return;
  const link = document.createElement('a');
  link.href = href;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  link.textContent = label;
  if (className) link.className = className;
  container.appendChild(link);
}

function injectSocialLinks() {
  const socialItems = [
    ['TikTok', ISA_SOCIAL.tiktok],
    ['YouTube', ISA_SOCIAL.youtube],
  ];
  const footerItems = [
    ['Discord', `https://discord.gg/${INVITE_CODE}`],
    ['YouTube', ISA_SOCIAL.youtube],
    ['TikTok', ISA_SOCIAL.tiktok],
    ['Source code', ISA_SOCIAL.source],
  ];

  document.querySelectorAll('.footer-links').forEach((container) => {
    container.replaceChildren();
    footerItems.forEach(([label, href]) => addLink(container, label, href));
  });

  document.querySelectorAll('[data-isa-social]').forEach((container) => {
    const asButtons = container.dataset.isaSocial === 'buttons';
    socialItems.forEach(([label, href]) => {
      addLink(container, label, href, asButtons ? 'btn-outline' : '');
    });
  });
}

function injectFooterCredit() {
  document.querySelectorAll('.site-footer .footer-inner').forEach((footer) => {
    if (footer.querySelector('.footer-credit')) return;
    const credit = document.createElement('div');
    credit.className = 'footer-credit';
    credit.textContent = "Build by Ski's Team";
    footer.appendChild(credit);
  });
}

fetchDiscordStats();
setInterval(fetchDiscordStats, 300000);

const observer = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.classList.add('visible');
      observer.unobserve(entry.target);
    }
  });
}, { threshold: 0.08 });

document.querySelectorAll('.reveal-target').forEach(el => {
  el.classList.add('reveal');
  observer.observe(el);
});

document.querySelectorAll('[data-stagger]').forEach(grid => {
  grid.querySelectorAll('.reveal').forEach((el, i) => {
    el.style.transitionDelay = `${i * 70}ms`;
  });
});

(function initHeroPin() {
  let hero = null, inner = null, img = null;
  let ticking = false;

  function find() {
    hero = document.querySelector('.launch-hero.has-image:not(.launch-hero-home)');
    inner = hero && hero.querySelector('.launch-hero-inner');
    img = hero && hero.querySelector('.launch-hero-bg-img');
    return !!(hero && inner && img);
  }

  function update() {
    ticking = false;
    if (!hero || !document.body.contains(hero)) { if (!find()) return; }
    const rect = hero.getBoundingClientRect();
    const pin = rect.bottom > window.innerHeight;
    inner.classList.toggle('is-pinned', pin);
  }

  function onScrollOrResize() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(update);
  }

  function start() {
    if (!find()) return;
    window.addEventListener('scroll', onScrollOrResize, { passive: true });
    window.addEventListener('resize', onScrollOrResize);
    if (img.complete) update();
    img.addEventListener('load', update);
  }


  const mo = new MutationObserver(() => { if (!hero) start(); else update(); });
  mo.observe(document.body, { attributes: true, subtree: true, attributeFilter: ['class', 'src'] });

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start);
  } else {
    start();
  }
})();


(function initIsaCard() {
  const STATUS_STYLES = {
    scheduled:      { fg: '#22c55e', bg: 'rgba(34,197,94,0.14)',   label: 'Scheduled' },
    upcoming:       { fg: '#3b82f6', bg: 'rgba(59,130,246,0.14)',  label: 'Upcoming' },
    delayed:        { fg: '#fbbf24', bg: 'rgba(251,191,36,0.14)',  label: 'Delayed' },
    'in-progress':  { fg: '#fbbf24', bg: 'rgba(251,191,36,0.16)',  label: 'In Progress' },
    'in progress':  { fg: '#fbbf24', bg: 'rgba(251,191,36,0.16)',  label: 'In Progress' },
    active:         { fg: '#22c55e', bg: 'rgba(34,197,94,0.14)',   label: 'Active' },
    'in development': { fg: '#fbbf24', bg: 'rgba(251,191,36,0.14)', label: 'In Development' },
    completed:      { fg: '#9a9a9a', bg: 'rgba(136,136,136,0.14)', label: 'Completed' },
    inactive:       { fg: '#9a9a9a', bg: 'rgba(136,136,136,0.14)', label: 'Inactive' },
    scrubbed:       { fg: '#e05555', bg: 'rgba(224,85,85,0.14)',   label: 'Scrubbed' },
  };


  const STATUS_CLASS_LABELS = {
    'launch-status-scheduled': 'Scheduled',
    'launch-status-upcoming': 'Upcoming',
    'launch-status-delayed': 'Delayed',
    'launch-status-in-progress': 'In Progress',
    'launch-status-completed': 'Completed',
    'launch-status-scrubbed': 'Scrubbed',
  };

  function statusStyle(raw) {
    const key = String(raw || '').trim().toLowerCase();
    if (STATUS_STYLES[key]) return STATUS_STYLES[key];
    const label = String(raw || 'Status').trim().replace(/\b\w/g, c => c.toUpperCase()) || 'Status';
    return { fg: '#3b82f6', bg: 'rgba(59,130,246,0.14)', label };
  }

  function readStatusFromBadge(el) {
    if (!el) return null;
    const text = el.textContent.trim();
    if (text && !/^T[+-]/.test(text)) return text;
    for (const cls of el.classList) {
      if (STATUS_CLASS_LABELS[cls]) return STATUS_CLASS_LABELS[cls];
    }
    return text || null;
  }

  function textOf(el) {
    return el ? el.textContent.trim() : '';
  }

  const BADGE_COLORS = {
    mission:     { fg: '#e26bf5', bg: 'rgba(226,107,245,0.12)' }, // .launch-mission-badge
    launchshare: { fg: '#f0a830', bg: 'rgba(240,168,48,0.14)' },  // .launch-launchshare-badge
    tag:         { fg: '#2dd4bf', bg: 'rgba(45,212,191,0.14)' },  // .isa-tag
    newsTag:     { fg: '#3b82f6', bg: 'rgba(37,99,235,0.15)' },   // .news-tag
  };


  function collectBadges(scope) {
    if (!scope) return [];
    const sel = '.launch-status, .mission-status, .launch-mission-badge, .launch-launchshare-badge, .isa-tag, [data-isa-tag], .news-tag';
    const els = Array.from(scope.querySelectorAll(sel));
    const badges = [];
    for (const el of els) {
      let text, style;
      if (el.classList.contains('launch-status')) {
        text = readStatusFromBadge(el);
        style = statusStyle(text);
        text = style.label;
      } else if (el.classList.contains('mission-status')) {
        text = textOf(el);
        style = statusStyle(text);
        text = style.label;
      } else if (el.classList.contains('launch-mission-badge')) {
        text = textOf(el);
        style = BADGE_COLORS.mission;
      } else if (el.classList.contains('launch-launchshare-badge')) {
        text = textOf(el);
        style = BADGE_COLORS.launchshare;
      } else if (el.classList.contains('news-tag')) {
        text = textOf(el);
        style = BADGE_COLORS.newsTag;
      } else {
        text = el.textContent.trim() || el.getAttribute('data-isa-tag');
        style = BADGE_COLORS.tag;
      }
      text = (text || '').trim();
      if (text) badges.push({ text, fg: style.fg, bg: style.bg });
    }
    return badges;
  }


  function withFallback(badges, fallbackText, fallbackKey) {
    if (badges.length) return badges;
    const style = fallbackKey === 'news' ? BADGE_COLORS.newsTag : statusStyle(fallbackText);
    return [{ text: style.label || fallbackText, fg: style.fg, bg: style.bg }];
  }

  function detectPageContent() {
    const launchTitle = document.getElementById('launch-detail-title');
    if (launchTitle && textOf(launchTitle)) {
      const meta = document.getElementById('launch-detail-meta');
      return {
        title: textOf(launchTitle),
        badges: withFallback(collectBadges(meta), 'Upcoming'),
      };
    }

    const projectTitle = document.getElementById('project-title');
    if (projectTitle && textOf(projectTitle)) {
      const meta = document.getElementById('project-meta');
      const projectTags = document.getElementById('project-tags');
      const metaBadges = collectBadges(meta);
      return {
        title: textOf(projectTitle),
        badges: withFallback(metaBadges.length ? metaBadges : collectBadges(projectTags), 'Active'),
      };
    }

    const newsTitle = document.getElementById('news-detail-title');
    if (newsTitle && textOf(newsTitle)) {
      const meta = document.getElementById('news-detail-meta');
      return { title: textOf(newsTitle), badges: withFallback(collectBadges(meta), 'News', 'news') };
    }

    // Launches list page — use the top (soonest) card
    const launchCard = document.querySelector('#launches-list .launch-card');
    if (launchCard) {
      return {
        title: textOf(launchCard.querySelector('.launch-title')),
        badges: withFallback(collectBadges(launchCard), 'Upcoming'),
      };
    }

    // Projects list page — use the first mission card
    const missionCard = document.querySelector('#missions-list .mission-card');
    if (missionCard) {
      return {
        title: textOf(missionCard.querySelector('.mission-title')),
        badges: withFallback(collectBadges(missionCard), 'Active'),
      };
    }

    // News list page — featured post first, else the first grid card
    const newsCard = document.querySelector('.news-featured') || document.querySelector('#news-grid .news-card');
    if (newsCard) {
      return {
        title: textOf(newsCard.querySelector('h2, h3')),
        badges: withFallback(collectBadges(newsCard), 'News', 'news'),
      };
    }

    return null;
  }

  function roundRect(ctx, x, y, w, h, r) {
    const rr = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.arcTo(x + w, y, x + w, y + h, rr);
    ctx.arcTo(x + w, y + h, x, y + h, rr);
    ctx.arcTo(x, y + h, x, y, rr);
    ctx.arcTo(x, y, x + w, y, rr);
    ctx.closePath();
  }

  function loadLogo() {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = '/ISSSSSSSAAAA.png';
    });
  }

  function loadBackgroundImage() {
    return new Promise((resolve) => {
      // Try to load the hero/mission background image
      const heroImg = document.querySelector('.launch-hero-bg-img');
      const missionImg = document.querySelector('.mission-cover-img');
      const newsImg = document.querySelector('.news-featured-img, .news-card img');
      const imgEl = heroImg || missionImg || newsImg;
      
      if (!imgEl || !imgEl.src) {
        resolve(null);
        return;
      }
      
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = imgEl.src;
    });
  }

  function wrapText(ctx, text, maxWidth, maxLines, force) {
    const words = text.split(/\s+/).filter(Boolean);
    if (!words.length) return [''];
    const lines = [];
    let line = '';
    for (const word of words) {
      const test = line ? `${line} ${word}` : word;
      if (ctx.measureText(test).width > maxWidth && line) {
        lines.push(line);
        line = word;
        if (lines.length === maxLines) {
          if (!force) return null;
          break;
        }
      } else {
        line = test;
      }
    }
    if (lines.length < maxLines) {
      if (line) lines.push(line);
    } else if (force && line) {
      lines[lines.length - 1] = lines[lines.length - 1].replace(/…$/, '') + '…';
    }
    if (!force && line && lines[lines.length - 1] !== line && ctx.measureText(line).width > maxWidth) return null;
    return lines;
  }

  function fitTitle(ctx, text, maxWidth, maxLines) {
    let size = 72;
    const minSize = 34;
    while (size >= minSize) {
      ctx.font = `800 ${size}px D-DIN, sans-serif`;
      const lines = wrapText(ctx, text, maxWidth, maxLines, false);
      if (lines) return { size, lines };
      size -= 4;
    }
    ctx.font = `800 ${minSize}px D-DIN, sans-serif`;
    return { size: minSize, lines: wrapText(ctx, text, maxWidth, maxLines, true) };
  }

  function slug(str) {
    return String(str || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'card';
  }

  async function ensureFontsReady() {
    if (!document.fonts) return;
    try {
      await Promise.all([
        document.fonts.load('800 72px D-DIN'),
        document.fonts.load('700 22px D-DIN'),
        document.fonts.load('600 15px D-DIN'),
        document.fonts.load('700 20px D-DIN'),
      ]);
      await document.fonts.ready;
    } catch (e) { /* fall back to default sans-serif */ }
  }

  async function isaCard(withLogo) {
    const info = detectPageContent();
    if (!info || !info.title) {
      console.warn(
        '%cISA%c isaCard(): no launch, project, or news item found on this page. Open a launch, project, or news page and try again.',
        'color:#3b82f6;font-weight:800;', 'color:#888888;'
      );
      return;
    }

    await ensureFontsReady();

    const heading = String(info.title).trim() || 'ISA Mission';
    const badges = (info.badges || []).filter(b => b && b.text);

    const W = 1200, H = 630, SCALE = 2, PAD = 64;
    const canvas = document.createElement('canvas');
    canvas.width = W * SCALE;
    canvas.height = H * SCALE;
    const ctx = canvas.getContext('2d');
    ctx.scale(SCALE, SCALE);

    // Load background image
    const bgImg = await loadBackgroundImage();
    const logo = withLogo ? await loadLogo() : null;

    // base background (dark fallback)
    const bgGrad = ctx.createLinearGradient(0, 0, W, H);
    bgGrad.addColorStop(0, '#0d0d0d');
    bgGrad.addColorStop(1, '#141414');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);

    // Apply background image if available - bright & saturated like on site
    if (bgImg) {
      const scale = Math.max(W / bgImg.width, H / bgImg.height);
      const x = (W - bgImg.width * scale) / 2;
      const y = (H - bgImg.height * scale) / 2;
      ctx.drawImage(bgImg, x, y, bgImg.width * scale, bgImg.height * scale);
      // Simulate CSS filter: saturate(1.15) brightness(1.12) by drawing a lighter overlay
      ctx.fillStyle = 'rgba(255,255,255,0.08)';
      ctx.fillRect(0, 0, W, H);
    }

    // Overlay gradient: light at top, dark at bottom (like on site)
    const overlayGrad = ctx.createLinearGradient(0, 0, 0, H);
    overlayGrad.addColorStop(0, 'rgba(10,10,10,0.05)');
    overlayGrad.addColorStop(0.55, 'rgba(10,10,10,0.15)');
    overlayGrad.addColorStop(1, 'rgba(10,10,10,0.9)');
    ctx.fillStyle = overlayGrad;
    ctx.fillRect(0, 0, W, H);

    // border frame - removed rounded corners

    // Draw logo if present
    if (logo) {
      const logoSize = 180;
      ctx.drawImage(logo, 32, 20, logoSize, logoSize);
    }

    // Content positioned at BOTTOM like site hero-inner

    // Badge row: status + mission badge + isa-tags, all together, same
    // size, in page order — matches the single meta row shown on the site.
    ctx.font = '700 16px D-DIN, sans-serif';
    const badgePadX = 16, badgeH = 34, badgeGapX = 10;
    const badgeWidths = badges.map(b => ctx.measureText(b.text).width + badgePadX * 2);

    // Estimate title height
    const { size, lines } = fitTitle(ctx, heading, W - PAD * 2, 2);
    const lineHeight = size * 1.14;
    const titleHeight = size + (lines.length - 1) * lineHeight;

    // Simple fixed positioning from bottom
    // URL at H-20, then the title (bottom-anchored above it with a real
    // gap that accounts for the title's own height/descender so short
    // one-line titles at max font size never crowd the URL), then the
    // badge row directly above the title.
    const urlTop = H - 20;
    const urlFontSize = 13;
    const titleUrlGap = 30; // visual breathing room between title and URL
    const titleTop = (urlTop - urlFontSize) - titleUrlGap - titleHeight - size * 0.22;
    const badgeRowTop = titleTop - badgeH - 12;

    // badge row (status, mission badge, tags — one row, above the title)
    if (badges.length) {
      ctx.font = '700 16px D-DIN, sans-serif';
      ctx.textBaseline = 'middle';
      let bx = PAD;
      badges.forEach((b, idx) => {
        const w = badgeWidths[idx];
        ctx.fillStyle = b.bg;
        roundRect(ctx, bx, badgeRowTop, w, badgeH, badgeH / 2);
        ctx.fill();
        ctx.fillStyle = b.fg;
        ctx.fillText(b.text, bx + badgePadX, badgeRowTop + badgeH / 2 + 1);
        bx += w + badgeGapX;
      });
      ctx.textBaseline = 'alphabetic';
    }

    // title (bright white)
    ctx.fillStyle = '#ffffff';
    ctx.textBaseline = 'alphabetic';
    lines.forEach((line, i) => {
      ctx.font = `800 ${size}px D-DIN, sans-serif`;
      ctx.fillText(line, PAD, titleTop + size + i * lineHeight);
    });

    // footer URL - BOTTOM LEFT always
    ctx.font = '600 13px D-DIN, sans-serif';
    ctx.fillStyle = '#888888';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'bottom';
    ctx.fillText('https://isa-aerospace.vercel.app/', PAD, H - 20);
    ctx.textAlign = 'left';

    canvas.toBlob((blob) => {
      if (!blob) { console.error('isaCard: could not render image'); return; }
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `isa-${slug(badges[0] ? badges[0].text : 'card')}-${slug(heading)}.png`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
    }, 'image/png');
  }

  window.isaCard = isaCard;

  console.log(
    '%cISA%c badge generator ready — on a launch, project, or news page, run: isaCard()  ·  add true to also stamp the logo: isaCard(true)',
    'color:#3b82f6;font-weight:800;font-size:12px;',
    'color:#888888;font-size:12px;'
  );
})();


(function () {
  // The hero slideshow is photos only (no videos).
  const HERO_PHOTO_MS = 5000;
  // Bandwidth cap: the slideshow used to cycle through *every* photo and video
  // in the database forever, so one visitor could pull 200+ MB. Now each visit
  // gets a small random sample (one pass, then it stays on the last slide).
  const HERO_MAX_PHOTOS = 5;

  function heroShuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  async function fetchHeroPhotoPool() {
    const headers = { apikey: LAUNCH_SB_KEY, Authorization: `Bearer ${LAUNCH_SB_KEY}` };
    const tables = ['missions', 'programs', 'launches', 'news'];
    try {
      const results = await Promise.all(tables.map(t =>
        fetch(`${LAUNCH_SB_URL}/rest/v1/${t}?select=image`, { headers })
          .then(r => r.ok ? r.json() : [])
          .catch(() => [])
      ));
      const urls = results.flat().map(row => row && row.image).filter(Boolean);
      return Array.from(new Set(urls));
    } catch (e) {
      return [];
    }
  }

  function loadIntoLayer(layer, item) {
    return new Promise(resolve => {
      layer.innerHTML = '';
      if (item.type === 'video') {
        const v = document.createElement('video');
        v.muted = true;
        v.playsInline = true;
        v.preload = 'auto';
        let done = false;
        const finish = () => { if (!done) { done = true; resolve(v); } };
        v.addEventListener('canplay', finish, { once: true });
        v.addEventListener('error', () => { if (!done) { done = true; resolve(null); } }, { once: true });
        // Don't let a slow/broken connection stall the whole slideshow.
        setTimeout(finish, 3000);
        layer.appendChild(v);
        v.src = item.src;
        v.load();
      } else {
        const img = new Image();
        img.alt = '';
        img.onload = () => resolve(img);
        img.onerror = () => resolve(null);
        layer.appendChild(img);
        img.src = item.src;
      }
    });
  }

  function startHeroMediaSlideshow(root, basePool) {
    root.innerHTML = '<div class="hero-media-layer"></div><div class="hero-media-layer"></div>';
    const layers = root.querySelectorAll('.hero-media-layer');
    let queue = heroShuffle(basePool);
    let activeIdx = -1;
    let destroyed = false;
    let shown = 0;

    root._heroMediaDestroy = () => { destroyed = true; };

    function nextItem() {
      if (!queue.length) queue = heroShuffle(basePool);
      return queue.shift();
    }

    // Don't keep downloading slides in a background tab.
    function whenVisible() {
      if (!document.hidden) return Promise.resolve();
      return new Promise(res => {
        const h = () => { if (!document.hidden) { document.removeEventListener('visibilitychange', h); res(); } };
        document.addEventListener('visibilitychange', h);
      });
    }

    async function advance() {
      if (destroyed) return;
      await whenVisible();
      if (destroyed) return;
      const item = nextItem();
      const nextIdx = activeIdx === 0 ? 1 : 0;
      const nextLayer = layers[nextIdx];
      const prevLayer = activeIdx === -1 ? null : layers[activeIdx];

      const el = await loadIntoLayer(nextLayer, item);
      if (destroyed) return;
      if (!el) { advance(); return; }

      requestAnimationFrame(() => {
        nextLayer.classList.add('active');
        if (prevLayer) prevLayer.classList.remove('active');
      });
      activeIdx = nextIdx;
      shown += 1;
      const isLast = shown >= basePool.length; // one pass only, then hold

      root.dispatchEvent(new CustomEvent('hero-media-change', { detail: { type: item.type, el } }));

      if (item.type === 'video') {
        el.play().catch(() => {});
        if (isLast) {
          el.loop = true; // already downloaded, just keep looping it
        } else {
          el.addEventListener('ended', advance, { once: true });
          el.addEventListener('error', () => setTimeout(advance, 300), { once: true });
        }
      } else if (!isLast) {
        setTimeout(advance, HERO_PHOTO_MS);
      }
    }

    advance();
  }

  async function initHeroMediaSlideshows() {
    const roots = document.querySelectorAll('[data-hero-media]:not([data-hero-manual])');
    if (!roots.length) return;

    const photos = await fetchHeroPhotoPool();
    const pool = [
      ...heroShuffle(photos).slice(0, HERO_MAX_PHOTOS).map(src => ({ type: 'photo', src })),
    ];
    if (!pool.length) return;

    roots.forEach(root => startHeroMediaSlideshow(root, pool));
  }

  window.initHeroMediaSlideshows = initHeroMediaSlideshows;

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initHeroMediaSlideshows);
  } else {
    initHeroMediaSlideshows();
  }
})();

function isaIsStarship(m) {
  if (!m) return false;
  const id = String(m.id || '').trim().toLowerCase();
  const name = String(m.name || '').trim().toLowerCase();
  return id === 'starship' || name === 'starship';
}
function isaFindStarship(list) {
  list = Array.isArray(list) ? list : [];
  return list.find(isaIsStarship)
    || list.find(m => /starship/i.test(String(m.id || '') + ' ' + String(m.name || '')) && !/super\s*heavy|booster/i.test(String(m.name || '')))
    || null;
}


async function initNavStarship() {
  const link = document.getElementById('nav-starship');
  if (!link) return;
  const markActive = () => {
    const p = window.location.pathname;
    if (!/\/project(\.html)?$/.test(p)) return;
    const cur = new URLSearchParams(window.location.search).get('id');
    const mine = new URL(link.href, window.location.href).searchParams.get('id');
    if (cur && mine && cur === mine) link.classList.add('active');
  };
  try {
    const headers = { apikey: LAUNCH_SB_KEY, Authorization: `Bearer ${LAUNCH_SB_KEY}` };
    const rows = await fetch(`${LAUNCH_SB_URL}/rest/v1/missions?select=id,name`, { headers })
      .then(r => r.ok ? r.json() : []);
    const m = isaFindStarship(rows);
    if (m && m.id !== undefined && m.id !== null) {
      link.href = `/project.html?id=${encodeURIComponent(m.id)}`;
    }
  } catch (e) {}
  markActive();
}
