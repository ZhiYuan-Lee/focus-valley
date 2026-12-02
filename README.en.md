<div align="center">

<a href="https://zhiyuan-lee.github.io/focus-valley/"><img src=".github/readme/roaming.webp" width="100%" alt="The valley in all four seasons at once, companions walking while the focus timer runs"></a>

# Focus Valley

**A Pomodoro timer for the web, Mac and Windows. Write down what you want to get done, set a focus time, and let a little companion walk through the valley with you, to calm music, while you work.**

A derivative of [painted-valley](https://patch.gg/blendi/painted-valley), an open-source project by Blendi ([@BlendiByl](https://x.com/BlendiByl)) on Patch. Thank you, Blendi, for opening up this valley.

[简体中文](README.md) · **English**

[![Live demo](https://img.shields.io/badge/Live%20demo-open%20in%20browser-3a7d5c?style=flat-square)](https://zhiyuan-lee.github.io/focus-valley/)
[![Code: MIT](https://img.shields.io/badge/code-MIT-4a6fa5?style=flat-square)](LICENSE)
[![New art: CC BY 4.0](https://img.shields.io/badge/new%20art-CC%20BY%204.0-8a6d3b?style=flat-square)](NOTICE.md)

</div>

## Download the desktop app · 0.1.2

Focus offline after installation. Your goals, history and preferences stay on this computer. The web and desktop apps keep separate records.

| Your computer | Installer |
|---|---|
| Mac with Apple silicon (M-series), macOS 13 or later | [Download Apple silicon DMG · 145 MiB](https://github.com/ZhiYuan-Lee/focus-valley/releases/download/desktop-v0.1.2/Focus-Valley-0.1.2-mac-arm64.dmg) |
| Mac with an Intel processor, macOS 13 or later | [Download Intel DMG · 153 MiB](https://github.com/ZhiYuan-Lee/focus-valley/releases/download/desktop-v0.1.2/Focus-Valley-0.1.2-mac-x64.dmg) |
| Windows 10 or 11, x64 | [Download Windows installer · 130 MiB](https://github.com/ZhiYuan-Lee/focus-valley/releases/download/desktop-v0.1.2/Focus-Valley-0.1.2-Windows-x64-Setup.exe) |

On a Mac, check Apple menu → About This Mac to find your chip. Both Mac builds are signed and notarized. The Windows installer is unsigned, so Windows may show “Unknown publisher.”

[Alternative downloads and installation guide on Feishu](https://zia517eenmu.feishu.cn/docx/B5Rhd6fXnoc60gxtdWnc9trJnce) · [GitHub Release and SHA-256 checksums](https://github.com/ZhiYuan-Lee/focus-valley/releases/tag/desktop-v0.1.2) · [Desktop source and build instructions](https://github.com/ZhiYuan-Lee/focus-valley/blob/desktop-v0.1.2/desktop/README.md)

## 1. How to use it

### Using the web version

**Open it in Chrome, Edge or Safari on a computer.** No sign-up needed.

1. **Set a goal.** Open the [live demo](https://zhiyuan-lee.github.io/focus-valley/), choose **Start focusing** and write down what you want to focus on, like "finish chapter three". Then set how long you want to focus, say 25 minutes. The interface follows your browser language; you can change it in Settings.
2. **Set up the walk.** Pick the time of day (morning / afternoon / dusk / night), the season (spring / summer / autumn / winter) and the companion who will keep you company (traveler / rabbit / fox / tuxedo cat / Shiba Inu), in any combination.
3. **Start focusing.** Choose **Start focusing** and the walk begins! Your companion wanders the valley as it pleases: to the great tree, the flower slope, the lakeshore, or up the hill to look out over the village. The camera follows gently behind, so you see the scenery along the way. For a more immersive view, go full screen (F). To make it your own, open **Settings** at the bottom (S) to change walking speed, sound, display and more (see the settings panel below).
4. **Get on with your work.** While your companion walks, you focus on your own thing. To pause, choose **Pause** (Space); to end early, press and hold **Hold to end**.
5. **When time is up, look back.** After the session you can see the route you walked and save a share card to send to friends. Don't worry: your goals, focus history and preferences stay in your own browser and are never uploaded.

### Shortcuts

| Key | Action |
|---|---|
| Space | Pause / resume |
| Hold Enter | End the session |
| M | Sound on / off |
| F | Full screen |
| S | Settings: walking speed, music and volume, timer visibility and size, interface color and opacity, graphics, language |
| I | About and licenses |

### Settings panel

![The settings panel](.github/readme/settings-en.jpg)

<details>
<summary>English interface</summary>

![The welcome screen in English](.github/readme/welcome-en.jpg)

</details>

## 2. Features

### Seasons

| Spring | Summer |
|---|---|
| ![The valley in spring](public/valley-first-frame-spring.jpg) | ![The valley in summer](public/valley-first-frame.jpg) |
| **Autumn** | **Winter** |
| ![The valley in autumn](public/valley-first-frame-autumn.jpg) | ![The valley in winter](public/valley-first-frame-winter.jpg) |

Each season has its own soundtrack, or pick a track yourself in Settings.

### Times of day

| Morning | Afternoon |
|---|---|
| ![Morning](.github/readme/time-morning.jpg) | ![Afternoon](.github/readme/time-afternoon.jpg) |
| **Dusk** | **Night** |
| ![Dusk](.github/readme/time-dusk.jpg) | ![A starry night](.github/readme/time-night.jpg) |

### Companions

| Traveler | Rabbit |
|---|---|
| ![Traveler](.github/readme/companion-traveler.jpg) | ![Rabbit](.github/readme/companion-rabbit.jpg) |
| **Fox** | **Tuxedo cat** |
| ![Fox](.github/readme/companion-fox.jpg) | ![Tuxedo cat](.github/readme/companion-cat.jpg) |
| **Shiba Inu** | |
| ![Shiba Inu](.github/readme/companion-shiba.jpg) | |

### Session summary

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

## 3. Privacy

- The web version stores your goals, focus history and preferences in your browser. The desktop app stores them locally on your computer.
- To know how many people use it, in China and elsewhere, the site anonymously counts how often it is opened, how many sessions start and finish, and how many share cards are made, plus visitors' country and browser language. Counting is done by [GoatCounter](https://www.goatcounter.com/), which derives the country from the IP address and does not store the IP. No cookies, no identifiers stored in your browser, and no referrer, screen size, region or goal text. Nothing at all is counted when your browser sends Do Not Track.

## 4. FAQ

<details>
<summary>It's stuttering. What can I do?</summary>

First make sure hardware acceleration (also called graphics acceleration) is on: in Chrome, turn on "Use graphics acceleration when available" under Settings → System; in Edge, the same option is under Settings → System and performance. Restart the browser afterwards. Safari has it on by default.

If it still stutters, switch Graphics to Balanced or Smooth in Settings. If the frame rate stays low, the site will also suggest switching, on the start screen or after the session ends, never while you focus.

</details>

<details>
<summary>Does the timer stop if I switch tabs?</summary>

No. Timing follows the real clock, not the frame rate. While the valley is out of sight it stops drawing to save power. During a session the site also asks to keep the screen awake, so it's fine to leave open for hours.

</details>

<details>
<summary>Does it work on a phone?</summary>

It opens, but the valley is made for a computer screen and graphics card, so a computer is recommended.

</details>

<details>
<summary>Does ending early count toward my totals?</summary>

No. Only sessions you finish count toward "Today" and "Total focus time". You can still look back at the route and make a share card for a session you ended early.

</details>

<details>
<summary>Where does my companion go?</summary>

There's roughly 0.82 km² of valley to roam. Your companion stays on walkable ground, avoids water, steep slopes and shrubs, and wanders between the great tree, the flower slope, both lakeshores, the village overlook, the woods and the meadow. The Roaming area page under About has a map.

</details>

<details>
<summary>How much does the site download?</summary>

The full static build is about 25.8 MiB of scene scripts, models, textures and audio; music loads only when a session starts, and only the track you chose. When the site is embedded in another page, the original rendering component sends its rendering state and frame rate to the parent page, with no personal information.

</details>

## 5. Run it locally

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

## 6. Origins and credits

Focus Valley is a derivative of [painted-valley](https://patch.gg/blendi/painted-valley), an open-source project by Blendi ([@BlendiByl](https://x.com/BlendiByl)) on Patch. The original code is MIT-licensed and the art is CC0, both free to adapt. Thank you, Blendi, for opening up this valley.

| From the original | Added in Focus Valley |
|---|---|
| Valley terrain, vegetation, clouds and rendering | Seasons, times of day and the starry night |
| Traveler model, base animations and walking scene | Four companions: rabbit, fox, tuxedo cat and Shiba Inu |
| | Focus timer, automatic roaming and pathfinding, route review, share cards |
| | Seasonal music, bilingual interface, automatic graphics adjustment |

Thanks also to Kenney for the footsteps and Quaternius for the base animations (both CC0 1.0).

## 7. Licenses

- Code: [MIT](LICENSE)
- Original artwork: [CC0 1.0](public/LICENSES/CC0-1.0.txt)
- New artwork (seasons, night sky, animal companions, screenshots and README images): [CC BY 4.0](public/LICENSES/CC-BY-4.0.txt). Please credit: `专注山谷 / Focus Valley, ZhiYuan Lee, CC BY 4.0, https://github.com/ZhiYuan-Lee/focus-valley`
- Seasonal music: all rights reserved by ZhiYuan Lee, for listening on this website and within the three existing complete 0.1.2 installers distributed through the official GitHub Releases and Feishu download pages. Separate distribution of the tracks or use in another project requires permission. See the [music notice](https://github.com/ZhiYuan-Lee/focus-valley/blob/desktop-v0.1.2/public/music/NOTICE.txt).

See the [attribution and licensing register](NOTICE.md) for each source and third-party exceptions. Questions and ideas are welcome on [Issues](https://github.com/ZhiYuan-Lee/focus-valley/issues).
