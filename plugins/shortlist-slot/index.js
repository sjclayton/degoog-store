import { readFileSync } from 'fs';
import { join } from 'path';

const DEFAULTS = {
  display: 'compact',
  autoRemove: 'true',
  persistence: 'true',
};

const _asBool = value => value === true || value === 'true' || value === 'on' || value === '1';

const _slotPosition = () => {
  try {
    const file =
      process.env.DEGOOG_PLUGIN_SETTINGS_FILE ||
      join(process.env.DEGOOG_DATA_DIR || join(process.cwd(), 'data'), 'plugin-settings.json');
    const store = JSON.parse(readFileSync(file, 'utf8'));
    for (const [id, settings] of Object.entries(store)) {
      if (typeof id !== 'string' || !id.toLowerCase().endsWith('shortlist-slot')) continue;
      const value = settings?.slotPosition;
      if (value === 'above-sidebar' || value === 'below-sidebar') return value;
    }
  } catch {}
  return 'above-sidebar';
};

let currentSettings = { ...DEFAULTS };

export const routes = [
  {
    method: 'get',
    path: '/settings',
    handler() {
      return new Response(
        JSON.stringify({
          display: currentSettings.display === 'full' ? 'full' : 'compact',
          autoRemove: _asBool(currentSettings.autoRemove),
          persistence: _asBool(currentSettings.persistence),
          position: _slotPosition(),
        }),
        { headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } },
      );
    },
  },
  {
    method: 'get',
    path: '/clear-all',
    handler() {
      const html =
        '<!doctype html><html><head><meta charset="utf-8"><title>Clear Shortlist</title></head><body>' +
        "<script>if (window.confirm('Clear every saved Shortlist? This cannot be undone.')) { localStorage.removeItem('shortlist:v1'); } window.location.replace('/settings/plugins');<\/script>" +
        '</body></html>';
      return new Response(html, {
        headers: {
          'Content-Type': 'text/html; charset=utf-8',
          'Cache-Control': 'no-store',
          'Content-Security-Policy': "default-src 'none'; script-src 'unsafe-inline'; base-uri 'none'",
        },
      });
    },
  },
];

export const slot = {
  isClientExposed: false,
  id: 'shortlist',
  name: 'Shortlist',
  position: 'above-sidebar',
  slotPositions: ['above-sidebar', 'below-sidebar'],
  description:
    "Adds a hover button to mark results you want to visit later and keeps them in a per-query list in the sidebar. Entries open with degoog's configured link behaviour and can be removed automatically once visited.",

  settingsSchema: [
    {
      key: 'display',
      label: 'Display mode',
      type: 'select',
      options: ['compact', 'full'],
      optionLabels: ['Compact', 'Full'],
      default: 'compact',
      description:
        "Compact shows each saved result's title and domain. Full also shows the description snippet and thumbnail (if available).",
    },
    {
      key: 'autoRemove',
      label: 'Remove entries once visited',
      type: 'toggle',
      default: 'true',
      description:
        'Take an entry off your visit-later list as soon as its URL is opened, whether from the shortlist or anywhere else. Turn this off to keep results on the list after you have visited them.',
    },
    {
      key: 'persistence',
      label: 'Keep the list between sessions',
      type: 'toggle',
      default: 'true',
      description:
        "Save each query's visit-later list in this browser so it is still there after a restart. When off, the list lasts only until the page is closed.",
    },
    {
      key: 'clearAllSaved',
      label: 'Saved data',
      type: 'info',
      description:
        'Shortlists are kept by the browser. <a class="shortlist-clear-all" data-shortlist-clear-all="1" target="_self" href="/api/plugin/shortlist-slot/clear-all">Clear all saved shortlists</a> erases the lists for every query, including queries you may no longer remember.',
    },
  ],

  configure(settings) {
    currentSettings = { ...DEFAULTS, ...(settings || {}) };
  },

  trigger() {
    return false;
  },

  async execute() {
    return { title: '', html: '' };
  },
};

export default { slot, routes };
