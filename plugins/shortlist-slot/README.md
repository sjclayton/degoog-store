# Shortlist

Shortlist is a "visit later" list for degoog search results. Hover a result and click the pin button in its URL row, beside degoog's result menu. The button shows a pushpin icon with an **Add to Shortlist** tooltip; once a result is on the list the icon stays coloured and the tooltip becomes **Remove from Shortlist**, so clicking it again unpins the result. The link is kept in a panel in the results sidebar until you open it, remove it, or clear the list.

Each query has its own list, so you can mark results while searching, come back to the same query later, and pick up where you left off.

## What it does

- Mark results you want to come back to without leaving the search page.
- Keeps one list per query. Paging through a search uses the same list; a different query starts a new one.
- Opens each saved link with the behaviour you configured in degoog: a new tab when **Open links in a new tab** is on, the same tab otherwise.
- Takes an entry off the list once you have visited its URL, when **Remove entries once visited** is on.
- Can stay pinned while the page scrolls, either with degoog's sidebar pin or with its own pin setting.

The panel is a normal sidebar accordion: collapsed by default on narrow screens and open on desktop. It appears only when the current query has entries. Use the cross beside an entry to remove that one, or **Clear all** to empty the current query's list.

## Settings

- **Display mode** — `Compact` shows each saved result's title and hostname. `Full` also shows the snippet and thumbnail. The default is `Compact`.
- **Remove entries once visited** — on by default. Once the URL of a marked result is visited, the entry is taken off your visit-later list. This counts visits from anywhere, not just clicks in the shortlist: same-tab navigation, links opened from other results and new-tab links all count. Turn it off if you want results to stay on the list after you have opened them.
- **Keep the list between sessions** — on by default. Lists are saved in this browser so they are still there after a restart. Turn it off to keep lists only until the page is closed.
- **Panel position** — `Top` (the default) puts the Shortlist panel above the engine stats and suggested searches. `Bottom` puts it below them.
- **Pin this panel while scrolling** — off by default. Keeps only the Shortlist panel in view while the rest of the sidebar scrolls. If degoog's **Pin the results sidebar while scrolling** setting is on, the whole sidebar is already pinned and this setting does nothing extra.
- **Saved data** — the **Clear all saved shortlists** button erases every query's list, not just the current one. Lists for old queries stay in the browser until you open that query again or use this button, so clear them if you no longer need them and want to avoid old lists piling up.

Changing the display mode takes effect the next time the panel is drawn.

## Install

Add this repository in degoog's store settings: `https://github.com/sjclayton/degoog-store.git`. Install the plugin from the repo, then enable and configure it under Settings > Plugins.

## Privacy

Everything is stored locally in the browser. The plugin makes no requests to search providers and sends no data anywhere.

## Troubleshooting

### No button appears on results

Make sure the plugin is enabled under Settings > Plugins and reload the search page. Results added after the page loads are picked up automatically.

### The panel is empty after a new search

The panel shows only the current query's list. Go back to the original query to see its entries, or disable **Remove entries once visited** if you want results to stay after you open them.

### Entries disappeared after a restart

Check **Keep the list between sessions**. When it is off, lists are held in memory only and are lost when the page closes.
