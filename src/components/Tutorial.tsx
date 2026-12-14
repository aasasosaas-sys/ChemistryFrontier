import { useState } from 'react';
import { useSettings } from '@/stores/settingsStore';

// 初回だけ表示する短いチュートリアル (4ページ)。

const PAGES = [
  {
    title: 'ようこそ、若き研究者',
    body: ['ここは原子の世界。小さな研究所と限られた資金から、化学の世界を開拓していきます。', 'サイコロを振って研究島をめぐり、元素を集め、研究施設を経営しましょう。'],
  },
  {
    title: '目的地をめざす',
    body: ['金色の光の柱が「目的地」。一番乗りすると大きな研究資金がもらえます。', 'サイコロを振ると、到着できるマスがすべて光ります。行きたいマスを選んでください。'],
  },
  {
    title: '化学の知識が武器になる',
    body: [
      '元素には能力があります。たとえば Mg は Mg²⁺ (2価の陽イオン) なので「+2マス」進めます。',
      '集めた元素を合成ラボで組み合わせると化合物ができます。原子の数の比を自分で考えましょう。',
      'クイズマスで正解すると報酬。間違えても解説を読めば次に活きます。',
    ],
  },
  {
    title: '勝利条件',
    body: ['決算ごとに研究施設が収益と研究ポイントを生みます。', '最後は資金・施設・研究成果・発見・合成・目的地・学習の「総合評価」で勝敗が決まります。', '霧に包まれたエリアは、研究を進めると解放されます。'],
  },
];

export function Tutorial() {
  const seen = useSettings((s) => s.tutorialSeen);
  const set = useSettings((s) => s.set);
  const [page, setPage] = useState(0);
  if (seen) return null;
  const p = PAGES[page];
  const last = page === PAGES.length - 1;
  return (
    <div className="modal-backdrop is-blocking">
      <div className="modal tutorial" role="dialog" aria-label="チュートリアル" data-testid="tutorial">
        <div className="modal__kicker">
          はじめに {page + 1}/{PAGES.length}
        </div>
        <h3>{p.title}</h3>
        {p.body.map((b) => (
          <p key={b}>{b}</p>
        ))}
        <div className="modal__foot">
          <button className="btn btn--ghost" onClick={() => set({ tutorialSeen: true })} data-testid="tutorial-skip">
            スキップ
          </button>
          <button className="btn btn--primary" onClick={() => (last ? set({ tutorialSeen: true }) : setPage(page + 1))} autoFocus>
            {last ? 'はじめる' : '次へ'}
          </button>
        </div>
      </div>
    </div>
  );
}
