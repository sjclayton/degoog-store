const UD_LINK_SELECTOR = '.ud-slot-wrap a[href]';
const UD_ACCORDION_SELECTOR = '.ud-slot-wrap.sidebar-accordion';

let cachedNewTab = false;

const useNewTab = () => {
  const target = document.querySelector('#results-list .result-title')?.getAttribute('target');
  if (target === '_blank' || target === '_self') return target === '_blank';
  return cachedNewTab;
};

const applyLinkTargets = () => {
  const newTab = useNewTab();
  document.querySelectorAll(UD_LINK_SELECTOR).forEach(link => {
    link.setAttribute('target', newTab ? '_blank' : '_self');
    if (newTab) link.setAttribute('rel', 'noopener');
    else link.removeAttribute('rel');
  });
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
          applyLinkTargets();
        };
      } catch {
        db.close();
      }
    };
  } catch {}
};

const wireUdAccordions = () => {
  document.querySelectorAll(`${UD_ACCORDION_SELECTOR} .sidebar-accordion-toggle`).forEach(toggle => {
    const panel = toggle.closest(UD_ACCORDION_SELECTOR);
    if (!panel || toggle.dataset.sidebarToggleWired === 'true') return;
    toggle.dataset.sidebarToggleWired = 'true';
    const sync = () => toggle.setAttribute('aria-expanded', String(panel.classList.contains('open')));
    toggle.addEventListener('click', () => {
      panel.classList.toggle('open');
      sync();
    });
    if (window.innerWidth >= 768) panel.classList.add('open');
    else panel.classList.remove('open');
    sync();
  });
};

loadNewTabPref();
applyLinkTargets();
wireUdAccordions();
setInterval(() => {
  applyLinkTargets();
  wireUdAccordions();
}, 700);
