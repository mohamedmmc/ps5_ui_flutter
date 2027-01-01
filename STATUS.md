# Project Status

**Last updated:** 2027-01-01
**Current phase:** online at https://mohamedmelekchtourou.com. The 3D studio is the home, the systems (PS5, Windows, macOS) are its « fun » mode.

## Context

The portfolio is now the main site, mohamedmelekchtourou.com (it replaces the old Bootstrap site; ps5.mohamedmelekchtourou.com and www redirect to it). It moved from Flutter web to a static Astro site for SEO. The look follows the "Aether" console prototype (`design/console-prototype.html`): boot intro, "who's visiting" profiles, tile row, key art per project, quick menu. Projects are the games.

The Flutter version was removed on 2026-12-04. Its full source, including the April work that was never committed (trophies, FR/EN, Hire Me modal), is archived in `../ps5_ui_flutter-flutter-backup-2026-12-04.tar.gz`.

## Done

- 29 projects with screenshots and FR/EN texts: 17 active, the five add-ons of The Landlord, 7 in « Archives ».
- Videos for the active projects (`public/media/projects/`), real data masked or blurred. None yet for Africa Summit, Crimson Keep, Cyber CV, MMCAI and MouseCraft.
- The studio (FR/EN): desk in 3D with the real sky of Tunis behind the window, 29 project sheets, animated wallpapers, and the PS5, Windows and macOS inside its screens, each with its own address under `/fun/`. Tested from 340 to 2560 px, without WebGL, with reduced motion, without JavaScript and with a system that does not answer; not yet on a real phone.
- Home console (FR/EN), 58 project pages (29 per language), 404, sitemap, robots.txt, JSON-LD, hreflang, share images.
- Audience measurement (`src/scripts/stats.ts`, `deploy/stats/server.mjs`, private dashboard `/ops/`): real visitors only, no cookie, no address kept. The studio says what is opened and by what (`src/studio/core/audience.ts`); what is counted is written in the terms (`src/components/LegalPage.astro`).
- Online on the VPS (`deploy/deploy.sh`), DNS switched, certificates valid; `www.` and `ps5.` redirect to the main name.
- A real trailer for eleven projects: Grandpa Is Fine, TEMPORA!, Botsitter, Hang On, Kitty!, Nightfarer Ledger, The Landlord and its five add-ons.
- `public/.htaccess`: HTTPS and www redirects, 301s from the old Flutter routes, cache, compression and security headers (including a Content-Security-Policy whose inline-script hash is filled in at build time), and a replacement `flutter_service_worker.js` (plus reload stubs for the old Flutter entry scripts) that removes the old cached app from returning visitors.

## Next up

0. Try the studio on a real phone (only checked in an emulated one).
1. The design CV (`public/contactform/`): its emoji icons show as empty boxes in the PDF itself (its fonts have no emoji), so it is worth regenerating.
2. A trailer for the active projects that have none yet (README, Narration).
3. Google: the sitemap is submitted in Search Console (24 Dec 2026). Ask for a new visit of `/` and `/fr/` there (it still shows the titles of 22 December), link to the portfolio from the games' sites and Nightfarer Ledger, and decide what the old `cyber-cv.` becomes.
4. Re-record the early mobile clips at 2× (Dar3D, Dr Chami and TFGC still have one that is 390 px wide).
5. Clean up the demo data created for the captures (list in the session notes).

## Notes

- Building needs Node ≥ 22.23.4 (the Mac's default Node 22.22 is too old; `/usr/local/bin/node` is Node 25).
