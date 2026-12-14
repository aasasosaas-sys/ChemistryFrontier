import { useMemo, useState } from 'react';
import type { GameState } from '@/types/game';
import * as E from '@/game/engine';
import { getMap } from '@/game/maps';
import { distance, getTile } from '@/game/movement';
import { computeScore } from '@/game/scoring';
import { CARD_MAP, CATEGORY_LABEL } from '@/data/cards';
import { ELEMENT_MAP } from '@/chemistry/elements';
import { BALANCE } from '@/data/balance';
import { useGame } from '@/stores/gameStore';
import { IconAtom, IconCamera, IconCards, IconCoin, IconDice, IconFlag, IconFlask, IconMap, IconMenu, IconReset, IconShield } from '../icons';
import { GameMenu } from './GameMenu';

// ゲーム中の常時表示 (必要最低限) と操作バー。

function fmt(n: number) {
  return n.toLocaleString('ja-JP');
}

function TopBar({ game }: { game: GameState }) {
  const map = getMap(game.mapId);
  const p = game.players[game.current];
  const dest = getTile(map, game.destination);
  const dist = distance(map, game, p, p.position, game.destination);
  const interval = E.settlementInterval(game);
  const toSettle = interval - ((game.turn - 1) % interval);
  return (
    <div className="topbar">
      <div className="topbar__turn">
        <span className="label">ターン</span>
        <b data-testid="turn">{game.turn}</b>
        {game.config.maxTurns > 0 && <span className="muted">/ {game.config.maxTurns}</span>}
        {E.isFinale(game) ? <span className="finale-badge" data-testid="finale">最終決戦</span> : <span className="topbar__settle">決算まで {toSettle}</span>}
      </div>
      <div className="topbar__dest">
        <IconFlag size={18} />
        <span className="label">目的地</span>
        <b>{dest.name}</b>
        <span className="topbar__dist">{dist === Infinity ? '—' : `あと${dist}マス`}</span>
      </div>
    </div>
  );
}

function PlayerList({ game }: { game: GameState }) {
  const ranked = useMemo(() => {
    const scores = game.players.map((p) => ({ id: p.id, s: computeScore(game, p).total }));
    const sorted = [...scores].sort((a, b) => b.s - a.s);
    return Object.fromEntries(sorted.map((x, i) => [x.id, i + 1]));
  }, [game]);
  return (
    <div className="players">
      {game.players.map((p) => {
        const isCur = p.id === game.current;
        return (
          <div key={p.id} className={`pcard${isCur ? ' is-current' : ''}`} style={{ ['--pc' as string]: p.color }} data-testid={`player-${p.id}`}>
            <div className="pcard__head">
              <span className="pcard__rank">{ranked[p.id]}位</span>
              <span className="pcard__name">{p.name}</span>
              {p.isCpu && <span className="pcard__cpu">CPU</span>}
              {p.buffs.some((b) => b.kind === 'shield') && <IconShield size={14} className="pcard__buff" />}
            </div>
            <div className="pcard__stats">
              <span title="研究資金">
                <IconCoin size={14} /> {fmt(p.funds)}
              </span>
              <span title="研究ポイント">
                <IconFlask size={14} /> {p.rp}
              </span>
              {isCur && (
                <span title="カード">
                  <IconCards size={14} /> {p.hand.length}
                </span>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}

function ElementTray({ game, canUse }: { game: GameState; canUse: boolean }) {
  const apply = useGame((s) => s.apply);
  const [open, setOpen] = useState<string | null>(null);
  const p = game.players[game.current];
  const entries = Object.entries(p.elements).filter(([, n]) => n > 0);
  if (entries.length === 0) return <div className="tray tray--empty muted">元素はまだありません。元素マスで集めよう</div>;
  return (
    <div className="tray">
      {entries.map(([sym, n]) => {
        const el = ELEMENT_MAP[sym];
        return (
          <div key={sym} className="el-chip-wrap">
            <button className={`el-chip cat-${el.category}${open === sym ? ' is-open' : ''}`} onClick={() => setOpen(open === sym ? null : sym)} aria-label={`${el.nameJa} ${n}個`}>
              <b>{sym}</b>
              <span className="el-chip__n">{n}</span>
            </button>
            {open === sym && (
              <div className="popover">
                <div className="popover__title">
                  {el.nameJa} ({sym}) ×{n}
                </div>
                <div>
                  <b>{el.abilityName}</b>: {el.abilityText}
                </div>
                <div className="muted small">使うと1つ消費します。化合物の合成にも使います。</div>
                {canUse && E.elementBlockReason(game, sym) && <div className="small muted">使えない: {E.elementBlockReason(game, sym)}</div>}
                <button
                  className="btn btn--primary btn--sm"
                  disabled={!canUse || E.elementBlockReason(game, sym) !== null}
                  onClick={() => {
                    apply((g) => E.useElement(g, sym));
                    setOpen(null);
                  }}
                >
                  能力を使う
                </button>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

function CardHand({ game, canUse }: { game: GameState; canUse: boolean }) {
  const apply = useGame((s) => s.apply);
  const finishDice = useGame((s) => s.finishDice);
  const [picking, setPicking] = useState<number | null>(null);
  const p = game.players[game.current];
  const use = (i: number, steps?: number) => {
    apply((g) => E.useCard(g, i, steps));
    finishDice();
    setPicking(null);
  };
  return (
    <div className="hand" data-testid="hand">
      {p.hand.map((id, i) => {
        const c = CARD_MAP[id];
        if (!c) return null;
        return (
          <div key={`${id}-${i}`} className={`gcard card-cat-${c.category}`}>
            <div className="gcard__cat">{CATEGORY_LABEL[c.category]}</div>
            <div className="gcard__name">{c.name}</div>
            <div className="gcard__text">{c.text}</div>
            {picking === i ? (
              <div className="gcard__pick">
                {[1, 2, 3, 4, 5, 6].map((n) => (
                  <button key={n} className="btn btn--sm" onClick={() => use(i, n)}>
                    {n}
                  </button>
                ))}
              </div>
            ) : (
              <button
                className="btn btn--sm gcard__use"
                disabled={!canUse}
                onClick={() => (c.effect.kind === 'fixedMove' ? setPicking(i) : use(i))}
                data-testid={`use-card-${i}`}
              >
                使う
              </button>
            )}
          </div>
        );
      })}
      {p.hand.length === 0 && <div className="muted">手札はありません</div>}
    </div>
  );
}

function OptionList({ game }: { game: GameState }) {
  const map = getMap(game.mapId);
  const choose = useGame((s) => s.chooseMove);
  const setHover = useGame((s) => s.setHover);
  const hover = useGame((s) => s.hoverOption);
  return (
    <div className="optlist" data-testid="options">
      <div className="optlist__title">到着するマスを選ぶ</div>
      {game.moveOptions.map((o, i) => {
        const t = getTile(map, o.end);
        return (
          <button
            key={i}
            className={`optlist__item${o.hitsDestination ? ' is-dest' : ''}${hover === i ? ' is-hover' : ''}`}
            onClick={() => choose(i)}
            onPointerEnter={() => setHover(i)}
            onPointerLeave={() => setHover(null)}
            data-testid={`option-${i}`}
          >
            <span>{o.hitsDestination ? `目的地「${t.name}」` : t.name}</span>
            <small>{o.path.length}マス</small>
          </button>
        );
      })}
    </div>
  );
}

export function Hud() {
  const game = useGame((s) => s.game)!;
  const diceAnimating = useGame((s) => s.diceAnimating);
  const rollDice = useGame((s) => s.rollDice);
  const setCamera = useGame((s) => s.setCamera);
  const cameraMode = useGame((s) => s.cameraMode);
  const resetCamera = useGame((s) => s.resetCamera);
  const menuOpen = useGame((s) => s.menuOpen);
  const setMenu = useGame((s) => s.setMenu);
  const [panel, setPanel] = useState<'cards' | 'elements' | null>(null);
  const p = game.players[game.current];
  const human = !p.isCpu;
  const canAct = human && E.canAct(game) && !diceAnimating;
  const bonus = game.bonusSteps;
  const extraDice = p.buffs.filter((b) => b.kind === 'extraDice').reduce((a, b) => a + (b.kind === 'extraDice' ? b.count : 0), 0);

  return (
    <div className="hud">
      <TopBar game={game} />
      <PlayerList game={game} />
      <div className="camctl">
        <button className={`icon-btn${cameraMode === 'follow' ? ' is-on' : ''}`} onClick={() => setCamera('follow')} title="プレイヤー追従" aria-label="プレイヤー追従">
          <IconCamera />
        </button>
        <button className={`icon-btn${cameraMode === 'overview' ? ' is-on' : ''}`} onClick={() => setCamera('overview')} title="全体マップ" aria-label="全体マップ">
          <IconMap />
        </button>
        <button className="icon-btn" onClick={resetCamera} title="カメラをリセット" aria-label="カメラをリセット">
          <IconReset />
        </button>
        <button className="icon-btn" onClick={() => setMenu(true)} title="メニュー" aria-label="メニュー" data-testid="menu">
          <IconMenu />
        </button>
      </div>

      <div className="actionbar">
        {game.phase === 'choosePath' && human && !diceAnimating && <OptionList game={game} />}
        {panel === 'cards' && <CardHand game={game} canUse={canAct} />}
        {panel === 'elements' && <ElementTray game={game} canUse={canAct} />}
        <div className="actionbar__main">
          <div className="whose" style={{ ['--pc' as string]: p.color }}>
            <span className="whose__dot" />
            {human ? (
              <span>
                <b>{p.name}</b> の番
              </span>
            ) : (
              <span>
                <b>{p.name}</b> が考え中…
              </span>
            )}
          </div>
          <button className={`tool-btn${panel === 'elements' ? ' is-on' : ''}`} onClick={() => setPanel(panel === 'elements' ? null : 'elements')} data-testid="toggle-elements">
            <IconAtom />
            <span>元素</span>
            <em>{Object.values(p.elements).reduce((a, b) => a + b, 0)}</em>
          </button>
          <button className={`tool-btn${panel === 'cards' ? ' is-on' : ''}`} onClick={() => setPanel(panel === 'cards' ? null : 'cards')} data-testid="toggle-cards">
            <IconCards />
            <span>カード</span>
            <em>
              {p.hand.length}/{BALANCE.handLimit}
            </em>
          </button>
          <button className="roll-btn" disabled={!canAct} onClick={() => { setPanel(null); rollDice(); }} data-testid="roll">
            <IconDice size={26} />
            <span>サイコロ</span>
            {(bonus > 0 || extraDice > 0) && (
              <small>
                {extraDice > 0 && `+${extraDice}個 `}
                {bonus > 0 && `+${bonus}マス`}
              </small>
            )}
          </button>
        </div>
      </div>
      <LogFeed game={game} />
      {menuOpen && <GameMenu onClose={() => setMenu(false)} />}
    </div>
  );
}

function LogFeed({ game }: { game: GameState }) {
  const recent = game.log.slice(-4);
  return (
    <div className="logfeed" aria-live="polite">
      {recent.map((l, i) => (
        <div key={`${game.log.length}-${i}`} className="logfeed__item" style={{ borderColor: game.players[l.player]?.color }}>
          {l.text}
        </div>
      ))}
    </div>
  );
}
