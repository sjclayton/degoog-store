# Urban Dictionary

Shows top-voted Urban Dictionary definitions for slang, words and phrases in a slot card.

## What it shows

- Up to the top 5 definitions ordered by Urban Dictionary's voting system (by up/down-vote ratio).
- Each definition shows vote counts, example uses, its author and date created.
- Linked terms inside definitions open on Urban Dictionary directly.
- Card links follow degoog's configured link opening behaviour.

## Trigger

- `Keyword` triggers on phrases like `define X`, `meaning of X`, `definition of X`, `what is X`, `what's X`, `what does X mean` and `what is the meaning of X`.
- `Always` triggers on any plain single-word query.

Use `!ud <query>` to search only Urban Dictionary.

## Settings

- `Maximum definitions` - number of top-voted definitions to show (default 3).
- `Trigger` - `Keyword` or `Always` (see Trigger for behaviours).
- `Position` - where degoog renders the panel.

## Install

Add this repository in degoog's store settings. Install `Urban Dictionary`, enable and configure it under Settings > Plugins.
