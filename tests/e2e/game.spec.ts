import { expect, test, type Page } from '@playwright/test';

// E2E: 実際のブラウザ (インストール済み Chrome, SwiftShader の WebGL) で Ver.0.1 の完成条件を確認する。
// 実行: ./cf.sh run build && ./cf.sh run e2e

test.use({ launchOptions: { args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] } });

/** 人間の手番で出ているモーダルを、どれでも1つ進める。何もなければ false */
async function resolveAnyModal(page: Page): Promise<boolean> {
  const tryClick = async (sel: string) => {
    const el = page.locator(sel).first();
    if (await el.isVisible().catch(() => false)) {
      await el.click();
      return true;
    }
    return false;
  };
  if (await tryClick('[data-testid=notice-ok]')) return true;
  if (await page.locator('[data-testid=quiz]').isVisible().catch(() => false)) {
    if (await tryClick('[data-testid=choice-0]')) return tryClick('[data-testid=quiz-next]');
    if (await tryClick('[data-testid=tf-true]')) return tryClick('[data-testid=quiz-next]');
    const num = page.locator('[data-testid=num-input]');
    if (await num.isVisible()) {
      await num.fill('1');
      await num.press('Enter');
      return tryClick('[data-testid=quiz-next]');
    }
    return tryClick('[data-testid=quiz-next]');
  }
  if (await tryClick('[data-testid=facility-buy]:not([disabled])')) return true;
  if (await tryClick('[data-testid=facility-skip]')) return true;
  if (await tryClick('[data-testid=event-ok]')) return true;
  if (await tryClick('[data-testid=scientist-ok]')) return true;
  if (await page.locator('[data-testid=synth]').isVisible().catch(() => false)) return tryClick('text=合成しない');
  if (await page.locator('[data-testid=shop]').isVisible().catch(() => false)) return tryClick('text=店を出る');
  if (await page.locator('[data-testid=discard]').isVisible().catch(() => false)) return tryClick('[data-testid=discard] .gcard');
  if (await tryClick('[data-testid=settlement-next]')) return true;
  return false;
}

async function startGame(page: Page) {
  await page.goto('/');
  await page.evaluate(() => {
    localStorage.clear();
    // 演出を短くしてテストを速くする
    localStorage.setItem('cf-settings', JSON.stringify({ animSpeed: 4, cpuSpeed: 4, tutorialSeen: false }));
  });
  await page.reload();
  await page.getByTestId('new-game').click();
  await page.getByTestId('start-game').click();
  await expect(page.getByTestId('tutorial')).toBeVisible();
  await page.getByTestId('tutorial-skip').click();
  await expect(page.getByTestId('roll')).toBeEnabled();
}

test('タイトル → ゲーム開始 → サイコロ → 移動 → マスイベント → CPU の手番 → 自分の手番に戻る', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await startGame(page);
  await expect(page.locator('canvas')).toBeVisible();
  await expect(page.getByTestId('turn')).toHaveText('1');

  await page.getByTestId('roll').click();
  await expect(page.getByTestId('options')).toBeVisible({ timeout: 10_000 });
  const count = await page.locator('[data-testid^=option-]').count();
  expect(count).toBeGreaterThan(0);
  await page.getByTestId('option-0').click();

  // 自分のマスイベントを解決し、CPU が動き、ターン2で自分の番に戻るまで
  await expect(async () => {
    await resolveAnyModal(page);
    await expect(page.getByTestId('turn')).toHaveText('2', { timeout: 500 });
    await expect(page.getByTestId('roll')).toBeEnabled({ timeout: 500 });
  }).toPass({ timeout: 60_000 });
  expect(errors).toEqual([]);
});

test('カードを使える', async ({ page }) => {
  await startGame(page);
  await page.getByTestId('toggle-cards').click();
  const before = await page.locator('[data-testid=hand] .gcard').count();
  expect(before).toBe(3);
  // 移動カード以外 (または精密ナビ以外) を1枚使う
  const useBtn = page.locator('[data-testid^=use-card-]').first();
  await useBtn.click();
  const pick = page.locator('.gcard__pick button').first();
  if (await pick.isVisible().catch(() => false)) await pick.click();
  await expect(async () => {
    await resolveAnyModal(page);
    const state = await page.evaluate(() => {
      const g = (window as unknown as { __cf: { game: { getState: () => { game: { players: { hand: string[] }[]; phase: string } } } } }).__cf.game.getState().game;
      return { hand: g.players[0].hand.length, phase: g.phase };
    });
    expect(state.hand).toBe(before - 1);
  }).toPass({ timeout: 20_000 });
});

test('保存したデータを復元できる', async ({ page }) => {
  await startGame(page);
  await page.getByTestId('roll').click();
  await expect(page.getByTestId('options')).toBeVisible({ timeout: 10_000 });
  await page.getByTestId('option-0').click();
  await expect(async () => {
    await resolveAnyModal(page);
    await expect(page.getByTestId('roll')).toBeEnabled({ timeout: 500 });
  }).toPass({ timeout: 60_000 });
  const saved = await page.evaluate(() => (window as unknown as { __cf: { game: { getState: () => { game: { seed: number; turn: number; players: { position: string }[] } } } } }).__cf.game.getState().game);
  await page.getByTestId('menu').click();
  await page.getByTestId('save-slot1').click();
  await expect(page.locator('.toast')).toHaveText('保存しました');

  await page.reload();
  await page.getByRole('button', { name: 'セーブデータ' }).click();
  await page.locator('.save-row').filter({ hasText: 'スロット 1' }).getByRole('button', { name: 'ロード' }).click();
  await expect(page.getByTestId('turn')).toHaveText(String(saved.turn));
  const loaded = await page.evaluate(() => (window as unknown as { __cf: { game: { getState: () => { game: { seed: number; players: { position: string }[] } } } } }).__cf.game.getState().game);
  expect(loaded.seed).toBe(saved.seed);
  expect(loaded.players[0].position).toBe(saved.players[0].position);
});

test('ゲームが最後まで進み、勝敗が表示され、再プレイできる', async ({ page }) => {
  test.setTimeout(240_000);
  await startGame(page);
  // 人間プレイヤーを CPU に切り替えて自動で進める (決算と結果画面は人間が操作)
  await page.evaluate(() => {
    const cf = (window as unknown as { __cf: { game: { getState: () => { game: { players: { isCpu: boolean; personality?: string }[] }; setGame: (g: unknown) => void } }; settings: { getState: () => { set: (p: object) => void } } } }).__cf;
    cf.settings.getState().set({ skipAnimations: true, cpuSpeed: 4 });
    const st = cf.game.getState();
    const g = structuredClone(st.game);
    g.players[0].isCpu = true;
    g.players[0].personality = 'balanced';
    st.setGame(g);
  });
  await expect(async () => {
    await page.locator('[data-testid=settlement-next]').click({ timeout: 300 }).catch(() => undefined);
    await expect(page.getByTestId('gameover')).toBeVisible({ timeout: 300 });
  }).toPass({ timeout: 200_000, intervals: [500] });
  await expect(page.getByTestId('winner')).not.toBeEmpty();
  await page.getByTestId('replay').click();
  await expect(page.getByTestId('turn')).toHaveText('1');
});
