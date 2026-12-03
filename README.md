# sjclayton's degoog extensions

## What's in the repo

| Extension                                                     | Kind   | Type        | What it does                                                   |
| ------------------------------------------------------------- | ------ | ----------- | -------------------------------------------------------------- |
| [Mojeek](engines/mojeek/README.md)                            | Engine | web         | Mojeek web search with automatic ALTCHA solving.               |
| [Reddit](engines/reddit/README.md)                            | Engine | web         | Reddit post and community search through old.reddit.com.       |
| [Reddit Communities](plugins/reddit-community-slot/README.md) | Plugin | slot        | Community cards above results, sorted by members or relevance. |
| [Shortlist](plugins/shortlist-slot/README.md)                 | Plugin | slot        | Per-query list of marked (visit later) results in the sidebar. |
| [Urban Dictionary](plugins/urban-dictionary-slot/README.md)   | Plugin | slot + bang | Top-voted Urban Dictionary definitions; supports !ud bang.     |
| [Yandex](engines/yandex/README.md)                            | Engine | web         | Web search on yandex.com, including `site:` queries.           |
| [Yandex Images](engines/yandex-images/README.md)              | Engine | images      | Image search with size, type and layout filters.               |
| [Yandex Videos](engines/yandex-videos/README.md)              | Engine | videos      | Video search through Yandex's JSON endpoint.                   |
| [Yandex Visual Search](engines/yandex-visual/README.md)       | Engine | images      | Reverse image search for matching pages and images.            |

Each extension has its own README with its settings, notes on configuration / specific behaviours, privacy information and troubleshooting steps.

The Yandex engines exist because Yandex answers searches that other engines refuse.
Google, Bing, DuckDuckGo and Brave drop many NSFW or niche queries and return an empty page.
Yandex returns images, videos or pages for the same words. Treat these engines as a second opinion,
not a replacement for your main engines.

## Install

1. Add this repository in degoog's store settings:
   `https://github.com/sjclayton/degoog-store.git`
2. Open the repo in the store and install the engines and plugins you want.
3. Enable / configure the engines under Settings > Engines, and enable / configure plugins under Settings > Plugins if you installed them.

## Contributing

Anyone who wishes to contribute is welcome to open an issue or submit a pull request.

## License

MIT License - see [LICENSE](LICENSE) file for details.
