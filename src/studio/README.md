# The studio

A desk in 3D. Each screen and each object opens a part of the portfolio: the projects, « À propos », the wallpapers, and
the whole systems (the PS5, macOS, Windows) running inside the screens. The page is `src/layouts/Studio.astro`; its texts,
projects and pictures come from the same files as the rest of the site.

## Where things are

| Folder | What it does |
| --- | --- |
| `main.ts` | Starts everything, in order, and holds the keys of the desk |
| `core/` | What every module uses: the page (`dom`), the state, the addresses (`route`), maths, drawing, sounds |
| `scene/` | The 3D: `renderer` (WebGL 2, or a flat picture without it), `stage` (camera and frame loop), `objects` and `hotspots` (what can be clicked) |
| `screens/` | What each screen shows, and how to walk into it: see below |
| `pages/` | The windows over the desk: a project, the library, about, contact, help, a capture in full screen |
| `ui/` | The header, the dock, the filters, the menus, the spot of the phone |
| `styles/` | One file per subject: `look` (desk), `cinema` (projects), `hdmi` (systems), `worlds` (wallpapers) |
| `texts.ts` | Every word of the interface, in French and English |

The data: `src/data/studio.ts` holds the choices made for the studio only (order, objects, captures, steps), and
`src/lib/studio.ts` joins them with `src/data/projects.ts`. The build stops if a project has no matching step or capture.

## Walking into a screen

`screens/portal.ts` is the only place that goes in and out. A `Door` says which screen it opens in and what it shows; the
portal moves the camera, spreads the page over the window, and remembers the screen. Whatever happens inside, one comes
back out of the screen one came in by. Two doors exist: `system.ts` and `wallpapers.ts`. Going from one to the other behind
the same screen (the wallpapers, then macOS) does not move the camera.

## To add…

- **a project**: in `src/data/projects.ts` as usual, then its entry in `src/data/studio.ts`.
- **an object of the desk**: its mesh in `design/studio/`, then one line in `scene/objects.ts`.
- **a system**: in `src/systems/registry.ts`. It appears in the « Mode fun » menu, gets its `/fun/…/` page, and opens in the
  left monitor; only macOS opens in the MacBook (`screen` in `screens/system.ts`).
- **something else inside a screen**: a new `Door`, and its route in `core/route.ts`.

The renders, the mesh and the films are made in `design/studio/`.
