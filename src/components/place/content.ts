import type { CategoryId } from "@/types";

/** The maker of the site, and where a mistake or a photo can be reported. */
export const MAKER = {
  name: "Amr Abdeltawab",
  email: "amr.abdeltawabb@gmail.com",
  website: "https://amrabdeltawab.com/",
  profiles: [
    { label: "GitHub", href: "https://github.com/amr-abdeltawab-ahmed" },
    { label: "LinkedIn", href: "https://www.linkedin.com/in/amr-abdeltawabb/" },
  ],
};

/** Our own introductions, shown where a category has a page. */
export const categoryIntros: Record<CategoryId, string> = {
  pyramid:
    "Egypt’s pyramids were built as royal tombs. The best known stand at Giza, and others line the desert edge of the Nile valley, at places such as Saqqara and Dahshur.",
  temple:
    "Ancient Egyptian temples were houses for the gods, often enlarged by one ruler after another. Many of the largest to survive are in the south, at Luxor and between Luxor and Aswan.",
  mosque:
    "Egypt’s mosques span the centuries from the Arab conquest to today. Cairo holds many of the most important, from the mosques of Amr ibn al-As and Ibn Tulun to al-Azhar.",
  church:
    "Christianity reached Egypt in its first centuries, and monasticism took early root in its deserts. The Coptic Orthodox Church is the largest Christian community in the country.",
  synagogue:
    "Jewish communities lived in Egypt for many centuries, above all in Cairo and Alexandria. The synagogues that remain, such as Ben Ezra in Old Cairo, record that history.",
  museum:
    "Egypt’s museums keep everything from the antiquities of the pharaohs to Islamic and Coptic art and the story of the modern country. Many of the largest are in Cairo and Alexandria.",
  fortress:
    "Forts and city walls guarded Egypt’s capitals, coasts and desert roads. Among the best known are the Citadel of Saladin in Cairo and the Citadel of Qaitbay in Alexandria.",
  palace:
    "The family of Muhammad Ali ruled Egypt from the early nineteenth century until the middle of the twentieth, and left palaces in Cairo and Alexandria. Several are now museums or official buildings.",
  tomb: "Tombs are among the richest records of ancient Egypt, with walls that show work, feasts and beliefs about the afterlife. Many are cut into the rock, as in the Valley of the Kings.",
  oasis:
    "West of the Nile, groundwater surfaces in a chain of oases. Siwa, Bahariya, Farafra, Dakhla and Kharga are the best known of the Western Desert.",
  reserve:
    "Egypt’s protected areas take in reefs, desert, mountains and wetlands. Ras Mohammed, at the tip of Sinai, and the White Desert near Farafra are among the best known.",
  mountain:
    "Egypt’s highest mountains are in southern Sinai, where Mount Catherine is the highest peak in the country. Another range runs along the Red Sea.",
  coast:
    "Egypt has long coasts on the Mediterranean and the Red Sea, and lakes behind its northern shore and inland. The Red Sea is known for its coral reefs.",
  market:
    "Some of Egypt’s oldest neighbourhoods are best understood on foot. Al-Muizz Street and the Khan el-Khalili market in Cairo have been busy for centuries.",
  "ancient-site":
    "Ancient towns, cemeteries, quarries and harbours survive across the country, in the valley, the delta and the deserts. Many are quieter than the famous monuments.",
  monument:
    "Gateways, schools, obelisks, towers and historic houses are gathered here. They run from antiquity to the modern age.",
  city: "These are towns and cities worth a journey for their own sake, from the Mediterranean to the far south.",
};
