# NEON RUSH | 香港極速

[Play NEON RUSH in your browser](https://cyber-f-zero.sixth13.workers.dev/)

Race through Hong Kong and a Japanese castle town in 2099. Choose one of four Japanese sports cars and race the other three over three laps. BOLT is the all-rounder, TIDE excels in corners, and NOVA boosts on the straights. The marker under each driver's name matches their car.

![The Skyline GT-R chasing three rivals through Kowloon](assets/skyline.jpg)

## From the streets of Kowloon to the harbor and the Peak

In Kowloon, follow the neon café signs and strings of red lanterns overhead. The neon reflects off the rain-slick road and washes over your car as you pass. The skyline opens up as you leave the night market. Look for the red glow of the Ferris wheel near the end of the lap.

On the Victoria Harbour circuit, pass the red-sailed junk on your left and follow the searchlights on the far shore toward the cable-stayed bridge.

On the Peak circuit, climb a road lit by the reflection of the sunset. Beyond the observation deck and radio towers, the city stretches out below you.

## Koto at dusk

Select **04 · 古都・桜街道** to race through a fictional Japanese castle town in cherry blossom season. The 5.62 km circuit starts among wooden townhouses. A lantern-lit bridge opens up a view of the five-story pagoda, then the road climbs toward the castle. Listen for the plucked strings as you sweep through a row of vermilion torii gates in the bamboo grove.

![The RX-7 and its three rivals at the start in Koto](assets/koto-grid.jpg)

## Four elevated circuits

Courses 05–08 take the city race up into the sky. The same ribbon of asphalt doubles back above and below you, with a new crossing on each successive circuit. The yellow line on the minimap shows where the road goes next. Descents add speed and climbs slow the whole field.

![Racing over and under the four new elevated circuits](assets/skyways.jpg)

| Course | Lap length | Elevation range | Crossings |
| --- | ---: | ---: | ---: |
| 05 · Infinity | 5.76 km | 256 m | 1 |
| 06 · Gemini | 5.19 km | 278 m | 2 |
| 07 · Trefoil | 6.78 km | 284 m | 3 |
| 08 · Sky Knot | 6.02 km | 319 m | 4 |

## Quick start

Open `dist/NeonRush.html` in a browser with WebGL 2 enabled. This standalone file includes all images, audio, and fonts, so you can play offline. Touch controls are available on mobile.

![The title screen with the selected car, course map, and personal best](assets/title.jpg)

Press **Enter** or choose **レース開始** to race on the selected circuit. To compare all eight circuits, press **C** or select the course map. Use the arrow keys, tap a thumbnail, or swipe across the scenery to choose a circuit.

Open **ガレージ** to compare the four cars. Drag the car to rotate it or tap the display for a quarter turn. The garage keeps a manually selected angle as you switch cars. Keyboard users can focus the turntable and press the left and right arrow keys to rotate it. Choose **この車で決定** to save your car.

The game uses your browser’s local storage to save your best time on each circuit, your last car and circuit, and your sound preference. Your records may be unavailable if the browser blocks local storage or you open the game from a different location.

### Controls

| Action | Keyboard |
| --- | --- |
| Start a race or confirm your car | Enter |
| Open course selection from the title screen | C |
| Return to the title screen from course selection or the garage | Esc |
| Steer or switch between circuits and cars | ← / → or A / D |
| Brake | ↓ or S |
| Boost | Space or Shift |
| Pause or resume a race | Esc or P |
| Skip the finish sequence | Enter or Esc |
| Retry or return to the title screen from the results | Enter or Esc |

### Racing tips

Your car accelerates automatically. Use these techniques to gain speed.

- Drive over **yellow boost pads** for a burst of speed and 20 points of boost energy. Use your own boost on top of a pad to push the GT-R (R35) to **1,542 km/h** on level ground.
- Follow a rival closely until **SLIPSTREAM** appears, then boost and pull alongside to pass. While you’re directly behind a rival, your boost gauge recharges faster. Going from normal top speed to full boost also takes about 0.20 seconds instead of 0.30.
- Steer into a corner and hold the brake. Release it when **RELEASE!** appears to trigger a **drift boost**.

Wind noise changes with your speed, and you can hear which side a rival passes on. If your operating system’s reduced motion setting is on when the game loads, the game disables peripheral motion blur and camera shake and limits changes to the field of view.

### Across the finish line

On the final lap, look for the checkered finish gate. Your position and time lock in as you cross the line. Sparks rise from the rails, fireworks light up the wet road, and the camera swings around your car in slow motion. With reduced motion enabled, the game goes straight to a still results screen.

The results highlight your fastest lap. **WINNER** means you placed first, while **NEW RECORD** marks a personal best for the circuit. Use the replay button to watch the finish again without changing your time or position.

![Race results showing first place and a new personal best](assets/results.jpg)

## Circuits and cars

![Course selection screen with the four crossings of Sky Knot](assets/course-select.jpg)

An orange marker traces the racing line on the 3D map, starting at the grid and moving in the direction of travel. The game calculates lap length and elevation range from the centerline of each circuit. The three difficulty levels reflect corner geometry and rival speeds.

| Circuit | Racing tip |
| --- | --- |
| Kowloon Neon District | A right-hand bend follows the first night market. Set up for it while you’re still under the lanterns. |
| Victoria Harbour | Drift through the sharp changes of direction along the waterfront. |
| The Peak Skyline | Expect steep climbs and the fastest rivals. Check the minimap before you crest the hill. |
| Koto Cherry Blossom Road | Stay in the center for the first boost pad just past the large torii gate. Save some boost for the stretch beyond the bamboo grove. |
| Infinity | Follow the low road beneath the bridge. On the second pass, boost between the cable towers. |
| Gemini | The orange arches mark the hairpins. Keep some grip in reserve for the descent off the second peak. |
| Trefoil | Use the three pagodas to tell the loops apart. Set up for the turn before diving beneath the overhead road. |
| Sky Knot | Watch the yellow line at the crest. The first steep drop feeds straight into a rising bend. |

![The GT-R on the rotating garage stand](assets/garage.jpg)

![Rear views of all four cars at the same camera angle](assets/cars-rear.jpg)

[Compare the front views](assets/cars-front.jpg)

| Car | Handling and design |
| --- | --- |
| Nissan GT-R (R35) | Balanced. Pearl white with a dark roof, flared fenders and four exhaust tips. |
| Nissan Skyline GT-R (R34) | Quick acceleration. Blue with a squared trunk, high wing and bronze six-spoke wheels. |
| Toyota Supra (A80) | Highest top speed. Red with a long hood, arched wing and eight rear lamps. |
| Mazda RX-7 (FD3S) | Tightest turns. Yellow with raised headlights, wraparound rear glass and twin exhaust tips. |

These are original procedural models. The handling, engine sounds and boost speeds are tuned for arcade racing. For proportions, the models use published dimensions for the [GT-R](https://www.nissan-global.com/EN/HERITAGE_COLLECTION/418_nissan_gt-r.html), [Skyline](https://www.nissan-global.com/EN/HERITAGE_COLLECTION/280_skyline_gt-r_v-spec_ii.html), [Supra](https://www.toyota.co.jp/jpn/company/history/75years/vehicle_lineage/car/id60006850/) and [RX-7](https://www.goo-net.com/kaitori/satei/maker_guide/show/1025/10251004/2500963/).

## Development

Tested with Node.js 24. Run these commands from the project root.

```sh
npm ci
npm run dev
```

Run `npm test` to check circuit continuity, race completion, boost pads, drifting, and other game mechanics.

Run `npm run build` to generate the static site in `dist/` and the standalone offline game in `dist/NeonRush.html`.

### Social previews

The page includes Open Graph tags, a large X card, and VideoGame structured data in the initial HTML. The built-in image generation tool created the background for the [1200 × 630 social preview](public/og-image.jpg). The wordmark and orange tag match the title screen.

When uploading the site manually, include `index.html`, `assets/`, `og-image.jpg`, and `apple-touch-icon.png` from the same build. If the public domain changes, update the URLs in `index.html` and the play link above before rebuilding.

### Source guide

- `src/menus.css` styles the title screen, garage, and dialogs. The circuit selector and results use the same typography and layout in `src/courses.css` and `src/finale.css`. The racing HUD lives in `src/style.css`.
- `src/race.js` defines circuit geometry, car performance, the fixed-step physics simulation, and race standings.
- `src/skyways.js` defines the four elevated tracks. `src/viaduct.js` places bridge supports, signs, and landmarks around the different road levels.
- `src/route.js` draws each circuit’s elevation profile and lap route. Append `#courses` to the game URL to open course selection directly, or select a specific circuit with `#kowloon`, `#victoria`, `#the-peak`, `#koto`, `#infinity`, `#gemini`, `#trefoil`, or `#sky-knot`.
- `src/world.js`, `src/city.js`, `src/textures.js`, `src/geometry.js`, and `src/ship.js` render the race and garage in 3D.
- `src/districts.js` determines where shops, buildings, and road signs appear. `src/landmarks.js` builds the bridge, boats, Ferris wheel, and mountain terrain. `src/sky.js` renders the water, night skyline, and [sunset over the Peak](assets/sunset.webp).
- `src/koto.js` builds Koto’s pagoda, castle, bridges, traditional storefronts, and trees, and animates the falling petals.
- `src/bodywork.js` defines each car’s 3D shape. `src/finish.js` handles paint, badges, brake lights, and reflections on glass and metal. The garage and the race use the same car models.
- `src/motion.js` synchronizes camera movement, exhaust glow, and wind noise during acceleration. `src/shutter.js` adjusts peripheral motion blur based on object distance, travel direction, and relative speed between racers.
- `src/finale.js` controls the post-race camera and calculates result highlights. `src/spectacle.js` renders the finish gate, fireworks, and confetti.
- `src/sign-art.js` draws storefront signs, road signs, and building facades. `src/signage.js` places signs and controls their glow and the light they cast on passing cars.
- `src/main.js` handles input, screen transitions, and saved results. `src/audio.js` synthesizes the game audio.

### Artwork and licenses

The built-in image generation tool produced the [title artwork](assets/hero.webp) and course backgrounds for [Kowloon](assets/kowloon.webp), [Victoria Harbour](assets/victoria.webp), [the Peak](assets/peak.webp), [Koto](assets/koto.webp), [Infinity](assets/infinity.webp), [Gemini](assets/gemini.webp), [Trefoil](assets/trefoil.webp), and [Sky Knot](assets/sky-knot.webp), as well as [Koto’s distant shoreline](assets/koto-sky.webp), the [neon illustrations](assets/icons.webp), and the [billboards](assets/posters.webp). See [the artwork prompts](assets/PROMPTS.md) for the full set of prompts.

The build embeds the licenses for Three.js and the Oxanium and Rajdhani fonts in the HTML files.

### Earlier gameplay

These videos show the previous version with anti-gravity vehicles. The circuits are still available in the current game.

[Hong Kong](assets/neon-rush.mp4) · [Koto](assets/koto.mp4) · [Finish sequence](assets/finish.mp4)
