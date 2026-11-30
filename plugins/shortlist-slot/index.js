const DEFAULTS = {
  display: 'compact',
  autoRemove: 'true',
  persistence: 'true',
  pin: 'false',
  panelPosition: 'top',
};

const _asBool = value => value === true || value === 'true' || value === 'on' || value === '1';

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
          pin: _asBool(currentSettings.pin),
          panelPosition: currentSettings.panelPosition === 'bottom' ? 'bottom' : 'top',
        }),
        { headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } },
      );
    },
  },
];

export const slot = {
  isClientExposed: false,
  id: 'shortlist',
  name: 'Shortlist',
  position: 'above-sidebar',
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
      description: "Compact shows each saved result's title and hostname. Full also shows the snippet and thumbnail.",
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
      key: 'pin',
      label: 'Pin this panel while scrolling',
      type: 'toggle',
      default: 'false',
      description:
        'Keep the Shortlist panel in view while the rest of the sidebar scrolls. When degoog\'s "Pin the results sidebar while scrolling" setting is on, the whole sidebar is pinned already and this setting has no extra effect.',
    },
    {
      key: 'panelPosition',
      label: 'Panel position',
      type: 'select',
      options: ['top', 'bottom'],
      optionLabels: ['Top', 'Bottom'],
      default: 'top',
      description:
        'Top puts the Shortlist panel above the engine stats and suggested searches. Bottom puts it below them.',
    },
    {
      key: 'clearAllSaved',
      label: 'Saved data',
      type: 'info',
      description:
        'Shortlists are kept by the browser. <button type="button" class="shortlist-clear-all" data-shortlist-clear-all="1">Clear all saved shortlists</button> erases the lists for every query, including queries you may no longer remember.',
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
