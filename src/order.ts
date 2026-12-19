import type { Song, Chart } from './model.ts'
export function sortKeyOf(songs: Song[], cs: Chart[], k: number, s: number): number[] {
  const c = cs[k],
    m = songs[c.i]
  const tail = [m.sk, m.pos, -c.b, c.d, k]
  switch (s) {
    case 0:
      return [m.pos, -c.b, c.d, k]
    case 1:
      return [c.l, c.ds ?? 999, ...tail]
    case 2:
      return [+c.date, ...tail]
    case 3:
      return [m.bpm, ...tail]
  }
  throw new Error('Unsupported sort')
}
export function compare(a: number[], b: number[]) {
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return a[i] - b[i]
  return 0
}
