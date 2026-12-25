// One morning at the hub: 10 riders, 2 lifts, 2 spares. Small enough to try every possible choice.
export const M = { lifts: 2, spares: 2, handover: .2 }
export const RIDERS = [
  { at: 8.0, what: 'Flat tyre', kind: 'puncture', hours: .4 }, { at: 8.1, what: 'Throttle cuts out', kind: 'fault', hours: 1.6 }, { at: 8.3, what: 'Flat tyre', kind: 'puncture', hours: .5 }, { at: 8.6, what: 'Brake wire snapped', kind: 'fault', hours: 1.2 }, { at: 9.0, what: 'Motor will not start', kind: 'fault', hours: 2.0 },
  { at: 9.2, what: 'Flat tyre', kind: 'puncture', hours: .3 }, { at: 9.6, what: 'Dead controller', kind: 'fault', hours: 1.8 }, { at: 10.0, what: 'Flat tyre', kind: 'puncture', hours: .4 }, { at: 10.2, what: 'Headlight dead', kind: 'puncture', hours: .3 }, { at: 10.5, what: 'Battery contact burnt', kind: 'fault', hours: 1.5 }]
// give(rider number, state) says true to hand over a spare. Riders who wait are repaired before scooters that nobody waits for.
export function morning(give, riders = RIDERS, m = M, stop = 1e9) {
  const free = Array(m.lifts).fill(0), pool = Array(m.spares).fill(0), jobs = [], line = []; let t = 0
  const work = to => { for (;;) { const k = free[0] <= free[1] ? 0 : 1, from = Math.max(free[k], 0), ready = line.filter(j => j.at <= Math.max(from, t)); let j = ready.sort((a, b) => a.spare - b.spare || a.at - b.at)[0], s = Math.max(free[k], j ? j.at : 0); if (!j) { const n = line.slice().sort((a, b) => a.at - b.at)[0]; if (!n) return; j = n; s = Math.max(free[k], n.at) } if (s > to) return; line.splice(line.indexOf(j), 1); Object.assign(j, { start: s, lift: k, done: s + j.hours }); free[k] = j.done; t = Math.max(t, s); if (j.spare) pool.push(j.done); else j.leave = j.done } }
  for (let i = 0; i < riders.length && i < stop; i++) { const r = riders[i]; work(r.at - 1e-9); const j = { ...r, i, spare: 0 }, ready = pool.filter(x => x <= r.at).length; if (ready && give(i, { ready, jobs })) { j.spare = 1; pool.splice(pool.findIndex(x => x <= r.at), 1); j.leave = r.at + m.handover } jobs.push(j); line.push(j) }
  const at = stop < riders.length ? riders[stop].at : 1e9; work(at); return { jobs, at, ready: pool.filter(x => x <= at).length, lost: jobs.reduce((a, j) => a + ((j.leave ?? at) - j.at), 0) }
}
export function best(riders = RIDERS, m = M) { let b = null; for (let k = 0; k < 1 << riders.length; k++) { const r = morning(i => k >> i & 1, riders, m); if (!b || r.lost < b.lost - 1e-9) b = { lost: r.lost, k, used: r.jobs.map(j => j.spare) } } return b }
