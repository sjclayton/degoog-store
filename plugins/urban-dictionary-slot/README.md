# Urban Dictionary

Shows top-voted Urban Dictionary definitions for slang, words and phrases in a slot card.

## What it shows

- Up to three definitions, ordered by Urban Dictionary's voting system (most up-votes first).
- Each definition shows vote counts, example, author, date and a link to the full definition.
- Linked terms inside definitions open on Urban Dictionary directly.
- Card links follow degoog's configured link opening behaviour.
- Panel position is configurable; all degoog slot positions are supported.

## Trigger

- `Keyword` triggers on phrases like `define X`, `meaning of X`, `definition of X`, `what is X`, `what's X`, `what does X mean` and `what is the meaning of X`.
- `Always` triggers on any plain single-word query.

Use `!ud X` with the accompanying Urban Dictionary `!ud` bang plugin to trigger this plugin directly.

## Settings

- `Maximum definitions` - number of top-voted definitions to show. Maximum 3. Default 3.
- `Trigger` - `Keyword` or `Always (for single words)`.
- `Position` - where degoog renders the panel.

## Install

Add this repository in degoog's store settings. Install `Urban Dictionary`, enable and configure it under Settings > Plugins. For the `!ud` bang, also install `Urban Dictionary !ud`.
