# Licences of the data

The code of this project and its data are licensed separately. The data is **not** covered by the
licence of the code.

| Material | Where | Licence |
|---|---|---|
| Facts from Wikidata (names, coordinates, classes, dates) | `places.json`, `../public/search-index.json` | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) |
| Introductions from Wikipedia (`text`) | `places.json` | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Each record links to its article and names the revision. Phonetic strings and empty brackets were removed; records with `shortened` were cut |
| Photos from Wikimedia Commons | `../public/places/` | Per file: see `image.license`, `image.licenseUrl`, `image.author` and `image.sourceUrl` of the record. Resized and converted to AVIF |
| Governorates of places without one in Wikidata | `places.json` | Decided with [geoBoundaries](https://www.geoboundaries.org/) polygons, [ODbL](https://opendatacommons.org/licenses/odbl/) |

Anyone who reuses the introductions must credit them and share them under CC BY-SA 4.0. Anyone who
reuses a photo must follow the licence of that file.
