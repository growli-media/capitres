import localFont from "next/font/local";

/**
 * Latin display+body: SFT Schrifted Sans (self-hosted static family,
 * client-supplied — provided by the brand owner; confirm the commercial
 * license with Schrifteria Foundry before scaling distribution). Static
 * files per weight, not a variable font, so there's no "wdth" axis to
 * stretch headings wide the way Archivo's did — display weight now comes
 * from the ExtraBold/Black cuts themselves (see --display-stretch: 100%
 * in globals.css) rather than synthetic width. Arabic-script (ar + ku/
 * Sorani) uses Noto Kufi Arabic below — this family has zero Arabic glyphs.
 */
export const schrifted = localFont({
  src: [
    { path: "../fonts/schrifted/Light.woff2", weight: "300", style: "normal" },
    { path: "../fonts/schrifted/Regular.woff2", weight: "400", style: "normal" },
    { path: "../fonts/schrifted/Medium.woff2", weight: "500", style: "normal" },
    { path: "../fonts/schrifted/DemiBold.woff2", weight: "600", style: "normal" },
    { path: "../fonts/schrifted/Bold.woff2", weight: "700", style: "normal" },
    { path: "../fonts/schrifted/ExtraBold.woff2", weight: "800", style: "normal" },
    { path: "../fonts/schrifted/Black.woff2", weight: "900", style: "normal" },
  ],
  variable: "--font-schrifted",
  display: "swap",
  preload: false, // each page fetches only the weights it uses, so the hero film is not kept waiting
});

/**
 * Arabic-script (ar + ku/Sorani): Noto Kufi Arabic — self-hosted static
 * family, client-supplied. Replaces the previous Google-hosted Noto Sans
 * Arabic; the CSS variable name stays --font-noto-ar so globals.css and
 * everything downstream needed no changes.
 */
export const notoArabic = localFont({
  src: [
    { path: "../fonts/noto-kufi-arabic/Thin.woff2", weight: "100", style: "normal" },
    { path: "../fonts/noto-kufi-arabic/ExtraLight.woff2", weight: "200", style: "normal" },
    { path: "../fonts/noto-kufi-arabic/Light.woff2", weight: "300", style: "normal" },
    { path: "../fonts/noto-kufi-arabic/Regular.woff2", weight: "400", style: "normal" },
    { path: "../fonts/noto-kufi-arabic/Medium.woff2", weight: "500", style: "normal" },
    { path: "../fonts/noto-kufi-arabic/SemiBold.woff2", weight: "600", style: "normal" },
    { path: "../fonts/noto-kufi-arabic/Bold.woff2", weight: "700", style: "normal" },
    { path: "../fonts/noto-kufi-arabic/ExtraBold.woff2", weight: "800", style: "normal" },
    { path: "../fonts/noto-kufi-arabic/Black.woff2", weight: "900", style: "normal" },
  ],
  variable: "--font-noto-ar",
  display: "swap",
  preload: false, // each page fetches only the weights it uses, so the hero film is not kept waiting
});
