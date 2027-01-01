import type { SceneImage } from "@/components/Scene";

export const scenes = {
  dunes: {
    src: "/scenes/dunes",
    width: 1920,
    color: "#7E6C8D",
    position: "70% 35%",
    alt: "White chalk rock formations on pale desert ground under a dusk sky",
    credit: {
      author: "Mohamed abdelzaher",
      license: "CC BY-SA 4.0",
      licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0/",
      sourceUrl:
        "https://commons.wikimedia.org/wiki/File:Mohamed_Abdelzaher_-_White_Desert,_Egypt_00.jpg",
    },
  },
  dunesGiza: {
    src: "/scenes/dunes-giza",
    width: 1920,
    color: "#B1B4B4",
    position: "50% 60%",
    alt: "Three large pyramids and smaller queens’ pyramids on the sandy Giza plateau",
    credit: {
      author: "Ricardo Liberato",
      license: "CC BY-SA 2.0",
      licenseUrl: "https://creativecommons.org/licenses/by-sa/2.0/",
      sourceUrl: "https://commons.wikimedia.org/wiki/File:All_Gizah_Pyramids.jpg",
    },
  },
  dusk: {
    src: "/scenes/dusk",
    width: 1920,
    color: "#3B261E",
    position: "65% 65%",
    alt: "The sun setting behind rocky desert hills at Wadi El Hitan",
    credit: {
      author: "Harby6020",
      license: "CC BY-SA 4.0",
      licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0/",
      sourceUrl: "https://commons.wikimedia.org/wiki/File:Hidden_Lights.jpg",
    },
  },
  columns: {
    src: "/scenes/columns",
    width: 1920,
    color: "#828079",
    position: "50% 40%",
    alt: "Rows of tall carved sandstone columns along a paved aisle in Karnak’s great hall",
    credit: {
      author: "Holger Uwe Schmitt",
      license: "CC BY-SA 4.0",
      licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0/",
      sourceUrl:
        "https://commons.wikimedia.org/wiki/File:134_S%C3%A4ulen_in_16_Reihen_geordnet_trugen_das_Dach_der_Halle._12.jpg",
    },
  },
  reef: {
    src: "/scenes/reef",
    width: 1920,
    color: "#917770",
    position: "60% 60%",
    alt: "Coral formations and small fish on an underwater reef at Ras Mohammed",
    credit: {
      author: "Diego Delso, delso.photo",
      license: "CC BY-SA 4.0",
      licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0/",
      sourceUrl:
        "https://commons.wikimedia.org/wiki/File:Arrecife_de_coral,_parque_nacional_Ras_Muhammad,_Egipto,_2022-03-26,_DD_170.jpg",
    },
  },
  nubia: {
    src: "/scenes/nubia",
    width: 1920,
    color: "#9B9694",
    position: "50% 50%",
    alt: "A domed house with blue, red and yellow painted walls and arched windows in Gharb Soheil",
    credit: {
      author: "Hatem Moushir",
      license: "CC BY-SA 4.0",
      licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0/",
      sourceUrl: "https://commons.wikimedia.org/wiki/File:Gharb_Seheil_by_Hatem_Moushir_20.JPG",
    },
  },
  mashrabiya: {
    src: "/scenes/mashrabiya",
    width: 1920,
    color: "#2F2822",
    position: "50% 50%",
    alt: "Light coming through a wooden mashrabiya screen inside Bayt Al-Suhaymi in Cairo",
    credit: {
      author: "Ahmed Al.Badawy",
      license: "CC BY-SA 2.0",
      licenseUrl: "https://creativecommons.org/licenses/by-sa/2.0/",
      sourceUrl:
        "https://commons.wikimedia.org/wiki/File:Flickr_-_HuTect_ShOts_-_Mashrabiya_%D9%85%D8%B4%D8%B1%D8%A8%D9%8A%D8%A9_-_Bayt_Al-Suhaymi_%D8%A8%D9%8A%D8%AA_%D8%A7%D9%84%D8%B3%D8%AD%D9%8A%D9%85%D9%8A_-_Cairo_-_Egypt_-_29_05_2010.jpg",
    },
  },
  map: {
    src: "/scenes/map",
    width: 2160,
    color: "#0A3650",
    alt: "Illustrated map of Egypt with the Nile, the deserts and both seas",
  },
  pattern: { src: "/scenes/pattern", width: 1400, color: "#A98A5C", alt: "" },
} satisfies Record<string, SceneImage>;

export const heroChapters: { label: string; scene: SceneImage }[] = [
  { label: "The deserts", scene: scenes.dunes },
  { label: "Temples and monuments", scene: scenes.columns },
  { label: "Historic Cairo", scene: scenes.mashrabiya },
  { label: "The Red Sea", scene: scenes.reef },
  { label: "Aswan and Nubia", scene: scenes.nubia },
  { label: "Hidden gems", scene: scenes.dusk },
];

export const collections = [
  "All places",
  "Ancient Egypt",
  "Archaeological sites",
  "Museums",
  "Historical architecture",
  "Natural wonders",
  "Coast",
  "Cities and towns",
  "Hidden gems",
] as const;

export type Collection = Exclude<(typeof collections)[number], "All places">;

export type MapPlace = {
  key: string;
  id?: string; // Wikidata ID; without one the place has no page
  name: string;
  nameAr: string;
  lat: number; // Wikidata's point for the ID
  lng: number;
  region: string;
  note: string;
  collections: Collection[];
  label: "left" | "right";
  nudge?: [number, number]; // pixels on the 1440 px map, to separate close markers
  spread?: [number, number]; // screen pixels added on phones, so that each marker can be tapped
};

export const mapPlaces: MapPlace[] = [
  {
    key: "giza",
    id: "Q37200",
    name: "Great Pyramid of Giza",
    nameAr: "الهرم الأكبر",
    lat: 29.97915,
    lng: 31.13422,
    region: "Giza",
    note: "The last of the ancient wonders still standing, on the edge of a city of millions.",
    collections: ["Ancient Egypt", "Archaeological sites"],
    label: "left",
    nudge: [-26, 6],
    spread: [-11, 0],
  },
  {
    key: "gem",
    id: "Q2583681",
    name: "Grand Egyptian Museum",
    nameAr: "المتحف المصري الكبير",
    lat: 29.993611,
    lng: 31.119722,
    region: "Giza",
    note: "Tutankhamun’s treasures, a short walk from the pyramids.",
    collections: ["Ancient Egypt", "Museums"],
    label: "left",
    nudge: [-22, -24],
    spread: [-3, -13],
  },
  {
    key: "muizz",
    id: "Q4119402",
    name: "Al-Muizz Street",
    nameAr: "شارع المعز",
    lat: 30.0467,
    lng: 31.26,
    region: "Historic Cairo",
    note: "Mosques, schools, fountains and houses from the Fatimids to the Ottomans, on one street.",
    collections: ["Historical architecture", "Cities and towns"],
    label: "right",
    nudge: [22, -24],
    spread: [0, -12],
  },
  {
    key: "citadel",
    id: "Q1988240",
    name: "Citadel of Saladin",
    nameAr: "قلعة صلاح الدين",
    lat: 30.0294,
    lng: 31.2614,
    region: "Historic Cairo",
    note: "Begun in 1176 on a spur of the Muqattam hills. The best view of Cairo is from its walls.",
    collections: ["Historical architecture"],
    label: "right",
    nudge: [30, 2],
    spread: [12, 3],
  },
  {
    key: "coptic",
    id: "Q1784177",
    name: "Coptic Museum",
    nameAr: "المتحف القبطي",
    lat: 30.005917,
    lng: 31.230667,
    region: "Old Cairo",
    note: "Textiles, manuscripts and carved stone from Egypt’s Christian centuries.",
    collections: ["Museums"],
    label: "right",
    nudge: [14, 24],
    spread: [-5, 20],
  },
  {
    key: "alex",
    id: "Q501851",
    name: "Bibliotheca Alexandrina",
    nameAr: "مكتبة الإسكندرية",
    lat: 31.208889,
    lng: 29.909167,
    region: "Alexandria",
    note: "A tilted disc of glass and granite facing the Mediterranean, opened in 2002.",
    collections: ["Museums", "Coast", "Cities and towns"],
    label: "left",
  },
  {
    key: "karnak",
    id: "Q522862",
    name: "Karnak Temple",
    nameAr: "معبد الكرنك",
    lat: 25.718333,
    lng: 32.658333,
    region: "Luxor",
    note: "A temple city that kept growing for some two thousand years.",
    collections: ["Ancient Egypt", "Archaeological sites"],
    label: "right",
  },
  {
    key: "simbel",
    id: "Q134140",
    name: "Abu Simbel",
    nameAr: "أبو سمبل",
    lat: 22.336944,
    lng: 31.625556,
    region: "Lake Nasser",
    note: "Cut into a cliff for Ramesses II, then moved to higher ground, block by block, in the 1960s.",
    collections: ["Ancient Egypt", "Archaeological sites"],
    label: "left",
  },
  {
    key: "philae",
    id: "Q245062",
    name: "Philae",
    nameAr: "فيلة",
    lat: 24.021528,
    lng: 32.884167,
    region: "Aswan",
    note: "The island temple of Isis, reached only by boat.",
    collections: ["Ancient Egypt", "Archaeological sites"],
    label: "right",
    nudge: [12, 12],
    spread: [7, 0],
  },
  {
    key: "soheil",
    name: "Gharb Soheil",
    nameAr: "غرب سهيل",
    lat: 24.061,
    lng: 32.863,
    region: "Aswan",
    note: "A Nubian village of painted houses above the west bank.",
    collections: ["Cities and towns", "Historical architecture"],
    label: "left",
    nudge: [-12, -8],
    spread: [-7, 0],
  },
  {
    key: "siwa",
    id: "Q12218198",
    name: "Shali Fortress, Siwa",
    nameAr: "شالي، سيوة",
    lat: 29.201319,
    lng: 25.519231,
    region: "Siwa Oasis",
    note: "A mud-and-salt town, partly melted by heavy rain in 1926, above springs and palm groves.",
    collections: ["Historical architecture", "Hidden gems"],
    label: "right",
  },
  {
    key: "hitan",
    id: "Q501833",
    name: "Wadi El Hitan",
    nameAr: "وادي الحيتان",
    lat: 29.270833,
    lng: 30.043889,
    region: "Fayoum",
    note: "Whales with hind legs, about 40 million years old, lying in open desert.",
    collections: ["Natural wonders", "Hidden gems"],
    label: "left",
    nudge: [-8, 10],
    spread: [-10, 0],
  },
  {
    key: "fayoum",
    id: "Q1399125",
    name: "Al-Fayoum",
    nameAr: "الفيوم",
    lat: 29.453611,
    lng: 30.580833,
    region: "Fayoum",
    note: "Waterwheels, a salt lake and the potters of Tunis village.",
    collections: ["Cities and towns", "Hidden gems"],
    label: "right",
    spread: [-5, 10],
  },
  {
    key: "white",
    id: "Q2556953",
    name: "White Desert",
    nameAr: "الصحراء البيضاء",
    lat: 27.277336,
    lng: 28.200442,
    region: "Farafra",
    note: "Chalk towers shaped by the wind, best seen from a sleeping bag.",
    collections: ["Natural wonders"],
    label: "right",
  },
  {
    key: "cath",
    id: "Q185362",
    name: "St. Catherine",
    nameAr: "سانت كاترين",
    lat: 28.555831,
    lng: 33.975561,
    region: "South Sinai",
    note: "A sixth-century monastery at the foot of Mount Sinai, still home to monks.",
    collections: ["Historical architecture", "Hidden gems"],
    label: "right",
  },
  {
    key: "rasm",
    id: "Q1028367",
    name: "Ras Mohammed",
    nameAr: "رأس محمد",
    lat: 27.769444,
    lng: 34.209722,
    region: "South Sinai",
    note: "A national park where the reef wall begins a few steps from the sand.",
    collections: ["Natural wonders", "Coast"],
    label: "right",
  },
  {
    key: "quseir",
    id: "Q310751",
    name: "El Quseir",
    nameAr: "القصير",
    lat: 26.109072,
    lng: 34.275997,
    region: "Red Sea coast",
    note: "An old pilgrim and spice port with coral-stone houses and an Ottoman fort.",
    collections: ["Coast", "Cities and towns", "Hidden gems"],
    label: "right",
  },
  {
    key: "kharga",
    id: "Q428570",
    name: "Kharga Oasis",
    nameAr: "الواحات الخارجة",
    lat: 25.25,
    lng: 30.55,
    region: "Western Desert",
    note: "Domed mud-brick chapels at Bagawat, painted in the early Christian centuries.",
    collections: ["Archaeological sites", "Hidden gems"],
    label: "left",
  },
];

export const gems: { key: string; scene: SceneImage }[] = [
  {
    key: "hitan",
    scene: {
      src: "/scenes/gem-hitan",
      width: 1920,
      color: "#938471",
      position: "50% 60%",
      alt: "A fossil whale skeleton, roped off on open desert ground at Wadi El Hitan at sunset",
      credit: {
        author: "AhmedMosaad",
        license: "CC BY-SA 4.0",
        licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0/",
        sourceUrl:
          "https://commons.wikimedia.org/wiki/File:The_whales_fossils_at_Wadi_El-Hitan,_Egypt_2017.jpg",
      },
    },
  },
  {
    key: "siwa",
    scene: {
      src: "/scenes/gem-siwa",
      width: 1920,
      color: "#A49689",
      position: "65% 45%",
      alt: "Mud-brick ruins of Shali covering a hill above palm groves at Siwa",
      credit: {
        author: "Michael Hermann",
        license: "CC BY-SA 4.0",
        licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0/",
        sourceUrl: "https://commons.wikimedia.org/wiki/File:Shali_(Historic_Center_of_Siwa)_02.JPG",
      },
    },
  },
  {
    key: "cath",
    scene: {
      src: "/scenes/gem-cath",
      width: 1920,
      color: "#8F8276",
      position: "35% 50%",
      alt: "Saint Catherine’s Monastery in a rocky valley below high Sinai mountains",
      credit: {
        author: "Hatem Moushir",
        license: "CC BY-SA 4.0",
        licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0/",
        sourceUrl:
          "https://commons.wikimedia.org/wiki/File:Saint_Catherine%27s_Monastery,_photo_by_Hatem_Moushir_11.jpg",
      },
    },
  },
  {
    key: "fayoum",
    scene: {
      src: "/scenes/gem-fayoum",
      width: 1920,
      color: "#B2A88B",
      position: "60% 60%",
      alt: "A sandy shore and scrub beside the wide water of Lake Qarun in Fayoum",
      credit: {
        author: "Khaledfawzy1",
        license: "CC BY-SA 4.0",
        licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0/",
        sourceUrl:
          "https://commons.wikimedia.org/wiki/File:Elfayoum_%D9%87%D8%B6%D8%A8%D8%A9_%D9%88%D8%A7%D8%AF%D9%8A_%D8%A7%D9%84%D8%B1%D9%8A%D8%A7%D9%86.jpg",
      },
    },
  },
  {
    key: "quseir",
    scene: {
      src: "/scenes/gem-quseir",
      width: 1920,
      color: "#6F696A",
      position: "65% 50%",
      alt: "The stone wall and round tower of El Quseir fort in front of town buildings",
      credit: {
        author: "Summering2018",
        license: "CC BY-SA 4.0",
        licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0/",
        sourceUrl: "https://commons.wikimedia.org/wiki/File:Al-Qusair_fort.jpg",
      },
    },
  },
  {
    key: "kharga",
    scene: {
      src: "/scenes/gem-kharga",
      width: 1920,
      color: "#98836A",
      position: "55% 35%",
      alt: "Domed mud-brick chapels spread across sandy ground at Bagawat",
      credit: {
        author: "isawnyu",
        license: "CC BY 2.0",
        licenseUrl: "https://creativecommons.org/licenses/by/2.0/",
        sourceUrl: "https://commons.wikimedia.org/wiki/File:Bagawat_(II).jpg",
      },
    },
  },
];

export type ChapterPlace = { id?: string; name: string; nameAr: string; note?: string };

export const temples: ChapterPlace[] = [
  { id: "Q522862", name: "Karnak", nameAr: "الكرنك", note: "Luxor" },
  { id: "Q134140", name: "Abu Simbel", nameAr: "أبو سمبل", note: "Lake Nasser" },
  { id: "Q37200", name: "Great Pyramid", nameAr: "الهرم الأكبر", note: "Giza" },
];

export const cairo: ChapterPlace[] = [
  { id: "Q1988240", name: "Citadel of Saladin", nameAr: "قلعة صلاح الدين" },
  { id: "Q4119402", name: "Al-Muizz Street", nameAr: "شارع المعز" },
  { id: "Q1784177", name: "Coptic Museum", nameAr: "المتحف القبطي" },
];

export const redSea: ChapterPlace[] = [
  { id: "Q1028367", name: "Ras Mohammed", nameAr: "رأس محمد" },
  { id: "Q3105444", name: "Giftun Islands", nameAr: "جزر الجفتون" },
  { id: "Q310751", name: "El Quseir", nameAr: "القصير" },
];

export const aswan: ChapterPlace[] = [
  { name: "Gharb Soheil", nameAr: "غرب سهيل", note: "Nubian village" },
  { id: "Q245062", name: "Philae", nameAr: "فيلة", note: "Island temple" },
];

export const deserts: ChapterPlace[] = [
  { id: "Q2556953", name: "White Desert", nameAr: "الصحراء البيضاء" },
  { id: "Q2008735", name: "Siwa Oasis", nameAr: "واحة سيوة" },
];

/** Every photograph on the home page, in reading order, for the credit list. */
export const photographs: SceneImage[] = [
  ...heroChapters.map(({ scene }) => scene),
  scenes.dunesGiza,
  ...gems.map(({ scene }) => scene),
];
