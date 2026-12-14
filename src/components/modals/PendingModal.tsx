import type { GameState, Pending } from '@/types/game';
import * as E from '@/game/engine';
import { getMap } from '@/game/maps';
import { getTile } from '@/game/movement';
import { FACILITY_MAP } from '@/data/facilities';
import { CARD_MAP, CATEGORY_LABEL } from '@/data/cards';
import { EVENT_MAP } from '@/data/events';
import { SCIENTIST_MAP } from '@/data/scientists';
import { BALANCE } from '@/data/balance';
import { useGame } from '@/stores/gameStore';
import { QuizModal } from './QuizModal';
import { SynthModal } from './SynthModal';

// 解決待ちの処理 (pending) を人間プレイヤー向けに表示する。CPU の手番では表示しない (CPU が自動解決)。

function Shell({ kicker, title, tone, children, testid }: { kicker?: string; title: string; tone?: 'good' | 'bad' | 'info'; children: React.ReactNode; testid?: string }) {
  return (
    <div className={`modal${tone ? ` tone-${tone}` : ''}`} role="dialog" aria-label={title} data-testid={testid}>
      <header className="modal__head">
        <div>
          {kicker && <div className="modal__kicker">{kicker}</div>}
          <h3>{title}</h3>
        </div>
      </header>
      {children}
    </div>
  );
}

function NoticeModal({ p }: { p: Extract<Pending, { kind: 'notice' }> }) {
  const apply = useGame((s) => s.apply);
  return (
    <Shell title={p.title} tone={p.tone} testid="notice">
      <ul className="notice-lines">
        {p.lines.map((l, i) => (
          <li key={i}>{l}</li>
        ))}
      </ul>
      <div className="modal__foot">
        <button className="btn btn--primary" onClick={() => apply(E.dismissNotice)} autoFocus data-testid="notice-ok">
          OK
        </button>
      </div>
    </Shell>
  );
}

function FacilityModal({ game, p }: { game: GameState; p: Extract<Pending, { kind: 'facility' }> }) {
  const apply = useGame((s) => s.apply);
  const map = getMap(game.mapId);
  const tile = getTile(map, p.tileId);
  const fac = FACILITY_MAP[tile.facility!];
  const own = game.facilities[p.tileId];
  const info = E.facilityCost(game, p.tileId);
  const me = game.players[game.current];
  const level = own?.level ?? 0;
  const nextLv = level + 1;
  const hasFe = (me.elements.Fe ?? 0) > 0 && !me.buffs.some((b) => b.kind === 'facilityDiscount');
  const useFe = () =>
    apply((g) => {
      // 施設マス上で鉄の割引を使う (行動フェーズ外の特例)
      const tmp = { ...g, phase: 'action' as const, pending: [] };
      const used = E.useElement(tmp, 'Fe');
      return used === tmp ? g : { ...used, phase: g.phase, pending: g.pending };
    });
  return (
    <Shell kicker={tile.name} title={own ? `${fac.name} を強化 (Lv.${level} → ${nextLv})` : `${fac.name} を建設`} testid="facility">
      <p>{fac.description}</p>
      <table className="kv">
        <tbody>
          <tr>
            <th>{own ? '強化費用' : '購入価格'}</th>
            <td>
              <b>{info ? info.cost.toLocaleString() : '—'}</b>
              {info && info.discount > 0 && <span className="good"> ({Math.round(info.discount * 100)}%引き)</span>}
              <span className="muted"> / 所持 {me.funds.toLocaleString()}</span>
            </td>
          </tr>
          <tr>
            <th>決算ごとの収益</th>
            <td>
              {Math.round(fac.price * fac.incomeRate * Math.max(1, level)).toLocaleString()}
              {own && <> → <b>{Math.round(fac.price * fac.incomeRate * nextLv).toLocaleString()}</b></>}
            </td>
          </tr>
          <tr>
            <th>決算ごとの研究ポイント</th>
            <td>
              {fac.rp * Math.max(1, level)}
              {own && <> → <b>{fac.rp * nextLv}</b></>}
            </td>
          </tr>
          <tr>
            <th>特殊能力</th>
            <td>{fac.specialText}</td>
          </tr>
          <tr>
            <th>他の人が止まると</th>
            <td>利用料 {Math.round(fac.price * BALANCE.facility.usageFeeRate * nextLv).toLocaleString()} を受け取る</td>
          </tr>
        </tbody>
      </table>
      <p className="muted small">同じエリアに2つ以上の施設を持つと、収益が{Math.round(BALANCE.facility.synergyBonus * 100)}%アップ (連携効果)。</p>
      <div className="modal__foot">
        {hasFe && (
          <button className="btn" onClick={useFe}>
            鉄 (Fe) で30%割引
          </button>
        )}
        <button className="btn btn--ghost" onClick={() => apply(E.skipPending)} data-testid="facility-skip">
          見送る
        </button>
        <button className="btn btn--primary" disabled={!info || me.funds < info.cost} onClick={() => apply(E.buyOrUpgradeFacility)} data-testid="facility-buy">
          {own ? '強化する' : '建設する'}
        </button>
      </div>
    </Shell>
  );
}

function ShopModal({ game, p }: { game: GameState; p: Extract<Pending, { kind: 'shop' }> }) {
  const apply = useGame((s) => s.apply);
  const me = game.players[game.current];
  return (
    <Shell kicker="中性子マーケット" title="カードを買う" testid="shop">
      <div className="shop-row">
        {p.offers.map((id) => {
          const c = CARD_MAP[id];
          return (
            <div key={id} className={`gcard gcard--shop card-cat-${c.category}`}>
              <div className="gcard__cat">{CATEGORY_LABEL[c.category]}</div>
              <div className="gcard__name">{c.name}</div>
              <div className="gcard__text">{c.text}</div>
              <button className="btn btn--sm btn--primary" disabled={me.funds < c.price} onClick={() => apply((g) => E.buyCard(g, id))}>
                {c.price.toLocaleString()} で購入
              </button>
            </div>
          );
        })}
        {p.offers.length === 0 && <p className="muted">売り切れ</p>}
      </div>
      <p className="muted small">
        所持金 {me.funds.toLocaleString()} ・ 手札 {me.hand.length}/{BALANCE.handLimit}
      </p>
      <div className="modal__foot">
        <button className="btn btn--primary" onClick={() => apply(E.skipPending)}>
          店を出る
        </button>
      </div>
    </Shell>
  );
}

function EventModal({ game, p }: { game: GameState; p: Extract<Pending, { kind: 'event' }> }) {
  const apply = useGame((s) => s.apply);
  const ev = EVENT_MAP[p.eventId];
  const me = game.players[game.current];
  const r = ev.resolution;
  let prep: string | null = null;
  if (r.kind === 'hazard') {
    const ok = r.preventedBy === 'shield' ? me.buffs.some((b) => b.kind === 'shield') : (me.elements[r.preventedBy] ?? 0) > 0 || me.buffs.some((b) => b.kind === 'shield');
    prep = ok ? '備えあり: 被害を防げる' : `備えなし: 研究資金 -${r.loseFunds.toLocaleString()}`;
  }
  if (r.kind === 'quiz') prep = '問題に正解すると結果が良くなる';
  return (
    <Shell kicker="ランダムイベント" title={ev.name} tone={ev.tone} testid="event">
      <p>{ev.text}</p>
      {prep && <p className="prep">{prep}</p>}
      <div className="modal__foot">
        <button className="btn btn--primary" onClick={() => apply(E.resolveEvent)} autoFocus data-testid="event-ok">
          {r.kind === 'quiz' ? '挑戦する' : '対処する'}
        </button>
      </div>
    </Shell>
  );
}

function ScientistModal({ p }: { p: Extract<Pending, { kind: 'scientist' }> }) {
  const apply = useGame((s) => s.apply);
  const sc = SCIENTIST_MAP[p.scientistId];
  return (
    <Shell kicker="科学者との出会い" title={`${sc.nameJa} (${sc.lifespan})`} testid="scientist">
      <div className="scientist">
        <div className="scientist__portrait" aria-hidden="true">
          {sc.nameEn
            .split(' ')
            .map((w) => w[0])
            .join('')}
        </div>
        <div>
          <div className="muted">
            {sc.nationality} ・ {sc.field}
          </div>
          <div className="fact-label">史実</div>
          <ul>
            {sc.facts.map((f) => (
              <li key={f}>{f}</li>
            ))}
          </ul>
          <div className="fact-label is-fiction">ゲーム内の創作</div>
          <p className="quote">「{sc.gameLine}」</p>
          <p>
            研究支援: <b>{sc.supportText}</b>
          </p>
        </div>
      </div>
      <div className="modal__foot">
        <button className="btn btn--primary" onClick={() => apply(E.resolveScientist)} autoFocus data-testid="scientist-ok">
          共同研究する
        </button>
      </div>
    </Shell>
  );
}

function DiscardModal({ game }: { game: GameState }) {
  const apply = useGame((s) => s.apply);
  const me = game.players[game.current];
  return (
    <Shell title={`手札が上限 (${BALANCE.handLimit}枚) を超えました`} testid="discard">
      <p>捨てるカードを1枚選んでください。</p>
      <div className="shop-row">
        {me.hand.map((id, i) => {
          const c = CARD_MAP[id];
          return (
            <button key={`${id}-${i}`} className={`gcard gcard--btn card-cat-${c.category}`} onClick={() => apply((g) => E.discardCard(g, i))}>
              <div className="gcard__cat">{CATEGORY_LABEL[c.category]}</div>
              <div className="gcard__name">{c.name}</div>
            </button>
          );
        })}
      </div>
    </Shell>
  );
}

export function PendingModal() {
  const game = useGame((s) => s.game);
  const diceAnimating = useGame((s) => s.diceAnimating);
  if (!game || diceAnimating) return null;
  const me = game.players[game.current];
  if (me.isCpu) return null;
  const top = E.topPending(game);
  if (!top) return null;
  if (game.phase !== 'resolve' && game.phase !== 'action') return null;
  let body: React.ReactNode = null;
  switch (top.kind) {
    case 'notice':
      body = <NoticeModal key={game.log.length} p={top} />;
      break;
    case 'quiz':
      body = <QuizModal key={top.questionId + game.turn} pending={top} />;
      break;
    case 'facility':
      body = <FacilityModal game={game} p={top} />;
      break;
    case 'synth':
      body = <SynthModal game={game} />;
      break;
    case 'shop':
      body = <ShopModal game={game} p={top} />;
      break;
    case 'event':
      body = <EventModal game={game} p={top} />;
      break;
    case 'scientist':
      body = <ScientistModal p={top} />;
      break;
    case 'discard':
      body = <DiscardModal game={game} />;
      break;
  }
  return <div className="modal-backdrop is-blocking">{body}</div>;
}
