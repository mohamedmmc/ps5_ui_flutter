# The 3D studio

The portfolio as a desk in 3D: two monitors, a MacBook, a PS5 that opens the real console, and objects that open the
projects. It is a work in progress, in French only. It is **not part of the site**: `astro build` and
`deploy/deploy.sh` ignore this folder.

## See it

1. Build the site first (`/usr/local/bin/node node_modules/astro/bin/astro.mjs build`): the texts, pictures and videos
   come from `dist/`.
2. `python3 studio/bundle.py all` writes `studio/dist/MMC-Studio.html` (one file, 18 MB, git-ignored). Needs Pillow.
   Without `all`, it keeps the pictures already packed and only takes the new code: faster after a change in the JS or CSS.
3. `python3 studio/Lancer-Studio.command` serves it on http://127.0.0.1:63454/studio/ next to the site, and opens it.

Checks: `python3 studio/verify.py`, then `python3 studio/check_show.py` (needs ffprobe).

## The files

| Files | What they are |
| --- | --- |
| `page.html`, `look.css`, `cinema.css`, `hdmi.css` | The page and its styles |
| `renderer.js` | WebGL 2: four Blender renders projected on the mesh of the desk |
| `site.js` | The desk: camera, objects, dock, filters, library, contact |
| `cinema.js` | The page of a project: presentation, details, media |
| `hdmi.js` | The PS5 (HDMI 2) and the short clips on the left monitor |
| `bundle.py`, `selections.py`, `content.json` | Packs everything; the pictures, chapters and texts chosen for each project |
| `m3.py`, `pieces.py`, `room.py`, `Studio-Melek-M3.blend` | The Blender scene and the scripts that build it |
| `beauty0-3.png`, `mesh.gz`, `cams.json`, `planes.json` | What Blender gives to the page |
| `glass.cjs`, `logo.cjs`, `sky.py` | Draw the screens, the logo of Hang On, Kitty! and the sky |

After a change in the scene, from `studio/`:

    blender -b --factory-startup -P m3.py -- full    # the four renders
    blender -b --factory-startup -P m3.py -- mesh    # mesh.gz, cams.json and the .blend
    python3 planes.py                                # planes.json, the corners of the screens

`glass.cjs` and `logo.cjs` use `@napi-rs/canvas` from The-Landlord-Manager and the font of the oiiai project, both on
this Mac.

## Credits

- PS5 (`unconid.glb`): [Unconid](https://sketchfab.com/3d-models/playstation-5-8d8b7fcfe5bb4278984fea6a386f09d6),
  CC BY 4.0, standard edition, scale and lighting adapted.
- `nightreign.png`, `nightprint.jpg`: official artwork of Elden Ring Nightreign, FromSoftware / Bandai Namco.
