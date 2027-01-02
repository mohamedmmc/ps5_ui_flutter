# The studio

A desk in 3D. Each screen and each object opens a part of the portfolio: the projects, « À propos », the wallpapers, and
the whole systems (the PS5, macOS, Windows) running inside the screens. The page is `src/layouts/Studio.astro`; its texts,
projects and pictures come from the same files as the rest of the site.

## Where things are

| Folder | What it does |
| --- | --- |
| `main.ts` | Starts everything, in order, and holds the keys of the desk |
| `core/` | What every module uses: the page (`dom`), the state, the addresses (`route`), movement (`motion`), what the audience measurement hears (`audience`), maths, drawing, sounds |
| `scene/` | The 3D: `renderer` (WebGL 2, or a flat picture without a graphics card: old computers, and the robots of the search engines), `sky` and `daylight` (the view from the window), `stage` (camera and frame loop), `passage` (from an object to its page), `objects` and `hotspots` (what can be clicked) |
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

## How things move

Nothing appears or goes at once. Three files share the work, and everything else calls them:

- `scene/passage.ts`: a page of the desk comes out of what was clicked (an object, a screen, a button) while the camera
  walks up to it, and goes back into it when it is closed. `pages/dialog.ts` is the only one that opens and closes pages.
- `core/motion.ts`: inside a page, `arrive` brings things in, `depart` leaves a fading picture of what goes, `rearrange`
  makes a list glide, `say` changes a text.
- `screens/monitor.ts`: the left monitor melts from one project into the next.

What leaves is only a picture of the page (class `gone`): the real page is already the next one, so quick clicks, the keys
and the browser's Back button never wait for a movement. With reduced motion, none of this plays.

## The view from the window

The window looks on the gulf of Tunis, with the Boukornine on the right. It is not a picture on the wall: `scene/sky.ts`
draws it live and far away, so the window slides over it when the camera moves. `scene/daylight.ts` works out how high the
sun really is above Tunis, like the clocks of the studio, and blends the colours of five moments: night, dusk or dawn,
sunrise or sunset, low sun, day. The same hour tints the light that comes in the room.

To look at another hour: `/?heure=18.5`. To judge all the colours at once: `node design/studio/sky.cjs`.

## What is measured

`core/audience.ts` says which view is open and what it was opened by (an object, the dock, a link…), and a few gestures on
the desk. `src/scripts/stats.ts` sends it, `deploy/stats/server.mjs` counts it, `/ops/` shows it. A new moment also needs its
words in the terms (`src/components/LegalPage.astro`), and a new object its name in `src/scripts/ops.ts`.

## To add…

- **a project**: in `src/data/projects.ts` as usual, then its entry in `src/data/studio.ts`.
- **an object of the desk**: its mesh in `design/studio/`, then one line in `scene/objects.ts`.
- **a system**: in `src/systems/registry.ts`. It appears in the « Mode fun » menu, gets its `/fun/…/` page, and opens in the
  left monitor; only macOS opens in the MacBook (`screen` in `screens/system.ts`).
- **something else inside a screen**: a new `Door`, and its route in `core/route.ts`.

The renders, the mesh and the films are made in `design/studio/`.
