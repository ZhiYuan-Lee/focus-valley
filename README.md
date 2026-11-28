<div align="center">

<a href="https://zhiyuan-lee.github.io/focus-valley/"><img src=".github/readme/roaming.webp" width="100%" alt="角色在手绘山谷中漫游"></a>

# 专注山谷

**写下一件想做的事，让一位小小的同伴在手绘山谷里，替你把这段时间慢慢走完。**

**简体中文** · [English](README.en.md)

[![在线体验](https://img.shields.io/badge/%E5%9C%A8%E7%BA%BF%E4%BD%93%E9%AA%8C-%E6%89%93%E5%BC%80%E5%8D%B3%E7%94%A8-3a7d5c?style=flat-square)](https://zhiyuan-lee.github.io/focus-valley/)
[![代码 MIT](https://img.shields.io/badge/%E4%BB%A3%E7%A0%81-MIT-4a6fa5?style=flat-square)](LICENSE)
[![新增美术 CC BY 4.0](https://img.shields.io/badge/%E6%96%B0%E5%A2%9E%E7%BE%8E%E6%9C%AF-CC%20BY%204.0-8a6d3b?style=flat-square)](NOTICE.md)

</div>

大多数专注计时器只给你一串倒数的数字。专注山谷把这段时间变成一次散步：你专注多久，同伴就在山谷里走多久；界面只留剩余时间和一条细细的进度线，其余都让给风景。结束时，你能看到自己这一轮“走”过的路。

**推荐用电脑浏览器打开**，并开启硬件加速。不用注册，打开即用。

## 亮点

- **一幅会动的风景画**：受光、背光两色平涂的草坡，成团的树冠，堆叠的白云，像手绘动画电影里的背景。
- **四季与一天中的时刻**：春夏秋冬四套山谷；清晨、午后、黄昏、夜晚四个时刻可选，夜里满天星星。
- **五位同行者**：旅人、白兔、狐狸、奶牛猫、柴犬，镜头在身后远远跟着它们。
- **自己会找路**：约 0.82 平方公里的山谷里，同伴绕开水面、陡坡和灌木，自己走向大树、花坡、湖边和望村庄的坡。
- **走完有回看**：结束后逐段画出这一轮的路线、途经的地标和走过的距离，并累计今日与总专注时长。
- **一张分享卡**：目标、时长、路线和网站二维码排在一张图里，一键保存。
- **为长时间开着而做**：按真实时间计时；标签页切到后台就停止绘制；卡顿时提示切换画质；专注中保持屏幕常亮。
- **中英双语，记录留在本地**：目标和专注记录只存在你自己的浏览器里，不使用 Cookie。

## 四季

| 春 | 夏 |
|---|---|
| ![春天的山谷](public/valley-first-frame-spring.jpg) | ![夏天的山谷](public/valley-first-frame.jpg) |
| **秋** | **冬** |
| ![秋天的山谷](public/valley-first-frame-autumn.jpg) | ![冬天的山谷](public/valley-first-frame-winter.jpg) |

每个季节配有一首背景音乐，也可以在设置里自选曲目。

## 一天中的时刻

| 清晨 | 午后 | 黄昏 | 夜晚 |
|---|---|---|---|
| ![清晨](.github/readme/time-morning.jpg) | ![午后](.github/readme/time-afternoon.jpg) | ![黄昏](.github/readme/time-dusk.jpg) | ![夜晚的星空](.github/readme/time-night.jpg) |

## 同行者

| 旅人 | 白兔 | 狐狸 | 奶牛猫 | 柴犬 |
|---|---|---|---|---|
| ![旅人](.github/readme/companion-traveler.jpg) | ![白兔](.github/readme/companion-rabbit.jpg) | ![狐狸](.github/readme/companion-fox.jpg) | ![奶牛猫](.github/readme/companion-cat.jpg) | ![柴犬](.github/readme/companion-shiba.jpg) |

## 走完之后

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

## 用法

1. 打开[在线体验](https://zhiyuan-lee.github.io/focus-valley/)，点“开始专注”。
2. 写下一句目标，选好时长、季节、时刻和同行者。
3. 开始后同伴自己漫游。需要休息就暂停，回来从原处继续；提前结束要长按，避免误触。
4. 结束后回看路线，生成分享卡。

| 按键 | 作用 |
|---|---|
| 空格 | 暂停 / 继续 |
| 长按回车 | 结束本次专注 |
| M | 声音开关 |
| F | 全屏 |
| S | 设置：步行速度、配乐、界面颜色与不透明度、画质、语言 |
| I | 关于与许可 |

<details>
<summary>设置面板</summary>

![设置面板](.github/readme/settings.jpg)

</details>

## 隐私

- 目标、专注时长和偏好只保存在当前浏览器，不上传。
- 网站只匿名统计打开、开始、完成专注和生成分享卡的次数：不使用 Cookie，不在浏览器里存编号，不记录来源页、屏幕尺寸或目标内容；浏览器开启“请勿追踪”时不统计。
- 浏览器会向托管站点请求场景脚本、模型、贴图和音频。完整静态资源约 25.8 MiB，开始专注时才按选曲加载音乐。嵌入其他页面时，上游组件可向父页面发送渲染状态和帧率。

## 本地运行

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

## 来源与致谢

专注山谷是 Patch（@blendi）的开源项目 [painted-valley](https://git.patch.gg/blendi/painted-valley) 的二次创作。原作代码采用 MIT、美术采用 CC0，允许自由改编。谢谢 Patch 把这座山谷开放出来。

| 原作提供 | 本项目新增 |
|---|---|
| 山谷地形、植被、云层与渲染效果 | 四季、可选时刻与夜晚星空 |
| 旅人模型、基础动作与行走场景 | 白兔、狐狸、奶牛猫、柴犬四位同行者 |
| | 专注计时、自动漫游与寻路、路线回看、分享卡 |
| | 四季配乐、中英双语界面、画质自动调节 |

另感谢 Kenney 的脚步声与 Quaternius 的基础动作（均为 CC0 1.0）。

## 许可

- 代码：[MIT](LICENSE)
- 原作美术：[CC0 1.0](public/LICENSES/CC0-1.0.txt)
- 本项目新增美术（四季、夜空、同行动物、截图与 README 配图）：[CC BY 4.0](public/LICENSES/CC-BY-4.0.txt)。转载或二创请署名：`专注山谷 / Focus Valley，ZhiYuan Lee，CC BY 4.0，https://github.com/ZhiYuan-Lee/focus-valley`
- 四季音乐：ZhiYuan Lee 保留所有权利，仅供本站使用，见[音乐声明](public/music/NOTICE.txt)

各部分来源与第三方例外见[来源与许可登记](NOTICE.md)。欢迎在 [Issues](https://github.com/ZhiYuan-Lee/focus-valley/issues) 反馈问题或提建议。
