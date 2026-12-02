# 专注山谷来源与许可 / Focus Valley attribution and licensing

## 代码 / Code

[painted-valley](https://patch.gg/blendi/painted-valley) 由 Blendi（@BlendiByl）在 Patch 上创作并开源（版权声明为 Patch，见 [LICENSE](LICENSE)），提供山谷场景、旅人和渲染基础。ZhiYuan Lee 在此基础上开发专注流程、漫游与分享卡（含二维码，`src/focus/`）、同行动物（`src/valley/companions/`）、季节变化（`src/valley/seasons.js`）与夜空（`src/valley/sky.js`）。原作及新增代码采用 [MIT](LICENSE)，上游单独标为 CC0 的人物文件和第三方依赖沿用各自许可。

Blendi (@BlendiByl) created the valley, traveler and rendering foundation and released them on Patch (copyright notice: Patch, see LICENSE). ZhiYuan Lee added the focus timer, roaming, share cards and QR code, animal companions, seasons and night sky in the files listed above. MIT covers the upstream and new code, with the original CC0 designations for specific character files and the dependency licenses below preserved.

## 美术与素材 / Art and assets

| 来源 / Source | 内容 / Material | 许可 / License |
|---|---|---|
| Patch、MakeHuman、Quaternius | 山谷画面、旅人模型与动作 / Valley artwork, traveler model and animations | CC0 1.0 |
| ambientCG、Kenney | 地表贴图、草地脚步声 / Ground textures and grass footsteps | CC0 1.0 |
| ZhiYuan Lee | 程序绘制的四季、夜空、白兔、狐狸、奶牛猫、柴犬；四季首帧截图与中英文漫游范围图 / Seasonal and night-sky artwork, rabbit, fox, tuxedo cat and Shiba Inu, seasonal opening stills and both roaming maps | CC BY 4.0 |

原作及上游第三方美术仍适用 [CC0 1.0](public/LICENSES/CC0-1.0.txt)。ZhiYuan Lee 新增的美术、四季首帧截图与中英文漫游范围图采用 [CC BY 4.0](public/LICENSES/CC-BY-4.0.txt)，绘制代码仍采用 MIT。截图中原作部分仍为 CC0。首帧取自山谷场景；漫游图依据项目地形与可漫游范围绘制。本项目不包含也不使用 Sonniss 环境音。

Upstream CC0 assets retain their original license, including the original scene elements visible in the opening stills. ZhiYuan Lee’s new artwork, seasonal opening stills and both roaming maps are licensed under CC BY 4.0. The rendering code remains MIT-licensed. The opening stills depict the rendered scene. The maps illustrate the project’s terrain and approximate roaming area. Focus Valley neither includes nor uses the Sonniss ambience recordings.

[README 配图](.github/readme/)（四季漫游动图、各时刻与同行者截图、完成页、分享卡、设置与英文界面截图）录自本项目，采用 CC BY 4.0。画面中的原作部分仍为 CC0。

The README images in [.github/readme/](.github/readme/) (the roaming animation and the screenshots of times of day, companions, the session summary, share card, settings and English interface) were recorded from this project and are licensed under CC BY 4.0. Upstream CC0 elements in them retain their original license.

建议署名 / Suggested attribution

> 专注山谷 / Focus Valley，ZhiYuan Lee，CC BY 4.0，https://github.com/ZhiYuan-Lee/focus-valley

## 音乐 / Music

ZhiYuan Lee 保留四首配乐的权利。除网站使用外，专注山谷可通过官方 GitHub Releases 和飞书下载页分发现有三个 0.1.2 完整安装包，供用户在应用内收听。单独分发音轨或用于其他项目须另行许可。详见[音乐声明](public/music/NOTICE.txt)。

ZhiYuan Lee reserves all rights in the four seasonal recordings. In addition to their use on the website, Focus Valley may distribute the tracks within its three existing complete 0.1.2 installers through the official GitHub Releases and Feishu download pages for in-app listening. Distributing the tracks separately or using them in another project requires separate permission. See the [music notice](public/music/NOTICE.txt).

## 第三方依赖 / Dependencies

- three.js（MIT）。随构建生成完整的第三方声明 `THIRD-PARTY-NOTICES.md`。The build includes the bundled dependency notices.
- Rapier（Apache-2.0）。源码附有 [Rapier 许可](src/figure/rapier/LICENSE)，发布包附有 [RAPIER-LICENSE.txt](public/RAPIER-LICENSE.txt)。The license accompanies both the source and the distribution.

### 上游许可附录原文 / Original upstream license appendix

以下原文移自上游许可末尾，描述上游演示版。The following historical text describes the upstream demo.

Third-party parts

three.js, MIT License, Copyright (c) 2010-2025 three.js authors. Installed by
npm; its notice ships with the built demo as THIRD-PARTY-NOTICES.md.

Rapier, by Dimforge (Sebastien Crozet and contributors), Apache License 2.0.
src/figure/rapier/ holds @dimforge/rapier3d-compat 0.21.0 with its licence
(src/figure/rapier/LICENSE). https://rapier.rs

The pictures and sounds in this repo (public/textures/, the footsteps in
public/audio/, shots/) are CC0 1.0: see LICENCE-NOTES.md and
public/LICENSES/CC0-1.0.txt.

Patch's starter man and his clips (public/figure/) are CC0 1.0: see
LICENCE-NOTES.md.

The released demo also plays five recordings that are not in this repo and
are not under an open licence: see MISSING_ASSETS.md.
