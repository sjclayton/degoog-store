const STORAGE_KEY = 'shortlist:v1';
const SETTINGS_KEY = 'shortlist:settings';
const PANEL_SELECTOR = '.shortlist-panel';
const DEFAULTS = {
  display: 'compact',
  autoRemove: true,
  persistence: true,
  position: 'above-sidebar',
};

const ESCAPE_RE = /[&<>"']/g;
const ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const escapeHtml = value => String(value ?? '').replace(ESCAPE_RE, ch => ESCAPES[ch]);
const asBool = value => value === true || value === 'true' || value === 'on' || value === '1';

let settings = { ...DEFAULTS };
let memoryStore = null;
let cachedNewTab = false;
let observedList = null;
let observer = null;
let observedSidebar = null;
let sidebarObserver = null;
let lastSignature = '';
let lastQuery = '';

const readSettingsCache = () => {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    const parsed = raw ? JSON.parse(raw) : null;
    if (parsed && typeof parsed === 'object') {
      settings = {
        display: parsed.display === 'full' ? 'full' : 'compact',
        autoRemove: asBool(parsed.autoRemove ?? true),
        persistence: asBool(parsed.persistence ?? true),
        position: parsed.position === 'below-sidebar' ? 'below-sidebar' : 'above-sidebar',
      };
    }
  } catch {}
};

const saveSettingsCache = () => {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {}
};

const pluginFolder = () => {
  try {
    const match = new URL(import.meta.url).pathname.match(/\/plugins\/([^/]+)\/script\.js/);
    return match ? match[1] : 'shortlist-slot';
  } catch {
    return 'shortlist-slot';
  }
};

const loadSettings = async () => {
  for (const id of [pluginFolder(), 'shortlist-slot']) {
    try {
      const response = await fetch(`/api/plugin/${encodeURIComponent(id)}/settings`, {
        headers: { Accept: 'application/json' },
      });
      if (!response.ok) continue;
      const data = await response.json();
      if (!data || typeof data !== 'object') continue;
      settings = {
        display: data.display === 'full' ? 'full' : 'compact',
        autoRemove: asBool(data.autoRemove ?? true),
        persistence: asBool(data.persistence ?? true),
        position: data.position === 'below-sidebar' ? 'below-sidebar' : 'above-sidebar',
      };
      saveSettingsCache();
      renderPanel(true);
      return;
    } catch {}
  }
};

const getStore = () => {
  if (!settings.persistence) {
    memoryStore ??= {};
    return memoryStore;
  }
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : null;
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
  } catch {
    return {};
  }
};

const saveStore = store => {
  memoryStore = store;
  if (!settings.persistence) return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
  } catch {}
};

const normalizeQuery = value =>
  String(value || '')
    .trim()
    .replace(/\s+/g, ' ')
    .toLowerCase();

const META_PARTS = [/^r\/[\w-]+$/i, /^u\/[\w-]+$/i, /^[\d.,]+\s*[KMB]?\s+members$/i, /^\d+\s+\w+\s+old$/i];

const mainDescription = value => {
  const text = String(value || '')
    .replace(/\s+/g, ' ')
    .trim();
  if (!text) return '';
  const parts = text.split(/\s*·\s*/).filter(Boolean);
  let start = 0;
  while (start < parts.length && META_PARTS.some(pattern => pattern.test(parts[start]))) start++;
  return parts.slice(start).join(' · ');
};

const currentQuery = () => {
  const fromUrl = new URLSearchParams(location.search).get('q') || '';
  const fromInput = document.getElementById('results-search-input')?.value || '';
  return normalizeQuery(fromUrl.trim() || fromInput.trim());
};

const normalizeUrl = href => {
  try {
    const url = new URL(String(href || ''), location.href);
    url.hash = '';
    if ((url.protocol === 'http:' && url.port === '80') || (url.protocol === 'https:' && url.port === '443')) {
      url.port = '';
    }
    return url.href;
  } catch {
    return String(href || '');
  }
};

const urlMatches = (left, right) => {
  const a = normalizeUrl(left);
  const b = normalizeUrl(right);
  if (!a || !b) return false;
  return a === b || a.replace(/\/$/, '') === b.replace(/\/$/, '');
};

const loadNewTabPref = () => {
  try {
    const request = indexedDB.open('degoog');
    request.onsuccess = () => {
      const db = request.result;
      try {
        const get = db.transaction('settings', 'readonly').objectStore('settings').get('open_in_new_tab');
        get.onerror = () => db.close();
        get.onsuccess = () => {
          cachedNewTab = get.result === true;
          db.close();
          renderPanel(true);
        };
      } catch {
        db.close();
      }
    };
  } catch {}
};

const useNewTab = () => {
  const target = document.querySelector('#results-list .result-title')?.getAttribute('target');
  if (target === '_blank' || target === '_self') return target === '_blank';
  return cachedNewTab;
};

const extractEntry = row => {
  const link = row.querySelector('.result-title[href]') || row.querySelector('a[href]');
  if (!link) return null;
  const rawUrl = link.getAttribute('href') || row.dataset.resultUrl || '';
  if (!rawUrl || /^(javascript|mailto|tel):/i.test(rawUrl)) return null;
  let host = '';
  try {
    host = new URL(rawUrl, location.href).hostname.replace(/^www\./, '');
  } catch {}
  if (!host) {
    host = (row.querySelector('.result-cite')?.textContent || '').trim().split('/')[0];
  }
  const snippetNode = row.querySelector('.result-snippet');
  const thumbNode = row.querySelector('.result-thumbnail-img');
  const snippet = snippetNode ? (snippetNode.textContent || '').trim() : '';
  const snippetClone = snippetNode?.cloneNode(true);
  if (snippetClone) snippetClone.querySelectorAll('.result-date, .degoog-result--date').forEach(node => node.remove());
  return {
    url: normalizeUrl(rawUrl),
    title: (link.textContent || '').trim() || rawUrl,
    host,
    snippet,
    description: snippetClone ? mainDescription(snippetClone.textContent) : '',
    thumbnail: thumbNode ? thumbNode.getAttribute('src') || '' : '',
    markedAt: Date.now(),
  };
};

const addEntry = row => {
  const entry = extractEntry(row);
  const query = currentQuery();
  if (!entry || !query) return;
  const store = getStore();
  const list = Array.isArray(store[query]) ? store[query] : [];
  if (list.some(item => item && urlMatches(item.url, entry.url))) return;
  list.push(entry);
  store[query] = list;
  saveStore(store);
  renderPanel(true);
};

const removeEntry = url => {
  const query = currentQuery();
  if (!query || !url) return;
  const store = getStore();
  const list = Array.isArray(store[query]) ? store[query] : [];
  store[query] = list.filter(item => !item || !urlMatches(item.url, url));
  if (store[query].length === 0) delete store[query];
  saveStore(store);
  renderPanel(true);
};

const toggleEntry = row => {
  const entry = extractEntry(row);
  const query = currentQuery();
  if (!entry || !query) return;
  const store = getStore();
  const list = Array.isArray(store[query]) ? store[query] : [];
  if (list.some(item => item && urlMatches(item.url, entry.url))) {
    removeEntry(entry.url);
    return;
  }
  addEntry(row);
};

const clearAll = () => {
  const query = currentQuery();
  if (!query) return;
  const store = getStore();
  delete store[query];
  saveStore(store);
  renderPanel(true);
};

let clearSavedOverlay = null;

const closeClearSavedModal = () => {
  if (clearSavedOverlay) clearSavedOverlay.style.display = 'none';
};

const openClearSavedModal = () => {
  if (!clearSavedOverlay) {
    clearSavedOverlay = document.createElement('div');
    clearSavedOverlay.className = 'ext-modal-overlay shortlist-confirm-overlay';
    clearSavedOverlay.style.display = 'none';
    clearSavedOverlay.innerHTML =
      `<div class="ext-modal ext-modal--confirm shortlist-confirm-modal" role="dialog" aria-modal="true" aria-labelledby="shortlist-confirm-title">` +
      `<div class="ext-modal-header"><h2 class="ext-modal-title" id="shortlist-confirm-title">Clear all saved shortlists?</h2>` +
      `<button type="button" class="ext-modal-close degoog-icon-btn shortlist-confirm-close" aria-label="Close">&times;</button></div>` +
      `<div class="ext-modal-body"><p>This erases every query's list. This cannot be undone.</p></div>` +
      `<div class="ext-modal-footer">` +
      `<button type="button" class="degoog-btn degoog-btn--secondary shortlist-confirm-cancel">Cancel</button>` +
      `<button type="button" class="degoog-btn degoog-btn--primary shortlist-confirm-accept">Clear all saved</button>` +
      `</div></div>`;
    document.body.appendChild(clearSavedOverlay);
    clearSavedOverlay.addEventListener('click', event => {
      if (event.target === clearSavedOverlay) closeClearSavedModal();
    });
    clearSavedOverlay.querySelector('.shortlist-confirm-close').addEventListener('click', closeClearSavedModal);
    clearSavedOverlay.querySelector('.shortlist-confirm-cancel').addEventListener('click', closeClearSavedModal);
    clearSavedOverlay.querySelector('.shortlist-confirm-accept').addEventListener('click', () => {
      try {
        localStorage.removeItem(STORAGE_KEY);
      } catch {}
      memoryStore = {};
      lastSignature = '';
      closeClearSavedModal();
      renderPanel(true);
    });
  }
  clearSavedOverlay.style.display = 'flex';
};

const markVisited = href => {
  if (!settings.autoRemove || !href) return;
  const store = getStore();
  let changed = false;
  for (const [query, entries] of Object.entries(store)) {
    if (!Array.isArray(entries)) continue;
    store[query] = entries.filter(entry => {
      if (!entry || !urlMatches(entry.url, href)) return true;
      entry.visitedAt = Date.now();
      changed = true;
      return false;
    });
    if (store[query].length === 0) delete store[query];
  }
  if (changed) {
    saveStore(store);
    setTimeout(() => renderPanel(true), 0);
  }
};

const renderEntry = entry => {
  const url = escapeHtml(entry?.url || '');
  const newTab = useNewTab();
  const full = settings.display === 'full';
  const thumbnail =
    full && entry?.thumbnail
      ? `<span class="shortlist-thumb-wrap"><img class="shortlist-thumb" src="${escapeHtml(entry.thumbnail)}" alt="" loading="lazy"></span>`
      : '';
  const titleText = entry?.title || entry?.url || '';
  const titleTip = full ? ` title="${escapeHtml(titleText)}"` : '';
  const snippetText = entry?.description || mainDescription(entry?.snippet || '');
  const snippetTip = full && snippetText ? ` title="${escapeHtml(snippetText)}"` : '';
  const snippet =
    full && snippetText ? `<span class="shortlist-snippet"${snippetTip}>${escapeHtml(snippetText)}</span>` : '';
  return (
    `<div class="shortlist-item">` +
    `<a class="shortlist-link" href="${url}" target="${newTab ? '_blank' : '_self'}"${newTab ? ' rel="noopener"' : ''}>` +
    thumbnail +
    `<span class="shortlist-text">` +
    `<span class="shortlist-title"${titleTip}>${escapeHtml(titleText)}</span>` +
    (entry?.host ? `<span class="shortlist-host">${escapeHtml(entry.host)}</span>` : '') +
    snippet +
    `</span>` +
    `</a>` +
    `<button type="button" class="shortlist-remove" data-shortlist-remove="${url}" aria-label="Remove from Shortlist" title="Remove from Shortlist">×</button>` +
    `</div>`
  );
};

const placePanel = (host, panel) => {
  const top = settings.position === 'above-sidebar';
  panel.setAttribute('data-slot-order', top ? '-1' : '9999');
  const target = top ? host.firstElementChild : null;
  if (target !== panel) host.insertBefore(panel, target);
};

const renderPanel = (force = false) => {
  const host = document.getElementById('results-sidebar');
  if (!host) return;
  const query = currentQuery();
  const store = getStore();
  const entries = query && Array.isArray(store[query]) ? store[query] : [];
  const signature = [
    query,
    settings.display,
    settings.position,
    useNewTab() ? 'new' : 'same',
    entries.map(entry => `${entry?.url || ''}:${entry?.visitedAt || ''}`).join('|'),
  ].join('~');

  let panel = host.querySelector(PANEL_SELECTOR);
  if (!entries.length) {
    panel?.remove();
    lastSignature = signature;
    return;
  }
  if (!force && signature === lastSignature && panel) return;
  lastSignature = signature;

  if (!panel) {
    panel = document.createElement('div');
    panel.className =
      'sidebar-panel sidebar-accordion shortlist-panel degoog-panel degoog-panel--accordion degoog-panel--stack-item';
    const open = window.innerWidth >= 768;
    if (open) panel.classList.add('open');
    panel.innerHTML =
      `<button type="button" class="sidebar-accordion-toggle degoog-accordion-toggle degoog-accordion-toggle--sidebar" aria-expanded="${open}">` +
      `<span>Shortlist</span><i class="fa-solid fa-chevron-down accordion-chevron" aria-hidden="true"></i>` +
      `</button>` +
      `<div class="shortlist-panel-title results-slot-panel-title degoog-panel--slot-title">Shortlist</div>` +
      `<div class="sidebar-accordion-body degoog-accordion-body">` +
      `<div class="shortlist-list"></div>` +
      `<div class="shortlist-footer">` +
      `<button type="button" class="shortlist-clear">Clear this list</button>` +
      `<button type="button" class="shortlist-menu-toggle" aria-label="Shortlist options" title="Shortlist options"><i class="fa-solid fa-gear" aria-hidden="true"></i></button>` +
      `<div class="shortlist-menu degoog-dropdown degoog-dropdown--menu" role="menu" hidden>` +
      `<button type="button" class="degoog-menu-item shortlist-clear-saved" role="menuitem">Clear all saved shortlists</button>` +
      `</div>` +
      `</div>` +
      `</div>`;
    const toggle = panel.querySelector('.sidebar-accordion-toggle');
    toggle.addEventListener('click', () => {
      if (toggle.dataset.sidebarToggleWired !== 'true') panel.classList.toggle('open');
      setTimeout(() => toggle.setAttribute('aria-expanded', String(panel.classList.contains('open'))), 0);
    });
    panel.querySelector('.shortlist-clear').addEventListener('click', clearAll);
    const menu = panel.querySelector('.shortlist-menu');
    panel.querySelector('.shortlist-menu-toggle').addEventListener('click', event => {
      event.stopPropagation();
      menu.hidden = !menu.hidden;
    });
    menu.querySelector('.shortlist-clear-saved').addEventListener('click', event => {
      event.stopPropagation();
      menu.hidden = true;
      openClearSavedModal();
    });
  }
  placePanel(host, panel);

  const listEl = panel.querySelector('.shortlist-list');
  listEl.innerHTML = entries.map(renderEntry).join('');
  listEl.querySelectorAll('[data-shortlist-remove]').forEach(button => {
    button.addEventListener('click', () => removeEntry(button.getAttribute('data-shortlist-remove')));
  });
};

const wireRows = () => {
  const list = document.getElementById('results-list');
  if (!list) return;
  list.querySelectorAll('.result-item').forEach(row => {
    if (row.dataset.shortlistWired === '1') return;
    row.dataset.shortlistWired = '1';
    row.classList.add('shortlist-row');
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'shortlist-add';
    button.setAttribute('aria-label', 'Add to Shortlist');
    button.setAttribute('data-tooltip', 'Add to Shortlist');
    button.innerHTML = '<i class="fa-solid fa-thumbtack" aria-hidden="true"></i>';
    button.addEventListener('click', event => {
      event.preventDefault();
      event.stopPropagation();
      toggleEntry(row);
      syncButtons();
    });
    const urlRow = row.querySelector('.result-url-row');
    const actions = urlRow?.querySelector('.result-actions');
    if (urlRow && actions) urlRow.insertBefore(button, actions);
    else if (urlRow) urlRow.appendChild(button);
    else row.appendChild(button);
  });
};

const syncButtons = () => {
  const query = currentQuery();
  const store = getStore();
  const urls = new Set(
    (Array.isArray(store[query]) ? store[query] : [])
      .map(entry => entry?.url)
      .filter(Boolean)
      .map(normalizeUrl),
  );
  document.querySelectorAll('.shortlist-add').forEach(button => {
    const row = button.closest('.result-item');
    const url = row?.dataset.resultUrl || row?.querySelector('.result-title')?.getAttribute('href') || '';
    const added = !!url && urls.has(normalizeUrl(url));
    button.classList.toggle('is-added', added);
    const label = added ? 'Remove from Shortlist' : 'Add to Shortlist';
    button.setAttribute('data-tooltip', label);
    button.setAttribute('aria-label', label);
  });
};

const observeList = () => {
  const list = document.getElementById('results-list');
  if (!list || list === observedList) return;
  observer?.disconnect();
  observedList = list;
  observer = new MutationObserver(() => wireRows());
  observer.observe(list, { childList: true, subtree: true });
  wireRows();
};

const observeSidebar = () => {
  const sidebar = document.getElementById('results-sidebar');
  if (!sidebar || sidebar === observedSidebar) return;
  sidebarObserver?.disconnect();
  observedSidebar = sidebar;
  sidebarObserver = new MutationObserver(() => {
    if (!sidebar.querySelector(PANEL_SELECTOR)) {
      lastSignature = '';
      renderPanel(true);
    }
  });
  sidebarObserver.observe(sidebar, { childList: true });
};

const watchNavigation = () => {
  let lastHref = location.href;
  const check = () => {
    if (location.href === lastHref) return;
    lastHref = location.href;
    markVisited(lastHref);
  };
  for (const name of ['pushState', 'replaceState']) {
    const original = history[name];
    if (typeof original !== 'function') continue;
    history[name] = function (...args) {
      const result = original.apply(this, args);
      check();
      return result;
    };
  }
  window.addEventListener('popstate', check);
  window.addEventListener('pageshow', check);
  window.addEventListener('focus', check);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) check();
  });
  setInterval(check, 1000);
};

const watchClicks = () => {
  const visit = event => {
    if (event.defaultPrevented) return;
    const target = event.target;
    if (!(target instanceof Element)) return;
    const anchor = target.closest('a[href]');
    if (!anchor) return;
    const href = anchor.getAttribute('href');
    if (!href || href.startsWith('#') || /^(javascript|mailto|tel):/i.test(href)) return;
    markVisited(href);
  };
  document.addEventListener('click', visit, true);
  document.addEventListener('auxclick', visit, true);
};

const tick = () => {
  observeList();
  observeSidebar();
  const query = currentQuery();
  if (query !== lastQuery) {
    lastQuery = query;
    renderPanel(true);
    syncButtons();
    return;
  }
  renderPanel();
  syncButtons();
};

const init = () => {
  readSettingsCache();
  loadSettings();
  loadNewTabPref();
  watchNavigation();
  watchClicks();
  observeSidebar();
  document.addEventListener('click', () => {
    document.querySelectorAll('.shortlist-menu:not([hidden])').forEach(menu => {
      menu.hidden = true;
    });
  });
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;
    closeClearSavedModal();
    document.querySelectorAll('.shortlist-menu:not([hidden])').forEach(menu => {
      menu.hidden = true;
    });
  });
  observeList();
  renderPanel(true);
  lastQuery = currentQuery();
  setInterval(tick, 700);
};

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init, { once: true });
} else {
  init();
}
