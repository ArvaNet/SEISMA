# SEISMA

A 3D globe that plots earthquakes in real time from the USGS feed, with live ISS tracking on top. It runs entirely in the browser and needs no API keys.

Live demo: https://arvanet.github.io/SEISMA/

![SEISMA](./seisma-hero.png)

## What it does

- Pulls the USGS earthquake feeds and draws every event on the globe. Markers are sized and colored by magnitude, the newest ones pulse, and the data refreshes every 60 seconds.
- Has two views you can toggle between. The "instrument" globe is a vector hologram (glowing coastlines, borders, a graticule, and an atmosphere rim). The "satellite" globe is a NASA Blue Marble photo with a live day/night terminator computed from the current sun position.
- Tracks the ISS through the wheretheiss.at API, draws its ground track and a nadir line, and hides it when it passes behind the Earth.
- "Near me": with location permission it drops a marker for you, draws an arc to the closest quake, and tells you how many events are within 1,000 km.
- A helicorder strip along the bottom works as a live seismograph drum, spiking for each event in the selected window.
- Click a marker or a feed row to fly the camera to the epicenter and open a detail card. Sharing builds a PNG card plus a deep link (`?event=<id>`) that reopens the app on that event, even after it drops out of the feed.
- Ambient mode (press `A`) goes fullscreen and auto-tours the most significant recent events. Embed mode (`?embed=1`) strips everything down to just the globe for iframes.
- Filters for time window (1H / 24H / 7D) and magnitude band map straight onto the matching USGS feed, so it only downloads what it shows.
- Works from a desktop layout down to a mobile bottom sheet, is keyboard focusable, and respects `prefers-reduced-motion`.

## Running it

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # typecheck and production build into dist/
npm run preview  # serve the production build
```

## Stack

Vite, React, TypeScript, and three.js (through @react-three/fiber and @react-three/drei, with custom shaders for the atmosphere and the magnitude point cloud). Styling is Tailwind CSS v4. Coastlines and borders come from Natural Earth 110m data that is vendored into the repo, so there is no runtime dependency for them.

## Data and assets

| Layer | Source | Needs a key |
| --- | --- | --- |
| Earthquakes | USGS GeoJSON feeds, plus the single-event API for deep links | no |
| ISS position | wheretheiss.at | no |
| Coastlines and borders | Natural Earth 110m, in `src/data/borders.json` | no |
| Satellite imagery | NASA Blue Marble and Black Marble, in `public/textures/` | no |
| Day/night shading | computed from the sun position in `src/lib/sun.ts` | no |

Satellite textures are NASA imagery and are in the public domain. Natural Earth data is public domain too. Earthquake data is courtesy of the USGS.

## License

MIT. See [LICENSE](./LICENSE).
