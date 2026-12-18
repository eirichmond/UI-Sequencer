/**
 * A small, pure spreadsheet evaluator: numbers, text, cell references,
 * + - * / ^, brackets, ranges (A1:B4) and SUM, AVERAGE, MIN, MAX, COUNT,
 * ROUND. Enough to make a cell "fill in" believably; errors show as #ERR,
 * circular references as #REF.
 */
export type CellValue = number | string;

export const colIndex = (col: string) => col.charCodeAt(0) - 65;
export const colName = (i: number) => String.fromCharCode(65 + i);
export const parseRef = (ref: string) => {
  const m = /^([A-Z])(\d+)$/.exec(ref.toUpperCase());
  return m ? { col: colIndex(m[1]), row: Number(m[2]) } : null;
};

const expandRange = (a: string, b: string): string[] => {
  const p = parseRef(a);
  const q = parseRef(b);
  if (!p || !q) throw new Error('bad range');
  const out: string[] = [];
  for (let r = Math.min(p.row, q.row); r <= Math.max(p.row, q.row); r++)
    for (let c = Math.min(p.col, q.col); c <= Math.max(p.col, q.col); c++) out.push(`${colName(c)}${r}`);
  return out;
};

const FUNCS: Record<string, (xs: number[]) => number> = {
  SUM: (xs) => xs.reduce((a, b) => a + b, 0),
  AVERAGE: (xs) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0),
  MIN: (xs) => (xs.length ? Math.min(...xs) : 0),
  MAX: (xs) => (xs.length ? Math.max(...xs) : 0),
  COUNT: (xs) => xs.length,
  ROUND: (xs) => {
    const f = 10 ** (xs[1] ?? 0);
    return Math.round(xs[0] * f) / f;
  },
};

/** Evaluates every cell. `raw` maps "B3" to what was typed ("12", "=SUM(B1:B2)", "Total"). */
export const evaluateSheet = (raw: Record<string, string>): Record<string, CellValue> => {
  const done: Record<string, CellValue> = {};
  const busy = new Set<string>();

  const value = (ref: string): CellValue => {
    if (ref in done) return done[ref];
    if (busy.has(ref)) return '#REF';
    busy.add(ref);
    const v = compute(raw[ref] ?? '');
    busy.delete(ref);
    done[ref] = v;
    return v;
  };

  const compute = (src: string): CellValue => {
    const s = src.trim();
    if (s === '') return '';
    if (!s.startsWith('=')) {
      const n = Number(s.replace(/,/g, ''));
      return s !== '' && !Number.isNaN(n) ? n : src;
    }
    try {
      const v = parseExpr(s.slice(1));
      return typeof v === 'number' && !Number.isFinite(v) ? '#DIV/0' : v;
    } catch {
      return '#ERR';
    }
  };

  // Recursive descent over a token stream.
  const parseExpr = (src: string): CellValue => {
    const tokens = src.match(/\s*([A-Za-z]+\(|[A-Za-z]\d+:[A-Za-z]\d+|[A-Za-z]\d+|\d+(?:\.\d+)?|"[^"]*"|[-+*/^(),])/g)?.map((t) => t.trim()) ?? [];
    if (tokens.join('') !== src.replace(/\s+/g, '')) throw new Error('bad token');
    let i = 0;
    const num = (v: CellValue) => {
      if (typeof v === 'number') return v;
      if (v === '') return 0;
      if (v.startsWith('#')) throw new Error(v);
      throw new Error('not a number');
    };
    const args = (): number[] => {
      const out: number[] = [];
      if (tokens[i] === ')') {
        i++;
        return out;
      }
      for (;;) {
        const t = tokens[i];
        if (t && /:/.test(t)) {
          i++;
          const [a, b] = t.split(':');
          for (const r of expandRange(a.toUpperCase(), b.toUpperCase())) {
            const v = value(r);
            if (typeof v === 'number') out.push(v);
          }
        } else out.push(num(sum()));
        if (tokens[i] === ',') i++;
        else if (tokens[i] === ')') {
          i++;
          return out;
        }
        else throw new Error('expected )');
      }
    };
    const atom = (): CellValue => {
      const t = tokens[i++];
      if (t === undefined) throw new Error('end');
      if (t === '(') {
        const v = sum();
        if (tokens[i++] !== ')') throw new Error('expected )');
        return v;
      }
      if (t === '-') return -num(atom());
      if (t.endsWith('(')) {
        const f = FUNCS[t.slice(0, -1).toUpperCase()];
        if (!f) throw new Error('unknown function');
        return f(args());
      }
      if (/^\d/.test(t)) return Number(t);
      if (t.startsWith('"')) return t.slice(1, -1);
      if (/^[A-Za-z]\d+$/.test(t)) return value(t.toUpperCase());
      throw new Error('unexpected');
    };
    const power = (): CellValue => {
      let v = atom();
      while (tokens[i] === '^') {
        i++;
        v = num(v) ** num(atom());
      }
      return v;
    };
    const product = (): CellValue => {
      let v = power();
      while (tokens[i] === '*' || tokens[i] === '/') {
        const op = tokens[i++];
        const r = num(power());
        v = op === '*' ? num(v) * r : num(v) / r;
      }
      return v;
    };
    const sum = (): CellValue => {
      let v = product();
      while (tokens[i] === '+' || tokens[i] === '-') {
        const op = tokens[i++];
        const r = num(product());
        v = op === '+' ? num(v) + r : num(v) - r;
      }
      return v;
    };
    const v = sum();
    if (i !== tokens.length) throw new Error('trailing');
    return v;
  };

  Object.keys(raw).forEach(value);
  return done;
};

/** How a value shows in a cell: whole numbers as is, others to 2 places, with thousands separators. */
export const formatValue = (v: CellValue): string => {
  if (typeof v === 'string') return v;
  const fixed = Number.isInteger(v) ? String(v) : v.toFixed(2);
  const [int, dec] = fixed.split('.');
  const withCommas = int.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return dec ? `${withCommas}.${dec}` : withCommas;
};
