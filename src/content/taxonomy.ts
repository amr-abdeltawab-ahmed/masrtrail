import type { CategoryId } from "../types";

export const categories: Record<CategoryId, { label: string; plural: string; slug: string }> = {
  pyramid: { label: "Pyramid", plural: "Pyramids", slug: "pyramids" },
  temple: { label: "Temple", plural: "Temples", slug: "temples" },
  mosque: { label: "Mosque", plural: "Mosques", slug: "mosques" },
  church: {
    label: "Church or monastery",
    plural: "Churches and monasteries",
    slug: "churches-and-monasteries",
  },
  synagogue: { label: "Synagogue", plural: "Synagogues", slug: "synagogues" },
  museum: { label: "Museum", plural: "Museums", slug: "museums" },
  fortress: { label: "Fortress", plural: "Fortresses", slug: "fortresses" },
  palace: { label: "Palace", plural: "Palaces", slug: "palaces" },
  tomb: { label: "Tomb", plural: "Tombs", slug: "tombs" },
  oasis: { label: "Oasis", plural: "Oases", slug: "oases" },
  reserve: { label: "Nature reserve", plural: "Nature reserves", slug: "nature-reserves" },
  mountain: { label: "Mountain", plural: "Mountains", slug: "mountains" },
  coast: { label: "Coast and islands", plural: "Coast and islands", slug: "coast-and-islands" },
  market: { label: "Market or street", plural: "Markets and streets", slug: "markets-and-streets" },
  "ancient-site": {
    label: "Archaeological site",
    plural: "Archaeological sites",
    slug: "archaeological-sites",
  },
  monument: {
    label: "Monument or historic building",
    plural: "Monuments and historic buildings",
    slug: "monuments",
  },
  city: { label: "City or town", plural: "Cities and towns", slug: "cities-and-towns" },
};

export const collections: { id: string; label: string; categories: CategoryId[] }[] = [
  { id: "ancient-egypt", label: "Ancient Egypt", categories: ["pyramid", "temple", "tomb"] },
  {
    id: "archaeological-sites",
    label: "Archaeological sites",
    categories: ["ancient-site", "pyramid", "temple", "tomb"],
  },
  { id: "museums", label: "Museums", categories: ["museum"] },
  {
    id: "historical-architecture",
    label: "Historical architecture",
    categories: ["mosque", "church", "synagogue", "fortress", "palace", "market", "monument"],
  },
  { id: "natural-wonders", label: "Natural wonders", categories: ["oasis", "reserve", "mountain"] },
  { id: "coast", label: "Coast", categories: ["coast"] },
  { id: "cities-and-towns", label: "Cities and towns", categories: ["city"] },
  { id: "hidden-gems", label: "Hidden gems", categories: [] },
];

export const GEM_MAX_FAME = 4;

export const governorates: Record<string, string> = {
  alexandria: "Alexandria",
  aswan: "Aswan",
  asyut: "Asyut",
  beheira: "Beheira",
  "beni-suef": "Beni Suef",
  cairo: "Cairo",
  dakahlia: "Dakahlia",
  damietta: "Damietta",
  faiyum: "Faiyum",
  gharbia: "Gharbia",
  giza: "Giza",
  ismailia: "Ismailia",
  "kafr-el-sheikh": "Kafr El Sheikh",
  luxor: "Luxor",
  matruh: "Matrouh",
  minya: "Minya",
  monufia: "Monufia",
  "new-valley": "New Valley",
  "north-sinai": "North Sinai",
  "port-said": "Port Said",
  qalyubia: "Qalyubia",
  qena: "Qena",
  "red-sea": "Red Sea",
  sharqia: "Sharqia",
  sohag: "Sohag",
  "south-sinai": "South Sinai",
  suez: "Suez",
};
