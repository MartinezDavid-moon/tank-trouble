(() => {
  'use strict';

  // ============================================================
  // 1. 基础常量与 DOM 引用
  // ============================================================
  const hasDOM = typeof document !== 'undefined';
  const canvas = hasDOM ? document.getElementById('gameCanvas') : null;
  const ctx = canvas ? canvas.getContext('2d') : null;

  const W = canvas ? canvas.width : 960;
  const H = canvas ? canvas.height : 600;

  const ui = hasDOM ? {
    startScreen: document.getElementById('startScreen'),
    tankSelectScreen: document.getElementById('tankSelectScreen'),
    gameShell: document.getElementById('gameShell'),
    startDiffGroup: document.getElementById('startDiffGroup'),
    startDiffDesc: document.getElementById('startDiffDesc'),
    btnResumeMatch: document.getElementById('btnResumeMatch'),
    btnBackToStart: document.getElementById('btnBackToStart'),
    selectModeTag: document.getElementById('selectModeTag'),
    selectStepText: document.getElementById('selectStepText'),
    selectStepHint: document.getElementById('selectStepHint'),
    slotP1: document.getElementById('slotP1'),
    slotP2: document.getElementById('slotP2'),
    slotP1Badge: document.getElementById('slotP1Badge'),
    slotP2Badge: document.getElementById('slotP2Badge'),
    slotP2Title: document.getElementById('slotP2Title'),
    btnRechooseP1: document.getElementById('btnRechooseP1'),
    slotP1ColorName: document.getElementById('slotP1ColorName'),
    slotP2ColorName: document.getElementById('slotP2ColorName'),
    slotP1Preview: document.getElementById('slotP1Preview'),
    slotP2Preview: document.getElementById('slotP2Preview'),
    colorGrid: document.getElementById('colorGrid'),
    btnConfirmSelect: document.getElementById('btnConfirmSelect'),
    modeBadge: document.getElementById('modeBadge'),
    btnMode1P: document.getElementById('btnMode1P'),
    btnMode2P: document.getElementById('btnMode2P'),
    btnAiDiff: document.getElementById('btnAiDiff'),
    btnNewMap: document.getElementById('btnNewMap'),
    btnPause: document.getElementById('btnPause'),
    btnSound: document.getElementById('btnSound'),
    btnResetScore: document.getElementById('btnResetScore'),
    btnMainMenu: document.getElementById('btnMainMenu'),
    p1Card: document.getElementById('p1Card'),
    p2Card: document.getElementById('p2Card'),
    p1Name: document.getElementById('p1Name'),
    p1Score: document.getElementById('p1Score'),
    p2Score: document.getElementById('p2Score'),
    p1Weapon: document.getElementById('p1Weapon'),
    p2Weapon: document.getElementById('p2Weapon'),
    p1Shield: document.getElementById('p1Shield'),
    p2Shield: document.getElementById('p2Shield'),
    p1Keys: document.getElementById('p1Keys'),
    p2Keys: document.getElementById('p2Keys'),
    p2Name: document.getElementById('p2Name'),
    roundCounter: document.getElementById('roundCounter'),
    roundStatus: document.getElementById('roundStatus'),
    roundBanner: document.getElementById('roundBanner'),
    bannerTitle: document.getElementById('bannerTitle'),
    bannerSub: document.getElementById('bannerSub'),
    start1P: document.getElementById('start1P'),
    start2P: document.getElementById('start2P'),
  } : {};

  const TANK_COLORS = [
    { id: 'green',  name: '军绿',   color: '#22c55e', dark: '#15803d', bg: '#dcfce7', text: '#4ade80' },
    { id: 'red',    name: '烈焰红', color: '#ef4444', dark: '#b91c1c', bg: '#fee2e2', text: '#f87171' },
    { id: 'blue',   name: '战术蓝', color: '#3b82f6', dark: '#1d4ed8', bg: '#dbeafe', text: '#60a5fa' },
    { id: 'yellow', name: '警戒黄', color: '#eab308', dark: '#a16207', bg: '#fef9c3', text: '#facc15' },
    { id: 'orange', name: '爆裂橙', color: '#f97316', dark: '#c2410c', bg: '#ffedd5', text: '#fb923c' },
    { id: 'purple', name: '暗夜紫', color: '#a855f7', dark: '#7e22ce', bg: '#f3e8ff', text: '#c084fc' },
    { id: 'cyan',   name: '幽灵青', color: '#06b6d4', dark: '#0e7490', bg: '#cffafe', text: '#22d3ee' },
  ];

  const ICON_FRAG_SVG = '<svg class="w-svg" viewBox="0 0 16 16" aria-hidden="true"><circle cx="4" cy="8" r="2.2" fill="#ea580c" stroke="#18202c" stroke-width="1.2"/><path d="M6.5 8l3-3M7 8h4.5M6.5 8l3 3" stroke="#18202c" stroke-width="1.4" stroke-linecap="round"/><circle cx="11.5" cy="4" r="1.5" fill="#f97316"/><circle cx="13.5" cy="8" r="1.5" fill="#f97316"/><circle cx="11.5" cy="12" r="1.5" fill="#f97316"/></svg>';
  const ICON_GATLING_SVG = '<svg class="w-svg" viewBox="0 0 16 16" aria-hidden="true"><rect x="1.5" y="5" width="5" height="6" rx="1" fill="#18202c"/><path d="M6.5 6h5M6.5 8h5M6.5 10h5" stroke="#18202c" stroke-width="1.4" stroke-linecap="round"/><circle cx="13.8" cy="6" r="1.1" fill="#ca8a04"/><circle cx="14.5" cy="8" r="1.1" fill="#ca8a04"/><circle cx="13.8" cy="10" r="1.1" fill="#ca8a04"/></svg>';

  const WEAPONS = {
    normal:  { name: '普通炮弹', short: '普通', color: '#334155', icon: '●' },
    laser:   { name: '折射激光', short: '激光', color: '#0ea5e9', icon: '⚡' },
    missile: { name: '追踪导弹', short: '导弹', color: '#ef4444', icon: '🚀' },
    frag:    { name: '碎片散弹', short: '散弹', color: '#f97316', icon: ICON_FRAG_SVG },
    gatling: { name: '加特林机枪', short: '机枪', color: '#eab308', icon: ICON_GATLING_SVG },
    shield:  { name: '能量护盾', short: '护盾', color: '#06b6d4', icon: '🛡️' },
  };

  const PICKUP_POOL = ['laser', 'missile', 'frag', 'gatling', 'shield'];

  // ============================================================
  // 2. 轻量 Web Audio 音效合成器
  // ============================================================
  class SoundFX {
    constructor() {
      this.enabled = true;
      this.ctx = null;
      this.lastBounceTime = 0;
    }

    ensureCtx() {
      if (!this.enabled || typeof window === 'undefined') return null;
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (AudioCtx) this.ctx = new AudioCtx();
      }
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    }

    shoot(pitch = 180) {
      const ac = this.ensureCtx();
      if (!ac) return;
      const now = ac.currentTime;
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(pitch, now);
      osc.frequency.exponentialRampToValueAtTime(55, now + 0.11);
      gain.gain.setValueAtTime(0.18, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
      osc.connect(gain).connect(ac.destination);
      osc.start(now);
      osc.stop(now + 0.13);
    }

    bounce() {
      const ac = this.ensureCtx();
      if (!ac) return;
      const now = ac.currentTime;
      if (now - this.lastBounceTime < 0.04) return;
      this.lastBounceTime = now;

      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(520, now);
      osc.frequency.exponentialRampToValueAtTime(240, now + 0.045);
      gain.gain.setValueAtTime(0.06, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
      osc.connect(gain).connect(ac.destination);
      osc.start(now);
      osc.stop(now + 0.055);
    }

    laser() {
      const ac = this.ensureCtx();
      if (!ac) return;
      const now = ac.currentTime;
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(1100, now);
      osc.frequency.exponentialRampToValueAtTime(160, now + 0.25);
      gain.gain.setValueAtTime(0.16, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
      osc.connect(gain).connect(ac.destination);
      osc.start(now);
      osc.stop(now + 0.27);
    }

    pickup() {
      const ac = this.ensureCtx();
      if (!ac) return;
      const now = ac.currentTime;
      [523, 659, 784].forEach((freq, idx) => {
        const osc = ac.createOscillator();
        const gain = ac.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + idx * 0.045);
        gain.gain.setValueAtTime(0.09, now + idx * 0.045);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.045 + 0.12);
        osc.connect(gain).connect(ac.destination);
        osc.start(now + idx * 0.045);
        osc.stop(now + idx * 0.045 + 0.13);
      });
    }

    explosion(big = true) {
      const ac = this.ensureCtx();
      if (!ac) return;
      const now = ac.currentTime;
      const dur = big ? 0.45 : 0.22;
      const bufferSize = Math.floor(ac.sampleRate * dur);
      const buffer = ac.createBuffer(1, bufferSize, ac.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / bufferSize, 1.5);
      }

      const noise = ac.createBufferSource();
      noise.buffer = buffer;

      const filter = ac.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(big ? 750 : 1100, now);
      filter.frequency.exponentialRampToValueAtTime(90, now + dur);

      const gain = ac.createGain();
      gain.gain.setValueAtTime(big ? 0.35 : 0.18, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

      noise.connect(filter).connect(gain).connect(ac.destination);
      noise.start(now);
    }
  }

  const sfx = new SoundFX();

  // ============================================================
  // 3. 游戏全局状态
  // ============================================================
  const state = {
    mode: '1p',          // '1p' | '2p'
    aiDiff: 'normal',    // 'easy' | 'normal' | 'hard'
    tankColors: [TANK_COLORS[0], TANK_COLORS[1]],
    pendingTankColors: [TANK_COLORS[0], TANK_COLORS[1]],
    selectModePending: '1p',
    selectStep: 1,       // 1 = P1选色, 2 = P2选色
    paused: false,
    started: false,
    round: 1,
    scores: [0, 0],
    roundPhase: 'playing', // 'playing' | 'postkill' | 'transition'
    postKillTimer: 0,
    pendingNextRound: false,
    maze: null,
    tanks: [],
    bullets: [],
    lasers: [],
    pickups: [],
    particles: [],
    scorchMarks: [],
    pickupSpawnTimer: 2.0,
    transitionTimer: null,
    keys: new Set(),
    justPressed: new Set(),
  };

  // ============================================================
  // 4. 迷宫生成与空间计算
  // ============================================================
  function generateMaze() {
    // 随机格子尺寸（模仿 4399 坦克动荡每局不同尺度）
    const rowOptions = [6, 7, 8, 9];
    const rows = rowOptions[Math.floor(Math.random() * rowOptions.length)];
    const pad = 22;
    const maxW = W - pad * 2;
    const maxH = H - pad * 2;
    const cols = Math.max(8, Math.round(rows * (maxW / maxH)));
    const cellSize = Math.floor(Math.min(maxW / cols, maxH / rows));
    const mazeW = cols * cellSize;
    const mazeH = rows * cellSize;
    const offsetX = Math.floor((W - mazeW) / 2);
    const offsetY = Math.floor((H - mazeH) / 2);

    // hWalls[r][c]: 行 r 顶边横墙 (r: 0..rows, c: 0..cols-1)
    // vWalls[r][c]: 列 c 左边竖墙 (r: 0..rows-1, c: 0..cols)
    const hWalls = Array.from({ length: rows + 1 }, () => Array(cols).fill(true));
    const vWalls = Array.from({ length: rows }, () => Array(cols + 1).fill(true));
    const visited = Array.from({ length: rows }, () => Array(cols).fill(false));

    // 深度优先搜索挖通迷宫树
    const stack = [];
    const startR = Math.floor(Math.random() * rows);
    const startC = Math.floor(Math.random() * cols);
    visited[startR][startC] = true;
    stack.push([startR, startC]);

    const dirs = [
      [-1, 0, 'top'],
      [1, 0, 'bottom'],
      [0, -1, 'left'],
      [0, 1, 'right'],
    ];

    while (stack.length > 0) {
      const [r, c] = stack[stack.length - 1];
      const neighbors = [];
      for (const [dr, dc, dir] of dirs) {
        const nr = r + dr;
        const nc = c + dc;
        if (nr >= 0 && nr < rows && nc >= 0 && nc < cols && !visited[nr][nc]) {
          neighbors.push([nr, nc, dir]);
        }
      }
      if (neighbors.length === 0) {
        stack.pop();
        continue;
      }
      const [nr, nc, dir] = neighbors[Math.floor(Math.random() * neighbors.length)];
      if (dir === 'top') hWalls[r][c] = false;
      else if (dir === 'bottom') hWalls[r + 1][c] = false;
      else if (dir === 'left') vWalls[r][c] = false;
      else if (dir === 'right') vWalls[r][c + 1] = false;
      visited[nr][nc] = true;
      stack.push([nr, nc]);
    }

    // 随机打通约 18% 的内部墙，形成循环通道（经典坦克动荡特点，避免死胡同憋屈）
    for (let r = 1; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (hWalls[r][c] && Math.random() < 0.18) {
          hWalls[r][c] = false;
        }
      }
    }
    for (let r = 0; r < rows; r++) {
      for (let c = 1; c < cols; c++) {
        if (vWalls[r][c] && Math.random() < 0.18) {
          vWalls[r][c] = false;
        }
      }
    }

    // 构建墙体碰撞矩形 AABB 列表
    const wallThick = 6;
    const half = wallThick / 2;
    const walls = [];

    for (let r = 0; r <= rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (!hWalls[r][c]) continue;
        const x = offsetX + c * cellSize - half;
        const y = offsetY + r * cellSize - half;
        walls.push({ x, y, w: cellSize + wallThick, h: wallThick, isBorder: r === 0 || r === rows });
      }
    }
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c <= cols; c++) {
        if (!vWalls[r][c]) continue;
        const x = offsetX + c * cellSize - half;
        const y = offsetY + r * cellSize - half;
        walls.push({ x, y, w: wallThick, h: cellSize + wallThick, isBorder: c === 0 || c === cols });
      }
    }

    return {
      rows,
      cols,
      cellSize,
      offsetX,
      offsetY,
      mazeW,
      mazeH,
      wallThick,
      hWalls,
      vWalls,
      walls,
    };
  }

  function cellCenter(maze, r, c) {
    return {
      x: maze.offsetX + (c + 0.5) * maze.cellSize,
      y: maze.offsetY + (r + 0.5) * maze.cellSize,
    };
  }

  function posToCell(maze, x, y) {
    const c = Math.max(0, Math.min(maze.cols - 1, Math.floor((x - maze.offsetX) / maze.cellSize)));
    const r = Math.max(0, Math.min(maze.rows - 1, Math.floor((y - maze.offsetY) / maze.cellSize)));
    return { r, c };
  }

  function canPass(maze, r, c, nr, nc) {
    if (nr < 0 || nr >= maze.rows || nc < 0 || nc >= maze.cols) return false;
    if (nr === r - 1 && nc === c) return !maze.hWalls[r][c];
    if (nr === r + 1 && nc === c) return !maze.hWalls[r + 1][c];
    if (nr === r && nc === c - 1) return !maze.vWalls[r][c];
    if (nr === r && nc === c + 1) return !maze.vWalls[r][c + 1];
    return false;
  }

  // BFS 求从 (sr, sc) 到 (tr, tc) 的下一步格子
  function bfsNextStep(maze, sr, sc, tr, tc) {
    if (sr === tr && sc === tc) return { r: tr, c: tc, dist: 0 };
    const rows = maze.rows;
    const cols = maze.cols;
    const parent = Array.from({ length: rows }, () => Array(cols).fill(null));
    const dist = Array.from({ length: rows }, () => Array(cols).fill(-1));
    const queue = [[sr, sc]];
    dist[sr][sc] = 0;

    let head = 0;
    let found = false;
    const dirs = [[-1, 0], [1, 0], [0, -1], [0, 1]];

    while (head < queue.length) {
      const [r, c] = queue[head++];
      if (r === tr && c === tc) {
        found = true;
        break;
      }
      for (const [dr, dc] of dirs) {
        const nr = r + dr;
        const nc = c + dc;
        if (canPass(maze, r, c, nr, nc) && dist[nr][nc] === -1) {
          dist[nr][nc] = dist[r][c] + 1;
          parent[nr][nc] = [r, c];
          queue.push([nr, nc]);
        }
      }
    }

    if (!found) return null;
    let curR = tr;
    let curC = tc;
    while (parent[curR][curC]) {
      const [pr, pc] = parent[curR][curC];
      if (pr === sr && pc === sc) {
        return { r: curR, c: curC, dist: dist[tr][tc] };
      }
      curR = pr;
      curC = pc;
    }
    return { r: tr, c: tc, dist: dist[tr][tc] };
  }

  // ============================================================
  // 5. 几何碰撞与射线反射工具
  // ============================================================
  function pointInWall(x, y, pad, walls) {
    for (let i = 0; i < walls.length; i++) {
      const w = walls[i];
      if (x >= w.x - pad && x <= w.x + w.w + pad && y >= w.y - pad && y <= w.y + w.h + pad) {
        return w;
      }
    }
    return null;
  }

  function resolveCircleWalls(entity, radius, walls) {
    for (let pass = 0; pass < 3; pass++) {
      for (let i = 0; i < walls.length; i++) {
        const w = walls[i];
        const cx = Math.max(w.x, Math.min(entity.x, w.x + w.w));
        const cy = Math.max(w.y, Math.min(entity.y, w.y + w.h));
        const dx = entity.x - cx;
        const dy = entity.y - cy;
        const distSq = dx * dx + dy * dy;
        if (distSq < radius * radius) {
          const dist = Math.sqrt(distSq);
          if (dist > 0.0001) {
            const overlap = radius - dist;
            entity.x += (dx / dist) * overlap;
            entity.y += (dy / dist) * overlap;
          } else {
            // 圆心刚好在墙体内部时，往最近边推出
            const left = Math.abs(entity.x - w.x);
            const right = Math.abs(w.x + w.w - entity.x);
            const top = Math.abs(entity.y - w.y);
            const bottom = Math.abs(w.y + w.h - entity.y);
            const m = Math.min(left, right, top, bottom);
            if (m === left) entity.x = w.x - radius;
            else if (m === right) entity.x = w.x + w.w + radius;
            else if (m === top) entity.y = w.y - radius;
            else entity.y = w.y + w.h + radius;
          }
        }
      }
    }
  }

  // 射线与矩形 AABB 求交 (Slab Method)
  function raycastAABB(ox, oy, dx, dy, maxDist, walls, expand = 0) {
    let bestT = maxDist;
    let hitNormalX = 0;
    let hitNormalY = 0;
    let hit = false;

    for (let i = 0; i < walls.length; i++) {
      const w = walls[i];
      const minX = w.x - expand;
      const maxX = w.x + w.w + expand;
      const minY = w.y - expand;
      const maxY = w.y + w.h + expand;

      let tmin = 0;
      let tmax = bestT;
      let nx = 0;
      let ny = 0;

      if (Math.abs(dx) < 1e-8) {
        if (ox < minX || ox > maxX) continue;
      } else {
        const inv = 1 / dx;
        let t1 = (minX - ox) * inv;
        let t2 = (maxX - ox) * inv;
        let s = -1;
        if (t1 > t2) {
          const tmp = t1; t1 = t2; t2 = tmp;
          s = 1;
        }
        if (t1 > tmin) {
          tmin = t1;
          nx = s;
          ny = 0;
        }
        if (t2 < tmax) tmax = t2;
        if (tmin > tmax) continue;
      }

      if (Math.abs(dy) < 1e-8) {
        if (oy < minY || oy > maxY) continue;
      } else {
        const inv = 1 / dy;
        let t1 = (minY - oy) * inv;
        let t2 = (maxY - oy) * inv;
        let s = -1;
        if (t1 > t2) {
          const tmp = t1; t1 = t2; t2 = tmp;
          s = 1;
        }
        if (t1 > tmin) {
          tmin = t1;
          nx = 0;
          ny = s;
        }
        if (t2 < tmax) tmax = t2;
        if (tmin > tmax) continue;
      }

      if (tmin >= 0 && tmin < bestT) {
        bestT = tmin;
        hitNormalX = nx;
        hitNormalY = ny;
        hit = true;
      }
    }

    return {
      hit,
      dist: bestT,
      x: ox + dx * bestT,
      y: oy + dy * bestT,
      nx: hitNormalX,
      ny: hitNormalY,
    };
  }

  // 线段与圆的最短距离平方
  function segCircleHit(x1, y1, x2, y2, cx, cy, r) {
    const vx = x2 - x1;
    const vy = y2 - y1;
    const lenSq = vx * vx + vy * vy;
    let t = 0;
    if (lenSq > 1e-6) {
      t = Math.max(0, Math.min(1, ((cx - x1) * vx + (cy - y1) * vy) / lenSq));
    }
    const px = x1 + vx * t;
    const py = y1 + vy * t;
    const dx = cx - px;
    const dy = cy - py;
    return dx * dx + dy * dy <= r * r;
  }

  // 计算多次反弹射线路径（用于激光瞄准线、激光发射、AI 瞄准）
  function traceBounceRay(ox, oy, angle, maxLen, maxBounces, walls) {
    const points = [{ x: ox, y: oy }];
    let cx = ox;
    let cy = oy;
    let dx = Math.cos(angle);
    let dy = Math.sin(angle);
    let remaining = maxLen;

    for (let b = 0; b <= maxBounces && remaining > 1; b++) {
      const res = raycastAABB(cx, cy, dx, dy, remaining, walls, 0);
      points.push({ x: res.x, y: res.y });
      if (!res.hit) break;
      if (res.nx === 0 && res.ny === 0) break;
      remaining -= res.dist;
      // 反射向量
      if (res.nx !== 0) dx = -dx;
      if (res.ny !== 0) dy = -dy;
      // 仅沿命中法线微偏移，避免在内凹墙角附近步进到邻接墙体内部
      cx = res.x + res.nx * 0.5;
      cy = res.y + res.ny * 0.5;
    }
    return points;
  }

  function normalizeAngle(a) {
    while (a > Math.PI) a -= Math.PI * 2;
    while (a < -Math.PI) a += Math.PI * 2;
    return a;
  }

  // ============================================================
  // 6. 坦克、道具与回合初始化
  // ============================================================
  function createTank(id, isAI, x, y, angle, color, darkColor) {
    return {
      id,
      isAI,
      x,
      y,
      angle,
      radius: 12.5,
      hitRadius: 12,
      color,
      darkColor,
      alive: true,
      weapon: 'normal',
      shield: false,
      invulnTimer: 0,
      fireCooldown: 0,
      gatlingLeft: 0,
      gatlingTimer: 0,
      activeFragId: null,
      aiState: {
        repathTimer: 0,
        targetCell: null,
        stuckTimer: 0,
        lastX: x,
        lastY: y,
        reverseTimer: 0,
      },
    };
  }

  function startNewRound() {
    if (state.transitionTimer) {
      clearTimeout(state.transitionTimer);
      state.transitionTimer = null;
    }
    state.pendingNextRound = false;
    state.justPressed.clear();
    state.maze = generateMaze();
    state.bullets = [];
    state.lasers = [];
    state.pickups = [];
    state.particles = [];
    state.scorchMarks = [];
    state.pickupSpawnTimer = 1.8;
    state.roundPhase = 'playing';
    state.postKillTimer = 0;
    if (ui.roundBanner) ui.roundBanner.classList.add('hidden');

    // 挑选距离较远的两个出生格子
    const m = state.maze;
    let r1 = Math.floor(Math.random() * m.rows);
    let c1 = Math.floor(Math.random() * Math.max(2, Math.floor(m.cols / 3)));
    let r2 = Math.floor(Math.random() * m.rows);
    let c2 = m.cols - 1 - Math.floor(Math.random() * Math.max(2, Math.floor(m.cols / 3)));

    if (Math.random() < 0.5) {
      const tmpR = r1; r1 = r2; r2 = tmpR;
      const tmpC = c1; c1 = c2; c2 = tmpC;
    }

    const p1Pos = cellCenter(m, r1, c1);
    const p2Pos = cellCenter(m, r2, c2);

    const a1 = Math.random() * Math.PI * 2;
    const a2 = Math.random() * Math.PI * 2;

    const color1 = state.tankColors[0] || TANK_COLORS[0];
    const color2 = state.tankColors[1] || TANK_COLORS[1];

    state.tanks = [
      createTank(0, false, p1Pos.x, p1Pos.y, a1, color1.color, color1.dark),
      createTank(1, state.mode === '1p', p2Pos.x, p2Pos.y, a2, color2.color, color2.dark),
    ];

    updateHUD();
  }

  function spawnPickup() {
    if (state.pickups.length >= 3) return;
    const m = state.maze;
    for (let tries = 0; tries < 25; tries++) {
      const r = Math.floor(Math.random() * m.rows);
      const c = Math.floor(Math.random() * m.cols);
      const pos = cellCenter(m, r, c);

      // 不要刷在坦克脸贴脸的位置或已有道具上
      const tooCloseTank = state.tanks.some(t => t.alive && Math.hypot(t.x - pos.x, t.y - pos.y) < m.cellSize * 0.9);
      const occupied = state.pickups.some(p => p.r === r && p.c === c);
      if (!tooCloseTank && !occupied) {
        const type = PICKUP_POOL[Math.floor(Math.random() * PICKUP_POOL.length)];
        state.pickups.push({
          r,
          c,
          x: pos.x,
          y: pos.y,
          type,
          bob: Math.random() * Math.PI * 2,
        });
        return;
      }
    }
  }

  // ============================================================
  // 7. 粒子与爆炸效果
  // ============================================================
  function spawnExplosion(x, y, color, count = 28, speedScale = 1) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = (40 + Math.random() * 220) * speedScale;
      state.particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        size: 2 + Math.random() * 4.5,
        life: 0.35 + Math.random() * 0.45,
        maxLife: 0.8,
        color: i % 3 === 0 ? '#facc15' : (i % 3 === 1 ? '#f97316' : color),
      });
    }
  }

  function killTank(tank) {
    if (!tank.alive) return;
    if (state.roundPhase === 'transition') return;
    if (tank.invulnTimer > 0) return;

    // 如果有护盾，抵挡这一次致命伤害
    if (tank.shield) {
      tank.shield = false;
      tank.invulnTimer = 0.45;
      spawnExplosion(tank.x, tank.y, '#06b6d4', 20, 0.9);
      sfx.pickup();
      updateHUD();
      return;
    }

    tank.alive = false;
    tank.gatlingLeft = 0;
    state.scorchMarks.push({ x: tank.x, y: tank.y, r: 18 });
    spawnExplosion(tank.x, tank.y, tank.color, 44, 1.25);
    sfx.explosion(true);

    if (state.roundPhase === 'playing') {
      state.roundPhase = 'postkill';
      state.postKillTimer = 2.4;
    }
    updateHUD();
  }

  // ============================================================
  // 8. 开火与武器系统
  // ============================================================
  function getSafeMuzzle(tank, desiredLen = 20) {
    const dx = Math.cos(tank.angle);
    const dy = Math.sin(tank.angle);
    const res = raycastAABB(tank.x, tank.y, dx, dy, desiredLen, state.maze.walls, 2.5);
    const safeDist = res.hit ? Math.max(0, res.dist - 2) : desiredLen;
    return {
      x: tank.x + dx * safeDist,
      y: tank.y + dy * safeDist,
      blocked: res.hit,
    };
  }

  let nextBulletId = 1;

  function fireTank(tank) {
    if (!tank.alive) return;

    // 如果空中还有自己的碎片弹未引爆，再次按开火键提前引爆！
    if (tank.activeFragId !== null) {
      const frag = state.bullets.find(b => b.id === tank.activeFragId);
      if (frag) {
        detonateFrag(frag);
        return;
      }
      tank.activeFragId = null;
    }

    if (tank.fireCooldown > 0 || tank.gatlingLeft > 0) return;

    const muzzle = getSafeMuzzle(tank, 20);
    const angle = tank.angle;

    if (tank.weapon === 'laser') {
      const pts = traceBounceRay(muzzle.x, muzzle.y, angle, 1850, 8, state.maze.walls);
      state.lasers.push({
        points: pts,
        life: 0.45,
        maxLife: 0.45,
        color: '#0ea5e9',
      });
      sfx.laser();

      // 判定激光击中坦克
      for (let s = 0; s < pts.length - 1; s++) {
        let x1 = pts[s].x;
        let y1 = pts[s].y;
        const x2 = pts[s + 1].x;
        const y2 = pts[s + 1].y;
        // 第一段稍微前移，避免从枪口处瞬间炸到自己；但折射后的第 2+ 段可以击中自己！
        if (s === 0) {
          const segLen = Math.hypot(x2 - x1, y2 - y1);
          if (segLen <= 14) continue;
          const skip = 14 / segLen;
          x1 = x1 + (x2 - x1) * skip;
          y1 = y1 + (y2 - y1) * skip;
        }
        for (const target of state.tanks) {
          if (!target.alive) continue;
          if (s === 0 && target.id === tank.id) continue;
          if (segCircleHit(x1, y1, x2, y2, target.x, target.y, target.hitRadius + 2)) {
            killTank(target);
          }
        }
      }

      tank.weapon = 'normal';
      tank.fireCooldown = 0.35;
      updateHUD();
      return;
    }

    if (tank.weapon === 'missile') {
      state.bullets.push({
        id: nextBulletId++,
        type: 'missile',
        ownerId: tank.id,
        x: muzzle.x,
        y: muzzle.y,
        vx: Math.cos(angle) * 215,
        vy: Math.sin(angle) * 215,
        angle,
        speed: 215,
        radius: 5,
        life: 10.5,
        maxLife: 10.5,
        age: 0,
        bounced: false,
        smokeTimer: 0,
      });
      sfx.shoot(140);
      tank.weapon = 'normal';
      tank.fireCooldown = 0.35;
      updateHUD();
      return;
    }

    if (tank.weapon === 'frag') {
      const fragId = nextBulletId++;
      state.bullets.push({
        id: fragId,
        type: 'frag',
        ownerId: tank.id,
        x: muzzle.x,
        y: muzzle.y,
        vx: Math.cos(angle) * 245,
        vy: Math.sin(angle) * 245,
        radius: 6,
        life: 1.35,
        maxLife: 1.35,
        age: 0,
        bounced: false,
      });
      tank.activeFragId = fragId;
      sfx.shoot(120);
      tank.weapon = 'normal';
      tank.fireCooldown = 0.25;
      updateHUD();
      return;
    }

    if (tank.weapon === 'gatling') {
      tank.gatlingLeft = 14;
      tank.gatlingTimer = 0;
      tank.weapon = 'normal';
      tank.fireCooldown = 0.25;
      updateHUD();
      return;
    }

    // 普通炮弹：每人最多同时存在 5 颗
    const ownNormalCount = state.bullets.filter(
      b => b.ownerId === tank.id && b.type === 'normal'
    ).length;
    if (ownNormalCount >= 5) return;

    state.bullets.push({
      id: nextBulletId++,
      type: 'normal',
      ownerId: tank.id,
      x: muzzle.x,
      y: muzzle.y,
      vx: Math.cos(angle) * 310,
      vy: Math.sin(angle) * 310,
      radius: 3.8,
      life: 9.0,
      maxLife: 9.0,
      age: 0,
      bounced: false,
    });
    sfx.shoot(210);
    tank.fireCooldown = 0.18;
  }

  function detonateFrag(frag) {
    if (frag.detonated) return;
    frag.detonated = true;
    frag.life = 0;
    const owner = state.tanks.find(t => t.id === frag.ownerId);
    if (owner && owner.activeFragId === frag.id) {
      owner.activeFragId = null;
      updateHUD();
    }
    const count = 12;
    for (let i = 0; i < count; i++) {
      const a = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.12;
      const spd = 365 + Math.random() * 45;
      state.bullets.push({
        id: nextBulletId++,
        type: 'shrapnel',
        ownerId: frag.ownerId,
        x: frag.x,
        y: frag.y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        radius: 3.2,
        life: 3.1,
        maxLife: 3.1,
        age: 0,
        bounced: true, // 碎片弹出生即可伤人（包含自己，但有短暂 0.12s 保护）
      });
    }
    spawnExplosion(frag.x, frag.y, '#f97316', 20, 0.85);
    sfx.explosion(false);
  }

  // ============================================================
  // 9. 电脑 AI 控制器（寻路 + 躲子弹 + 折射瞄准）
  // ============================================================
  function updateAI(tank, dt) {
    if (!tank.alive) return;
    const target = state.tanks.find(t => t.id !== tank.id && t.alive);
    const ai = tank.aiState;
    const m = state.maze;
    const walls = m.walls;

    const diffCfg = {
      easy:   { dodgeRange: 95,  maxBounces: 0, aimTol: 0.24, fireRate: 0.65, seekPickup: false },
      normal: { dodgeRange: 145, maxBounces: 1, aimTol: 0.16, fireRate: 0.42, seekPickup: true },
      hard:   { dodgeRange: 185, maxBounces: 2, aimTol: 0.11, fireRate: 0.24, seekPickup: true },
    }[state.aiDiff];

    // 1) 卡墙检测（防原地卡住）
    const moved = Math.hypot(tank.x - ai.lastX, tank.y - ai.lastY);
    if (moved < 12 * dt) {
      ai.stuckTimer += dt;
      if (ai.stuckTimer > 0.65) {
        ai.reverseTimer = 0.45;
        ai.stuckTimer = 0;
      }
    } else {
      ai.stuckTimer = Math.max(0, ai.stuckTimer - dt * 2);
    }
    ai.lastX = tank.x;
    ai.lastY = tank.y;

    // 2) 寻找危险子弹并躲避
    let dangerVecX = 0;
    let dangerVecY = 0;
    let inDanger = false;
    for (const b of state.bullets) {
      if (b.ownerId === tank.id && !b.bounced && b.age < 0.25) continue;
      const dx = tank.x - b.x;
      const dy = tank.y - b.y;
      const dist = Math.hypot(dx, dy);
      if (dist > diffCfg.dodgeRange || dist < 1) continue;
      const speed = Math.hypot(b.vx, b.vy);
      if (speed < 1) continue;
      // 判断子弹是否大致朝 AI 飞来
      const dot = (dx * b.vx + dy * b.vy) / (dist * speed);
      if (dot > 0.45) {
        inDanger = true;
        // 取垂直于子弹方向的躲避向量
        const perp1X = -b.vy / speed;
        const perp1Y = b.vx / speed;
        const side = dx * perp1X + dy * perp1Y >= 0 ? 1 : -1;
        dangerVecX += perp1X * side * (diffCfg.dodgeRange - dist);
        dangerVecY += perp1Y * side * (diffCfg.dodgeRange - dist);
      }
    }

    // 3) 决定移动目标点（躲子弹 > 捡道具 > 追击敌人）
    let goalX = tank.x;
    let goalY = tank.y;
    let hasGoal = false;

    if (inDanger && (dangerVecX !== 0 || dangerVecY !== 0)) {
      goalX = tank.x + dangerVecX;
      goalY = tank.y + dangerVecY;
      hasGoal = true;
    } else {
      ai.repathTimer -= dt;
      if (ai.repathTimer <= 0 || !ai.targetCell) {
        ai.repathTimer = 0.28;
        const myCell = posToCell(m, tank.x, tank.y);

        let destCell = target ? posToCell(m, target.x, target.y) : null;

        // 如果 AI 目前只有普通炮弹，优先去捡附近的强力道具
        if (diffCfg.seekPickup && tank.weapon === 'normal' && state.pickups.length > 0) {
          let bestPickup = null;
          let bestDist = 999;
          for (const p of state.pickups) {
            const d = Math.abs(p.r - myCell.r) + Math.abs(p.c - myCell.c);
            if (d < bestDist && d <= 5) {
              bestDist = d;
              bestPickup = p;
            }
          }
          if (bestPickup) destCell = { r: bestPickup.r, c: bestPickup.c };
        }

        if (destCell) {
          const step = bfsNextStep(m, myCell.r, myCell.c, destCell.r, destCell.c);
          if (step) ai.targetCell = step;
        }
      }

      if (ai.targetCell) {
        const wp = cellCenter(m, ai.targetCell.r, ai.targetCell.c);
        goalX = wp.x;
        goalY = wp.y;
        hasGoal = true;
      }
    }

    // 4) 前方触须探测防撞墙
    const feelerLen = 34;
    const rLeft = raycastAABB(tank.x, tank.y, Math.cos(tank.angle - 0.55), Math.sin(tank.angle - 0.55), feelerLen, walls, 8);
    const rRight = raycastAABB(tank.x, tank.y, Math.cos(tank.angle + 0.55), Math.sin(tank.angle + 0.55), feelerLen, walls, 8);
    const rCenter = raycastAABB(tank.x, tank.y, Math.cos(tank.angle), Math.sin(tank.angle), 24, walls, 8);

    let moveForward = 0;
    let turn = 0;

    if (ai.reverseTimer > 0) {
      ai.reverseTimer -= dt;
      moveForward = -1;
      turn = rLeft.dist > rRight.dist ? -1 : 1;
    } else if (hasGoal) {
      let desiredAngle = Math.atan2(goalY - tank.y, goalX - tank.x);

      // 5) 如果看到或可以用反弹打到玩家，微调炮口瞄准玩家！
      let readyToShoot = false;
      if (target && !inDanger) {
        const muzzle = getSafeMuzzle(tank, 18);
        const pts = traceBounceRay(muzzle.x, muzzle.y, tank.angle, 950, diffCfg.maxBounces, walls);
        for (let s = 0; s < pts.length - 1; s++) {
          const p1 = pts[s];
          const p2 = pts[s + 1];
          // 检查是否会立刻反弹误伤自己
          if (s > 0 && segCircleHit(p1.x, p1.y, p2.x, p2.y, tank.x, tank.y, tank.hitRadius + 8)) {
            readyToShoot = false;
            break;
          }
          if (segCircleHit(p1.x, p1.y, p2.x, p2.y, target.x, target.y, target.hitRadius + 6)) {
            readyToShoot = true;
            break;
          }
        }

        // 如果直视距离内没有墙遮挡，优先转向瞄准玩家
        const directDist = Math.hypot(target.x - tank.x, target.y - tank.y);
        const directAngle = Math.atan2(target.y - tank.y, target.x - tank.x);
        const los = raycastAABB(tank.x, tank.y, Math.cos(directAngle), Math.sin(directAngle), directDist, walls, 2);
        if (!los.hit) {
          desiredAngle = directAngle;
          if (Math.abs(normalizeAngle(desiredAngle - tank.angle)) < diffCfg.aimTol) {
            readyToShoot = true;
          }
        }

        // 如果手上有追踪导弹，直接发射
        if (tank.weapon === 'missile' && tank.fireCooldown <= 0) {
          readyToShoot = true;
        }
        // 如果手上有碎片弹且和敌人距离合适，如果飞行到敌人附近自动引爆
        if (tank.activeFragId !== null) {
          const frag = state.bullets.find(b => b.id === tank.activeFragId);
          if (frag && Math.hypot(frag.x - target.x, frag.y - target.y) < 95) {
            fireTank(tank);
          }
        }
      }

      let angleDiff = normalizeAngle(desiredAngle - tank.angle);
      if (Math.abs(angleDiff) > 0.08) {
        turn = angleDiff > 0 ? 1 : -1;
      }

      // 触须避障修正
      if (rLeft.hit && !rRight.hit) turn = 1;
      else if (rRight.hit && !rLeft.hit) turn = -1;

      if (rCenter.hit && rCenter.dist < 16) {
        moveForward = -0.7;
      } else if (Math.abs(angleDiff) < 1.05 || inDanger) {
        moveForward = 1;
      }

      if (readyToShoot && tank.fireCooldown <= 0) {
        // 加一个困难度冷却抖动，避免连发过分压迫
        fireTank(tank);
        tank.fireCooldown = Math.max(tank.fireCooldown, diffCfg.fireRate);
      }
    }

    applyTankControls(tank, moveForward, turn, dt);
  }

  function applyTankControls(tank, forward, turn, dt) {
    if (!tank.alive) return;
    const turnSpeed = 3.5;
    const fwdSpeed = 158;
    const backSpeed = 108;

    tank.angle = normalizeAngle(tank.angle + turn * turnSpeed * dt);
    if (forward !== 0) {
      const spd = forward > 0 ? fwdSpeed * forward : backSpeed * forward;
      tank.x += Math.cos(tank.angle) * spd * dt;
      tank.y += Math.sin(tank.angle) * spd * dt;
    }
    resolveCircleWalls(tank, tank.radius, state.maze.walls);
  }

  // ============================================================
  // 10. 主物理更新循环
  // ============================================================
  function update(dt) {
    if (state.paused || !state.started) return;

    // 冷却、无敌时间与加特林连发处理
    for (const tank of state.tanks) {
      if (tank.fireCooldown > 0) tank.fireCooldown = Math.max(0, tank.fireCooldown - dt);
      if (tank.invulnTimer > 0) tank.invulnTimer = Math.max(0, tank.invulnTimer - dt);

      if (tank.alive && tank.gatlingLeft > 0) {
        tank.gatlingTimer -= dt;
        if (tank.gatlingTimer <= 0) {
          tank.gatlingTimer = 0.075;
          tank.gatlingLeft--;
          const muzzle = getSafeMuzzle(tank, 20);
          const spread = (Math.random() - 0.5) * 0.24;
          const a = tank.angle + spread;
          state.bullets.push({
            id: nextBulletId++,
            type: 'gatling',
            ownerId: tank.id,
            x: muzzle.x,
            y: muzzle.y,
            vx: Math.cos(a) * 365,
            vy: Math.sin(a) * 365,
            radius: 2.7,
            life: 4.2,
            maxLife: 4.2,
            age: 0,
            bounced: false,
          });
          sfx.shoot(320);
        }
      }
    }

    // 玩家输入控制
    const k = state.keys;
    const p1 = state.tanks[0];
    if (p1 && p1.alive) {
      let fwd = 0;
      let turn = 0;
      if (k.has('KeyW') || (state.mode === '1p' && k.has('ArrowUp'))) fwd += 1;
      if (k.has('KeyS') || (state.mode === '1p' && k.has('ArrowDown'))) fwd -= 1;
      if (k.has('KeyA') || (state.mode === '1p' && k.has('ArrowLeft'))) turn -= 1;
      if (k.has('KeyD') || (state.mode === '1p' && k.has('ArrowRight'))) turn += 1;
      applyTankControls(p1, Math.max(-1, Math.min(1, fwd)), Math.max(-1, Math.min(1, turn)), dt);

      const p1Fire = state.justPressed.has('Space') || state.justPressed.has('KeyQ') ||
        (state.mode === '1p' && (state.justPressed.has('Enter') || state.justPressed.has('KeyM')));
      if (p1Fire) fireTank(p1);
    }

    const p2 = state.tanks[1];
    if (p2 && p2.alive) {
      if (p2.isAI) {
        updateAI(p2, dt);
      } else {
        let fwd = 0;
        let turn = 0;
        if (k.has('ArrowUp')) fwd += 1;
        if (k.has('ArrowDown')) fwd -= 1;
        if (k.has('ArrowLeft')) turn -= 1;
        if (k.has('ArrowRight')) turn += 1;
        applyTankControls(p2, fwd, turn, dt);

        if (state.justPressed.has('KeyM') || state.justPressed.has('Enter') || state.justPressed.has('Slash')) {
          fireTank(p2);
        }
      }
    }
    state.justPressed.clear();

    // 坦克之间的软碰撞推开
    if (p1 && p2 && p1.alive && p2.alive) {
      const dx = p2.x - p1.x;
      const dy = p2.y - p1.y;
      const dist = Math.hypot(dx, dy);
      const minDist = p1.radius + p2.radius;
      if (dist < minDist && dist > 0.01) {
        const push = (minDist - dist) * 0.5;
        const nx = dx / dist;
        const ny = dy / dist;
        p1.x -= nx * push;
        p1.y -= ny * push;
        p2.x += nx * push;
        p2.y += ny * push;
        resolveCircleWalls(p1, p1.radius, state.maze.walls);
        resolveCircleWalls(p2, p2.radius, state.maze.walls);
      }
    }

    // 道具刷新与拾取
    state.pickupSpawnTimer -= dt;
    if (state.pickupSpawnTimer <= 0) {
      spawnPickup();
      state.pickupSpawnTimer = 5.2 + Math.random() * 2.5;
    }

    for (let i = state.pickups.length - 1; i >= 0; i--) {
      const p = state.pickups[i];
      p.bob += dt * 3.5;
      for (const t of state.tanks) {
        if (!t.alive) continue;
        if (Math.hypot(t.x - p.x, t.y - p.y) < t.radius + 13) {
          if (p.type === 'shield') {
            t.shield = true;
          } else {
            t.weapon = p.type;
          }
          sfx.pickup();
          state.pickups.splice(i, 1);
          updateHUD();
          break;
        }
      }
    }

    // 子弹物理、反弹与命中判定
    const walls = state.maze.walls;
    for (let i = state.bullets.length - 1; i >= 0; i--) {
      const b = state.bullets[i];
      b.age += dt;
      b.life -= dt;

      if (b.type === 'frag' && b.life <= 0) {
        detonateFrag(b);
        state.bullets.splice(i, 1);
        continue;
      }

      if (b.life <= 0) {
        state.bullets.splice(i, 1);
        continue;
      }

      // 追踪导弹导航逻辑
      if (b.type === 'missile') {
        b.smokeTimer -= dt;
        if (b.smokeTimer <= 0) {
          b.smokeTimer = 0.035;
          state.particles.push({
            x: b.x,
            y: b.y,
            vx: (Math.random() - 0.5) * 20,
            vy: (Math.random() - 0.5) * 20,
            size: 3.5,
            life: 0.3,
            maxLife: 0.3,
            color: '#94a3b8',
          });
        }

        if (b.age > 0.35) {
          const target = state.tanks.find(t => t.alive && t.id !== b.ownerId) ||
                         state.tanks.find(t => t.alive);
          if (target) {
            const m = state.maze;
            const myCell = posToCell(m, b.x, b.y);
            const tCell = posToCell(m, target.x, target.y);
            let aimX = target.x;
            let aimY = target.y;

            // 若不在同一格或有墙阻隔，使用 BFS 绕墙寻路
            const dDirect = Math.hypot(target.x - b.x, target.y - b.y);
            const los = raycastAABB(b.x, b.y, (target.x - b.x) / Math.max(1, dDirect), (target.y - b.y) / Math.max(1, dDirect), dDirect, walls, b.radius + 2);
            if (los.hit) {
              const step = bfsNextStep(m, myCell.r, myCell.c, tCell.r, tCell.c);
              if (step) {
                const wp = cellCenter(m, step.r, step.c);
                aimX = wp.x;
                aimY = wp.y;
              }
            }

            const desired = Math.atan2(aimY - b.y, aimX - b.x);
            const cur = Math.atan2(b.vy, b.vx);
            const diff = normalizeAngle(desired - cur);
            const maxTurn = 5.4 * dt;
            const nextAngle = cur + Math.max(-maxTurn, Math.min(maxTurn, diff));
            b.vx = Math.cos(nextAngle) * b.speed;
            b.vy = Math.sin(nextAngle) * b.speed;
            b.angle = nextAngle;
          }
        }
      }

      // 步进细分移动（防止高速穿透 6px 墙体）
      if (stepBullet(b, dt, walls, state.tanks)) {
        state.bullets.splice(i, 1);
      }
    }

    // 激光视觉残留衰减
    for (let i = state.lasers.length - 1; i >= 0; i--) {
      state.lasers[i].life -= dt;
      if (state.lasers[i].life <= 0) state.lasers.splice(i, 1);
    }

    // 粒子效果衰减
    for (let i = state.particles.length - 1; i >= 0; i--) {
      const p = state.particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.94;
      p.vy *= 0.94;
      p.life -= dt;
      if (p.life <= 0) state.particles.splice(i, 1);
    }

    // 回合结算（2.4 秒余弹判定）
    if (state.roundPhase === 'postkill') {
      state.postKillTimer -= dt;
      if (state.postKillTimer <= 0) {
        finishRound();
      } else if (ui.roundStatus) {
        ui.roundStatus.textContent = `结算倒计时 ${state.postKillTimer.toFixed(1)}s`;
      }
    }
  }

  /**
   * 步进移动单颗子弹并处理墙体反弹与坦克命中判定。
   */
  function stepBullet(b, dt, walls, tanks) {
    const totalMove = Math.hypot(b.vx * dt, b.vy * dt);
    const steps = Math.max(1, Math.ceil(totalMove / 2.0));
    const subDt = dt / steps;

    for (let s = 0; s < steps; s++) {
      const prevX = b.x;
      b.x += b.vx * subDt;
      if (pointInWall(b.x, b.y, b.radius, walls)) {
        b.x = prevX;
        b.vx = -b.vx;
        b.bounced = true;
        if (b.type === 'missile') b.angle = Math.atan2(b.vy, b.vx);
        sfx.bounce();
      }

      const prevY = b.y;
      b.y += b.vy * subDt;
      if (pointInWall(b.x, b.y, b.radius, walls)) {
        b.y = prevY;
        b.vy = -b.vy;
        b.bounced = true;
        if (b.type === 'missile') b.angle = Math.atan2(b.vy, b.vx);
        sfx.bounce();
      }

      for (const tank of tanks) {
        if (!tank.alive) continue;
        // 刚发射的瞬间保护自己；一旦反弹或超过 0.12s，就会击中自己！
        if (b.ownerId === tank.id && b.age < 0.12 && (!b.bounced || b.type === 'shrapnel')) {
          continue;
        }
        if (Math.hypot(b.x - tank.x, b.y - tank.y) <= tank.hitRadius + b.radius) {
          if (b.type === 'frag') {
            detonateFrag(b);
          } else {
            killTank(tank);
          }
          return true;
        }
      }
    }
    return false;
  }

  function resolveRoundOutcome(tanks) {
    const aliveTanks = tanks.filter(t => t.alive);
    if (aliveTanks.length === 1) {
      return { isDraw: false, winnerId: aliveTanks[0].id };
    }
    return { isDraw: true, winnerId: null };
  }

  function finishRound() {
    const outcome = resolveRoundOutcome(state.tanks);
    if (!outcome.isDraw) {
      const winnerId = outcome.winnerId;
      const wc = state.tankColors[winnerId] || TANK_COLORS[winnerId];
      state.scores[winnerId]++;
      if (ui.bannerTitle) {
        ui.bannerTitle.textContent = winnerId === 0
          ? `P1 坦克 (${wc.name}) 获胜！`
          : (state.mode === '1p' ? `电脑 AI (${wc.name}) 获胜！` : `P2 坦克 (${wc.name}) 获胜！`);
        ui.bannerTitle.style.color = wc.text;
      }
    } else if (ui.bannerTitle) {
      ui.bannerTitle.textContent = '同归于尽 · 平局！';
      ui.bannerTitle.style.color = '#facc15';
    }

    if (ui.bannerSub) ui.bannerSub.textContent = '正在生成下一张随机迷宫...';
    if (ui.roundBanner) ui.roundBanner.classList.remove('hidden');
    updateHUD();

    state.roundPhase = 'transition';
    state.transitionTimer = setTimeout(() => {
      state.transitionTimer = null;
      state.round++;
      startNewRound();
    }, 1250);
  }

  // ============================================================
  // 11. 渲染绘制
  // ============================================================
  function render() {
    ctx.clearRect(0, 0, W, H);
    const m = state.maze;
    if (!m) return;

    // 迷宫地板底色与网格
    ctx.fillStyle = '#e6e9e0';
    ctx.fillRect(m.offsetX, m.offsetY, m.mazeW, m.mazeH);

    ctx.strokeStyle = 'rgba(24, 32, 44, 0.06)';
    ctx.lineWidth = 1;
    for (let r = 1; r < m.rows; r++) {
      const y = m.offsetY + r * m.cellSize;
      ctx.beginPath();
      ctx.moveTo(m.offsetX, y);
      ctx.lineTo(m.offsetX + m.mazeW, y);
      ctx.stroke();
    }
    for (let c = 1; c < m.cols; c++) {
      const x = m.offsetX + c * m.cellSize;
      ctx.beginPath();
      ctx.moveTo(x, m.offsetY);
      ctx.lineTo(x, m.offsetY + m.mazeH);
      ctx.stroke();
    }

    // 焦黑弹坑痕迹
    for (const sc of state.scorchMarks) {
      const grad = ctx.createRadialGradient(sc.x, sc.y, 2, sc.x, sc.y, sc.r);
      grad.addColorStop(0, 'rgba(30, 41, 59, 0.55)');
      grad.addColorStop(1, 'rgba(30, 41, 59, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(sc.x, sc.y, sc.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // 特殊武器道具箱
    for (const p of state.pickups) {
      const wInfo = WEAPONS[p.type];
      const py = p.y + Math.sin(p.bob) * 2.5;
      ctx.save();
      ctx.translate(p.x, py);

      // 战术硬阴影与空投箱
      ctx.fillStyle = '#18202c';
      ctx.fillRect(-11, -11, 26, 26);

      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#18202c';
      ctx.lineWidth = 2;
      ctx.fillRect(-13, -13, 26, 26);
      ctx.strokeRect(-13, -13, 26, 26);

      ctx.fillStyle = wInfo.color;
      ctx.fillRect(-12, -12, 24, 4);

      ctx.fillStyle = '#18202c';
      ctx.font = 'bold 11px "Chakra Petch", "Microsoft YaHei", "SimHei", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(wInfo.short, 0, 2);
      ctx.restore();
    }

    // 激光瞄准预览线（当某辆坦克装备激光时）
    for (const t of state.tanks) {
      if (!t.alive || t.weapon !== 'laser') continue;
      const muzzle = getSafeMuzzle(t, 20);
      const pts = traceBounceRay(muzzle.x, muzzle.y, t.angle, 950, 3, m.walls);
      ctx.save();
      ctx.strokeStyle = 'rgba(14, 165, 233, 0.45)';
      ctx.lineWidth = 1.8;
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length; i++) {
        ctx.lineTo(pts[i].x, pts[i].y);
      }
      ctx.stroke();
      ctx.restore();
    }

    // 坦克绘制
    for (const t of state.tanks) {
      if (!t.alive) continue;
      drawTank(t);
    }

    // 激光射线效果
    for (const l of state.lasers) {
      const alpha = l.life / l.maxLife;
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.strokeStyle = `rgba(14, 165, 233, ${alpha * 0.45})`;
      ctx.lineWidth = 9 * alpha;
      ctx.beginPath();
      ctx.moveTo(l.points[0].x, l.points[0].y);
      for (let i = 1; i < l.points.length; i++) ctx.lineTo(l.points[i].x, l.points[i].y);
      ctx.stroke();

      ctx.strokeStyle = `rgba(255, 255, 255, ${alpha})`;
      ctx.lineWidth = 3 * alpha;
      ctx.stroke();
      ctx.restore();
    }

    // 子弹绘制
    for (const b of state.bullets) {
      const fade = b.life < 0.7 ? Math.max(0.2, b.life / 0.7) : 1;
      ctx.save();
      ctx.globalAlpha = fade;

      if (b.type === 'missile') {
        ctx.translate(b.x, b.y);
        ctx.rotate(b.angle);
        ctx.fillStyle = '#dc2626';
        ctx.beginPath();
        ctx.moveTo(8, 0);
        ctx.lineTo(-6, -4);
        ctx.lineTo(-4, 0);
        ctx.lineTo(-6, 4);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#facc15';
        ctx.beginPath();
        ctx.arc(-6, 0, 2.5, 0, Math.PI * 2);
        ctx.fill();
      } else if (b.type === 'frag') {
        ctx.fillStyle = '#f97316';
        ctx.strokeStyle = '#7c2d12';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else {
        ctx.fillStyle = b.type === 'shrapnel' ? '#ea580c' : (b.type === 'gatling' ? '#ca8a04' : '#1e293b');
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // 迷宫墙体
    ctx.fillStyle = '#18202c';
    for (const w of m.walls) {
      ctx.fillRect(w.x, w.y, w.w, w.h);
    }

    // 爆炸粒子
    for (const p of state.particles) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  function drawTank(t) {
    ctx.save();
    ctx.translate(t.x, t.y);

    // 能量护盾光圈
    if (t.shield) {
      ctx.strokeStyle = 'rgba(6, 182, 212, 0.85)';
      ctx.fillStyle = 'rgba(6, 182, 212, 0.14)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 0, t.radius + 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    ctx.rotate(t.angle);

    // 左右履带
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(-13, -12, 26, 4);
    ctx.fillRect(-13, 8, 26, 4);

    // 车体
    ctx.fillStyle = t.color;
    ctx.strokeStyle = t.darkColor;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(-11, -9, 22, 18, 3);
    ctx.fill();
    ctx.stroke();

    // 炮管
    ctx.fillStyle = t.darkColor;
    ctx.fillRect(2, -2.6, 18, 5.2);

    // 炮塔圆盖与编号印记（同色系时也能一眼区分）
    ctx.fillStyle = t.darkColor;
    ctx.beginPath();
    ctx.arc(0, 0, 6.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = t.color;
    ctx.beginPath();
    ctx.arc(0, 0, 4.4, 0, Math.PI * 2);
    ctx.fill();

    ctx.rotate(-t.angle);
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 7.5px "Chakra Petch", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(t.id === 0 ? '1' : (t.isAI ? 'AI' : '2'), 0, 0.5);

    ctx.restore();
  }

  // ============================================================
  // 12. HUD 同步与交互事件
  // ============================================================
  function updateHUD() {
    if (!hasDOM) return;
    ui.p1Score.textContent = String(state.scores[0]).padStart(2, '0');
    ui.p2Score.textContent = String(state.scores[1]).padStart(2, '0');
    ui.roundCounter.textContent = `ROUND ${String(state.round).padStart(2, '0')}`;

    if (state.paused) ui.roundStatus.textContent = '已暂停';
    else if (state.roundPhase === 'playing') ui.roundStatus.textContent = '战斗中';
    else if (state.roundPhase === 'postkill') ui.roundStatus.textContent = `结算倒计时 ${state.postKillTimer.toFixed(1)}s`;

    const p1 = state.tanks[0];
    const p2 = state.tanks[1];

    if (p1) {
      const w1 = WEAPONS[p1.weapon];
      ui.p1Weapon.innerHTML = p1.activeFragId ? `${ICON_FRAG_SVG} 再按引爆` : `${w1.icon} ${w1.name}`;
      ui.p1Weapon.classList.toggle('special', p1.weapon !== 'normal' || p1.activeFragId !== null);
      ui.p1Shield.classList.toggle('hidden', !p1.shield);
    }
    if (p2) {
      const w2 = WEAPONS[p2.weapon];
      ui.p2Weapon.innerHTML = p2.activeFragId ? `${ICON_FRAG_SVG} 待引爆` : `${w2.icon} ${w2.name}`;
      ui.p2Weapon.classList.toggle('special', p2.weapon !== 'normal' || p2.activeFragId !== null);
      ui.p2Shield.classList.toggle('hidden', !p2.shield);
    }

    const is1P = state.mode === '1p';
    const c1 = state.tankColors[0] || TANK_COLORS[0];
    const c2 = state.tankColors[1] || TANK_COLORS[1];

    ui.p1Card.style.background = c1.bg;
    ui.p1Card.style.borderLeftColor = c1.dark;
    ui.p1Score.style.color = c1.text;
    ui.p1Name.textContent = `P1 坦克 (${c1.name})`;

    ui.p2Card.style.background = c2.bg;
    ui.p2Card.style.borderRightColor = c2.dark;
    ui.p2Score.style.color = c2.text;
    ui.p2Name.textContent = is1P ? `电脑 AI (${c2.name})` : `P2 坦克 (${c2.name})`;

    ui.btnMode1P.classList.toggle('active', is1P);
    ui.btnMode2P.classList.toggle('active', !is1P);
    ui.btnAiDiff.style.display = is1P ? 'inline-block' : 'none';
    const diffLabels = { easy: 'AI: 简单', normal: 'AI: 普通', hard: 'AI: 困难' };
    ui.btnAiDiff.textContent = diffLabels[state.aiDiff] || 'AI: 普通';
    ui.modeBadge.textContent = is1P ? '1P VS AI' : '2P VERSUS';
    ui.p2Keys.innerHTML = is1P
      ? '战术 AI 自动巡逻 · 躲弹与抢空投'
      : '<span class="kbd">↑</span><span class="kbd">↓</span><span class="kbd">←</span><span class="kbd">→</span> 移动 <span class="kbd">M</span>/<span class="kbd">ENTER</span> 开火';
    ui.p1Keys.innerHTML = is1P
      ? '<span class="kbd">W</span><span class="kbd">A</span><span class="kbd">S</span><span class="kbd">D</span> 移动 <span class="kbd">SPACE</span>/<span class="kbd">Q</span> 开火'
      : '<span class="kbd">W</span><span class="kbd">A</span><span class="kbd">S</span><span class="kbd">D</span> 移动 <span class="kbd">SPACE</span>/<span class="kbd">Q</span> 开火';
  }

  function renderTankPreviewSVG(c, label = '') {
    return `
      <svg width="54" height="36" viewBox="0 0 54 36" aria-hidden="true">
        <rect x="6" y="3" width="32" height="5" rx="1" fill="#18202c"/>
        <rect x="6" y="28" width="32" height="5" rx="1" fill="#18202c"/>
        <rect x="8" y="6" width="28" height="24" rx="3" fill="${c.color}" stroke="${c.dark}" stroke-width="2"/>
        <rect x="24" y="14.5" width="24" height="7" rx="1" fill="${c.dark}" stroke="#18202c" stroke-width="1.2"/>
        <circle cx="22" cy="18" r="8" fill="${c.dark}"/>
        <circle cx="22" cy="18" r="5.5" fill="${c.color}"/>
        ${label ? `<text x="22" y="18.6" text-anchor="middle" dominant-baseline="middle" fill="#fff" font-size="8" font-weight="900" font-family="Chakra Petch, sans-serif">${label}</text>` : ''}
      </svg>
    `;
  }

  function openTankSelect(mode) {
    state.selectModePending = mode;
    state.selectStep = 1;
    state.pendingTankColors = [state.tankColors[0], state.tankColors[1]];
    ui.startScreen.classList.add('hidden');
    ui.gameShell.classList.add('hidden');
    ui.tankSelectScreen.classList.remove('hidden');
    renderTankSelectUI();
  }

  function renderTankSelectUI() {
    const is1P = state.selectModePending === '1p';
    const diffShort = { easy: '简单', normal: '普通', hard: '困难' }[state.aiDiff] || '普通';
    ui.selectModeTag.textContent = is1P ? `1P VS AI · ${diffShort}` : '2P VERSUS';

    const c1 = state.pendingTankColors[0];
    const c2 = state.pendingTankColors[1];

    ui.slotP1ColorName.textContent = c1.name;
    ui.slotP1Preview.innerHTML = renderTankPreviewSVG(c1, '1');
    ui.slotP2ColorName.textContent = c2.name;
    ui.slotP2Preview.innerHTML = renderTankPreviewSVG(c2, is1P ? 'AI' : '2');
    ui.slotP2Title.textContent = is1P ? '电脑 AI 坦克' : '2P 坦克';

    if (is1P) {
      ui.selectStepText.textContent = '请选择 1P 坦克颜色';
      ui.selectStepHint.textContent = '共 7 种涂装可选 · 允许与对手同色';
      ui.slotP1.classList.add('active-slot');
      ui.slotP1.classList.remove('dimmed');
      ui.slotP2.classList.remove('active-slot');
      ui.slotP2.classList.add('dimmed');
      ui.slotP1Badge.textContent = '正在选择';
      ui.slotP2Badge.textContent = '电脑默认';
      ui.btnRechooseP1.classList.add('hidden');
      ui.btnConfirmSelect.textContent = '确认涂装，进入战场 →';
      ui.btnConfirmSelect.className = 'start-cta p1';
    } else if (state.selectStep === 1) {
      ui.selectStepText.textContent = '第 1 步 / 共 2 步：请 1P 先选择坦克颜色';
      ui.selectStepHint.textContent = '选好后点击下方按钮，再由 2P 选色';
      ui.slotP1.classList.add('active-slot');
      ui.slotP1.classList.remove('dimmed');
      ui.slotP2.classList.remove('active-slot');
      ui.slotP2.classList.add('dimmed');
      ui.slotP1Badge.textContent = '正在选择';
      ui.slotP2Badge.textContent = '等待 1P';
      ui.btnRechooseP1.classList.add('hidden');
      ui.btnConfirmSelect.textContent = '确认 1P 颜色，轮到 2P →';
      ui.btnConfirmSelect.className = 'start-cta p1';
    } else {
      ui.selectStepText.textContent = '第 2 步 / 共 2 步：请 2P 选择坦克颜色';
      ui.selectStepHint.textContent = '2P 可自由选择 7 种颜色（可与 1P 重复）';
      ui.slotP1.classList.remove('active-slot');
      ui.slotP1.classList.add('dimmed');
      ui.slotP2.classList.add('active-slot');
      ui.slotP2.classList.remove('dimmed');
      ui.slotP1Badge.textContent = '已锁定';
      ui.slotP2Badge.textContent = '正在选择';
      ui.btnRechooseP1.classList.remove('hidden');
      ui.btnConfirmSelect.textContent = '双方就绪，进入战场 →';
      ui.btnConfirmSelect.className = 'start-cta p2';
    }

    const activeIndex = (!is1P && state.selectStep === 2) ? 1 : 0;
    const activeColorId = state.pendingTankColors[activeIndex].id;

    ui.colorGrid.innerHTML = TANK_COLORS.map(c => `
      <button type="button" class="color-option ${c.id === activeColorId ? 'selected' : ''}" data-color-id="${c.id}">
        ${renderTankPreviewSVG(c, activeIndex === 0 ? '1' : '2')}
        <div class="color-swatch-bar" style="background: ${c.color};"></div>
        <div class="color-name">${c.name}</div>
      </button>
    `).join('');

    ui.colorGrid.querySelectorAll('.color-option').forEach(btn => {
      btn.addEventListener('click', () => {
        const chosen = TANK_COLORS.find(c => c.id === btn.dataset.colorId);
        if (chosen) {
          state.pendingTankColors[activeIndex] = chosen;
          renderTankSelectUI();
        }
      });
    });
  }

  const AI_DIFF_DESCS = {
    easy: '简单：巡逻节奏较慢，只做基础直线瞄准，适合热身练手。',
    normal: '普通：会躲避来袭子弹，并尝试利用墙壁反弹瞄准。',
    hard: '困难：主动抢夺空投武器，支持多段墙壁折射狙击。',
  };

  function syncStartDiffUI() {
    ui.startDiffGroup.querySelectorAll('.diff-btn').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.diff === state.aiDiff);
    });
    ui.startDiffDesc.textContent = AI_DIFF_DESCS[state.aiDiff] || AI_DIFF_DESCS.normal;
  }

  function setPauseButtonUI() {
    if (!hasDOM) return;
    ui.btnPause.innerHTML = `${state.paused ? '继续' : '暂停'} <span class="kbd">⌫</span>`;
  }

  function switchMode(mode) {
    state.mode = mode;
    state.scores = [0, 0];
    state.round = 1;
    state.started = true;
    state.paused = false;
    state.keys.clear();
    state.justPressed.clear();
    setPauseButtonUI();
    if (hasDOM) {
      ui.startScreen.classList.add('hidden');
      ui.tankSelectScreen.classList.add('hidden');
      ui.gameShell.classList.remove('hidden');
    }
    startNewRound();
  }

  function togglePause() {
    state.paused = !state.paused;
    state.keys.clear();
    state.justPressed.clear();
    setPauseButtonUI();

    if (state.paused) {
      if (state.roundPhase === 'transition' && state.transitionTimer) {
        clearTimeout(state.transitionTimer);
        state.transitionTimer = null;
        state.pendingNextRound = true;
      }
      if (hasDOM) {
        ui.bannerTitle.textContent = '游戏已暂停';
        ui.bannerTitle.style.color = '#facc15';
        ui.bannerSub.textContent = '按 Backspace 键或点击“继续”恢复战斗';
        ui.roundBanner.classList.remove('hidden');
      }
    } else {
      if (state.pendingNextRound) {
        state.pendingNextRound = false;
        state.round++;
        startNewRound();
        return;
      }
      if (hasDOM) {
        ui.roundBanner.classList.add('hidden');
      }
    }
    updateHUD();
  }

  function initBrowserRuntime() {
    window.addEventListener('keydown', (e) => {
      const inBattle = state.started &&
        ui.startScreen.classList.contains('hidden') &&
        ui.tankSelectScreen.classList.contains('hidden');

      if (inBattle && ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Backspace'].includes(e.code)) {
        e.preventDefault();
      }

      if (inBattle && !state.paused) {
        if (!state.keys.has(e.code)) {
          state.justPressed.add(e.code);
        }
        state.keys.add(e.code);
      }

      if (e.code === 'Backspace' && inBattle) {
        togglePause();
      }
    });

    window.addEventListener('keyup', (e) => {
      state.keys.delete(e.code);
    });

    window.addEventListener('blur', () => {
      state.keys.clear();
    });

    ui.startDiffGroup.querySelectorAll('.diff-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        state.aiDiff = btn.dataset.diff;
        syncStartDiffUI();
        updateHUD();
      });
    });

    ui.btnMode1P.addEventListener('click', () => switchMode('1p'));
    ui.btnMode2P.addEventListener('click', () => switchMode('2p'));
    ui.start1P.addEventListener('click', () => openTankSelect('1p'));
    ui.start2P.addEventListener('click', () => openTankSelect('2p'));

    ui.btnBackToStart.addEventListener('click', () => {
      ui.tankSelectScreen.classList.add('hidden');
      ui.startScreen.classList.remove('hidden');
    });

    ui.btnRechooseP1.addEventListener('click', () => {
      state.selectStep = 1;
      renderTankSelectUI();
    });

    ui.btnConfirmSelect.addEventListener('click', () => {
      if (state.selectModePending === '2p' && state.selectStep === 1) {
        state.selectStep = 2;
        renderTankSelectUI();
        return;
      }
      state.tankColors = [state.pendingTankColors[0], state.pendingTankColors[1]];
      switchMode(state.selectModePending);
    });

    const AI_DIFF_ORDER = ['easy', 'normal', 'hard'];
    ui.btnAiDiff.addEventListener('click', () => {
      const idx = AI_DIFF_ORDER.indexOf(state.aiDiff);
      state.aiDiff = AI_DIFF_ORDER[(idx + 1) % AI_DIFF_ORDER.length];
      syncStartDiffUI();
      updateHUD();
    });

    document.querySelectorAll('.topbar button').forEach(btn => {
      btn.addEventListener('click', () => btn.blur());
    });

    ui.btnNewMap.addEventListener('click', () => {
      state.started = true;
      state.paused = false;
      setPauseButtonUI();
      startNewRound();
    });

    ui.btnPause.addEventListener('click', togglePause);

    ui.btnSound.addEventListener('click', () => {
      sfx.enabled = !sfx.enabled;
      ui.btnSound.textContent = sfx.enabled ? '音效: 开' : '音效: 关';
    });

    ui.btnResetScore.addEventListener('click', () => {
      state.scores = [0, 0];
      state.round = 1;
      state.paused = false;
      setPauseButtonUI();
      startNewRound();
    });

    ui.btnMainMenu.addEventListener('click', () => {
      if (state.roundPhase === 'transition' && state.transitionTimer) {
        clearTimeout(state.transitionTimer);
        state.transitionTimer = null;
        state.pendingNextRound = true;
      }
      state.paused = true;
      state.keys.clear();
      state.justPressed.clear();
      setPauseButtonUI();
      ui.roundBanner.classList.add('hidden');
      ui.gameShell.classList.add('hidden');
      ui.startScreen.classList.remove('hidden');
      ui.btnResumeMatch.classList.toggle('hidden', !state.started);
      syncStartDiffUI();
      updateHUD();
    });

    ui.btnResumeMatch.addEventListener('click', () => {
      state.paused = false;
      state.keys.clear();
      state.justPressed.clear();
      setPauseButtonUI();
      ui.startScreen.classList.add('hidden');
      ui.gameShell.classList.remove('hidden');
      if (state.pendingNextRound) {
        state.pendingNextRound = false;
        state.round++;
        startNewRound();
      } else {
        ui.roundBanner.classList.add('hidden');
        updateHUD();
      }
    });

    syncStartDiffUI();

    let lastTime = performance.now();
    function loop(now) {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      update(dt);
      render();
      requestAnimationFrame(loop);
    }

    startNewRound();
    requestAnimationFrame(loop);
  }

  if (hasDOM) {
    initBrowserRuntime();
  }

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
      W, H, TANK_COLORS, WEAPONS, PICKUP_POOL, state,
      generateMaze, cellCenter, posToCell, canPass, bfsNextStep,
      pointInWall, resolveCircleWalls, raycastAABB, segCircleHit, traceBounceRay, normalizeAngle,
      createTank, getSafeMuzzle, stepBullet, killTank, detonateFrag, resolveRoundOutcome,
      startNewRound, update, finishRound, togglePause,
    };
  }
})();
