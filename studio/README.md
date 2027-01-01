# The 3D studio

The portfolio as a desk in 3D: two monitors, a MacBook with the animated wallpapers, a PS5 that opens the real console,
and objects that open the projects: the work on the left, the games on the right. It is a work in progress, in French only. It is **not part of the site**: `astro build` and
`deploy/deploy.sh` ignore this folder.

## See it

1. Build the site first (`/usr/local/bin/node node_modules/astro/bin/astro.mjs build`): the texts, pictures and videos
   come from `dist/`.
2. `python3 studio/bundle.py all` writes `studio/dist/` (git-ignored): `MMC-Studio.html` (about 720 KB: code, texts, icons)
   and `media/` beside it (the renders, the mesh, the font, the three films of the desk). Needs Pillow, ffmpeg and Node 22.
   The films take half a minute the first time, then `dist/cache/` keeps them. Without `all`, it keeps the pictures
   already packed and only takes the new code: faster after a change in the JS or CSS.
3. `python3 studio/Lancer-Studio.command` serves it on http://127.0.0.1:63454/studio/ next to the site, and opens it.

The galleries, the posters, the videos and the PS5 are the site's own files: they load when they are needed. On a
10 Mbit/s line the desk has everything it needs in about 2 seconds.

To give it to someone:

- `python3 studio/bundle.py partage` writes `studio/dist/partage/`: the built site, the studio and its launcher, all in
  one folder. Everything works from there, the PS5 too.
- `python3 studio/bundle.py solo` writes `MMC-Studio-complet.html` (23 MB), one file with every picture. The videos and
  the PS5 still come from the site.

Checks: `python3 studio/verify.py`, then `python3 studio/check_show.py` (needs ffprobe).

## Addresses

Each view has its own, and the browser's Back goes up one level: `#hang-on-kitty` (a project, by its slug on the site),
`#hang-on-kitty/details`, `#hang-on-kitty/medias`, `#projets`, `#a-propos`, `#contact`, `#aide`, `#ps5`,
`#fonds-animes/matrix`.

## The files

| Files | What they are |
| --- | --- |
| `page.html`, `look.css`, `cinema.css`, `hdmi.css`, `worlds.css` | The page and its styles |
| `renderer.js` | WebGL 2: four Blender renders projected on the mesh of the desk |
| `route.js` | The addresses and the levels: what is open, and what Back and Escape close |
| `site.js` | The desk: camera, objects, dock, filters, library, contact |
| `cinema.js` | The page of a project: presentation, details, media |
| `lens.js`, `beat.js` | A capture in full screen, with zoom; the four beats to try on the page of TEMPORA! |
| `hdmi.js` | The PS5 (HDMI 2), the silent film on the left monitor (the trailer of The Landlord first, behind its logo), and the button that stops the screens |
| `worlds.js` | The MacBook: the four wallpapers of « Médias », in full screen after a click, with their download for Mac. The two pictures on the wall |
| `shared.ts`, `shared.mjs` | What the page takes from the site as it is, packed by rolldown: the switch of the wallpapers and the glass clock of « Médias » (`src/scripts/media/`) |
| `bundle.py`, `selections.py`, `content.json` | Packs everything; the pictures, chapters and texts chosen for each project |
| `m3.py`, `pieces.py`, `room.py`, `Studio-Melek-M3.blend` | The Blender scene and the scripts that build it |
| `beauty0-3.png`, `mesh.gz`, `cams.json`, `planes.json` | What Blender gives to the page |
| `glass.cjs`, `logo.cjs`, `frames.cjs`, `sky.py` | Draw the screens, the pictures on the wall (`frame-*.jpg`) and the sky |
| `glass-landlord.jpg`, `glass-veille.jpg` | What two screens show in Blender: the first picture of the trailer's loop, and Matrix |
| `globe.cjs` | Draws the Earth and the yellow flag of Guess the Flag (`earth.jpg`, `question.jpg`) |

After a change in the scene, from `studio/`:

    blender -b --factory-startup -P m3.py -- globe   # a quick look at the globe alone, in draft.png
    blender -b --factory-startup -P m3.py -- full    # the four renders
    blender -b --factory-startup -P m3.py -- mesh    # mesh.gz, cams.json and the .blend
    python3 planes.py                                # planes.json, the corners of the screens

`glass.cjs`, `logo.cjs`, `frames.cjs` and `globe.cjs` use `@napi-rs/canvas` from The-Landlord-Manager, the font of the oiiai
project and the logo of Workiversary, all on this Mac.

The wallpapers, their texts and the steps to install them come from `src/data/media.ts`. Their zips are only on the real
site, so the button always downloads from there.

## Credits

- PS5 (`unconid.glb`): [Unconid](https://sketchfab.com/3d-models/playstation-5-8d8b7fcfe5bb4278984fea6a386f09d6),
  CC BY 4.0, standard edition, scale and lighting adapted.
- `nightreign.png`, `frame-night.jpg`: official artwork of Elden Ring Nightreign, FromSoftware / Bandai Namco.
- `earth.jpg`: the borders of [Natural Earth](https://www.naturalearthdata.com/), public domain, through the `world-atlas`
  package.
