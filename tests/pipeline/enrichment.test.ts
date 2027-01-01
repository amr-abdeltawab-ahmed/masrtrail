import { describe, expect, it } from "vitest";
import { cleanAuthor, judgeImage, licenceAllowed } from "../../scripts/import-images.ts";
import { cleanText } from "../../scripts/import-text.ts";

const clean = (raw: string) => cleanText(raw).text;

describe("text cleaning", () => {
  it("removes empty and leftover brackets", () => {
    expect(clean("Karnak () is a temple .")).toBe("Karnak is a temple.");
    expect(clean("Karnak (Arabic: ; ) , near Luxor.")).toBe("Karnak, near Luxor.");
  });

  it("removes phonetic strings and keeps the rest of the remark", () => {
    expect(
      clean("Karnak (/ˈkɑːr.næk/; Arabic: الكرنك, pronounced [elˈkɑrnɑk]; Coptic: x) is here."),
    ).toBe("Karnak (Arabic: الكرنك; Coptic: x) is here.");
    expect(clean("Kom Ombo (Arabic pronunciation: [koːm ˈʊmbu]) is a town.")).toBe(
      "Kom Ombo is a town.",
    );
    expect(clean("The god Ra (Ancient Egyptian: rʿ) and Ptah (c. 2500 BC) stood.")).toBe(
      "The god Ra (Ancient Egyptian: rʿ) and Ptah (c. 2500 BC) stood.",
    );
  });

  it("removes a spelled-out pronunciation", () => {
    expect(clean("Tanis ( TAY-niss; Latin: Tanis) is old.")).toBe("Tanis (Latin: Tanis) is old.");
  });

  it("keeps paragraphs apart", () => {
    expect(clean("One.\nTwo  words.")).toBe("One.\n\nTwo words.");
  });

  it("cuts a long introduction at a sentence end, not at an abbreviation", () => {
    const sentence = "The temple was built c. 1250 BC by St. Mark and is large. ";
    const { text, shortened } = cleanText(sentence.repeat(40));
    expect(shortened).toBe(true);
    expect(text.length).toBeLessThanOrEqual(1200);
    expect(text.length).toBeGreaterThan(1100);
    expect(text.endsWith("is large.")).toBe(true);
    expect(cleanText(sentence).shortened).toBe(false);
  });
});

describe("licences", () => {
  it("allows only the list", () => {
    for (const name of [
      "Public domain",
      "CC0",
      "CC BY 2.0",
      "CC BY-SA 3.0 de",
      "No restrictions",
    ]) {
      expect(licenceAllowed(name), name).toBe(true);
    }
    for (const name of ["CC BY-NC 2.0", "CC BY-ND 4.0", "CC BY-NC-SA 3.0", "GFDL", "FAL", ""]) {
      expect(licenceAllowed(name), name).toBe(false);
    }
  });

  it("asks for an author when the licence does", () => {
    const info = (license: string, artist: string, width = 4000) => ({
      url: "original",
      thumburl: "thumb",
      descriptionurl: "page",
      width,
      mime: "image/jpeg",
      extmetadata: {
        LicenseShortName: { value: license },
        LicenseUrl: { value: "https://l" },
        Artist: { value: artist },
      },
    });
    expect(judgeImage(info("CC BY-SA 4.0", ""))).toBe("author missing");
    expect(judgeImage(info("CC BY 4.0", "A", 400))).toBe("narrower than 500 px");
    expect(judgeImage(info("Public domain", ""))).toMatchObject({ download: "thumb" });
    expect(judgeImage(info("CC0", "A", 800))).toMatchObject({ download: "original" });
  });
});

describe("authors", () => {
  it("becomes plain text", () => {
    expect(cleanAuthor('<a href="//x">J. &amp; M.\n  <b>Doe</b></a>')).toBe("J. & M. Doe");
    expect(cleanAuthor('Unknown author<span style="display: none;">Unknown author</span>')).toBe(
      undefined,
    );
    expect(cleanAuthor("word ".repeat(100))!.length).toBeLessThanOrEqual(101);
  });
});
