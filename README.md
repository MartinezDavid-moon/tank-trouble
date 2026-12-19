# 坦克动荡 (Tank Trouble)

经典 4399《坦克动荡》复刻版项目仓库，包含**模块化源码版**与**单文件离线版**两种形态，支持离线内嵌字体、1P vs AI（简单/普通/困难）/ 2P 同屏对战、7 色涂装选择、5 种随机空投武器、迷宫墙面反弹物理及 `Backspace` 快捷暂停。

## 仓库目录结构（两个版本区分）

### 1. 模块化源码版（仓库根目录 · GitHub Pages 在线入口）
- `index.html` — 游戏主页面骨架
- `style.css` — 硬核军事/战术风样式（含 Base64 内嵌离线字体 `Black Ops One` 与 `Chakra Petch`）
- `game.js` — 核心物理引擎、随机迷宫生成、AI 寻路避弹与 Web Audio 音效
- `tests/game.test.js` — 迷宫连通性、反弹物理、自伤/护盾/平局判定、墙角激光折射与暂停状态回归测试
- `build.py` — 打包脚本（一键将源码同步打包为单文件版本）

### 2. 单文件离线分发版（`dist/` 目录）
- `dist/tank-trouble.html` — 将全部 HTML、CSS、离线字体与 JS 内联为单个网页文件，下载后**断网双击即可直接游玩**（同时会同步生成到同级 `..\tank-trouble\index.html`）。

## 常用命令

```powershell
# 运行自动化回归测试
bun test

# 重新打包单文件版到 dist\tank-trouble.html 与 ..\tank-trouble\index.html
python build.py
```
