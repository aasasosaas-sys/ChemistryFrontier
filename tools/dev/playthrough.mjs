// 開発用: 人間プレイヤーとして「画面のボタンだけ」を押して1ゲーム通しで遊び、不具合を探す。
// 状態の読み取りにだけ window.__cf を使う (操作はすべてクリック)。
// 使い方 (開発サーバー起動中): node tools/dev/playthrough.mjs [url] [outdir] [seed]
import { chromium } from '@playwright/test';
import fs from 'node:fs';

const url = process.argv[2] ?? 'http://127.0.0.1:5183';
const out = process.argv[3] ?? 'test-results/playthrough';
let seed = Number(process.argv[4] ?? 1);
fs.mkdirSync(out, { recursive: true });
const rand = () => {
  seed = (seed * 1103515245 + 12345) % 2147483648;
  return seed / 2147483648;
};

const findings = [];
const note = (kind, msg) => {
  findings.push(`[${kind}] ${msg}`);
  console.log(`[${kind}] ${msg}`);
};

const b = await chromium.launch({ channel: 'chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await b.newPage({ viewport: { width: 1280, height: 800 } });
page.on('pageerror', (e) => note('PAGEERROR', e.message));
page.on('console', (m) => {
  if (m.type() === 'error') note('CONSOLE', m.text().slice(0, 200));
});

await page.goto(url);
await page.evaluate(() => {
  localStorage.clear();
  localStorage.setItem('cf-settings', JSON.stringify({ animSpeed: 2, cpuSpeed: 4 }));
});
await page.reload();
await page.getByTestId('new-game').click();
// 編成: 人間1 + CPU 3 (既定の編成を確認してから開始)
await page.screenshot({ path: `${out}/00-setup.png` });
await page.getByTestId('start-game').click();
await page.getByTestId('tutorial').waitFor();
// チュートリアルは最後までめくる
for (let i = 0; i < 10; i++) {
  const next = page.locator('[data-testid=tutorial] button', { hasText: /次へ|はじめる/ }).first();
  if (!(await next.isVisible().catch(() => false))) break;
  await next.click();
  await page.waitForTimeout(150);
}
if (await page.getByTestId('tutorial').isVisible().catch(() => false)) await page.getByTestId('tutorial-skip').click();

const state = () =>
  page.evaluate(() => {
    const g = window.__cf.game.getState().game;
    if (!g) return null;
    const p = g.players[g.current];
    return { turn: g.turn, max: g.config.maxTurns, cur: g.current, cpu: p.isCpu, phase: g.phase, pending: g.pending.map((x) => x.kind), funds: p.funds, hand: p.hand.length, els: Object.keys(p.elements).length, log: g.log.length, opts: g.moveOptions.length };
  });
const vis = async (sel) => page.locator(sel).first().isVisible().catch(() => false);
const click = async (sel) => {
  if (await vis(sel)) {
    await page.locator(sel).first().click({ timeout: 2000 });
    return true;
  }
  return false;
};

/** 表示中のモーダルを1つ処理する */
async function handleModal() {
  // 同時に2つ以上のモーダルが出ていたら異常
  const n = await page.locator('.modal:visible').count();
  if (n > 1) note('UI', `モーダルが ${n} 個同時に表示`);
  if (await click('[data-testid=notice-ok]')) return 'notice';
  if (await vis('[data-testid=quiz]')) {
    if (await vis('[data-testid=quiz-next]')) {
      // 誤答原因タグを時々押す
      if (rand() < 0.3) await click('.quiz-cause button, .chip-btn');
      await click('[data-testid=quiz-next]');
      return 'quiz-next';
    }
    const choices = page.locator('[data-testid^=choice-]');
    const c = await choices.count();
    if (c) {
      await choices.nth(Math.floor(rand() * c)).click();
      return 'quiz-choice';
    }
    if (await vis('[data-testid^=tf-]')) {
      await page.locator('[data-testid^=tf-]').nth(rand() < 0.5 ? 0 : 1).click();
      return 'quiz-tf';
    }
    if (await vis('[data-testid=num-input]')) {
      await page.getByTestId('num-input').fill(String(Math.round(rand() * 100) / 10));
      await page.getByTestId('num-input').press('Enter');
      return 'quiz-num';
    }
    note('UI', 'クイズに操作できる要素がない');
    return 'stuck';
  }
  if (await vis('[data-testid=facility-buy]')) {
    const enabled = await page.getByTestId('facility-buy').isEnabled();
    if (enabled && rand() < 0.7) await page.getByTestId('facility-buy').click();
    else await page.getByTestId('facility-skip').click();
    return 'facility';
  }
  if (await vis('[data-testid=synth-done]')) {
    await page.getByTestId('synth-done').click();
    return 'synth-done';
  }
  if (await vis('[data-testid=synth]')) {
    const ok = page.locator('.synth-target.is-ok');
    if ((await ok.count()) > 0 && rand() < 0.8) {
      // 材料のある物質を選び、正しい組成を図鑑の知識で組み立てる (= 状態の化合物データを読む)
      await ok.first().click();
      const name = await page.locator('[data-testid=synth] h3').first().innerText();
      const comp = await page.evaluate((nm) => window.__cfCompoundByName?.(nm) ?? null, name);
      if (comp) {
        for (const [el, k] of Object.entries(comp)) for (let i = 0; i < k; i++) await page.click(`[aria-label="${el} を増やす"]`);
      } else {
        // 分からなければ適当に (間違いの表示も確認)
        const plus = page.locator('[aria-label$="を増やす"]');
        if ((await plus.count()) > 0) await plus.first().click();
      }
      await page.locator('[data-testid=synth] button', { hasText: '合成する' }).click();
      await page.waitForTimeout(200);
      if (await vis('[data-testid=synth-done]')) return 'synth-ok';
      // 失敗表示が出ているか
      const fb = await page.locator('[data-testid=synth] .builder__msg').count();
      if (!comp && fb === 0) note('UI', '合成に失敗したのにフィードバックが見えない');
      await page.locator('[data-testid=synth] button', { hasText: '合成しない' }).click();
      return 'synth-fail';
    }
    await page.locator('[data-testid=synth] button', { hasText: '合成しない' }).click();
    return 'synth-skip';
  }
  if (await vis('[data-testid=shop]')) {
    const buy = page.locator('[data-testid=shop] button:not([disabled])', { hasText: 'で購入' });
    if ((await buy.count()) > 0 && rand() < 0.6) {
      await buy.first().click();
      return 'shop-buy';
    }
    await page.locator('[data-testid=shop] button', { hasText: '店を出る' }).click();
    return 'shop-leave';
  }
  if (await vis('[data-testid=discard]')) {
    await page.locator('[data-testid=discard] .gcard').first().click();
    return 'discard';
  }
  if (await click('[data-testid=event-ok]')) return 'event';
  if (await click('[data-testid=scientist-ok]')) return 'scientist';
  if (await vis('[data-testid=settlement]')) {
    await page.waitForTimeout(400);
    await page.screenshot({ path: `${out}/settlement-${Date.now()}.png` });
    await click('[data-testid=settlement-next]');
    return 'settlement';
  }
  return null;
}

/** 自分の手番の行動 (元素・カード・サイコロ) */
async function myAction() {
  const s = await state();
  // 元素の能力
  if (s.els > 0 && rand() < 0.35) {
    await page.getByTestId('toggle-elements').click();
    const chips = page.locator('.el-chip');
    const c = await chips.count();
    if (c) {
      await chips.nth(Math.floor(rand() * c)).click();
      const use = page.locator('.popover button', { hasText: '能力を使う' });
      if (await use.isEnabled().catch(() => false)) {
        await use.click();
        return 'element';
      }
    }
    await page.getByTestId('toggle-elements').click();
  }
  // カード
  if (s.hand > 0 && rand() < 0.3) {
    await page.getByTestId('toggle-cards').click();
    const uses = page.locator('[data-testid^=use-card-]:not([disabled])');
    const c = await uses.count();
    if (c) {
      await uses.nth(Math.floor(rand() * c)).click();
      const pick = page.locator('.gcard__pick button');
      if ((await pick.count()) > 0) await pick.nth(Math.floor(rand() * (await pick.count()))).click();
      return 'card';
    }
    await page.getByTestId('toggle-cards').click();
  }
  if (await page.getByTestId('roll').isEnabled()) {
    await page.getByTestId('roll').click();
    return 'roll';
  }
  return null;
}

// 合成の組成を物質名から引けるように (人間が図鑑で調べる操作の代わり)
await page.evaluate(() => {
  window.__cfCompoundByName = (title) => {
    const list = window.__cfCompounds;
    if (!list) return null;
    const c = list.find((x) => title.includes(x.nameJa));
    return c ? c.composition : null;
  };
});

let lastSig = '';
let lastChange = Date.now();
let lastTurnShot = 0;
let actions = 0;
const started = Date.now();
while (true) {
  const s = await state();
  if (!s) {
    note('BUG', 'ゲーム状態が消えた');
    break;
  }
  if (s.phase === 'gameOver') break;
  const sig = JSON.stringify(s);
  if (sig !== lastSig) {
    lastSig = sig;
    lastChange = Date.now();
  } else if (Date.now() - lastChange > 20000) {
    note('STUCK', `20秒間進行なし: ${sig}`);
    await page.screenshot({ path: `${out}/stuck-${s.turn}.png` });
    break;
  }
  if (s.turn !== lastTurnShot && !s.cpu && s.phase === 'action' && s.pending.length === 0) {
    lastTurnShot = s.turn;
    await page.screenshot({ path: `${out}/turn-${String(s.turn).padStart(2, '0')}.png` });
  }
  const m = await handleModal().catch((e) => {
    note('CLICK', `モーダル操作に失敗: ${e.message.split('\n')[0]}`);
    return 'error';
  });
  if (m) {
    actions++;
    await page.waitForTimeout(120);
    continue;
  }
  if (!s.cpu && s.phase === 'action' && s.pending.length === 0) {
    const a = await myAction().catch((e) => {
      note('CLICK', `行動に失敗: ${e.message.split('\n')[0]}`);
      return 'error';
    });
    if (a) actions++;
    await page.waitForTimeout(200);
    continue;
  }
  if (!s.cpu && s.phase === 'choosePath') {
    const opts = page.locator('[data-testid^=option-]');
    const c = await opts.count();
    if (c === 0) {
      await page.waitForTimeout(300);
      continue;
    }
    if (c !== s.opts) note('UI', `候補の数が違う: 画面 ${c} / 状態 ${s.opts}`);
    await opts.nth(Math.floor(rand() * c)).click();
    actions++;
    continue;
  }
  await page.waitForTimeout(250);
}

const end = await state();
if (end?.phase === 'gameOver') {
  await page.waitForTimeout(800);
  await page.screenshot({ path: `${out}/gameover.png` });
  const w = await page.getByTestId('winner').innerText().catch(() => '');
  console.log(`勝者: ${w}`);
  await page.getByTestId('replay').click();
  await page.waitForTimeout(800);
  const r = await state();
  if (r?.turn !== 1 || r.phase !== 'action') note('BUG', `再プレイ後の状態がおかしい ${JSON.stringify(r)}`);
}
console.log(`操作 ${actions} 回, ${Math.round((Date.now() - started) / 1000)} 秒, 終了フェーズ ${end?.phase}`);
fs.writeFileSync(`${out}/findings.txt`, findings.join('\n'));
await b.close();
