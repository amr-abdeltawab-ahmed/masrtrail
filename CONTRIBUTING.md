# Contributing

## Correct a place

`data/places.json` is generated: do not edit it by hand, the next import would undo the change.

**First choice: fix it at the source.** Each place page links to its Wikidata item and Wikipedia
article. A correction there helps everyone and arrives with the next import. Introductions can only be
corrected this way.

**Otherwise use `data/overrides.json`.** It is applied last and no script writes it. Places are keyed
by Wikidata ID (the `Q...` number, in the place's Wikidata link).

```json
{
  "include": ["Q1061621"],
  "exclude": { "Q48584": "Rosetta Stone: an object in the British Museum, not a place" },
  "fields": {
    "Q522862": { "name": "Karnak" },
    "Q287731": { "category": "temple" }
  }
}
```

Add your entry to the existing file; do not replace the file with this example.

| Key | Use | Steps to run again |
|---|---|---|
| `fields` | replace `name`, `nameAr`, `category`, `governorate`, `lat`, `lng` or `imageFile` | `build:data` (`imageFile`: `import:images`, then `build:data`) |
| `exclude` | remove a place, with the reason | `build:data` |
| `include` | add a place the class search misses, or a modern city | `npm run import` |

- `category` is one of the values of `CategoryId` in `src/types.ts`.
- `governorate` is written as in `data/places.json`, for example `red-sea` or `south-sinai`.
- `imageFile` is the file name on Wikimedia Commons without `File:`. The licence must be allowed (see
  [data licences](data/LICENSE.md)).
- A new name does not change the page address: `data/slugs.json` keeps it.
- An included place is published only if it also meets the
  publishing rules: English name, coordinates, governorate, category, a usable
  photo and an introduction of at least 120 characters.
- `chapters` and `gems` in the file are not used by the scripts.

### Apply and check

The steps need the import cache, which a fresh copy does not have. There, run `npm run import` once
first (see [README](README.md#importing-data)).

```sh
npm run build:data      # or the steps in the table
npm run validate:data
npm test
```

Commit the override together with the changed files in `data/` and `public/`. Check the difference:
an import with a fresh cache also brings other upstream changes.

## Change the code

```sh
npm ci
npm run lint && npm run typecheck && npm test && npm run validate:data && npm run build
```

- Keep it simple, and add no dependency that the existing stack can replace.
- Keep the existing look: colours and type come from the tokens in `src/app/globals.css`.
- Never commit secrets, `.env` or `.cache/`.
- New photos need an author (where the licence asks), a licence and a source link.

## Photo removal

Write to the address on the site's about page and name the place. To remove or replace a place photo,
set another `imageFile`, or exclude the place.

Code contributions are under the [MIT licence](LICENSE). Data keeps its own licences, see
[data/LICENSE.md](data/LICENSE.md).
