# The sources of the studio

The Blender scene of the desk and the scripts that draw its screens. Nothing here is part of the site: the page loads what
these scripts write in `src/assets/studio/`. The code of the studio is in `src/studio/`.

| Files | What they are |
| --- | --- |
| `m3.py`, `pieces.py`, `room.py`, `Studio-Melek-M3.blend` | The scene and the scripts that build it |
| `beauty0-3.png` | The four renders, at night with the lamps: the desk, then three other points of view that fill what the first one hides |
| `window0-3.png` | The same four, with nothing but the light of the window, in white: the page adds it in the colour of the hour |
| `glass.cjs`, `logo.cjs`, `frames.cjs` | Draw the screens and the pictures on the wall (`frame-*.jpg`) |
| `sky.cjs` | Shows the view from the window at ten hours of the day, and writes `night.jpg`, the one Blender hangs there |
| `glass-landlord.jpg`, `glass1.jpg`, `glass-veille.jpg` | What the screens show in Blender, for the light they give |
| `glass0-fr.jpg`, `glass0-en.jpg`, `glass0-title-*.png` | Hang On, Kitty! on the left screen, with its title, and the title alone to lay over the film, in each language |
| `globe.cjs` | Draws the Earth and the yellow flag of Guess the Flag (`earth.jpg`, `question.jpg`) |
| `prepare.py` | Turns all this, and three videos of the site, into the small files of `src/assets/studio/` |

After a change in the scene, from `design/studio/`:

    blender -b --factory-startup -P m3.py -- globe   # a quick look at the globe alone, in draft.png
    blender -b --factory-startup -P m3.py -- full    # the four renders
    blender -b --factory-startup -P m3.py -- window  # the light of the window, from the same four points of view
    blender -b --factory-startup -P m3.py -- mesh    # desk.bin, cams.json and the .blend
    python3 planes.py                                # planes.json, the corners of the screens
    python3 prepare.py images                        # the pictures; without « images », the three films too

`glass.cjs`, `logo.cjs`, `frames.cjs` and `globe.cjs` use `@napi-rs/canvas` from The-Landlord-Manager and the font of the
oiiai project, both on this Mac.

The pictures on the wall and the view from the window are drawn live over the renders: changing them needs no new render.
`night.jpg` only serves the page without WebGL, where it is always night.

## Credits

- PS5 (`unconid.glb`): [Unconid](https://sketchfab.com/3d-models/playstation-5-8d8b7fcfe5bb4278984fea6a386f09d6),
  CC BY 4.0, standard edition, scale and lighting adapted.
- `nightreign.png`, `frame-night.jpg`: official artwork of Elden Ring Nightreign, FromSoftware / Bandai Namco.
- `earth.jpg`: the borders of [Natural Earth](https://www.naturalearthdata.com/), public domain, through the `world-atlas`
  package.

## The share picture of the home

`src/assets/studio/share-fr.jpg` and `share-en.jpg` (1200×630) are pictures of the real page, taken in the browser with the
header and the dock hidden. Take them again when the desk changes: LinkedIn and WhatsApp show them.
