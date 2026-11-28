<div align="center">

<a href="https://zhiyuan-lee.github.io/focus-valley/"><img src=".github/readme/roaming.webp" width="100%" alt="The companion wandering through the hand-painted valley"></a>

# Focus Valley

**Write down one thing you want to do. A small companion walks through a hand-painted valley for exactly as long as you focus.**

[简体中文](README.md) · **English**

[![Live demo](https://img.shields.io/badge/Live%20demo-open%20in%20browser-3a7d5c?style=flat-square)](https://zhiyuan-lee.github.io/focus-valley/)
[![Code: MIT](https://img.shields.io/badge/code-MIT-4a6fa5?style=flat-square)](LICENSE)
[![New art: CC BY 4.0](https://img.shields.io/badge/new%20art-CC%20BY%204.0-8a6d3b?style=flat-square)](NOTICE.md)

</div>

Most focus timers give you a number counting down. Focus Valley turns that time into a walk: your companion wanders the valley for as long as you focus, the interface shrinks to the time left and a thin progress line, and the rest of the screen belongs to the landscape. When you finish, you can see the path you walked.

**Best on a desktop browser** with hardware acceleration. No sign-up.

## Highlights

- **A painting that moves**: grassy slopes in two flat tones of light and shade, clustered tree crowns and towering clouds, like the backgrounds of a hand-drawn animated film.
- **Seasons and times of day**: spring, summer, autumn and winter, each at morning, afternoon, dusk or night. Night brings a sky full of stars.
- **Five companions**: a traveler, a rabbit, a fox, a tuxedo cat and a Shiba Inu, with the camera following a little way behind.
- **It finds its own way**: across roughly 0.82 km² of valley, your companion avoids water, steep slopes and shrubs on its way to the great tree, the flower slope, the lakeshore and the village overlook.
- **A look back at the walk**: the summary draws your route, the landmarks you passed and the distance walked, and keeps today's and all-time focus totals.
- **A share card**: your goal, time, route and a QR code for the site on one image, saved with a click.
- **Built to stay open for hours**: timing follows the real clock, drawing stops while the tab is hidden, it offers smoother graphics if the frame rate drops, and it keeps the screen awake while you focus.
- **Chinese and English, history kept local**: goals and focus history stay in your own browser. No cookies.

## Seasons

| Spring | Summer |
|---|---|
| ![The valley in spring](public/valley-first-frame-spring.jpg) | ![The valley in summer](public/valley-first-frame.jpg) |
| **Autumn** | **Winter** |
| ![The valley in autumn](public/valley-first-frame-autumn.jpg) | ![The valley in winter](public/valley-first-frame-winter.jpg) |

Each season has its own soundtrack, or pick a track yourself in Settings.

## Times of day

| Morning | Afternoon | Dusk | Night |
|---|---|---|---|
| ![Morning](.github/readme/time-morning.jpg) | ![Afternoon](.github/readme/time-afternoon.jpg) | ![Dusk](.github/readme/time-dusk.jpg) | ![A starry night](.github/readme/time-night.jpg) |

## Companions

| Traveler | Rabbit | Fox | Tuxedo cat | Shiba Inu |
|---|---|---|---|---|
| ![Traveler](.github/readme/companion-traveler.jpg) | ![Rabbit](.github/readme/companion-rabbit.jpg) | ![Fox](.github/readme/companion-fox.jpg) | ![Tuxedo cat](.github/readme/companion-cat.jpg) | ![Shiba Inu](.github/readme/companion-shiba.jpg) |

## After the walk

<table>
<tr>
<td width="68%"><img src=".github/readme/summary.jpg" alt="Session summary with the route, landmarks passed and focus totals"></td>
<td width="32%"><img src=".github/readme/share-card.jpg" alt="Share card with the goal, time, route and QR code"></td>
</tr>
<tr>
<td>Summary: the route is drawn leg by leg, with the landmarks you passed</td>
<td>Share card: save it as an image</td>
</tr>
</table>

## How to use it

1. Open the [live demo](https://zhiyuan-lee.github.io/focus-valley/) and choose **Start focusing**. The interface follows your browser language; you can change it in Settings.
2. Write a one-line goal, then pick a duration, season, time of day and companion.
3. Your companion sets off on its own. Pause for a break and carry on from the same spot; ending early takes a long press, so it never happens by accident.
4. Look back over the route and create a share card.

| Key | Action |
|---|---|
| Space | Pause / resume |
| Hold Enter | End the session |
| M | Sound on / off |
| F | Full screen |
| S | Settings: walking speed, music, interface color and opacity, graphics, language |
| I | About and licenses |

<details>
<summary>English interface</summary>

![The welcome screen in English](.github/readme/welcome-en.jpg)

</details>

## Privacy

- Goals, focus time and preferences stay in the current browser and are never uploaded.
- The site only counts, anonymously, how often it is opened, how many sessions start and finish, and how many share cards are made. No cookies, no identifiers stored in your browser, no referrer, screen size or goal text. Nothing is counted when your browser sends Do Not Track.
- The browser requests scene scripts, models, textures and audio from the host. The full static build is about 25.8 MiB, and music loads only when a session starts. When embedded, the upstream component can send rendering state and frame rate to its parent page.

## Run it locally

You need Node.js (see `engines.node` in [package.json](package.json)) and a browser with WebGL 2.

```sh
npm ci
npm run dev        # http://127.0.0.1:5384
```

To preview the production build:

```sh
npm run build
npm run serve      # http://127.0.0.1:5383
```

Every push to `main` is built and deployed to GitHub Pages by GitHub Actions.

## Origins and credits

Focus Valley is a derivative of [painted-valley](https://git.patch.gg/blendi/painted-valley), an open-source project by Patch (@blendi). The original code is MIT-licensed and the art is CC0, both free to adapt. Thank you, Patch, for opening up this valley.

| From the original | Added in Focus Valley |
|---|---|
| Valley terrain, vegetation, clouds and rendering | Seasons, times of day and the starry night |
| Traveler model, base animations and walking scene | Four companions: rabbit, fox, tuxedo cat and Shiba Inu |
| | Focus timer, automatic roaming and pathfinding, route review, share cards |
| | Seasonal music, bilingual interface, automatic graphics adjustment |

Thanks also to Kenney for the footsteps and Quaternius for the base animations (both CC0 1.0).

## Licenses

- Code: [MIT](LICENSE)
- Original artwork: [CC0 1.0](public/LICENSES/CC0-1.0.txt)
- New artwork (seasons, night sky, animal companions, screenshots and README images): [CC BY 4.0](public/LICENSES/CC-BY-4.0.txt). Please credit: `专注山谷 / Focus Valley, ZhiYuan Lee, CC BY 4.0, https://github.com/ZhiYuan-Lee/focus-valley`
- Seasonal music: all rights reserved by ZhiYuan Lee, for use on this site only. See the [music notice](public/music/NOTICE.txt).

See the [attribution and licensing register](NOTICE.md) for each source and third-party exceptions. Questions and ideas are welcome on [Issues](https://github.com/ZhiYuan-Lee/focus-valley/issues).
