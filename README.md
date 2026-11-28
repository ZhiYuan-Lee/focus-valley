# 专注山谷

写下一件想做的事，让一个角色在手绘山谷里漫步，陪你度过这段专注时间。

A quiet focus timer with a companion wandering through a hand-painted valley. [English](README.en.md)

[![MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE) · [在线体验](https://zhiyuan-lee.github.io/focus-valley/)

![专注山谷的夏日草地](public/valley-first-frame.jpg)

| 春 | 夏 | 秋 | 冬 |
|---|---|---|---|
| ![春](public/valley-first-frame-spring.jpg) | ![夏](public/valley-first-frame.jpg) | ![秋](public/valley-first-frame-autumn.jpg) | ![冬](public/valley-first-frame-winter.jpg) |

![角色在山谷中漫游](.github/readme/roaming.webp)

## 开始一段专注

1. 选好时长、季节和同行角色，写下一句话目标。
2. 开始计时，角色会沿山路自动漫游。需要休息时可以暂停，再从原处继续。
3. 结束后回看走过的路线，保存带有目标、轨迹和网站二维码的分享卡。

界面支持中文和英文，可在设置中切换。

## 隐私与运行要求

专注统计和偏好保存在当前浏览器。应用不使用 Cookie、未接入访问统计服务，也不会上传目标或个人数据。浏览器会向托管站点请求场景脚本、模型、贴图和音频。嵌入其他页面时，上游组件可向父页面发送渲染状态和帧率。

建议用支持 WebGL 2 的电脑浏览器，并开启硬件加速。完整静态资源约 25.8 MiB，包含四季音乐；首次打开会加载场景资源，开始专注时再按选曲加载音乐，实际传输量取决于缓存和压缩。

## 本地开发

Node.js 版本要求见 [package.json](package.json) 的 `engines.node`。在项目根目录安装依赖并启动开发服务：

```sh
npm ci
npm run dev
```

打开 http://127.0.0.1:5384 。要预览发布版本，运行下列命令，再打开 http://127.0.0.1:5383 。

```sh
npm run build
npm run serve
```

## 来源与致谢

感谢 Patch（@blendi）创作并开放 [painted-valley](https://git.patch.gg/blendi/painted-valley)。

| 原作提供 | 本项目新增 |
|---|---|
| 山谷地形、植被、云层与渲染效果 | 四季与夜空、四只同行动物 |
| 旅人模型、基础动作与行走场景 | 专注计时、自动漫游、路线回看、双语分享卡 |

## 许可与反馈

代码采用 [MIT 许可](LICENSE)。原作美术采用 [CC0 1.0](public/LICENSES/CC0-1.0.txt)。本项目新增美术采用 [CC BY 4.0](public/LICENSES/CC-BY-4.0.txt)，转载或二创请署名。各部分来源和第三方例外见[来源与许可登记](NOTICE.md)。四季音乐由 ZhiYuan Lee 保留所有权利，仅供本站使用，详见[音乐声明](public/music/NOTICE.txt)。

欢迎在 [GitHub Issues](https://github.com/ZhiYuan-Lee/focus-valley/issues) 反馈问题或提出建议。
