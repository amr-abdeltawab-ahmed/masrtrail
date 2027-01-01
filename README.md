# MasrTrail

Discover Egypt, one place at a time.

MasrTrail is an atlas of Egypt built from open data: 802 places in all 27 governorates, each with a
photo, a short history and its sources. No account is needed. The interface is in English; 707 places
also show their Arabic name, and search accepts Arabic.

It is not a booking or review site, and it has no opening hours or prices.

![Home page: a white rock formation in the desert at dusk, under the headline "Egypt is still being discovered."](.github/images/home.jpg)

Photo in the screenshot: [Mohamed abdelzaher](https://commons.wikimedia.org/wiki/File:Mohamed_Abdelzaher_-_White_Desert,_Egypt_00.jpg),
[CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).

| Map of all places | A place | On a phone |
|---|---|---|
| ![The explore map with places grouped into numbered circles beside a list](.github/images/map.jpg) | ![The page of Karnak with its photo and credit](.github/images/place.jpg) | <img src=".github/images/phone.jpg" alt="The page of Abu Simbel on a phone" width="200"> |

Map: [OpenFreeMap](https://openfreemap.org/), © [OpenMapTiles](https://openmaptiles.org/), data from
[OpenStreetMap](https://www.openstreetmap.org/copyright) contributors. Karnak photo:
[Vyacheslav Argenberg](https://commons.wikimedia.org/wiki/File:Luxor,_Egypt,_Karnak.jpg),
[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Abu Simbel photo:
[Olaf Tausch](https://commons.wikimedia.org/wiki/File:Gro%C3%9Fer_Tempel_(Abu_Simbel)_31.jpg), public domain.

[Features](#features) · [Setup](#setup) · [Importing data](#importing-data) · [How it works](#how-it-works) · [Hosting and privacy](#hosting-and-privacy) · [Data and licences](#data-and-licences)

## Features

- Home page in chapters: places by theme, a map of Egypt, hidden gems
- Explore as a grid or a map, with name search and filters for category and governorate, kept in the
  address
- A page per place: photo with credit, introduction, facts, locator map, sources and related places
- Category and governorate pages
- Favourites, visited and bucket list, stored only in your browser
- A random place, sharing, light and dark themes

## Setup

Node 24 and npm.

```sh
npm ci
npm run dev          # http://localhost:3000
```

The data and images are in the repository, so running and building need no import and no key.
`next/font` downloads the fonts from Google Fonts when the site is compiled.

```sh
npm run build        # static site in out/
```

With Docker, which serves the built site through nginx:

```sh
docker compose up -d --build --wait    # http://localhost:8095
docker compose down
```

### Settings

All are optional. `.env.example` lists them.

| Variable | Use | Read from |
|---|---|---|
| `NEXT_PUBLIC_SITE_URL` | public address for canonical and sharing links (default `http://localhost:8095`); set it for a release | shell or `.env`, at build time |
| `BIND_ADDRESS`, `WEB_PORT` | where Docker publishes the site (default `127.0.0.1`, `8095`) | shell or `.env` |
| `MASRTRAIL_CONTACT` | project URL or project address, sent to Wikimedia in the import's User-Agent | **shell only**; the import scripts do not read `.env` |

### Commands

| Command | Does |
|---|---|
| `npm run lint`, `npm run typecheck`, `npm test` | checks of the code |
| `npm run validate:data` | checks the committed data, without network |
| `npm run format` | formats `src`, `tests` and `scripts` |

## Importing data

```sh
export MASRTRAIL_CONTACT=https://example.org/your-project
npm run import
```

This runs four steps, which can also be run one by one:

| Step | Command | Result |
|---|---|---|
| 1 | `npm run import:places` | candidates from Wikidata, boundaries for governorates |
| 2 | `npm run import:text` | introductions from English Wikipedia |
| 3 | `npm run import:images` | photo licences from Wikimedia Commons, 480 and 960 px AVIF files |
| 4 | `npm run build:data` | `data/places.json`, `data/slugs.json`, `public/search-index.json` and a report |

Downloads are cached in `.cache/`, which is not committed, so an interrupted run continues where it
stopped. A fresh copy of the repository has no cache: run the whole import once before
`build:data`. To ask the sources again, add `-- --refresh` to one of the first three steps.

Without a contact the import still runs, but Wikimedia throttles it more. Nothing is written if more
than 5% of records fail or the total falls by more than 10%. Review the difference before keeping a
new import.

The home page scene photos are separate and already in `public/scenes/`.

## How it works

Import scripts run on a developer's machine and write JSON and images into the repository. Next.js
exports the site as plain files. There is no server, database or API at run time, and visitors never
call Wikimedia for the site's pages or photos. The map uses MapLibre GL JS with OpenFreeMap tiles,
loaded only when a map is opened.

To correct a place, see [CONTRIBUTING.md](CONTRIBUTING.md).

## Hosting and privacy

Vercel Web Analytics and Speed Insights are included **only in builds made by Vercel** (when `VERCEL`
is set at build time). Local, Docker and other hosts' builds have no tracking, and the about page
says which applies.

Vercel's Hobby plan is for personal or non-commercial use only.

## Data and licences

The code is under the [MIT licence](LICENSE). **The data and photos are not.**

| Material | Licence |
|---|---|
| Facts from Wikidata | CC0 |
| Introductions from Wikipedia | CC BY-SA 4.0 |
| Photos from Wikimedia Commons | per photo, credited on the site |
| Governorate boundaries from geoBoundaries | ODbL |
| Egypt outline and Nile from Natural Earth | public domain |
| Map data from OpenStreetMap, tiles by OpenFreeMap | ODbL, credited on the map |
| Fonts Marcellus, Alexandria, Amiri | SIL Open Font License |

Details are in [data/LICENSE.md](data/LICENSE.md). The credits of the home page photos are in
`src/content/home.ts`.

A photo can be removed on request; the about page of the site gives the address.
