// 化学式・反応式のユーティリティ。
// 原子数保存・電荷保存のチェックに使う (ゲーム内の合成判定とテストの両方)。

export type AtomCounts = Record<string, number>;

/** 'Al2O3' 'Ca(OH)2' のような化学式を原子数に分解する (水和物・電荷表記は非対応) */
export function parseFormula(formula: string): AtomCounts {
  let i = 0;
  function parseGroup(): AtomCounts {
    const counts: AtomCounts = {};
    while (i < formula.length) {
      const ch = formula[i];
      if (ch === '(') {
        i++;
        const inner = parseGroup();
        if (formula[i] !== ')') throw new Error(`括弧が閉じていない: ${formula}`);
        i++;
        const n = readNumber();
        for (const [k, v] of Object.entries(inner)) counts[k] = (counts[k] ?? 0) + v * n;
      } else if (ch === ')') {
        return counts;
      } else if (/[A-Z]/.test(ch)) {
        let sym = ch;
        i++;
        while (i < formula.length && /[a-z]/.test(formula[i])) sym += formula[i++];
        const n = readNumber();
        counts[sym] = (counts[sym] ?? 0) + n;
      } else {
        throw new Error(`化学式に不正な文字 '${ch}': ${formula}`);
      }
    }
    return counts;
  }
  function readNumber(): number {
    let s = '';
    while (i < formula.length && /[0-9]/.test(formula[i])) s += formula[i++];
    return s ? Number(s) : 1;
  }
  const result = parseGroup();
  if (i !== formula.length) throw new Error(`化学式を最後まで解釈できない: ${formula}`);
  return result;
}

/** 係数付きの物質リストの原子数合計 */
export function countSide(side: [number, string][]): AtomCounts {
  const total: AtomCounts = {};
  for (const [coef, f] of side) {
    for (const [k, v] of Object.entries(parseFormula(f))) total[k] = (total[k] ?? 0) + coef * v;
  }
  return total;
}

export function sameCounts(a: AtomCounts, b: AtomCounts): boolean {
  const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
  for (const k of keys) if ((a[k] ?? 0) !== (b[k] ?? 0)) return false;
  return true;
}

/** 反応式の原子数が保存されているか */
export function isBalanced(eq: { reactants: [number, string][]; products: [number, string][] }): boolean {
  return sameCounts(countSide(eq.reactants), countSide(eq.products));
}

/** 原子数の比から化学式文字列を作る (元素の並び順は与えられた順) */
export function buildFormula(order: string[], counts: AtomCounts): string {
  return order
    .filter((s) => (counts[s] ?? 0) > 0)
    .map((s) => s + (counts[s] === 1 ? '' : String(counts[s])))
    .join('');
}

/** 係数付き反応式を表示用文字列にする ('2H2 + O2 → 2H2O') */
export function formatEquation(eq: { reactants: [number, string][]; products: [number, string][] }): string {
  const side = (s: [number, string][]) => s.map(([c, f]) => (c === 1 ? '' : String(c)) + f).join(' + ');
  return `${side(eq.reactants)} → ${side(eq.products)}`;
}

/** 'Al2O3' → 'Al₂O₃' (表示用の下付き数字) */
export function subscript(formula: string): string {
  const map: Record<string, string> = { '0': '₀', '1': '₁', '2': '₂', '3': '₃', '4': '₄', '5': '₅', '6': '₆', '7': '₇', '8': '₈', '9': '₉' };
  return formula.replace(/([A-Za-z)])(\d+)/g, (_, a: string, d: string) => a + d.split('').map((c) => map[c]).join(''));
}

/** 'Mg2+' → 'Mg²⁺' (表示用の上付き) */
export function superscriptIon(ion: string): string {
  const map: Record<string, string> = { '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹', '+': '⁺', '-': '⁻' };
  // 単原子イオン ('Al3+' 'O2-' 'Na+') のみ対応。価数の数字は上付きにする
  const m = /^([A-Z][a-z]?)(\d*[+-])$/.exec(ion);
  if (!m) return ion;
  return m[1] + m[2].split('').map((c) => map[c]).join('');
}

/** 説明文中の 'Al3+' 'O2-' 'Cl-' のようなイオン表記を上付きにする (表示用) */
export function prettyChem(text: string): string {
  return text.replace(/\b([A-Z][a-z]?)(\d?[+-])(?=$|[\s,、。)）とがはの])/g, (_, el: string, ch: string) => superscriptIon(el + ch));
}

/** 電荷の和 (イオン結晶の組成チェック) */
export function chargeSum(ions: { symbol: string; charge: number }[], counts: AtomCounts): number {
  return ions.reduce((acc, ion) => acc + ion.charge * (counts[ion.symbol] ?? 0), 0);
}

/** 正の整数の最大公約数 */
export function gcd(a: number, b: number): number {
  return b === 0 ? Math.abs(a) : gcd(b, a % b);
}
