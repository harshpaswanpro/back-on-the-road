// The same model as src/hub/model.py. tests/test_hub.py checks that both give the same day.
export const RULES = ['order', 'quick', 'spare', 'early']
const { min, max, exp, log, sqrt, cos, PI, floor } = Math
const rng = seed => { let s = Number(BigInt(seed) * 2654435761n & 0xFFFFFFFFn) >>> 0; const u = () => { s = s + 0x6D2B79F5 >>> 0; let t = Math.imul(s ^ s >>> 15, s | 1); t = (t ^ t + Math.imul(t ^ t >>> 7, t | 61)) >>> 0; return ((t ^ t >>> 14) >>> 0) / 4294967296 }; return { u, n: () => { const a = u(), b = u(); return sqrt(-2 * log(1 - a)) * cos(2 * PI * b) } } }
export function lost(c, a, b) { const [s, e] = c.ride; let x = 0; for (let d = floor(a / 24); d <= floor(b / 24); d++) x += max(0, min(b, d * 24 + e) - max(a, d * 24 + s)); return x }
const openFrom = (c, t) => { const d = floor(t / 24), h = t - d * 24; return h < c.open[0] ? d * 24 + c.open[0] : h >= c.open[1] ? (d + 1) * 24 + c.open[0] : t }
export function play(c, rule, seed, w, days = c.days) {
  const useSpare = rule === 'spare' || rule === 'early', spare = useSpare ? c.standby : 0, n = c.riders + spare, rp = c.repair, pace = [], wear = []
  for (let i = 0; i < n; i++) { pace.push(c.wear[0] * exp(c.wear[1] * rng(seed * 1000003 + i).n())); wear.push(pace[i] * 25 * rng(seed * 2000003 + i).u()) }
  const using = new Set(Array.from({ length: c.riders }, (_, i) => i)), pool = Array.from({ length: spare }, (_, i) => c.riders + i), free = Array(c.technicians).fill(0), todo = [], waiting = [], jobs = [], heap = [], pools = [[0, spare]]; let k = 0
  const less = (a, b) => a[0] < b[0] || a[0] === b[0] && a[1] < b[1]
  const push = (t, what, j) => { heap.push([t, ++k, what, j]); let i = heap.length - 1; while (i) { const p = i - 1 >> 1; if (!less(heap[i], heap[p])) break; [heap[i], heap[p]] = [heap[p], heap[i]]; i = p } }
  const pop = () => { const top = heap[0], x = heap.pop(); if (heap.length) { heap[0] = x; let i = 0; for (;;) { let m = i; for (const q of [2 * i + 1, 2 * i + 2]) if (q < heap.length && less(heap[q], heap[m])) m = q; if (m === i) break; [heap[i], heap[m]] = [heap[m], heap[i]]; i = m } } return top }
  const key = j => [rule === 'quick' ? j.hours : 0, +(j.kind === 'early'), j.ready, j.id], before = (a, b) => { const x = key(a), y = key(b); for (let i = 0; i < 4; i++) if (x[i] !== y[i]) return x[i] < y[i]; return false }
  const staff = t => { while (todo.length) { let m = 0; for (let x = 1; x < free.length; x++) if (free[x] < free[m]) m = x; if (free[m] > t || openFrom(c, t) !== t) return; let b = 0; for (let x = 1; x < todo.length; x++) if (before(todo[x], todo[b])) b = x; const j = todo.splice(b, 1)[0]; Object.assign(j, { start: t, tech: m, done: t + j.hours }); free[m] = j.done; push(j.done, 'done', j) } }
  const hand = t => { while (waiting.length && pool.length && openFrom(c, t) === t) { const j = waiting.shift(), i = pool.shift(); j.back = t + c.handover; using.add(i) } }
  for (let d = 0; d < days; d++) {
    push(d * 24 + c.open[0], 'open', null); const score = []
    for (const i of [...using].sort((a, b) => a - b)) {
      const r = rng(seed * 7919 + d * 4001 + i * 104729); wear[i] += pace[i]; const a = r.u(), b = r.u(), p = min(.6, c.fault.base * exp(c.fault.wear * wear[i])), kind = a < c.puncture ? 'puncture' : a < c.puncture + p ? 'fault' : null, s = [wear[i] + c.signal_noise[0] * r.n(), wear[i] + c.signal_noise[1] * r.n()]
      if (kind) { const t = d * 24 + c.ride[0] + b * (c.ride[1] - c.ride[0]), far = c.rescue[0] + r.u() * (c.rescue[1] - c.rescue[0]), j = { id: jobs.length, i, kind, stop: t, ready: openFrom(c, t + far), hours: rp[kind] * exp(rp.spread * r.n()), part: kind === 'fault' && r.u() < c.no_part }; jobs.push(j); push(t, 'stop', j) }
      else if (rule === 'early' && w) score.push([w[0] + w[1] * s[0] + w[2] * s[1], i, b])
    }
    score.sort((a, b) => b[0] - a[0]).slice(0, c.call_in).forEach(([q, i, b]) => { if (q > w[3]) { const t = d * 24 + 10 + b * 7; push(t, 'call', { i, kind: 'early', stop: t, ready: t, hours: rp.early * exp(rp.spread * (b - .5)), part: false }) } })
    while (heap.length && heap[0][0] < (d + 1) * 24) {
      const [t, , what, j] = pop()
      if (what === 'stop') { using.delete(j.i); push(j.ready, 'in', j) }
      else if (what === 'call') { if (!pool.length || !using.has(j.i)) continue; j.id = jobs.length; jobs.push(j); using.delete(j.i); using.add(pool.shift()); j.back = t + c.handover; todo.push(j) }
      else if (what === 'in') { if (spare) waiting.push(j); if (j.part) { j.shelf = t + 24 * c.part_days; push(openFrom(c, j.shelf), 'part', j) } else todo.push(j) }
      else if (what === 'part') todo.push(j)
      else if (what === 'done') { if (j.kind !== 'puncture') wear[j.i] = 0; if (spare) pool.push(j.i); else { j.back = openFrom(c, t); using.add(j.i) } }
      hand(t); staff(t); pools.push([t, pool.length])
    }
  }
  const end = days * 24; for (const j of jobs) j.lost = lost(c, j.stop, min(j.back ?? end, end)); return { jobs, pools }
}
