// 開発用: 主要画面のスクリーンショットを docs/screenshots に保存する
// node tools/dev/screens.mjs http://127.0.0.1:5183
import { chromium } from '@playwright/test';
const url = process.argv[2] ?? 'http://127.0.0.1:5183';
const out = process.argv[3] ?? 'docs/screenshots';
const b = await chromium.launch({ channel: 'chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
async function page(w, h, mobile = false) {
  const p = await b.newPage({ viewport: { width: w, height: h }, isMobile: mobile, hasTouch: mobile });
  p.on('pageerror', (e) => console.log('PAGEERR', e.message));
  await p.goto(url);
  await p.evaluate(() => { localStorage.clear(); localStorage.setItem('cf-settings', JSON.stringify({ tutorialSeen: true, quality: 'high' })); });
  await p.reload();
  await p.waitForTimeout(800);
  return p;
}
const inject = (p, fn) => p.evaluate(fn);
const p = await page(1280, 800);
await p.click('[data-testid=new-game]');
await p.click('[data-testid=start-game]');
await p.waitForTimeout(2500);
// 施設を建ててレベル違いを並べる + 元素を持たせる
await inject(p, () => {
  const st = window.__cf.game.getState();
  const g = structuredClone(st.game);
  g.facilities = { 'K-N': { owner: 0, level: 5 }, 'L2': { owner: 1, level: 3 }, 'L14': { owner: 0, level: 2 }, 'L7': { owner: 1, level: 4 } };
  g.players[0].elements = { H: 3, O: 2, Na: 1, Cl: 1, Mg: 1, Al: 2, Fe: 1 };
  g.players[0].discovered = ['H', 'O', 'Na', 'Cl', 'Mg', 'Al', 'Fe'];
  st.setGame(g);
});
await p.waitForTimeout(1500);
await p.screenshot({ path: `${out}/game-main.png` });
// 近景: 原子核シティ
await inject(p, () => window.__cf.game.getState().resetCamera());
await p.waitForTimeout(2000);
await p.mouse.move(640, 400);
await p.mouse.wheel(0, -900);
await p.waitForTimeout(1500);
await p.screenshot({ path: `${out}/closeup.png` });
// 元素トレイ
await p.click('[data-testid=toggle-elements]');
await p.waitForTimeout(300);
await p.screenshot({ path: `${out}/elements.png` });
await p.click('[data-testid=toggle-elements]');
// クイズ
await inject(p, () => {
  const st = window.__cf.game.getState();
  const g = structuredClone(st.game);
  g.phase = 'resolve';
  g.pending = [{ kind: 'quiz', questionId: 'CB-ION-001', reward: { funds: 1200, rp: 40 }, penalty: { rp: 5 }, source: 'tile', title: 'イオンの関所' }];
  st.setGame(g);
});
await p.waitForTimeout(500);
await p.screenshot({ path: `${out}/quiz.png` });
await p.click('[data-testid=choice-1]');
await p.waitForTimeout(400);
await p.screenshot({ path: `${out}/quiz-result.png` });
await p.click('[data-testid=quiz-next]');
// 合成
await inject(p, () => {
  const st = window.__cf.game.getState();
  const g = structuredClone(st.game);
  g.phase = 'resolve';
  g.pending = [{ kind: 'synth' }];
  st.setGame(g);
});
await p.waitForTimeout(400);
await p.screenshot({ path: `${out}/synth-pick.png` });
await p.click('text=酸化アルミニウム');
await p.click('[aria-label="Al を増やす"]');
await p.click('[aria-label="Al を増やす"]');
await p.click('[aria-label="O を増やす"]');
await p.click('[aria-label="O を増やす"]');
await p.click('[aria-label="O を増やす"]');
await p.screenshot({ path: `${out}/synth-build.png` });
await inject(p, () => {
  const st = window.__cf.game.getState();
  const g = structuredClone(st.game);
  g.players[0].elements.O = 3;
  st.setGame(g);
});
await p.click('text=合成する');
await p.waitForTimeout(400);
await p.screenshot({ path: `${out}/synth-done.png` });
await p.click('[data-testid=synth-done]');
await p.waitForTimeout(300);
// 科学者
await inject(p, () => {
  const st = window.__cf.game.getState();
  const g = structuredClone(st.game);
  g.phase = 'resolve';
  g.pending = [{ kind: 'scientist', scientistId: 'mendeleev' }];
  st.setGame(g);
});
await p.waitForTimeout(400);
await p.screenshot({ path: `${out}/scientist.png` });
// 決算
await inject(p, () => {
  const st = window.__cf.game.getState();
  const g = structuredClone(st.game);
  g.pending = [];
  g.players[0].history = [10000, 16500]; g.players[1].history = [10000, 14200];
  g.lastSettlement = { turn: 6, index: 1, rows: [
    { player: 0, facilityIncome: 2550, facilityRp: 90, produced: [], totalAssets: 16500, score: 31200, rank: 1, prevRank: 2 },
    { player: 1, facilityIncome: 2100, facilityRp: 155, produced: ['Li'], totalAssets: 14200, score: 29800, rank: 2, prevRank: 1 } ] };
  g.phase = 'settlement';
  st.setGame(g);
});
await p.waitForTimeout(800);
await p.screenshot({ path: `${out}/settlement.png` });
await inject(p, () => {
  const st = window.__cf.game.getState();
  const g = structuredClone(st.game);
  g.phase = 'gameOver'; g.winner = 0; g.players[0].compounds = { H2O: 1, Al2O3: 1 }; g.players[0].destinationsReached = 2; g.players[0].quizCorrect = 3; g.players[0].quizTotal = 4;
  st.setGame(g);
});
await p.waitForTimeout(800);
await p.screenshot({ path: `${out}/gameover.png` });
// 図鑑
await inject(p, () => window.__cf.game.getState().goto('encyclopedia'));
await p.waitForTimeout(600);
await p.click('.ptile >> text=Mg');
await p.screenshot({ path: `${out}/encyclopedia.png` });
// モバイル
const m = await page(390, 844, true);
await m.screenshot({ path: `${out}/mobile-title.png` });
await m.click('[data-testid=new-game]');
await m.click('[data-testid=start-game]');
await m.waitForTimeout(2500);
await m.click('[data-testid=roll]');
await m.waitForTimeout(2200);
await m.screenshot({ path: `${out}/mobile-game.png` });
await b.close();
console.log('done');
