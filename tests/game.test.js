import { describe, test, expect, beforeEach, afterEach } from 'bun:test';

const game = require('../game.js');

function resetStateForTest() {
  if (game.state.transitionTimer) {
    clearTimeout(game.state.transitionTimer);
    game.state.transitionTimer = null;
  }
  game.state.mode = '2p';
  game.state.scores = [0, 0];
  game.state.round = 1;
  game.state.paused = false;
  game.state.started = true;
  game.state.pendingNextRound = false;
  game.state.keys.clear();
  game.state.justPressed.clear();
  game.state.tankColors = [game.TANK_COLORS[0], game.TANK_COLORS[1]];
  game.state.pendingTankColors = [game.TANK_COLORS[0], game.TANK_COLORS[1]];
}

describe('迷宫生成与全图连通性', () => {
  test('连续生成 30 张随机迷宫，所有格子均可从 (0,0) 连通到达且外墙完整', () => {
    for (let run = 0; run < 30; run++) {
      const m = game.generateMaze();
      expect(m.rows).toBeGreaterThanOrEqual(6);
      expect(m.cols).toBeGreaterThanOrEqual(8);

      // 外围边界墙必须全部封死
      for (let c = 0; c < m.cols; c++) {
        expect(m.hWalls[0][c]).toBe(true);
        expect(m.hWalls[m.rows][c]).toBe(true);
      }
      for (let r = 0; r < m.rows; r++) {
        expect(m.vWalls[r][0]).toBe(true);
        expect(m.vWalls[r][m.cols]).toBe(true);
      }

      // BFS 验证全图连通
      const visited = Array.from({ length: m.rows }, () => Array(m.cols).fill(false));
      const queue = [[0, 0]];
      visited[0][0] = true;
      let count = 0;
      const dirs = [[-1, 0], [1, 0], [0, -1], [0, 1]];

      while (queue.length > 0) {
        const [r, c] = queue.shift();
        count++;
        for (const [dr, dc] of dirs) {
          const nr = r + dr;
          const nc = c + dc;
          if (nr >= 0 && nr < m.rows && nc >= 0 && nc < m.cols && !visited[nr][nc]) {
            if (game.canPass(m, r, c, nr, nc)) {
              visited[nr][nc] = true;
              queue.push([nr, nc]);
            }
          }
        }
      }

      expect(count).toBe(m.rows * m.cols);

      // 验证 bfsNextStep 能给出合法邻格
      const step = game.bfsNextStep(m, 0, 0, m.rows - 1, m.cols - 1);
      expect(step).not.toBeNull();
      expect(game.canPass(m, 0, 0, step.r, step.c)).toBe(true);
    }
  });
});

describe('子弹防穿透碰撞与炮口贴墙保护', () => {
  beforeEach(resetStateForTest);
  afterEach(resetStateForTest);

  test('高速子弹面对 6px 竖墙与横墙应精准反弹，不穿透墙体', () => {
    const walls = [
      { x: 200, y: 100, w: 6, h: 200, isBorder: false },
      { x: 100, y: 250, w: 200, h: 6, isBorder: false },
    ];

    // 高速水平子弹：单帧位移 45px >> 墙厚 6px
    const bHoriz = {
      id: 1, type: 'normal', ownerId: 0,
      x: 185, y: 160, vx: 900, vy: 0,
      radius: 3.8, age: 0.2, life: 5, bounced: false,
    };
    const hitH = game.stepBullet(bHoriz, 0.05, walls, []);
    expect(hitH).toBe(false);
    expect(bHoriz.bounced).toBe(true);
    expect(bHoriz.vx).toBeLessThan(0);
    expect(bHoriz.x).toBeLessThan(200);

    // 高速垂直子弹
    const bVert = {
      id: 2, type: 'normal', ownerId: 0,
      x: 150, y: 235, vx: 0, vy: 900,
      radius: 3.8, age: 0.2, life: 5, bounced: false,
    };
    const hitV = game.stepBullet(bVert, 0.05, walls, []);
    expect(hitV).toBe(false);
    expect(bVert.bounced).toBe(true);
    expect(bVert.vy).toBeLessThan(0);
    expect(bVert.y).toBeLessThan(250);
  });

  test('坦克贴墙开火时，安全炮口坐标不得越过墙体', () => {
    game.startNewRound();
    game.state.maze = {
      rows: 4, cols: 4, cellSize: 100, offsetX: 0, offsetY: 0, mazeW: 400, mazeH: 400,
      walls: [{ x: 120, y: 50, w: 6, h: 150, isBorder: false }],
    };
    const tank = game.createTank(0, false, 108, 100, 0, '#22c55e', '#15803d');
    const muzzle = game.getSafeMuzzle(tank, 20);
    expect(muzzle.blocked).toBe(true);
    expect(muzzle.x).toBeLessThan(120);
  });
});

describe('自伤规则、护盾与 2.4 秒余弹结算', () => {
  beforeEach(resetStateForTest);
  afterEach(resetStateForTest);

  test('刚发射瞬间不误伤自己，反弹后可以击杀发射者', () => {
    const shooter = game.createTank(0, false, 200, 200, 0, '#22c55e', '#15803d');
    const bullet = {
      id: 10, type: 'normal', ownerId: 0,
      x: 202, y: 200, vx: 10, vy: 0,
      radius: 3.8, age: 0.02, life: 5, bounced: false,
    };

    // 未反弹且 age < 0.12 -> 保护自己
    expect(game.stepBullet(bullet, 0.01, [], [shooter])).toBe(false);
    expect(shooter.alive).toBe(true);

    // 反弹后 -> 误伤自己
    bullet.bounced = true;
    expect(game.stepBullet(bullet, 0.01, [], [shooter])).toBe(true);
    expect(shooter.alive).toBe(false);
  });

  test('能量护盾应抵挡 1 次致命伤害且不结束回合', () => {
    game.startNewRound();
    const t0 = game.state.tanks[0];
    t0.shield = true;

    game.killTank(t0);
    expect(t0.alive).toBe(true);
    expect(t0.shield).toBe(false);
    expect(t0.invulnTimer).toBeGreaterThan(0);
    expect(game.state.roundPhase).toBe('playing');

    // 无敌时间结束后再次命中才被击毁
    t0.invulnTimer = 0;
    game.killTank(t0);
    expect(t0.alive).toBe(false);
    expect(game.state.roundPhase).toBe('postkill');
  });

  test('一方被击毁后 2.4 秒内另一方也阵亡应判平局，存活则加 1 分', () => {
    // 场景 A：同归于尽平局
    game.startNewRound();
    game.state.bullets = [];
    game.killTank(game.state.tanks[0]);
    expect(game.state.roundPhase).toBe('postkill');
    expect(game.state.postKillTimer).toBeCloseTo(2.4, 5);

    game.update(1.0);
    expect(game.state.roundPhase).toBe('postkill');

    game.killTank(game.state.tanks[1]);
    game.update(1.5);
    expect(game.state.roundPhase).toBe('transition');
    expect(game.state.scores).toEqual([0, 0]);
    expect(game.resolveRoundOutcome(game.state.tanks)).toEqual({ isDraw: true, winnerId: null });

    // 场景 B：仅一方存活过 2.4 秒，另一方加 1 分
    resetStateForTest();
    game.startNewRound();
    game.state.bullets = [];
    game.killTank(game.state.tanks[0]);
    game.update(2.5);
    expect(game.state.roundPhase).toBe('transition');
    expect(game.state.scores).toEqual([0, 1]);
  });
});

describe('7 种坦克颜色配置与重复选色', () => {
  beforeEach(resetStateForTest);
  afterEach(resetStateForTest);

  test('提供 7 种独立坦克涂装，且允许 1P 与 2P 选择相同颜色', () => {
    expect(game.TANK_COLORS.length).toBe(7);
    const ids = new Set(game.TANK_COLORS.map(c => c.id));
    const names = new Set(game.TANK_COLORS.map(c => c.name));
    expect(ids.size).toBe(7);
    expect(names.size).toBe(7);

    const purple = game.TANK_COLORS.find(c => c.id === 'purple');
    expect(purple).toBeDefined();
    game.state.tankColors = [purple, purple];
    game.startNewRound();

    expect(game.state.tanks[0].color).toBe(purple.color);
    expect(game.state.tanks[1].color).toBe(purple.color);
  });
});

describe('边界回归：墙角激光折射与暂停状态清理', () => {
  beforeEach(resetStateForTest);
  afterEach(resetStateForTest);

  test('traceBounceRay 在内凹直角墙角应连续反弹而非卡死零步长', () => {
    const walls = [
      { x: 100, y: 100, w: 200, h: 6, isBorder: false },
      { x: 100, y: 100, w: 6, h: 200, isBorder: false },
    ];
    // 向内角 (106, 106) 附近发射射线（先撞顶墙 y=106 再撞左墙 x=106）
    const pts = game.traceBounceRay(112, 111.5, -Math.PI * 0.75, 300, 4, walls);
    expect(pts.length).toBeGreaterThanOrEqual(4);
    for (let i = 1; i < pts.length; i++) {
      const segLen = Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
      expect(segLen).toBeGreaterThan(0.1);
    }
    const last = pts[pts.length - 1];
    expect(last.x).toBeGreaterThan(150);
    expect(last.y).toBeGreaterThan(150);
  });

  test('暂停应清空残留按键并在回合过渡期安全延迟推进下一局', () => {
    game.startNewRound();
    game.state.justPressed.add('Space');
    game.finishRound();
    expect(game.state.roundPhase).toBe('transition');
    expect(game.state.transitionTimer).not.toBeNull();

    // 在 transition 阶段暂停：取消定时器并清空按键残留
    game.togglePause();
    expect(game.state.paused).toBe(true);
    expect(game.state.transitionTimer).toBeNull();
    expect(game.state.pendingNextRound).toBe(true);
    expect(game.state.justPressed.size).toBe(0);

    // 恢复时应立即进入第 2 回合且不会开局卡死
    game.togglePause();
    expect(game.state.paused).toBe(false);
    expect(game.state.pendingNextRound).toBe(false);
    expect(game.state.round).toBe(2);
    expect(game.state.roundPhase).toBe('playing');
  });
});
