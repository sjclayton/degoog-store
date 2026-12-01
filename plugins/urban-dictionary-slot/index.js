const UD_API_BASE = 'https://api.urbandictionary.com/v0/define';
const UD_TERM_URL = 'https://www.urbandictionary.com/define.php?term=';
const MAX_DEFINITIONS = 3;
const SLOT_NAME = 'Urban Dictionary';
const SLOT_ID = 'urban-dictionary-slot';

const DEFAULTS = {
  maxDefinitions: '3',
  triggerMode: 'keyword',
};

const _esc = value => {
  if (typeof value !== 'string') return '';
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
};

const _attr = value => _esc(String(value ?? '')).replace(/'/g, '&#39;');

const _termUrl = term => `${UD_TERM_URL}${encodeURIComponent(term)}`;

const _clampCount = value => {
  const parsed = Number.parseInt(String(value ?? DEFAULTS.maxDefinitions), 10);
  if (!Number.isFinite(parsed)) return 1;
  return Math.min(MAX_DEFINITIONS, Math.max(1, parsed));
};

const _renderRich = value => {
  const source = String(value ?? '');
  const linkRe = /\[([^\[\]]+)\]/g;
  let result = '';
  let last = 0;
  let match;
  while ((match = linkRe.exec(source))) {
    result += _esc(source.slice(last, match.index));
    const term = match[1].trim();
    if (term) result += `<a class="ud-term-link" href="${_attr(_termUrl(term))}">${_esc(term)}</a>`;
    last = match.index + match[0].length;
  }
  result += _esc(source.slice(last));
  return result.replace(/\n/g, '<br>');
};

const _voteCount = value => {
  const raw = value ?? 0;
  if (typeof raw === 'number') return Number.isFinite(raw) ? raw : 0;
  let text = String(raw).replace(/,/g, '').trim().toUpperCase();
  let multiplier = 1;
  if (text.endsWith('K')) {
    multiplier = 1000;
    text = text.slice(0, -1);
  } else if (text.endsWith('M')) {
    multiplier = 1000000;
    text = text.slice(0, -1);
  }
  const parsed = Number(text);
  return Number.isFinite(parsed) ? parsed * multiplier : 0;
};

const _upVotes = def => _voteCount(def?.thumbs_up ?? def?.thumbsUp ?? def?.upvotes ?? def?.up ?? def?.votes?.up);
const _downVotes = def =>
  _voteCount(def?.thumbs_down ?? def?.thumbsDown ?? def?.downvotes ?? def?.down ?? def?.votes?.down);
const _score = def => _upVotes(def) - _downVotes(def);

const _sortDefinitions = defs =>
  defs
    .map((def, index) => ({ def, index }))
    .sort((a, b) => _score(b.def) - _score(a.def) || _upVotes(b.def) - _upVotes(a.def) || a.index - b.index)
    .map(entry => entry.def);

const _scrapeCount = (html, label) => {
  const match = html.match(new RegExp(`${label}[^\\d]{0,40}([\\d,]+(?:\\.\\d+)?\\s*[kKmM]?)`, 'i'));
  return match ? _voteCount(match[1].replace(/\\s+/g, '')) : 0;
};

const _enrichVotes = async (defs, fetchFn, term) => {
  const ids = defs.map(def => String(def?.defid || '').trim()).filter(Boolean);
  if (ids.length === 0) return defs;
  try {
    const res = await fetchFn(`https://www.urbandictionary.com/ui/votes?defids=${ids.join(',')}`, {
      headers: {
        Accept: 'text/html',
        Referer: `https://www.urbandictionary.com/define.php?term=${encodeURIComponent(term)}`,
        'X-Requested-With': 'XMLHttpRequest',
        'Sec-Fetch-Site': 'same-origin',
        'Sec-Fetch-Mode': 'cors',
        'Sec-Fetch-Dest': 'empty',
        Origin: 'https://www.urbandictionary.com',
        'X-Up-Target': ids.map(id => `#vote-buttons-${id}`).join(', '),
        'X-Up-Version': '3.14.2',
        'X-Up-Mode': 'root',
        'X-Up-Origin-Mode': 'root',
        'X-Up-Context': '{}',
        'X-Up-Fail-Context': '{}',
        'X-Up-Fail-Mode': 'root',
      },
    });
    if (!res.ok) return defs;
    const html = await res.text();
    for (const def of defs) {
      const id = String(def?.defid || '').trim();
      if (!id) continue;
      const marker = `id="vote-buttons-${id}"`;
      const start = html.indexOf(marker);
      if (start === -1) continue;
      const rest = html.slice(start + marker.length);
      const next = rest.indexOf('id="vote-buttons-');
      const block = next === -1 ? rest : rest.slice(0, next);
      const up = _scrapeCount(block, 'Upvote');
      const down = _scrapeCount(block, 'Downvote');
      if (up !== 0 || down !== 0) {
        def.thumbs_up = up;
        def.thumbs_down = down;
      }
    }
  } catch {}
  return defs;
};

const _fetchDefinitions = async (term, limit, fetchFn) => {
  const url = `${UD_API_BASE}?term=${encodeURIComponent(term)}`;
  const res = await fetchFn(url, { headers: { Accept: 'application/json' } });
  if (!res.ok) return [];
  const data = await res.json();
  const list = Array.isArray(data?.list) ? data.list : [];
  const enriched = await _enrichVotes(list, fetchFn, term);
  return _sortDefinitions(enriched).slice(0, _clampCount(limit));
};

const _renderCard = (term, defs) => {
  const items = defs
    .map(def => {
      const up = _upVotes(def);
      const down = _downVotes(def);
      const href = _attr(def?.permalink || _termUrl(term));
      const example = String(def?.example || '').trim();
      const author = _esc(String(def?.author || ''));
      const date = _dateOnly(def?.written_on);
      return (
        `<article class="ud-card">` +
        `<div class="ud-card-head">` +
        `<span class="ud-votes" aria-label="Votes"><span class="ud-up">▲ ${up}</span><span class="ud-down">▼ ${down}</span></span>` +
        `</div>` +
        `<div class="ud-definition">${_renderRich(def?.definition || '')}</div>` +
        (example ? `<blockquote class="ud-example">${_renderRich(example)}</blockquote>` : '') +
        `<div class="ud-meta">${author ? `<span class="ud-author">${author}</span>` : ''}${date ? `<time class="ud-date" datetime="${_attr(date)}">${_esc(date)}</time>` : ''}<a class="ud-permalink" href="${href}">definition</a></div>` +
        `</article>`
      );
    })
    .join('');

  return (
    `<div class="ud-slot-wrap">` +
    `<div class="ud-head"><a class="ud-heading-link" href="${_attr(_termUrl(term))}">${_esc(term)}</a></div>` +
    `<div class="ud-list">${items}</div>` +
    `</div>`
  );
};

const _stripTrigger = value => {
  let text = String(value ?? '').trim();
  text = text
    .replace(/^!ud[:\s]+/i, '')
    .replace(/\s+!ud$/i, '')
    .trim();
  text = text.replace(/\s+mean(s)?$/i, '').trim();
  return text;
};

const _extractTerm = query => {
  const text = _stripTrigger(query);
  if (!text) return '';
  const patterns = [
    /^define(?:\s+meaning)?(?:\s+of)?[:\s]+(.+)$/i,
    /^definition\s+of[:\s]+(.+)$/i,
    /^meaning\s+of[:\s]+(.+)$/i,
    /^what(?:'s|\s+is)(?:\s+the\s+meaning\s+of)?[:\s]+(.+)$/i,
    /^what\s+does\s+(.+?)\s+mean$/i,
    /^what\s+are\s+(.+?)$/i,
    /^what\s+is\s+the\s+meaning\s+of\s+(.+)$/i,
  ];
  for (const pattern of patterns) {
    const match = text.match(pattern);
    if (match?.[1]?.trim())
      return match[1]
        .trim()
        .replace(/[?!.]+$/, '')
        .trim();
  }
  return '';
};

const _dateOnly = value => {
  if (!value) return '';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '' : date.toISOString().slice(0, 10);
};

const _isSingleWord = text => /^[A-Za-z0-9][A-Za-z0-9'-]*$/.test(text);

let currentSettings = { ...DEFAULTS };
let pluginFetch = null;

export const routes = [
  {
    method: 'get',
    path: '/defs',
    async handler(req) {
      const url = new URL(req.url);
      const term = (url.searchParams.get('term') || '').trim();
      const limit = _clampCount(url.searchParams.get('limit') ?? currentSettings.maxDefinitions);
      if (!term) {
        return new Response(JSON.stringify({ title: SLOT_NAME, html: '' }), {
          headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
        });
      }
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
  slotPositions: [
    'above-results',
    'below-results',
    'full-width-above-results',
    'above-sidebar',
    'below-sidebar',
    'knowledge-panel',
    'at-a-glance',
  ],
  description: 'Shows top-voted Urban Dictionary definitions for slang, words and phrases, with linked related terms.',
  waitForResults: false,

  settingsSchema: [
    {
      key: 'maxDefinitions',
      label: 'Maximum definitions',
      type: 'text',
      default: DEFAULTS.maxDefinitions,
      placeholder: '3',
      description: 'Number of top-voted Urban Dictionary definitions to show. Maximum 3.',
    },
    {
      key: 'triggerModeInfo',
      label: 'Trigger',
      type: 'info',
      description:
        'Keyword (natural language) triggers on phrases like "define X", "meaning of X" and "what is X", etc. Always triggers on any plain single-word query.',
    },
    {
      key: 'triggerMode',
      label: 'Mode',
      type: 'select',
      options: ['keyword', 'always'],
      optionLabels: ['Keyword', 'Always'],
      default: DEFAULTS.triggerMode,
    },
  ],

  init(context) {
    pluginFetch = context?.fetch ?? null;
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
    return { title: SLOT_NAME, html: defs.length ? _renderCard(term, defs) : '' };
  },
};

export default { slot, routes };
