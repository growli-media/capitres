<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

# Fonts (client rule)

Every page, popup, preview and email-like surface uses the site's own fonts: SFT Schrifted Sans for English and Noto Kufi Arabic for Arabic and Kurdish (see `src/lib/fonts.ts`, `.site-font` in `globals.css`). Never add other fonts (no Inter, serif, monospace or italic styling) on the storefront, the Instagram hub, the signup popup or the pre-order pages. Dashboard previews of those pages wrap them in `.site-font` with the right `lang`.
