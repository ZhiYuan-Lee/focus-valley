# Focus Valley

Write down one thing you want to do. While you focus, a companion wanders through a hand-painted valley.

[简体中文](README.md)

[![MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE) · [Live demo](https://zhiyuan-lee.github.io/focus-valley/)

![Summer in Focus Valley](public/valley-first-frame.jpg)

| Spring | Summer | Autumn | Winter |
|---|---|---|---|
| ![Spring](public/valley-first-frame-spring.jpg) | ![Summer](public/valley-first-frame.jpg) | ![Autumn](public/valley-first-frame-autumn.jpg) | ![Winter](public/valley-first-frame-winter.jpg) |

![The companion wandering through the valley](.github/readme/roaming.webp)

## Start a session

1. Pick a duration, season and companion, then write a one-line goal.
2. Start the timer and your companion will explore the valley paths. Pause for a break and resume when you are ready.
3. At the end, revisit your route and save a share card with your goal, trail and a QR code for the site.

Switch between English and Chinese in Settings.

## Privacy and requirements

Focus totals and preferences stay in the current browser. The app uses no cookies or visitor analytics and does not upload goals or personal data. The browser requests scene scripts, models, textures and audio from the host. When embedded, the upstream component can send rendering state and frame rate to its parent page.

Use a desktop browser with WebGL 2 and hardware acceleration. The full static build is about 25.8 MiB including all four soundtracks. Opening the site loads the scene; starting a session loads the selected music. Actual transfer size depends on caching and compression.

## Local development

Use a Node.js version supported by `engines.node` in [package.json](package.json). From the project root, install dependencies and start the development server:

```sh
npm ci
npm run dev
```

Open http://127.0.0.1:5384 . To preview the production build, run the following and open http://127.0.0.1:5383 .

```sh
npm run build
npm run serve
```

## Origins and credits

Thanks to Patch (@blendi) for creating and sharing [painted-valley](https://git.patch.gg/blendi/painted-valley).

| Upstream work | Focus Valley additions |
|---|---|
| Valley terrain, vegetation, clouds and rendering | Seasonal landscapes, night sky and four animal companions |
| Traveler model, base animations and walking scene | Focus timer, automatic roaming, route review and bilingual share cards |

## Licensing and feedback

The code is [MIT-licensed](LICENSE). Upstream artwork is available under [CC0 1.0](public/LICENSES/CC0-1.0.txt). New artwork is licensed under [CC BY 4.0](public/LICENSES/CC-BY-4.0.txt). Credit the creator when sharing or adapting it. See the [attribution and licensing register](NOTICE.md) for individual sources and third-party exceptions. ZhiYuan Lee reserves all rights to the four seasonal recordings, which are for use only on the Focus Valley website. See the [music notice](public/music/NOTICE.txt).

Report a problem or suggest an idea on [GitHub Issues](https://github.com/ZhiYuan-Lee/focus-valley/issues).
