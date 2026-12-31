# mohamedmelekchtourou.com

Portfolio of Mohamed Melek Chtourou, built as a home console: every project is a "game" on the home screen, with its own page, screenshots and videos. Static site generated with [Astro](https://astro.build), in French (`/`) and English (`/en/`).

## Run it

Astro 7 needs **Node.js 22.23.4 or newer**.

```bash
npm install
npm run dev        # http://localhost:4321
npm run build      # static site in dist/
npm run preview    # serve dist/ locally
```

## Where things live

| Path | Content |
| --- | --- |
| `src/data/projects.ts` | Every project: texts (FR/EN), role, period, stack, links, images, videos, credits. `parent` makes a project a DLC of another game (The Landlord's TV, Team, Manager, Owner and Check-in apps) |
| `src/i18n.ts` | Interface strings, contact details, URL helpers |
| `src/assets/projects/<slug>/` | Screenshots and icons (WebP), resized at build time. Every file here is bundled, so keep only images a project uses |
| `unused-assets/projects/<slug>/` | Screenshots no project uses, kept out of the build |
| `public/media/projects/<slug>/` | Videos (MP4 H.264) and their WebP posters |
| `src/components/Console.astro` | Home screen: tile row (games only, DLC live inside their game), key art, hero, intro, and the game hub under the row |
| `src/components/QuickMenu.astro` | Quick menu (grid button, Start on a controller), shared by every screen |
| `src/components/SysTools.astro` | Right side of every top bar: trophies, search, settings, language, sound, menu, profile, clock |
| `src/components/SearchPanel.astro`, `SettingsPanel.astro` | Search (magnifier or « / ») and Settings (sound, language, reduced motion, trailers, saved data, version) |
| `src/components/LibraryPage.astro`, `ProfilePage.astro` | Library (`/bibliotheque/`, `/en/library/`) and Profile (`/profil/`, `/en/profile/`) screens |
| `src/styles/system.css` | Styles of the hub, DLC marks, library, profile, search, settings and trailers |
| `src/components/ProjectPage.astro` | A project as a game: title screen with its menu (new game, continue, chapters, photo mode, trophies, quit), chapter select, numbered chapters, end credits |
| `src/scripts/cinematic.ts` | « Nouvelle partie »: a letterboxed cinematic built from the project's own data (subtitles from the tagline and highlights, numbers counting up), hold to skip |
| `src/scripts/progress.ts` | Saved progress: chapters reached per game (continue, % on the library and profile) |
| `src/components/MediaPage.astro`, `src/data/media.ts` | Media tab (`/medias/`, `/en/media/`): animated macOS wallpapers (clips in `public/media/wallpapers/`) and every project video |
| `src/scripts/` | Console behaviour (focus, keyboard, gamepad, intro, sounds, lightbox) |
| `src/pages/og/[key].jpg.ts` | 1200×630 JPEG share images, one per project and language, plus home and trophies |
| `public/.htaccess` | Apache: HTTPS and www redirects, redirects from the old Flutter routes, 404 for bare directories, caching, compression, security headers including a Content-Security-Policy (every module block guarded). The build writes the hash of the inline head script into the policy (`csp-hashes` in `astro.config.mjs`) |
| `design/console-prototype.html` | The original interactive console prototype |

## Adding a project

1. Put its screenshots and a 512×512 `icon.webp` in `src/assets/projects/<slug>/`.
2. Add its entry to `src/data/projects.ts` (set `archived: true` for retired apps).
3. Optional videos go in `public/media/projects/<slug>/` and in the entry's `videos` list.

## Sounds

Every system plays its own real sounds (`src/scripts/sound.ts` plays them through Web Audio; a synthesized note stays as
the fallback where a browser cannot read a file):

- **Console**: the PS5's interface sounds in `public/media/ps5/sounds/` (navigate, select, Open/Close Options, the
  control center for the quick menu, startup chimes, Log on, Log out), from the PS5ish theme (github.com/davidkgriggs/PS5ish)
  and WinExp's « All Sounds of Sony PlayStation 5 », each one checked against PS5 footage; thanked in Settings.
- **Windows**: each version's own sounds in `public/win/<version>/sounds/`, listed in `src/systems/xp/real/<version>.ts`
  and thanked with its other files.
- **Mac**: the startup chime, the volume pop and Mail's « sent » in `public/media/mac/sounds/` (`src/systems/mac/sounds.ts`);
  the rest of macOS is silent, so the Mac is too. Thanked in About This Mac.

## Narration (« Nouvelle partie »)

Each game's cinematic can be narrated in English (the French pages keep French subtitles under it), with ElevenLabs.
Each game has its own vibe in `scripts/voice/vibes.json`: a narrator, a delivery, and optionally its own script with the
French subtitle of each line (The Landlord: classy and elegant; Hang On, Kitty!: an old mafia godfather losing his calm;
Nightfarer Ledger: grave, in archaic English).

1. Put the key in `.env.voice` (git-ignored): `ELEVENLABS_API_KEY=...`
2. Build the site, then check one game's lines and cost: `node scripts/voice/generate.mjs --only the-landlord`
3. Generate it: `node scripts/voice/generate.mjs --only the-landlord --go` (writes `public/media/voice/en/`), rebuild.

The free plan (10,000 characters a month) asks for the « elevenlabs.io » credit, which the cinematic shows.

### Trailers

A game can have a real trailer instead of the screenshot montage (Grandpa Is Fine, TEMPORA!, Hang On, Kitty!, The Landlord and its five DLC, and
Nightfarer Ledger have one; the DLC share The Landlord's narrator and score): gameplay footage cut to its
narration and a score, rendered from an edit file, `scripts/trailer/<slug>.json` (shots, voice lines, music edits on
the bars, level ride, on-screen cards). `python3 scripts/trailer/build.py <slug>` renders at 60 fps
`public/media/trailer/<slug>/` (1600×900, a 960×540 file for phones, a poster) and writes the subtitles and cards
into the narration manifest; the cinematic then plays it full screen. The footage lives in `previews/footage/`
(git-ignored, filmed from each app frame by frame on a virtual clock, so every take is a true 60 fps), the score in
`scripts/voice/scores/`. The clips filmed for a trailer also go on the project's own page (`videos`).
Grandpa Is Fine's trailer is the real game replayed frame by frame with the film's own cameras, on a march written for it, outside
build.py: `scripts/trailer/pepe/LISEZ-MOI.md`.
TEMPORA!'s ad is drawn by the game's own code, picture and sound, outside build.py: `scripts/trailer/tempora/LISEZ-MOI.md`.
Hang On, Kitty!'s score is written on its pictures and played with GarageBand's recorded instruments:
`scripts/trailer/music/hang-on-kitty.py`.

## Deploy

The site runs on the VPS (`mmc` in `~/.ssh/config`, Caddy): `NODE=/usr/local/bin/node sh deploy/deploy.sh` builds,
uploads `dist/` to `/var/www/ps5` and installs the Caddy block of `deploy/Caddyfile.ps5` (backup, validation, reload).
It serves `mohamedmelekchtourou.com`; `www.` and `ps5.` redirect to it with the same path, and the pages of the old
main site (`/pages/projects/*.html`) redirect to the new ones. The CVs keep their old addresses (`/contactform/`).

DNS (OVH zone `mohamedmelekchtourou.com`), once the site is ready:

| Record | Now | Set to |
|---|---|---|
| `@` A | 5.135.23.164 (OVH hosting) | 92.222.73.12 |
| `@` AAAA | 2001:41d0:301::100 | delete (the VPS has no IPv6 site) |
| `www` A / AAAA | same as `@` (OVH hosting) | A 92.222.73.12, delete the AAAA |
| `ps5` A / AAAA | same as `@` (OVH hosting) | A 92.222.73.12, delete the AAAA |

Leave the MX (mx1-3.mail.ovh.net: mail keeps working), SPF/DKIM TXT and the other subdomains (cyber-cv, oiiai, guess-flag…) as they are. Caddy gets each
certificate by itself once the name points to the VPS (if one stays pending, `sudo systemctl reload caddy`).

`public/.htaccess` keeps the same rules for an Apache host (upload `dist/.htaccess`, which has the script hash filled in).
