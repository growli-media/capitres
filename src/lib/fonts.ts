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
    { path: "../fonts/schrifted/Light.ttf", weight: "300", style: "normal" },
    { path: "../fonts/schrifted/Regular.otf", weight: "400", style: "normal" },
    { path: "../fonts/schrifted/Medium.ttf", weight: "500", style: "normal" },
    { path: "../fonts/schrifted/DemiBold.ttf", weight: "600", style: "normal" },
    { path: "../fonts/schrifted/Bold.ttf", weight: "700", style: "normal" },
    { path: "../fonts/schrifted/ExtraBold.ttf", weight: "800", style: "normal" },
    { path: "../fonts/schrifted/Black.ttf", weight: "900", style: "normal" },
  ],
  variable: "--font-schrifted",
  display: "swap",
});

/**
 * Arabic-script (ar + ku/Sorani): Noto Kufi Arabic — self-hosted static
 * family, client-supplied. Replaces the previous Google-hosted Noto Sans
 * Arabic; the CSS variable name stays --font-noto-ar so globals.css and
 * everything downstream needed no changes.
 */
export const notoArabic = localFont({
  src: [
    { path: "../fonts/noto-kufi-arabic/Thin.ttf", weight: "100", style: "normal" },
    { path: "../fonts/noto-kufi-arabic/ExtraLight.ttf", weight: "200", style: "normal" },
    { path: "../fonts/noto-kufi-arabic/Light.ttf", weight: "300", style: "normal" },
    { path: "../fonts/noto-kufi-arabic/Regular.ttf", weight: "400", style: "normal" },
    { path: "../fonts/noto-kufi-arabic/Medium.ttf", weight: "500", style: "normal" },
    { path: "../fonts/noto-kufi-arabic/SemiBold.ttf", weight: "600", style: "normal" },
    { path: "../fonts/noto-kufi-arabic/Bold.ttf", weight: "700", style: "normal" },
    { path: "../fonts/noto-kufi-arabic/ExtraBold.ttf", weight: "800", style: "normal" },
    { path: "../fonts/noto-kufi-arabic/Black.ttf", weight: "900", style: "normal" },
  ],
  variable: "--font-noto-ar",
  display: "swap",
});


/**
 * Aref Ruqaa Bold (SIL OFL): the hand-lettered Ruqaa face the client's label
 * uses for "احنا هيچي، احنا العراق". Used ONLY for that slogan on the Iraq '90
 * drop page so it reads exactly as printed on the inside label.
 */
export const arefRuqaa = localFont({
  src: [{ path: "../fonts/aref-ruqaa/Bold.woff2", weight: "700", style: "normal" }],
  variable: "--font-aref-ruqaa",
  display: "swap",
});
