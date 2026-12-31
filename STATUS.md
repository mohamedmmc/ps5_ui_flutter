# Project Status

**Last updated:** 2026-12-04
**Current phase:** Astro rebuild done locally, not deployed yet.

## Context

The portfolio is now the main site, mohamedmelekchtourou.com (it replaces the old Bootstrap site; ps5.mohamedmelekchtourou.com and www redirect to it). It moved from Flutter web to a static Astro site for SEO. The look follows the "Aether" console prototype (`design/console-prototype.html`): boot intro, "who's visiting" profiles, tile row, key art per project, quick menu. Projects are the games.

The Flutter version was removed on 2026-12-04. Its full source, including the April work that was never committed (trophies, FR/EN, Hire Me modal), is archived in `../ps5_ui_flutter-flutter-backup-2026-12-04.tar.gz`.

## Done

- 20 projects with screenshots and FR/EN texts (16 active, 4 in « Archives »).
- Videos for every active project (`public/media/projects/`), real data masked or blurred.
- Home console (FR/EN), 34 project pages, 404, sitemap, robots.txt, JSON-LD, hreflang, share images.
- `public/.htaccess`: HTTPS and www redirects, 301s from the old Flutter routes, cache, compression and security headers (including a Content-Security-Policy whose inline-script hash is filled in at build time), and a replacement `flutter_service_worker.js` (plus reload stubs for the old Flutter entry scripts) that removes the old cached app from returning visitors.

## Next up

1. When development is done: deploy (`deploy/deploy.sh`), switch the DNS (README, Deploy), check the redirects and certificates live. Both CVs are in `public/contactform/` (same addresses as on the old site); the design CV's emoji icons show as empty boxes in the PDF itself (its fonts have no emoji), so it is worth regenerating.
2. Narration: generate the games one by one (README, Narration). Done with a real trailer: Grandpa Is Fine, TEMPORA!, Hang On, Kitty!, The Landlord and
   its five DLC, Nightfarer Ledger; the next games still have the narrated screenshot montage.
3. Submit the sitemap in Google Search Console.
4. Re-record the early mobile clips at 2× (Dar3D, Dr Chami, The Landlord, TFGC are 390 px wide).
5. Clean up the demo data created for the captures (list in the session notes).

## Notes

- Building needs Node ≥ 22.23.4 (the Mac's default Node 22.22 is too old; `/usr/local/bin/node` is Node 25).
