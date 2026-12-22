# Ioannis Papagiannis, PhD

Live website: [https://papagiai.github.io/](https://papagiai.github.io/)

Project Coordinator at REZOS Brands, with a background in mechanical engineering, materials science, electrochemistry and applied R&D.

## Structure

- `index.html`: page content, metadata, sections and SVG icons.
- `css/styles.css`: layout, local fonts, responsive and print styles.
- `js/main.js`: grouped navigation, portfolio and publication filters, career timeline/list, citations and appearance preferences.
- `assets/images/favicon.svg`: original initials favicon.
- `assets/fonts/`: Inter and Source Serif 4 with SIL Open Font Licenses.
- `tools/verify_site.py`: offline integrity checks.
- `.nojekyll`: disables Jekyll processing.

Plain HTML, CSS and JavaScript. No framework, package installation or build step. Fonts are served locally; there are no analytics, tracking scripts or contact-form services.

## Update the website

1. Edit the text in `index.html`. Section IDs match the sidebar links; preserve them when renaming sections.
2. Preview and run the checks below.
3. Use a separate branch and pull request. After review and explicit owner approval, merge to `main`. GitHub Pages publishes the root of `main` automatically. Check the repository's **Actions** tab for the build/deployment result.

Keep the existing public site running while changes are reviewed.

Duplicate an existing project card, timeline item or publication to add content. Preserve existing IDs; assign unique IDs to new entries. Project filters use `data-project` (`horizon`, `erasmus`, `innovate`, `research`), publication filters use space-separated `data-topics` (`fire`, `nano`, `photo`, `electro`), and the career views use the visible dates and organisation/role headings in Experience and Education. The About highlights count the listed EU projects and publications from these entries; no duplicate count needs maintenance. Verify author order, title, year and DOI. Update both the visible footer date and its `datetime` attribute, and bump CSS/JS query versions when changing those resources.

The homepage initially displays four featured EU projects and three publications. The View all controls and programme/topic filters expose the complete records, including industrial R&D. Direct fragment links reveal hidden entries; without JavaScript all entries remain available.

Keep personal involvement dates distinct from project duration, and individual responsibilities distinct from consortium responsibilities.

## Local preview and checks

Open `index.html` in a browser, or run:

```sh
python -m http.server 4174 --bind 127.0.0.1
```

Visit `http://127.0.0.1:4174`; stop the server with Ctrl+C.

```sh
python tools/verify_site.py
node --check js/main.js
```

Also inspect desktop/mobile layouts, navigation, external links and new downloads. Structural checks do not guarantee third-party availability or certify accessibility compliance.

## GitHub Pages settings

- Repository: `papagiai/papagiai.github.io`
- Source: **Deploy from a branch**
- Branch: **main**
- Folder: **/ (root)**
- HTTPS: enabled

All asset paths are relative. Keep `.nojekyll`. There is no custom domain or routing/build dependency.

## Public assets and contacts

The profile portrait and downloadable CV are owner-provided public assets. Keep the approved portrait crop and use a publication-approved CV when replacing the PDF. Project visuals are original icon-based motifs; use official project logos or published graphical abstracts only when the exact asset and permission to display it are verified. Preserve the existing public contact addresses unless the owner approves changes. Do not copy private work material into the repository.

## Design and licensing

Copyright © 2026 Ioannis Papagiannis. All rights reserved for original material owned by the website owner. See [LICENSE.md](LICENSE.md) for the rights notice and exceptions.

Independently implemented in a restrained academic style: navy sidebar, portrait hero, serif headings, light/dark palettes, project cards, timelines and publication cards. No reference-site personal content or source code is included. Most icons and the favicon are original SVG shapes; the Google Scholar mark uses the [Academicons Google Scholar glyph](https://github.com/jpswalsh/academicons), under the SIL Open Font License. Organisation logos are stored in `assets/images/logos/`; official source URLs and asset notes are recorded in `assets/images/logos/SOURCES.md`. Preserve logo proportions and check both desktop and mobile when replacing them.

Inter and Source Serif 4 are redistributed under the SIL Open Font License. Keep the included licence files with the fonts.

