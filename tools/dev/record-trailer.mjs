// 予告編の素材を実際のゲーム画面から録画する (開発用)。
// 使い方: node tools/dev/record-trailer.mjs <url> <outdir>
// 各ショットを <outdir>/<shot>/f_00001.jpg ... (30fps に整えた連番) として保存し、<outdir>/shots.json に一覧を書く。
// GPU (ANGLE D3D11) で描画し、Chrome の screencast でフレームを取る。場面は DEV で公開しているエンジン (window.__cfEngine) で作る。
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';

const [url, out] = process.argv.slice(2);
const FPS = 30;
fs.mkdirSync(out, { recursive: true });

const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11', '--ignore-gpu-blocklist', '--enable-gpu'] });
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
const errors = [];
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
page.on('pageerror', (e) => errors.push(String(e)));
const cdp = await page.context().newCDPSession(page);
const shots = [];

async function shot(name, caption, fn) {
  const frames = [];
  const onFrame = async (f) => {
    frames.push({ t: f.metadata.timestamp, data: f.data });
    try { await cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }); } catch {}
  };
  cdp.on('Page.screencastFrame', onFrame);
  await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 92, maxWidth: 1920, maxHeight: 1080, everyNthFrame: 1 });
  const t0 = Date.now() / 1000;
  await fn();
  const t1 = Date.now() / 1000;
  await cdp.send('Page.stopScreencast');
  cdp.off('Page.screencastFrame', onFrame);
  // 30fps に整える: 各時刻で直前のフレームを使う (変化がない間は screencast が送ってこないため)
  const dir = path.join(out, name);
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(dir, { recursive: true });
  frames.sort((a, b) => a.t - b.t);
  const n = Math.max(1, Math.round((t1 - t0) * FPS));
  let j = 0;
  for (let i = 0; i < n; i++) {
    const t = t0 + i / FPS;
    while (j + 1 < frames.length && frames[j + 1].t <= t) j++;
    if (!frames.length) break;
    fs.writeFileSync(path.join(dir, `f_${String(i + 1).padStart(5, '0')}.jpg`), Buffer.from(frames[j].data, 'base64'));
  }
  shots.push({ name, caption, frames: n, seconds: +(n / FPS).toFixed(2), sourceFrames: frames.length });
  console.log(`${name}: ${(n / FPS).toFixed(1)}s (${frames.length} 元フレーム)`);
}

const wait = (ms) => page.waitForTimeout(ms);
const engine = (fnSrc) => page.evaluate(fnSrc);
const tid = (id) => page.getByTestId(id);
async function dismissAll(max = 8) {
  for (let i = 0; i < max; i++) {
    for (const id of ['synth-done', 'notice-ok', 'event-ok', 'scientist-ok', 'quiz-next', 'facility-skip', 'settlement-next']) {
      const el = tid(id);
      if (await el.isVisible().catch(() => false)) { await el.click(); await wait(500); break; }
    }
    if (await tid('quiz').isVisible().catch(() => false)) {
      await page.locator('[data-testid="quiz"] button').first().click(); await wait(900);
    }
  }
}

// ---- 準備: 2人対戦 (あなた=赤, CPU=青) のショートゲーム ----
await page.goto(url);
await page.waitForFunction(() => window.__cfEngine && window.__cf);
await page.evaluate(() => window.__cf.settings.getState().set?.({ tutorialSeen: true }));
await page.evaluate(() =>
  window.__cf.game.getState().newGame(
    [{ name: 'あなた', isCpu: false, color: '#e2523a' }, { name: 'CPU ベータ', isCpu: true, personality: 'balanced', color: '#3a7be2' }],
    'short',
  ),
);
await wait(1500);
if (await tid('tutorial-skip').isVisible().catch(() => false)) await tid('tutorial-skip').click();
await wait(2500);

// 02 序盤の盤面
await shot('02_start', '少し前のこと。', async () => { await wait(5500); });

// 03 サイコロ → 分岐 → 移動
await shot('03_route', 'どっちの道で合成を狙う？', async () => {
  await tid('roll').click();
  await tid('options').waitFor({ timeout: 15000 });
  await wait(1600);
  await tid('option-0').click();
  await wait(4000);
});
await dismissAll();
// CPU の手番を待つ
await page.waitForFunction(() => { const g = window.__cf.game.getState().game; return g && g.current === 0 && g.phase === 'action' && g.pending.length === 0; }, null, { timeout: 60000 });
await wait(800);

// 04-05 元素と白金触媒
await page.evaluate(() => {
  const st = window.__cf.game.getState();
  const g = structuredClone(st.game);
  const p = g.players[0];
  p.elements = { ...p.elements, H: 2, O: 1, Pt: 1 };
  for (const s of ['H', 'O', 'Pt']) if (!p.discovered.includes(s)) p.discovered.push(s);
  window.__cf.game.setState({ game: g });
});
await wait(600);
await shot('04_05_pt', '水を作れる。先に、白金触媒！', async () => {
  await tid('toggle-elements').click();
  await wait(1500);
  await page.getByRole('button', { name: /白金/ }).first().click();
  await wait(2200);
  await page.getByRole('button', { name: '能力を使う' }).click();
  await wait(2200);
  await dismissAll(2);
  await wait(600);
});

// 06-08 合成ラボで水を組み立てる (実際のエンジンの合成マスの処理と同じ pending を積む)
await page.evaluate(() => {
  const st = window.__cf.game.getState();
  const g = structuredClone(st.game);
  g.phase = 'resolve';
  g.pending = [{ kind: 'synth' }];
  window.__cf.game.setState({ game: g });
});
await wait(800);
await shot('06_08_synth', '水素と酸素、いくつずつ？ → 合成報酬は2倍！', async () => {
  await tid('synth').waitFor();
  await wait(1200);
  await page.locator('.synth-target', { hasText: '水' }).first().click();
  await wait(1500);
  await page.getByRole('button', { name: 'H を増やす' }).click(); await wait(700);
  await page.getByRole('button', { name: 'H を増やす' }).click(); await wait(1000);
  await page.getByRole('button', { name: 'O を増やす' }).click(); await wait(1400);
  await page.getByRole('button', { name: '合成する' }).click();
  await wait(3500);
});
await dismissAll();
await page.waitForFunction(() => { const g = window.__cf.game.getState().game; return g && g.current === 0 && g.phase === 'action' && g.pending.length === 0; }, null, { timeout: 60000 });

// 奇跡: 出目ぴったりで目的地へ (実際の移動アニメーションと到着処理)
await shot('09_miracle', '出目ぴったり！ 偶然をゲームが祝う', async () => {
  // 経路を求めて移動中にする
  await page.evaluate(async () => {
    const st = window.__cf.game.getState();
    const g = structuredClone(st.game);
    const mv = await import('/src/game/movement.ts');
    const maps = await import('/src/game/maps.ts');
    const map = maps.getMap(g.mapId);
    // 3〜6マス先の目的地候補を選び直す (録画のため。到着処理そのものは実際のエンジン)
    let path = mv.shortestPath(map, g, g.players[0], g.players[0].position, g.destination);
    if (!path || path.length < 3 || path.length > 6) {
      for (const t of map.tiles) {
        if (!t.landmark) continue;
        const pp = mv.shortestPath(map, g, g.players[0], g.players[0].position, t.id);
        if (pp && pp.length >= 3 && pp.length <= 6) { g.destination = t.id; path = pp; break; }
      }
    }
    // サイコロは1〜6。経路の長さを6以下の目に分ける (例: 8 → 6+2)
    const dice = [];
    for (let r = path.length; r > 0; r -= 6) dice.push(Math.min(6, r));
    g.dice = dice;
    g.bonusSteps = 0;
    g.movingPath = path;
    g.moveOptions = [];
    g.phase = 'moving';
    window.__cf.game.setState({ game: g });
  });
  await wait(6000);
  await dismissAll(3);
  await wait(800);
});
await page.waitForFunction(() => { const g = window.__cf.game.getState().game; return g && g.current === 0 && g.phase === 'action' && g.pending.length === 0; }, null, { timeout: 60000 });

// 決算 (ターン6 の終わり)
await shot('10_settlement', '青も追いついてきた。', async () => {
  await page.evaluate(() => {
    const E = window.__cfEngine;
    const st = window.__cf.game.getState();
    const g = structuredClone(st.game);
    g.turn = 6; g.current = 1; g.phase = 'resolve';
    g.pending = [{ kind: 'notice', title: '_', lines: [], tone: 'info' }];
    window.__cf.game.setState({ game: E.dismissNotice(g) });
  });
  await wait(5500);
  await tid('settlement-next').click();
  await wait(800);
});
await dismissAll();

// 最終決戦の告知
await shot('11_finale', '残り3ターン。最終決戦！', async () => {
  await page.evaluate(() => {
    const E = window.__cfEngine;
    const g = structuredClone(window.__cf.game.getState().game);
    g.turn = g.config.maxTurns - 3; g.current = 1; g.phase = 'resolve';
    g.pending = [{ kind: 'notice', title: '_', lines: [], tone: 'info' }];
    window.__cf.game.setState({ game: E.dismissNotice(g) });
  });
  await wait(4200);
  await dismissAll(2);
  await wait(800);
});

// 最後の一投 (実際のサイコロ)
await page.waitForFunction(() => { const g = window.__cf.game.getState().game; return g && g.current === 0 && g.phase === 'action' && g.pending.length === 0; }, null, { timeout: 60000 });
await shot('12_roll', '必要な目は…', async () => {
  await tid('roll').click();
  await tid('options').waitFor({ timeout: 15000 });
  await wait(1200);
  await tid('option-0').click();
  await wait(4000);
});
await dismissAll();

// 最終結果
await shot('13_result', '勝負は総合評価！', async () => {
  await page.evaluate(() => {
    const E = window.__cfEngine;
    const g = structuredClone(window.__cf.game.getState().game);
    window.__cf.game.setState({ game: E.endGame(g) });
  });
  await wait(6500);
});

// タイトル
await shot('14_title', 'CHEMISTRY FRONTIER', async () => {
  await page.evaluate(() => window.__cf.game.getState().goto('title'));
  await wait(6500);
});

fs.writeFileSync(path.join(out, 'shots.json'), JSON.stringify({ fps: FPS, width: 1920, height: 1080, shots, errors }, null, 2));
console.log('errors:', errors.slice(0, 5));
await browser.close();
