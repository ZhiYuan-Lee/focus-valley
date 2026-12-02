# Focus Valley Desktop

安装发行版请参阅[双语下载与安装指南](https://zia517eenmu.feishu.cn/docx/B5Rhd6fXnoc60gxtdWnc9trJnce)。下列命令供开发者从仓库根目录运行。

## Build from source

Use Node.js 22.12 or later. Building the Mac app requires macOS, Xcode Command Line Tools and Node headers under the Node installation prefix. Building the Windows installer requires NSIS with `makensis` on your PATH.

```sh
npm ci --ignore-scripts
```

| Target | Command | Output |
|---|---|---|
| macOS · Apple silicon | `npm run mac:build` | `out/0.1.2/专注山谷-darwin-arm64/专注山谷.app` |
| macOS · Intel | `npm run mac:intel` | `out/0.1.2/专注山谷-darwin-x64/专注山谷.app` |
| Windows · x64 | `npm run win:build` | `out/专注山谷-0.1.2-Windows-x64-Setup.exe` |

The packager downloads the pinned Electron runtime on first use. To use local Electron ZIPs, set `ELECTRON_ZIP_DIR` to their directory. Mac builds receive an ad hoc signature for local testing. The official Mac DMGs went through Developer ID signing and notarization separately.

## Verify a Mac build

Run `node desktop/verify.mjs --short` for a one-minute focus session. The check opens the Apple silicon app in the output directory with a temporary user profile. To test the Intel build on an Intel Mac or under Rosetta on Apple silicon, run this from the repository root:

```sh
VALLEY_APP="out/0.1.2/专注山谷-darwin-x64/专注山谷.app" node desktop/intel-smoke.mjs
```

## 0.1.2 release files

Both Mac installers were built before the Windows menu and notification-shortcut changes. Their privacy text says “this Mac.” The shared source uses “this computer.” The three installers retain their original music notice. The [supplemental music notice and SHA-256 checksums](../public/music/NOTICE.txt) identify the official files covered by the desktop distribution permission.
