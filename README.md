<div align="center">

<a href="https://zhiyuan-lee.github.io/focus-valley/"><img src=".github/readme/roaming.webp" width="100%" alt="春夏秋冬四季山谷同时播放，同伴在专注计时中漫步"></a>

# 专注山谷

**一款可以在网页、Mac 和 Windows 上使用的番茄时钟。记录下你要完成的事，设定专注时间，接着让小伙伴在山谷里，伴随着舒缓的音乐，一边漫步一边陪伴你吧～**

基于 Blendi（[@BlendiByl](https://x.com/BlendiByl)）在 Patch 上开源的项目 [painted-valley](https://patch.gg/blendi/painted-valley) 二次创作，谢谢 Blendi 把这座山谷开放出来。

**简体中文** · [English](README.en.md)

[![在线体验](https://img.shields.io/badge/%E5%9C%A8%E7%BA%BF%E4%BD%93%E9%AA%8C-%E6%89%93%E5%BC%80%E5%8D%B3%E7%94%A8-3a7d5c?style=flat-square)](https://zhiyuan-lee.github.io/focus-valley/)
[![代码 MIT](https://img.shields.io/badge/%E4%BB%A3%E7%A0%81-MIT-4a6fa5?style=flat-square)](LICENSE)
[![新增美术 CC BY 4.0](https://img.shields.io/badge/%E6%96%B0%E5%A2%9E%E7%BE%8E%E6%9C%AF-CC%20BY%204.0-8a6d3b?style=flat-square)](NOTICE.md)

</div>

## 桌面 App 下载 · 0.1.2

安装后可以离线专注，目标、记录和偏好保存在这台电脑上。网页和 App 各自保存记录。

| 你的电脑 | 安装包 |
|---|---|
| Mac · Apple 芯片（M 系列），macOS 13 或更高版本 | [下载 Apple 芯片版 DMG · 145 MiB](https://github.com/ZhiYuan-Lee/focus-valley/releases/download/desktop-v0.1.2/Focus-Valley-0.1.2-mac-arm64.dmg) |
| Mac · Intel，macOS 13 或更高版本 | [下载 Intel 版 DMG · 153 MiB](https://github.com/ZhiYuan-Lee/focus-valley/releases/download/desktop-v0.1.2/Focus-Valley-0.1.2-mac-x64.dmg) |
| Windows 10 / 11 · x64 | [下载安装程序 · 130 MiB](https://github.com/ZhiYuan-Lee/focus-valley/releases/download/desktop-v0.1.2/Focus-Valley-0.1.2-Windows-x64-Setup.exe) |

Mac 可在  →「关于本机」查看芯片。两份 Mac 安装包均已签名并通过 Apple 公证。Windows 安装包未签名，首次安装可能提示“未知发布者”。

[飞书备用下载与安装指南](https://zia517eenmu.feishu.cn/docx/B5Rhd6fXnoc60gxtdWnc9trJnce) · [GitHub Release 与 SHA-256 校验值](https://github.com/ZhiYuan-Lee/focus-valley/releases/tag/desktop-v0.1.2) · [桌面版源码与构建说明](https://github.com/ZhiYuan-Lee/focus-valley/blob/desktop-v0.1.2/desktop/README.md)

## 一、怎么用

### 网页版使用步骤

**推荐用电脑上的 Chrome、Edge 或 Safari 打开。** 不用注册，打开即用。

1. **设定目标。** 打开[在线体验](https://zhiyuan-lee.github.io/focus-valley/)，点“开始专注”，写一句你要专注的目标，比如“读完第三章”，再设定好你想专注的时长，比如 25 分钟。
2. **漫游设置。** 选择你希望开始漫游的时刻（清晨 / 午后 / 黄昏 / 夜晚）、季节（春 / 夏 / 秋 / 冬），以及希望陪伴你的角色（旅人 / 白兔 / 狐狸 / 奶牛猫 / 柴犬），任由你组合。
3. **开始专注。** 点“开始专注”，就正式开始漫游旅程啦！角色会自己在山谷里随心所欲地漫游，走向大树、花坡、湖边，或者去坡上望一眼远处的村庄。镜头始终缓缓跟随，你也能看到一路的风景。想沉浸式体验，可以打开全屏（快捷键 F）；想要更多个性化的设置，可以点底部的“设置”（快捷键 S），修改角色步行速度、声音、显示等（详见下文设置面板）。
4. **只管做你的事。** 角色在山谷漫游时，你可以专注做自己的事情。想暂停就点“暂停”（快捷键空格），想提前结束就按住“长按结束”。
5. **时间到了，回头看看。** 结束专注后，你可以查看本轮专注走过的路线，也可以保存分享卡，分享给其他小伙伴。别担心，你写下的目标、专注的所有记录和偏好设置，都只保存在你自己的浏览器里，不会上传。

### 快捷操作

| 按键 | 作用 |
|---|---|
| 空格 | 暂停 / 继续 |
| 长按回车 | 结束本次专注 |
| M | 声音开关 |
| F | 全屏 |
| S | 设置：步行速度、配乐与音量、计时器显示与大小、界面颜色与不透明度、画质、语言 |
| I | 关于与许可 |

### 设置面板

![设置面板](.github/readme/settings.jpg)

## 二、核心功能

### 四季

| 春 | 夏 |
|---|---|
| ![春天的山谷](public/valley-first-frame-spring.jpg) | ![夏天的山谷](public/valley-first-frame.jpg) |
| **秋** | **冬** |
| ![秋天的山谷](public/valley-first-frame-autumn.jpg) | ![冬天的山谷](public/valley-first-frame-winter.jpg) |

每个季节配有一首背景音乐，也可以在设置里自选曲目。

### 时刻

| 清晨 | 午后 |
|---|---|
| ![清晨](.github/readme/time-morning.jpg) | ![午后](.github/readme/time-afternoon.jpg) |
| **黄昏** | **夜晚** |
| ![黄昏](.github/readme/time-dusk.jpg) | ![夜晚的星空](.github/readme/time-night.jpg) |

### 同行者

| 旅人 | 白兔 |
|---|---|
| ![旅人](.github/readme/companion-traveler.jpg) | ![白兔](.github/readme/companion-rabbit.jpg) |
| **狐狸** | **奶牛猫** |
| ![狐狸](.github/readme/companion-fox.jpg) | ![奶牛猫](.github/readme/companion-cat.jpg) |
| **柴犬** | |
| ![柴犬](.github/readme/companion-shiba.jpg) | |

### 专注小结

<table>
<tr>
<td width="68%"><img src=".github/readme/summary.jpg" alt="完成页：本轮路线、途经地标与累计时长"></td>
<td width="32%"><img src=".github/readme/share-card.jpg" alt="分享卡：目标、时长、路线与二维码"></td>
</tr>
<tr>
<td>完成页：路线逐段画出，标出途经的地标</td>
<td>分享卡：可直接保存为图片</td>
</tr>
</table>

## 三、隐私

- 网页版将目标、专注记录和偏好保存在当前浏览器。桌面 App 将这些数据保存在本机。
- 为了知道有多少人在用、国内外各有多少，网站会匿名统计打开、开始、完成专注和生成分享卡的次数，以及访问者所在的国家和浏览器语言。统计服务是 [GoatCounter](https://www.goatcounter.com/)：它用 IP 地址推算出国家后不保存 IP；不使用 Cookie，不在你的浏览器里存任何编号，也不记录来源页、屏幕尺寸、省市或你写的目标。浏览器开启了“请勿追踪”时，一次也不统计。

## 四、常见问题

<details>
<summary>画面卡顿怎么办？</summary>

先确认浏览器开启了硬件加速（也叫“图形加速”）：Chrome 在“设置 → 系统”里打开“使用图形加速功能”，Edge 在“设置 → 系统和性能”里打开“在可用时使用图形加速”，改完重启浏览器。Safari 默认已开启。

还是卡的话，在设置里把画质换成“均衡”或“流畅”。如果画面持续偏卡，网站也会在开始页或这一轮结束后提示你切换画质，专注中不会打扰你。

</details>

<details>
<summary>切到别的标签页，计时会停吗？</summary>

不会。计时按真实时间走，和画面帧数无关；山谷不在眼前时会停止绘制，更省电。专注中网站会请求保持屏幕常亮，适合长时间开着。

</details>

<details>
<summary>手机能用吗？</summary>

能打开，但山谷是按电脑屏幕和显卡来做的，推荐用电脑。

</details>

<details>
<summary>提前结束会记进累计时长吗？</summary>

不会。只有完整走完的专注才计入“今日已专注”和“累计专注”，提前结束的那一轮仍然能回看路线、生成分享卡。

</details>

<details>
<summary>同伴会走到哪里？</summary>

山谷里约有 0.82 平方公里可以漫游。同伴沿着能走的地面前进，绕开水面、陡坡和灌木，在大树、花坡、湖边、湖对岸、望村庄的坡、林子和草甸这些地方之间来回。关于页的“漫游范围”里有俯视图。

</details>

<details>
<summary>打开网站要下载多少东西？</summary>

完整的静态资源约 25.8 MiB，包括场景脚本、模型、贴图和音频；音乐在开始专注时才按所选曲目加载。另外，把网站嵌入其他页面时，原作的渲染组件会向父页面发送渲染状态和帧率，不含任何个人信息。

</details>

## 五、本地运行

需要 Node.js（版本见 [package.json](package.json) 的 `engines.node`）和支持 WebGL 2 的浏览器。

```sh
npm ci
npm run dev        # http://127.0.0.1:5384
```

预览发布版本：

```sh
npm run build
npm run serve      # http://127.0.0.1:5383
```

推送到 `main` 后，GitHub Actions 会自动构建并发布到 GitHub Pages。

## 六、来源与致谢

专注山谷是 Blendi（[@BlendiByl](https://x.com/BlendiByl)）在 Patch 上开源的项目 [painted-valley](https://patch.gg/blendi/painted-valley) 的二次创作。原作代码采用 MIT、美术采用 CC0，允许自由改编。谢谢 Blendi 把这座山谷开放出来。

| 原作提供 | 本项目新增 |
|---|---|
| 山谷地形、植被、云层与渲染效果 | 四季、可选时刻与夜晚星空 |
| 旅人模型、基础动作与行走场景 | 白兔、狐狸、奶牛猫、柴犬四位同行者 |
| | 专注计时、自动漫游与寻路、路线回看、分享卡 |
| | 四季配乐、中英双语界面、画质自动调节 |

另感谢 Kenney 的脚步声与 Quaternius 的基础动作（均为 CC0 1.0）。

## 七、许可

- 代码：[MIT](LICENSE)
- 原作美术：[CC0 1.0](public/LICENSES/CC0-1.0.txt)
- 本项目新增美术（四季、夜空、同行动物、截图与 README 配图）：[CC BY 4.0](public/LICENSES/CC-BY-4.0.txt)。转载或二创请署名：`专注山谷 / Focus Valley，ZhiYuan Lee，CC BY 4.0，https://github.com/ZhiYuan-Lee/focus-valley`
- 四季音乐：ZhiYuan Lee 保留所有权利，可在本站收听，亦可随官方 GitHub Releases 和飞书下载页分发的三个现有 0.1.2 完整安装包供用户在 App 内收听。单独分发音轨或用于其他项目须另行许可。见[配乐授权说明](https://github.com/ZhiYuan-Lee/focus-valley/blob/desktop-v0.1.2/public/music/NOTICE.txt)

各部分来源与第三方例外见[来源与许可登记](NOTICE.md)。欢迎在 [Issues](https://github.com/ZhiYuan-Lee/focus-valley/issues) 反馈问题或提建议。
