export type CategoryId =
  | "pyramid"
  | "temple"
  | "mosque"
  | "church"
  | "synagogue"
  | "museum"
  | "fortress"
  | "palace"
  | "tomb"
  | "oasis"
  | "reserve"
  | "mountain"
  | "coast"
  | "market"
  | "ancient-site"
  | "monument"
  | "city";

export type PlaceId = string; // Wikidata ID
export type GovernorateId = string;

export type Place = {
  id: PlaceId;
  slug: string;
  name: string;
  nameAr?: string;
  aliases?: string[]; // search only
  summary?: string; // Wikidata description
  text: string; // Wikipedia introduction, cleaned; paragraphs separated by \n\n
  shortened?: boolean; // the introduction was cut; the credit line must say so
  category: CategoryId;
  governorate: GovernorateId;
  lat: number;
  lng: number;
  built?: { year: number; precision: "year" | "decade" | "century" | "millennium" }; // negative = BCE
  culture?: string;
  period?: string;
  website?: string;
  fame: number; // number of Wikimedia pages
  image: {
    file: string;
    width: number;
    height: number;
    color: string; // average colour, "#rrggbb"
    author?: string;
    license: string;
    licenseUrl?: string;
    sourceUrl: string;
  };
  sources: { wikidata: string; wikipedia: string; revision: number; commonsCategory?: string };
  importedAt: string;
};

export type SearchEntry = Pick<
  Place,
  | "id"
  | "slug"
  | "name"
  | "nameAr"
  | "aliases"
  | "category"
  | "governorate"
  | "lat"
  | "lng"
  | "fame"
>;
