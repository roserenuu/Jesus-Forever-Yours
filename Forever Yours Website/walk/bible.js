// The King James Bible: 66 small files, loaded a book at a time. Also the one year plan and reference parsing.
export const BOOKS = 'Genesis,Exodus,Leviticus,Numbers,Deuteronomy,Joshua,Judges,Ruth,1 Samuel,2 Samuel,1 Kings,2 Kings,1 Chronicles,2 Chronicles,Ezra,Nehemiah,Esther,Job,Psalms,Proverbs,Ecclesiastes,Song of Solomon,Isaiah,Jeremiah,Lamentations,Ezekiel,Daniel,Hosea,Joel,Amos,Obadiah,Jonah,Micah,Nahum,Habakkuk,Zephaniah,Haggai,Zechariah,Malachi,Matthew,Mark,Luke,John,Acts,Romans,1 Corinthians,2 Corinthians,Galatians,Ephesians,Philippians,Colossians,1 Thessalonians,2 Thessalonians,1 Timothy,2 Timothy,Titus,Philemon,Hebrews,James,1 Peter,2 Peter,1 John,2 John,3 John,Jude,Revelation'.split(',');
export const COUNT = [50,40,27,36,34,24,21,4,31,24,22,25,29,36,10,13,10,42,150,31,12,8,66,52,5,48,12,14,3,9,1,4,7,3,3,3,2,14,4,28,16,24,21,28,16,16,13,6,6,4,4,5,3,6,4,3,1,13,5,5,3,5,1,1,1,22];
export const chapterName = (b, c) => b === 19 ? `Psalm ${c}` : COUNT[b - 1] === 1 ? BOOKS[b - 1] : `${BOOKS[b - 1]} ${c}`;
const cache = {};
export const book = b => cache[b] ||= fetch(`/walk/bible/${b}.json`).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).catch(e => { delete cache[b]; throw e; });
export const step = (b, c, d) => { c += d; if (c < 1) { if (b === 1) return null; b--; c = COUNT[b - 1]; } else if (c > COUNT[b - 1]) { if (b === 66) return null; b++; c = 1; } return [b, c]; };
const flat = s => s.toLowerCase().replace(/[^a-z0-9]/g, '');
const ALIAS = { song: 22, songofsongs: 22, psalm: 19, ps: 19, jn: 43, jhn: 43, mt: 40, mk: 41, lk: 42, phil: 50, phlm: 57, jas: 59, rev: 66, rv: 66, gen: 1, ex: 2, dt: 5, revelations: 66, jud: 65 };
export function parseRef(q) { // "john 3:16", "1 cor 13", "ps 23"
  const m = q.trim().match(/^((?:[1-3]\s*)?[a-z][a-z .]*?)\s*(\d+)?(?:\s*[:. ]\s*(\d+))?(?:\s*[-–]\s*\d+)?$/i); if (!m) return null; const k = flat(m[1]); if (k.length < 2) return null;
  const b = ALIAS[k] || BOOKS.findIndex(n => flat(n) === k) + 1 || BOOKS.findIndex(n => flat(n).startsWith(k)) + 1; if (!b) return null; const c = +(m[2] || 1); if (c < 1 || c > COUNT[b - 1]) return null; return { b, c, v: +m[3] || 0, given: !!m[2] };
}
// Every day has a piece of the Old Testament, and a chapter or two from the New Testament, Psalms or Proverbs.
export const PLAN = (() => {
  const list = f => BOOKS.flatMap((_, i) => f(i + 1) ? Array.from({ length: COUNT[i] }, (_, c) => [i + 1, c + 1]) : []);
  const old = list(b => b < 40 && b !== 19 && b !== 20), nt = list(b => b > 39), song = list(b => b === 19 || b === 20), mix = [];
  for (let i = 0, a = 0, s = 0; i < nt.length + song.length; i++) mix.push(a / nt.length <= s / song.length ? nt[a++] : song[s++]);
  const cut = (l, d) => l.slice(Math.round(l.length * d / 365), Math.round(l.length * (d + 1) / 365));
  return Array.from({ length: 365 }, (_, d) => [...cut(old, d), ...cut(mix, d)]);
})();
export function names(l) { // [[1,1],[1,2],[1,3]] becomes ["Genesis 1 to 3"]
  const o = []; for (const [b, c] of l) { const p = o.at(-1); if (p && p.b === b && p.z === c - 1) p.z = c; else o.push({ b, a: c, z: c }); }
  return o.map(p => ({ b: p.b, c: p.a, t: p.a === p.z ? chapterName(p.b, p.a) : `${BOOKS[p.b - 1]} ${p.a} to ${p.z}` }));
}
export async function find(q, onHit, alive) { // whole Bible word search, in Bible order
  const w = q.toLowerCase().split(/\s+/).filter(Boolean), all = w.join(' '); let n = 0, near = 0, far = 0; const loads = BOOKS.map((_, i) => book(i + 1));
  loads.forEach(p => p.catch(() => 0)); for (let b = 1; b <= 66; b++) { const d = await loads[b - 1]; if (!alive()) return n; for (let c = 0; c < d.length; c++) for (let v = 0; v < d[c].length; v++) { const t = d[c][v].toLowerCase(); if (t.includes(all) || (w.length > 1 && w.every(x => t.includes(x)))) { n++; const exact = t.includes(all); if (exact ? ++near <= 200 : ++far <= 200) onHit(b, c + 1, v + 1, d[c][v], exact); } } } return n;
}
