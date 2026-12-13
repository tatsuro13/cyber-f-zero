# NEON RUSH | 香港極速

[Play NEON RUSH in your browser](https://cyber-f-zero.oscarwild13.workers.dev/)

Pilot an anti-gravity racer through Hong Kong or a Japanese castle town in 2099. You have three laps to beat three rivals. BOLT (yellow) is the all-rounder, TIDE (blue) excels in the corners, and NOVA (purple) boosts down the straights. When a rival gets close, look for their name and a marker matching their craft’s color.

[Watch a lap of Koto (17 seconds, with sound)](assets/koto.mp4) · [Watch the three Hong Kong circuits (15.5 seconds, with sound)](assets/neon-rush.mp4)

![RAIJIN boosts toward three rivals in Mong Kok](assets/boost.jpg)

## From the streets of Kowloon to the harbor and the Peak

In Kowloon, follow the neon café signs and strings of red lanterns overhead. The neon reflects off the rain-slick road and washes over your craft as you pass. The skyline opens up as you leave the night market. Look for the red glow of the Ferris wheel near the end of the lap.

![Racing under red lanterns in Kowloon’s night market](assets/night-market.jpg)

![Accelerating toward the Hong Kong skyline after leaving the night market](assets/kowloon-run.jpg)

On the Victoria Harbour circuit, pass the red-sailed junk on your left and follow the searchlights on the far shore toward the cable-stayed bridge.

![A red-sailed junk and the cable-stayed bridge in Victoria Harbour](assets/harbour-run.jpg)

On the Peak circuit, climb a road lit by the reflection of the sunset. Beyond the observation deck and radio towers, the city stretches out below you.

![Sunset from the elevated track on the Peak](assets/summit-run.jpg)

## Koto at dusk

Select **04 · 古都・桜街道** to race through a fictional Japanese castle town in cherry blossom season. The 5.62 km circuit starts among wooden townhouses. A lantern-lit bridge opens up a view of the five-story pagoda, then the road climbs toward the castle. Listen for the plucked strings as you sweep through a row of vermilion torii gates in the bamboo grove.

![RAIJIN chasing NOVA across the bridge beneath cherry blossoms and a full moon](assets/koto-run.jpg)

## Quick start

Open `dist/NeonRush.html` in a browser with WebGL 2 enabled. This standalone file includes all images, audio, and fonts, so you can play offline. Touch controls are available on mobile.

![The title screen with the selected craft, course map, and personal best](assets/title.jpg)

Press **Enter** or choose **レース開始** to race on the selected circuit. To compare all four circuits, press **C** or select the course map. Use the arrow keys, tap a thumbnail, or swipe across the scenery to choose a circuit.

The garage button (**ガレージ**) shows your current craft and its racing number. Open it to compare the three craft, then press **Enter** to confirm your choice.

The game uses your browser’s local storage to save your best time on each circuit, your last craft and circuit, and your sound preference. Your records may be unavailable if the browser blocks local storage or you open the game from a different location.

### Controls

| Action | Keyboard |
| --- | --- |
| Start a race or confirm your craft | Enter |
| Open course selection from the title screen | C |
| Return to the title screen from course selection or the garage | Esc |
| Steer or switch between circuits and craft | ← / → or A / D |
| Brake | ↓ or S |
| Boost | Space or Shift |
| Pause or resume a race | Esc or P |
| Skip the finish sequence | Enter or Esc |
| Retry or return to the title screen from the results | Enter or Esc |

### Racing tips

Your craft accelerates automatically. Use these techniques to gain speed.

- Fly over **yellow boost pads** for a burst of speed and 20 points of boost energy. Use your own boost on top of a pad to push RAIJIN to **1,542 km/h**.
- Follow a rival closely until **SLIPSTREAM** appears, then boost and pull alongside to pass. While you’re directly behind a rival, your boost gauge recharges faster. Going from normal top speed to full boost also takes about 0.20 seconds instead of 0.30.
- Steer into a corner and hold the brake. Release it when **RELEASE!** appears to trigger a **drift boost**.

Wind noise changes with your speed, and you can hear which side a rival passes on. If your operating system’s reduced motion setting is on when the game loads, the game disables peripheral motion blur and camera shake and limits changes to the field of view.

### Across the finish line

On the final lap, look for the checkered finish gate. Your position and time lock in as you cross the line. Sparks rise from the rails, fireworks light up the wet road, and the camera swings around your craft in slow motion. With reduced motion enabled, the game goes straight to a still results screen.

[Watch the finish at Victoria Harbour (11.5 seconds, with sound)](assets/finish.mp4)

![RAIJIN crosses the line in first place as fireworks burst over the harbor](assets/finish.jpg)

The results highlight your fastest lap. **WINNER** means you placed first, while **NEW RECORD** marks a personal best for the circuit. Use the replay button to watch the finish again without changing your time or position.

![Race results showing first place and a new personal best](assets/results.jpg)

## Circuits and craft

![Course selection screen with Kowloon’s night market in the background](assets/course-select.jpg)

An orange marker traces the racing line on the 3D map, starting at the grid and moving in the direction of travel. The game calculates lap length and elevation range from the centerline of each circuit. The three difficulty levels reflect corner geometry and rival speeds.

| Circuit | Racing tip |
| --- | --- |
| Kowloon Neon District | A right-hand bend follows the first night market. Set up for it while you’re still under the lanterns. |
| Victoria Harbour | Drift through the sharp changes of direction along the waterfront. |
| The Peak Skyline | Expect steep climbs and the fastest rivals. Check the minimap before you crest the hill. |
| Koto Cherry Blossom Road | Stay in the center for the first boost pad just past the large torii gate. Save some boost for the stretch beyond the bamboo grove. |

![RAIJIN 07 on the rotating garage stand with speed, acceleration, and handling ratings](assets/garage.jpg)

| Craft | Handling and design |
| --- | --- |
| RAIJIN 07 | Balanced acceleration and handling. Look for white bodywork with red stripes, angled wings, and twin rectangular engines. |
| KIRIN 12 | Quick acceleration and tight turns. The turquoise hull has upswept wings and round exhaust nozzles. |
| ENMA 88 | Built for top speed on the straights. Its orange hull has a long nose, a large rear wing, and trapezoidal exhaust nozzles. |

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
- `src/race.js` defines circuit geometry, craft performance, the fixed-step physics simulation, and race standings.
- `src/route.js` draws each circuit’s elevation profile and lap route. Append `#courses` to the game URL to open course selection directly, or `#koto` to open it with Koto selected.
- `src/world.js`, `src/city.js`, `src/textures.js`, `src/geometry.js`, and `src/ship.js` render the race and garage in 3D.
- `src/districts.js` determines where shops, buildings, and road signs appear. `src/landmarks.js` builds the bridge, boats, Ferris wheel, and mountain terrain. `src/sky.js` renders the water, night skyline, and [sunset over the Peak](assets/sunset.webp).
- `src/koto.js` builds Koto’s pagoda, castle, bridges, traditional storefronts, and trees, and animates the falling petals.
- `src/bodywork.js` defines each craft’s 3D shape. `src/finish.js` handles paint, racing numbers, and reflections on glass and metal. The garage and the race use the same craft models.
- `src/motion.js` synchronizes camera movement, exhaust glow, and wind noise during acceleration. `src/shutter.js` adjusts peripheral motion blur based on object distance, travel direction, and relative speed between racers.
- `src/finale.js` controls the post-race camera and calculates result highlights. `src/spectacle.js` renders the finish gate, fireworks, and confetti.
- `src/sign-art.js` draws storefront signs, road signs, and building facades. `src/signage.js` places signs and controls their glow and the light they cast on passing craft.
- `src/main.js` handles input, screen transitions, and saved results. `src/audio.js` synthesizes the game audio.

### Artwork and licenses

The built-in image generation tool produced the course backgrounds for [Kowloon](assets/kowloon.webp), [Victoria Harbour](assets/victoria.webp), [the Peak](assets/peak.webp), and [Koto](assets/koto.webp), as well as [Koto’s distant shoreline](assets/koto-sky.webp), the [neon illustrations](assets/icons.webp), and the [billboards](assets/posters.webp). See [the artwork prompts](assets/PROMPTS.md) for the full set of prompts.

The build embeds the licenses for Three.js and the Oxanium and Rajdhani fonts in the HTML files.
