import { useEffect, useMemo, useRef, useState } from 'react';
import { useGame } from '@/stores/gameStore';
import { useSettings, type AnimSpeed, type Quality } from '@/stores/settingsStore';
import { SLOTS, type SaveFile, type SlotId } from '@/systems/save';
import { ELEMENTS, CATEGORY_JA, SHELL_NAMES } from '@/chemistry/elements';
import { COMPOUNDS } from '@/chemistry/compounds';
import { formatEquation, prettyChem, subscript, superscriptIon } from '@/chemistry/formula';
import { SCIENTISTS } from '@/data/scientists';
import { CARDS, CATEGORY_LABEL } from '@/data/cards';
import { QUESTION_MAP, QUESTIONS } from '@/questions/bank';
import { dueQuestions, unitMastery } from '@/systems/learning';
import { MISTAKE_CAUSES } from '@/questions/types';
import { UNIT_LABEL } from '@/questions/units';

// タイトルから行けるサブ画面: セーブデータ / 図鑑 / 学習記録 / 設定

function PanelShell({ title, children, onBack }: { title: string; children: React.ReactNode; onBack?: () => void }) {
  const back = useGame((s) => s.back);
  return (
    <div className="screen panel-screen">
      <div className="panel panel--wide">
        <header className="panel__head">
          <h2>{title}</h2>
          <button className="btn btn--ghost" onClick={onBack ?? back}>
            もどる
          </button>
        </header>
        <div className="panel__body">{children}</div>
      </div>
    </div>
  );
}

const SLOT_LABEL: Record<SlotId, string> = { auto: '自動保存', slot1: 'スロット 1', slot2: 'スロット 2', slot3: 'スロット 3' };

export function SavesScreen() {
  const load = useGame((s) => s.load);
  const initStorage = useGame((s) => s.initStorage);
  const importSave = useGame((s) => s.importSave);
  const [list, setList] = useState<{ slot: SlotId; file: SaveFile | null; error?: string }[]>([]);
  const fileInput = useRef<HTMLInputElement>(null);
  const refresh = async () => {
    await initStorage();
    const m = useGame.getState().saveManager;
    if (m) setList(await m.list());
  };
  useEffect(() => {
    void refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <PanelShell title="セーブデータ">
      <div className="save-list">
        {SLOTS.map((slot) => {
          const row = list.find((r) => r.slot === slot);
          return (
            <div key={slot} className="save-row">
              <div>
                <div className="save-row__slot">{SLOT_LABEL[slot]}</div>
                <div className="save-row__sum">{row?.file ? `${row.file.summary}` : row?.error ? `読み込めません: ${row.error}` : '空き'}</div>
                {row?.file && <div className="save-row__date">{new Date(row.file.savedAt).toLocaleString('ja-JP')}</div>}
              </div>
              <div className="save-row__btns">
                <button className="btn btn--primary" disabled={!row?.file} onClick={() => void load(slot)}>
                  ロード
                </button>
                <button
                  className="btn btn--ghost"
                  disabled={!row?.file}
                  onClick={async () => {
                    await useGame.getState().saveManager?.remove(slot);
                    void refresh();
                  }}
                >
                  削除
                </button>
              </div>
            </div>
          );
        })}
      </div>
      <div className="save-io">
        <button className="btn" onClick={() => fileInput.current?.click()}>
          ファイルから読み込む (インポート)
        </button>
        <input
          ref={fileInput}
          type="file"
          accept="application/json,.json"
          hidden
          onChange={async (e) => {
            const f = e.target.files?.[0];
            if (f) importSave(await f.text());
          }}
        />
        <p className="muted">ゲーム中のメニューから、現在のゲームをファイルに書き出せます (エクスポート)。</p>
      </div>
    </PanelShell>
  );
}

type EncTab = 'elements' | 'compounds' | 'scientists' | 'cards';

export function EncyclopediaScreen() {
  const [tab, setTab] = useState<EncTab>('elements');
  const [sel, setSel] = useState<string>('H');
  const game = useGame((s) => s.game);
  const discovered = useMemo(() => new Set(game?.players.flatMap((p) => p.discovered) ?? []), [game]);
  const made = useMemo(() => new Set(game?.players.flatMap((p) => Object.keys(p.compounds)) ?? []), [game]);
  const el = ELEMENTS.find((e) => e.symbol === sel);
  return (
    <PanelShell title="図鑑">
      <div className="tabs">
        {(
          [
            ['elements', '元素'],
            ['compounds', '化合物'],
            ['scientists', '科学者'],
            ['cards', 'カード'],
          ] as [EncTab, string][]
        ).map(([k, l]) => (
          <button key={k} className={`tab${tab === k ? ' is-on' : ''}`} onClick={() => setTab(k)}>
            {l}
          </button>
        ))}
      </div>
      {tab === 'elements' && (
        <div className="enc-elements">
          <div className="mini-table">
            {ELEMENTS.map((e) => (
              <button
                key={e.symbol}
                className={`ptile cat-${e.category}${sel === e.symbol ? ' is-sel' : ''}${game && !discovered.has(e.symbol) ? ' is-unknown' : ''}`}
                style={{ gridColumn: e.group, gridRow: e.period }}
                onClick={() => setSel(e.symbol)}
                title={e.nameJa}
              >
                <small>{e.z}</small>
                <b>{e.symbol}</b>
              </button>
            ))}
          </div>
          {el && (
            <div className="enc-detail">
              <div className="enc-detail__head">
                <div className={`big-symbol cat-${el.category}`}>
                  <small>{el.z}</small>
                  {el.symbol}
                </div>
                <div>
                  <h3>
                    {el.nameJa} <span className="muted">{el.nameEn}</span>
                  </h3>
                  <div className="muted">
                    {el.group}族 ・ 第{el.period}周期 ・ {CATEGORY_JA[el.category]} ・ 原子量 {el.atomicWeight}
                  </div>
                </div>
              </div>
              <dl className="facts">
                <dt>電子配置</dt>
                <dd>
                  {el.shells.map((n, i) => `${SHELL_NAMES[i]}${n}`).join(' ')}
                  {el.valenceElectrons !== null && ` (価電子 ${el.valenceElectrons}個)`}
                </dd>
                <dt>代表的なイオン</dt>
                <dd>{el.ions.length ? el.ions.map(superscriptIon).join(', ') : 'なし (高校の範囲では扱わない)'}</dd>
                <dt>酸化数</dt>
                <dd>{el.oxidationStates.map((n) => (n > 0 ? `+${n}` : String(n))).join(', ')}</dd>
                <dt>常温の状態</dt>
                <dd>{el.stateAtRT === 'gas' ? '気体' : el.stateAtRT === 'liquid' ? '液体' : '固体'}</dd>
                <dt>性質</dt>
                <dd>{prettyChem(el.properties)}</dd>
                <dt>用途</dt>
                <dd>{el.uses}</dd>
              </dl>
              <div className="ability-box">
                <div className="ability-box__label">ゲーム内能力 (創作)</div>
                <b>{el.abilityName}</b> ― {el.abilityText}
                <div className="muted">{el.flavor}</div>
              </div>
            </div>
          )}
        </div>
      )}
      {tab === 'compounds' && (
        <div className="card-grid">
          {COMPOUNDS.map((c) => (
            <div key={c.id} className={`info-card${game && !made.has(c.id) ? ' is-dim' : ''}`}>
              <div className="info-card__title">
                <span className="formula">{subscript(c.formula)}</span> {c.nameJa}
              </div>
              <div className="muted">{c.bonding === 'ionic' ? 'イオン結合' : c.bonding === 'covalent-molecule' ? '共有結合 (分子)' : c.bonding === 'covalent-network' ? '共有結合の結晶' : '金属結合'}</div>
              <p>{prettyChem(c.description)}</p>
              <div className="eq">{subscript(formatEquation(c.formationEquation))}</div>
              {c.equationNote && <p className="muted small">{c.equationNote}</p>}
            </div>
          ))}
        </div>
      )}
      {tab === 'scientists' && (
        <div className="card-grid">
          {SCIENTISTS.map((s) => (
            <div key={s.id} className="info-card">
              <div className="info-card__title">
                {s.nameJa} <span className="muted">{s.nameEn}</span>
              </div>
              <div className="muted">
                {s.lifespan} ・ {s.nationality} ・ {s.field}
              </div>
              <div className="fact-label">史実</div>
              <ul>
                {s.facts.map((f) => (
                  <li key={f}>{f}</li>
                ))}
              </ul>
              <div className="fact-label is-fiction">ゲーム内の創作</div>
              <p>「{s.gameLine}」 ― 支援: {s.supportText}</p>
            </div>
          ))}
        </div>
      )}
      {tab === 'cards' && (
        <div className="card-grid">
          {CARDS.map((c) => (
            <div key={c.id} className={`info-card card-cat-${c.category}`}>
              <div className="info-card__title">{c.name}</div>
              <div className="muted">
                {CATEGORY_LABEL[c.category]} ・ ショップ価格 {c.price.toLocaleString()}
              </div>
              <p>{c.text}</p>
              {c.science && <p className="muted small">{c.science}</p>}
            </div>
          ))}
        </div>
      )}
    </PanelShell>
  );
}

export function LearningScreen() {
  const learning = useGame((s) => s.learning);
  const mastery = unitMastery(learning, (id) => QUESTION_MAP[id]?.unit);
  const due = dueQuestions(learning);
  const total = learning.history.length;
  const correct = learning.history.filter((h) => h.correct).length;
  const unsure = learning.history.filter((h) => h.correct && h.unsure).length;
  const causes = MISTAKE_CAUSES.map((c) => ({ ...c, n: learning.history.filter((h) => h.mistakeCause === c.id).length })).filter((c) => c.n > 0);
  const answered = new Set(learning.history.map((h) => h.questionId)).size;
  return (
    <PanelShell title="学習記録">
      <div className="stat-row">
        <div className="stat">
          <span>解答数</span>
          <b>{total}</b>
        </div>
        <div className="stat">
          <span>正答率</span>
          <b>{total ? Math.round((correct / total) * 100) : 0}%</b>
        </div>
        <div className="stat">
          <span>自信なしの正解</span>
          <b>{unsure}</b>
        </div>
        <div className="stat">
          <span>出会った問題</span>
          <b>
            {answered}/{QUESTIONS.length}
          </b>
        </div>
        <div className="stat">
          <span>今日の復習</span>
          <b>{due.length}</b>
        </div>
      </div>
      <h3 className="section-title">単元別の理解度</h3>
      {Object.keys(mastery).length === 0 && <p className="muted">まだ記録がありません。クイズマスで問題に答えると記録されます。</p>}
      <div className="mastery">
        {Object.entries(mastery)
          .sort((a, b) => a[1].rate - b[1].rate)
          .map(([u, m]) => (
            <div key={u} className="mastery__row">
              <span>{UNIT_LABEL[u] ?? u}</span>
              <div className="bar">
                <div className="bar__fill" style={{ width: `${Math.round(m.rate * 100)}%`, background: m.rate < 0.5 ? '#d0605e' : m.rate < 0.8 ? '#e2b23e' : '#5fb3a1' }} />
              </div>
              <b>{Math.round(m.rate * 100)}%</b>
              <small className="muted">{m.attempts}問</small>
            </div>
          ))}
      </div>
      {causes.length > 0 && (
        <>
          <h3 className="section-title">誤答の原因</h3>
          <div className="chips">
            {causes.map((c) => (
              <span key={c.id} className="chip">
                {c.label} ×{c.n}
              </span>
            ))}
          </div>
        </>
      )}
      <p className="muted small">復習の間隔: 当日 → 翌日 → 3日後 → 7日後 → 14日後 → 30日後。不正解なら当日に戻り、自信のない正解は同じ間隔をくり返します。</p>
    </PanelShell>
  );
}

export function SettingsScreen() {
  const s = useSettings();
  const row = (label: string, control: React.ReactNode, note?: string) => (
    <div className="setting-row">
      <div>
        <div>{label}</div>
        {note && <div className="muted small">{note}</div>}
      </div>
      <div>{control}</div>
    </div>
  );
  const seg = <T extends string | number>(value: T, opts: [T, string][], on: (v: T) => void) => (
    <div className="seg">
      {opts.map(([v, l]) => (
        <button key={String(v)} className={`seg__btn${value === v ? ' is-on' : ''}`} onClick={() => on(v)}>
          {l}
        </button>
      ))}
    </div>
  );
  return (
    <PanelShell title="設定">
      {row('文字サイズ', seg(s.textScale, [[0.9, '小'], [1, '標準'], [1.15, '大'], [1.3, '特大']], (v) => s.set({ textScale: v })))}
      {row('演出の速さ', seg(s.animSpeed, [[1, '標準'], [2, '速い'], [4, '最速']] as [AnimSpeed, string][], (v) => s.set({ animSpeed: v })))}
      {row('CPU の速さ', seg(s.cpuSpeed, [[1, '標準'], [2, '速い'], [4, '最速']] as [AnimSpeed, string][], (v) => s.set({ cpuSpeed: v })))}
      {row('演出をスキップ', <Toggle on={s.skipAnimations} set={(v) => s.set({ skipAnimations: v })} />, 'サイコロと移動のアニメーションを省略します')}
      {row('動きを減らす', <Toggle on={s.reduceMotion} set={(v) => s.set({ reduceMotion: v })} />, 'カメラの自動回転・出現アニメーションを止めます')}
      {row('画質', seg(s.quality, [['low', '低'], ['medium', '中'], ['high', '高']] as [Quality, string][], (v) => s.set({ quality: v })), '低: 影なし。スマートフォンは低がおすすめ')}
      {row('色覚サポート配色', <Toggle on={s.colorblind} set={(v) => s.set({ colorblind: v })} />, 'マスの色を区別しやすい配色にします (形のエンブレムでも区別できます)')}
      {row('すべてのマス名を表示', <Toggle on={s.showTileLabels} set={(v) => s.set({ showTileLabels: v })} />)}
      {row('効果音の音量', <input type="range" min={0} max={1} step={0.1} value={s.sfxVolume} onChange={(e) => s.set({ sfxVolume: Number(e.target.value) })} />, '効果音・BGM は Codex (ChatGPT) が制作。0 で無音')}
      {row('BGM の音量', <input type="range" min={0} max={1} step={0.1} value={s.bgmVolume} onChange={(e) => s.set({ bgmVolume: Number(e.target.value) })} />)}
      {row('チュートリアル', <button className="btn" onClick={() => s.set({ tutorialSeen: false })}>次のゲームでもう一度表示</button>)}
      <div className="panel__foot">
        <button className="btn btn--ghost" onClick={() => s.reset()}>
          初期設定に戻す
        </button>
      </div>
    </PanelShell>
  );
}

function Toggle({ on, set }: { on: boolean; set: (v: boolean) => void }) {
  return (
    <button className={`toggle${on ? ' is-on' : ''}`} role="switch" aria-checked={on} onClick={() => set(!on)}>
      <span />
    </button>
  );
}
