# 坦克动荡 (Tank Trouble)

经典 4399《坦克动荡》复刻版的模块化源码仓库，支持离线字体、1P vs AI / 2P 同屏对战、7 色涂装选择与 5 种经典随机武器。

## 目录结构

- `index.html` — 页面骨架（可直接双击打开）
- `style.css` — 硬核军事/战术风样式（含 Base64 内嵌离线字体 `Black Ops One` 与 `Chakra Petch`）
- `game.js` — 核心游戏逻辑、AI 寻路、子弹防穿墙物理与 Web Audio 音效
- `tests/game.test.js` — 迷宫连通性、反弹物理、自伤/护盾/平局判定与涂装配置回归测试
- `build.py` — 一键打包生成单文件分发版 `..\tank-trouble\index.html`

## 常用命令

```powershell
# 运行自动化回归测试
bun test

# 将当前拆分版源码打包同步到单文件版 ..\tank-trouble\index.html
python build.py
```
