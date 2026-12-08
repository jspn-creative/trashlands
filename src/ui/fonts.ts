// Font choices for the menus, for a comparison on the dev server. menu.css imports the first font of each list, Saira Condensed and Anton, and only those ship. The other fonts are dev dependencies: main.ts and dev/plates.html import this file only on the dev server, so a build holds none of them.

interface FontChoice {
  /** The value of the CSS font-family. */
  family: string;
  /** Loads the font files. The default font needs none, because menu.css imports it. */
  load?: () => Promise<unknown>;
}

interface TitleChoice extends FontChoice {
  /** The font weight of the title. */
  weight: number;
  /** The width of the word "TRASHLANDS" in em, at that weight and with the letter spacing of the title. menu.css sizes the title from it, so a wide font gets smaller letters. */
  em: number;
}

const UI_FALLBACK = '"Avenir Next Condensed", "Arial Narrow", sans-serif';

export const UI_FONTS: Record<string, FontChoice> = {
  saira: { family: `"Saira Condensed", ${UI_FALLBACK}` },
  barlow: {
    family: `"Barlow Condensed", ${UI_FALLBACK}`,
    load: () => Promise.all([import("@fontsource/barlow-condensed/latin-600.css"), import("@fontsource/barlow-condensed/latin-700.css"), import("@fontsource/barlow-condensed/latin-800.css")]),
  },
  oswald: { family: `"Oswald Variable", ${UI_FALLBACK}`, load: () => import("@fontsource-variable/oswald/index.css") },
  avenir: { family: UI_FALLBACK },
};

export const TITLE_FONTS: Record<string, TitleChoice> = {
  anton: { family: `"Anton", ${UI_FALLBACK}`, weight: 400, em: 5 },
  archivo: { family: `"Archivo Black", ${UI_FALLBACK}`, weight: 400, em: 7.96, load: () => import("@fontsource/archivo-black/latin-400.css") },
  barlow: { family: `"Barlow Condensed", ${UI_FALLBACK}`, weight: 900, em: 5.24, load: () => import("@fontsource/barlow-condensed/latin-900.css") },
  saira: { family: `"Saira Condensed", ${UI_FALLBACK}`, weight: 900, em: 5.15, load: () => import("@fontsource/saira-condensed/latin-900.css") },
  oswald: { family: `"Oswald Variable", ${UI_FALLBACK}`, weight: 700, em: 5.72, load: () => import("@fontsource-variable/oswald/index.css") },
};

/** Switches the menu font, the title font, or both. A name that is not in the lists changes nothing. */
export async function applyFonts(ui: string | null | undefined, title: string | null | undefined): Promise<void> {
  const style = document.documentElement.style;
  const uiFont = ui ? UI_FONTS[ui] : undefined;
  const titleFont = title ? TITLE_FONTS[title] : undefined;
  await Promise.all([uiFont?.load?.(), titleFont?.load?.()]);
  if (uiFont) style.setProperty("--font-ui", uiFont.family);
  if (titleFont) {
    style.setProperty("--font-title", titleFont.family);
    style.setProperty("--title-weight", String(titleFont.weight));
    style.setProperty("--title-em", String(titleFont.em));
  }
}
