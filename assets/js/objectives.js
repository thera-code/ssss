/* ═══════════════════════════════════════════════════════════════
   Objectives — Homepage Preview + Full Page
   ═══════════════════════════════════════════════════════════════ */
(function () {
'use strict';

const STRINGS = {
  viewAll: { ar: 'عرض جميع الأهداف', fr: 'Voir tous les objectifs' },
  vision:  { ar: 'رؤيتنا',           fr: 'Notre vision' },
  mission: { ar: 'رسالتنا',          fr: 'Notre mission' },
  error:   { ar: 'تعذّر تحميل الأهداف', fr: 'Impossible de charger les objectifs' },
  loading: { ar: 'جار التحميل…',       fr: 'Chargement…' },
};

let data = null;
let currentLang = 'ar';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, m =>
  ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[m]));

function detectLang() {
  const htmlLang = document.documentElement.getAttribute('lang');
  if (htmlLang === 'ar' || htmlLang === 'fr') return htmlLang;
  const saved = localStorage.getItem('sms_lang');
  if (saved === 'ar' || saved === 'fr') return saved;
  const nav = (navigator.language || 'ar').toLowerCase();
  return nav.startsWith('fr') ? 'fr' : 'ar';
}

function t(obj) {
  if (!obj) return '';
  if (typeof obj === 'string') return obj;
  return obj[currentLang] || obj['ar'] || obj['fr'] || '';
}

function s(key) {
  return STRINGS[key]?.[currentLang] || STRINGS[key]?.ar || key;
}

async function loadData() {
  const CACHE_KEY = 'sms_objectives_cache';
  const CACHE_T = 'sms_objectives_time';
  const TTL = 5 * 60 * 1000;

  const cached = localStorage.getItem(CACHE_KEY);
  const cachedTime = parseInt(localStorage.getItem(CACHE_T) || '0', 10);
  if (cached && (Date.now() - cachedTime) < TTL) {
    try { return JSON.parse(cached); } catch {}
  }

  try {
    const res = await fetch('assets/data/objectives.json', { cache: 'no-cache' });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const json = await res.json();
    localStorage.setItem(CACHE_KEY, JSON.stringify(json));
    localStorage.setItem(CACHE_T, String(Date.now()));
    return json;
  } catch (err) {
    if (cached) return JSON.parse(cached);
    throw err;
  }
}

/* بطاقة هدف واحدة */
function renderCard(item, compact) {
  const title = t(item.title);
  const desc = t(item.description);
  const icon = item.icon || 'circle-check';
  const num = item.number || '';

  return `
    <article class="objective-card${compact ? ' compact' : ''}">
      ${num ? `<span class="objective-num">${String(num).padStart(2, '0')}</span>` : ''}
      <div class="objective-icon"><i data-lucide="${esc(icon)}"></i></div>
      <h3 class="objective-title">${esc(title)}</h3>
      <p class="objective-desc">${esc(desc)}</p>
    </article>`;
}

/* قسم الرئيسية — يعرض 4 أهداف مميّزة + زر «عرض الكل» */
function renderHomepage(container) {
  const all = data.items || [];
  let featured = all.filter(i => i.featured === true);
  if (featured.length < 4) featured = all.slice(0, 4);
  featured = featured.slice(0, 4);

  const title = t(data.title) || '';
  const subtitle = t(data.subtitle) || '';

  container.innerHTML = `
    <div class="objectives-header">
      ${title ? `<h2 class="section-title">${esc(title)}</h2>` : ''}
      ${subtitle ? `<p class="section-text">${esc(subtitle)}</p>` : ''}
    </div>
    <div class="objectives-grid">
      ${featured.map(i => renderCard(i, true)).join('')}
    </div>
    <div class="objectives-cta">
      <a href="objectives.html" class="btn-outline">
        <span>${esc(s('viewAll'))}</span>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
          <line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/>
        </svg>
      </a>
    </div>`;

  if (window.lucide) window.lucide.createIcons();
}

/* صفحة كاملة — كل الأهداف + الرؤية والرسالة */
function renderFullPage(container) {
  const all = data.items || [];
  const title = t(data.title) || '';
  const subtitle = t(data.subtitle) || '';
  const intro = t(data.intro) || '';

  let html = `
    <section class="objectives-hero">
      ${title ? `<h1>${esc(title)}</h1>` : ''}
      ${subtitle ? `<p>${esc(subtitle)}</p>` : ''}
    </section>`;

  if (intro) {
    html += `<div class="objectives-intro"><p>${esc(intro)}</p></div>`;
  }

  html += `<div class="objectives-grid full">${all.map(i => renderCard(i, false)).join('')}</div>`;

  if (data.vision || data.mission) {
    html += `<div class="vision-mission-grid">`;
    if (data.vision) {
      html += `<div class="vm-card vision">
        <div class="vm-icon"><i data-lucide="eye"></i></div>
        <h2>${esc(t(data.vision.title) || s('vision'))}</h2>
        <p>${esc(t(data.vision.content))}</p>
      </div>`;
    }
    if (data.mission) {
      html += `<div class="vm-card mission">
        <div class="vm-icon"><i data-lucide="target"></i></div>
        <h2>${esc(t(data.mission.title) || s('mission'))}</h2>
        <p>${esc(t(data.mission.content))}</p>
      </div>`;
    }
    html += `</div>`;
  }

  container.innerHTML = html;

  if (window.lucide) window.lucide.createIcons();
}

/* ─── Init ─── */
async function init() {
  const homeContainer = document.getElementById('objectivesSection');
  const fullContainer = document.getElementById('objectivesFull');

  if (!homeContainer && !fullContainer) return;

  currentLang = detectLang();

  try {
    data = await loadData();
  } catch (err) {
    console.error('objectives.js:', err);
    const c = homeContainer || fullContainer;
    if (c) c.innerHTML = `<div class="objectives-error">${s('error')}</div>`;
    return;
  }

  if (homeContainer) {
    try { renderHomepage(homeContainer); }
    catch (e) { console.error('renderHomepage FAILED:', e); }
  }
  if (fullContainer) {
    try { renderFullPage(fullContainer); }
    catch (e) {
      console.error('renderFullPage FAILED:', e);
      fullContainer.innerHTML = `<div class="objectives-error">${s('error')}</div>`;
    }
  }

  /* إعادة الرسم عند تغيير اللغة */
  const obs = new MutationObserver(() => {
    const newLang = detectLang();
    if (newLang !== currentLang) {
      currentLang = newLang;
      if (homeContainer) renderHomepage(homeContainer);
      if (fullContainer) renderFullPage(fullContainer);
    }
  });
  obs.observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}

})();
