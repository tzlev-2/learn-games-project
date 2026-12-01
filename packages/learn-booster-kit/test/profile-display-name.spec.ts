import { describe, expect, it } from "vitest";
import { getProfileDisplayName, language } from "../src/ui/language";

describe("תצוגת שם פרופיל", () => {
    it("מתרגם רק את שם ברירת המחדל הישן המדויק", () => {
        expect(getProfileDisplayName("Default Profile")).toBe(
            language.profiles.defaultName,
        );
    });

    it.each([
        "Default Profile copy",
        "default profile",
        "Default profile",
        " Default Profile",
        "Default Profile ",
        "Imported student",
        language.profiles.defaultName,
        language.profiles.suggestedName(2),
        "",
    ])("שומר על שם מותאם ללא שינוי: %s", (name) => {
        expect(getProfileDisplayName(name)).toBe(name);
    });
});
