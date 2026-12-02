import {
  _clampCount,
  _esc,
  _extractTerm,
  _fetchDefinitions,
  _isSingleWord,
  _renderCard,
  _stripTrigger,
} from './defs.js';

const SLOT_NAME = 'Urban Dictionary';
const SLOT_ID = 'urban-dictionary-slot';

const DEFAULTS = {
  maxDefinitions: '3',
  triggerMode: 'keyword',
};

let currentSettings = { ...DEFAULTS };
let pluginFetch = null;

const _isSidebarPosition = () => ['above-sidebar', 'below-sidebar'].includes(currentSettings.slotPosition);

export const routes = [
  {
    method: 'get',
    path: '/defs',
    async handler(req) {
      const url = new URL(req.url);
      const term = (url.searchParams.get('term') || '').trim();
      const limit = _clampCount(url.searchParams.get('limit') ?? currentSettings.maxDefinitions);
      if (!term)
        return new Response(JSON.stringify({ title: SLOT_NAME, html: '' }), {
          headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
        });
      const defs = await _fetchDefinitions(term, limit, pluginFetch ?? fetch);
      return new Response(JSON.stringify({ title: SLOT_NAME, html: defs.length ? _renderCard(term, defs) : '' }), {
        headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
      });
    },
  },
];

export const slot = {
  isClientExposed: false,
  id: SLOT_ID,
  name: SLOT_NAME,
  position: 'above-results',
  slotPositions: ['above-results', 'below-results', 'above-sidebar', 'below-sidebar', 'at-a-glance'],
  description:
    'Shows top-voted Urban Dictionary definitions for slang, words and phrases, with linked related terms; supports !ud bang.',
  waitForResults: false,

  settingsSchema: [
    {
      key: 'maxDefinitions',
      label: 'Maximum definitions',
      type: 'select',
      description: 'Limit of definitions to show. Maximum 5.',
      options: ['1', '2', '3', '4', '5'],
      default: DEFAULTS.maxDefinitions,
    },
    {
      key: 'triggerMode',
      label: 'Mode',
      type: 'select',
      description:
        'Keyword triggers on phrases like "define X", "meaning of X" and "what is X". Always triggers on any plain single-word query.',
      options: ['keyword', 'always'],
      optionLabels: ['Keyword', 'Always'],
      default: DEFAULTS.triggerMode,
    },
  ],

  init(context) {
    pluginFetch = context?.fetch ?? pluginFetch ?? null;
  },

  configure(settings) {
    currentSettings = { ...DEFAULTS, ...(settings || {}) };
  },

  trigger(query) {
    const text = String(query || '').trim();
    if (!text) return false;
    if (/^!ud\s+/i.test(text) || /\s+!ud$/i.test(text)) return true;
    if (_extractTerm(text)) return true;
    if (currentSettings.triggerMode === 'always' && _isSingleWord(text)) return true;
    return false;
  },

  async execute(query, context) {
    const term = _extractTerm(query) || _stripTrigger(query);
    if (!term) return { title: SLOT_NAME, html: '' };
    const fetchFn = context?.fetch ?? pluginFetch ?? fetch;
    const defs = await _fetchDefinitions(term, _clampCount(currentSettings.maxDefinitions), fetchFn);
    return { title: SLOT_NAME, html: defs.length ? _renderCard(term, defs, _isSidebarPosition()) : '' };
  },
};

export const command = {
  isClientExposed: false,
  name: SLOT_NAME,
  description: 'Show top-voted Urban Dictionary definitions. Usage: `!ud <query>`',
  trigger: 'ud',
  settingsSchema: [],

  init(context) {
    pluginFetch = context?.fetch ?? pluginFetch ?? null;
  },

  async execute(args, context) {
    const term = _stripTrigger(args) || _extractTerm(args);
    if (!term) return { title: SLOT_NAME, html: `<div class="command-result"><p>Type a term after !ud.</p></div>` };
    const fetchFn = context?.fetch ?? pluginFetch ?? fetch;
    const defs = await _fetchDefinitions(term, _clampCount(currentSettings.maxDefinitions), fetchFn);
    if (!defs.length)
      return {
        title: SLOT_NAME,
        html: `<div class="command-result"><p>No definitions found for "${_esc(term)}".</p></div>`,
      };
    return { title: SLOT_NAME, html: _renderCard(term, defs) };
  },
};
