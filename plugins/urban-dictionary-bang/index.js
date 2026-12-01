const SLOT_NAME = 'Urban Dictionary';
const SLOT_ROUTE = '/api/plugin/urban-dictionary-slot/defs';

let apiBase = '';
let fetchFn = null;

const _esc = value => {
  if (typeof value !== 'string') return '';
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
};

const _base = value => String(value || '').replace(/\/$/, '');

const command = {
  isClientExposed: false,
  name: 'Urban Dictionary',
  description: 'Show top-rated Urban Dictionary definitions. Requires the Urban Dictionary slot plugin.',
  trigger: 'ud',
  settingsSchema: [],

  init(context) {
    apiBase = _base(context?.apiBase);
    if (context?.fetch) fetchFn = context.fetch;
  },

  async execute(args) {
    const term = String(args || '').trim();
    if (!term) {
      return { title: SLOT_NAME, html: `<div class="command-result"><p>Type a term after !ud.</p></div>` };
    }
    try {
      const url = `${_base(apiBase)}${SLOT_ROUTE}?term=${encodeURIComponent(term)}`;
      const res = await (fetchFn ?? fetch)(url, { headers: { Accept: 'application/json' } });
      if (!res.ok) throw new Error(res.statusText);
      const data = await res.json();
      if (!data?.html?.trim()) {
        return {
          title: SLOT_NAME,
          html: `<div class="command-result"><p>No Urban Dictionary definitions for <strong>${_esc(term)}</strong>.</p></div>`,
        };
      }
      return { title: data.title || `${SLOT_NAME}: ${term}`, html: data.html };
    } catch {
      return {
        title: SLOT_NAME,
        html: `<div class="command-result"><p>Urban Dictionary is unavailable. Is the Urban Dictionary slot plugin installed?</p></div>`,
      };
    }
  },
};

export default command;
