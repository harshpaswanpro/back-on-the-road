import { $, calm, r0, makeStage, makeSound, veil } from './stage.js'
import { makeGarage, LIFT, YARD, SPARE, BENCH } from './garage.js'
import D from './data.json'
import { play } from './model.js'
import { morning, best, RIDERS, M } from './morning.js'

const C = D.config, NAME = { order: 'Repair in order', quick: 'Quick repairs first', spare: 'Hand over a spare', early: 'Spare, and call in early' }, BLUE = '#2f74c0', GREEN = '#2f9e5b', AMBER = '#f2a92c', RED = '#d23a24', HAT = ['#f2b42c', '#d23a24', '#2f74c0', '#f4efe2', '#23262b', '#2f9e5b', '#e87a2a']
const st = makeStage($('gl'), 'hub.jpg'), snd = makeSound($('sound')); let H = null, mode = 'intro', give = [], n = 0, out = null, S = { rule: 'spare', standby: 10, techs: 3 }, cache = {}, clock = 9, old = -1
const tall = () => innerWidth < innerHeight, hh = t => { const m = Math.round(t * 60); return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}` }, hours = h => h < 1 ? `${Math.round(h * 60)} minutes` : `${h.toFixed(1)} hours`
const VIEW = { intro: () => tall() ? [[-.5, 1.7, 9.4], [.6, .6, -3], 62] : [[.6, 1.75, 8.6], [-1.9, 1.75, -3], 54], play: () => tall() ? [[-.6, 2, 7.6], [-.7, -.5, -2], 66] : [[-1.7, 1.75, 5.7], [.9, 1, -3.2], 58], end: () => tall() ? [[-1, 3.2, 10], [0, -1.4, -2], 66] : [[-3.4, 2.7, 7.6], [2.2, .7, -3.2], 56], cmp: () => tall() ? [[-1, 7.5, 17], [-.4, -4.6, -2], 66] : [[-.4, 6.6, 12.4], [.7, -1.5, -2.4], 58] }
const show = m => { for (const k of ['intro', 'ticket', 'cmp']) $(k).hidden = k !== m; st.pins([]) }, goto = (v, s = 1.6, w = .15) => { mode = v; st.fly(...VIEW[v](), s, w) }, dress = (a, b) => { if (!H) return; H.bikes(a); H.helmets(b); st.shadows() }
const spare = k => { const [x, z] = SPARE(k); return [x, .06, z, 0, GREEN, .06] }, sit = (k, c) => { const [x, y, z] = BENCH(k); return [x, y, z, .3 * r0(k) - .1, HAT[c % 7]] }

// ---------- one morning ----------
function begin() { give = []; n = 0; show('ticket'); snd.room(.06, 700); goto('play', mode === 'intro' ? 1.6 : 1); step() }
const state = () => morning(i => give[i], RIDERS, M, n)
function yard(s, rider) {
  const now = s.at, bikes = [], hats = [], pins = []; let q = 0, w = 0
  for (const j of s.jobs) { const fixing = j.start != null && j.start <= now && j.done > now, wait = !j.spare && (j.leave ?? 1e9) > now; if (fixing) { bikes.push([LIFT[j.lift], .66, -4.5, 0, j.spare ? AMBER : RED]); pins.push({ at: [LIFT[j.lift], 2.05, -4.5], html: `ready ${hh(j.done)}`, cls: 'tag' }) } else if (!(j.done <= now)) { const [x, z] = YARD(q++); bikes.push([x, 0, z, 0, j.spare ? AMBER : RED, .06]) } if (wait) hats.push(sit(w++, j.i)) }
  for (let k = 0; k < s.ready; k++) bikes.push([2.35 + k * .8, 0, -1.7, -.35, GREEN, .06]); if (rider) bikes.push(tall() ? [.4, 0, 2.4, 2.5, RED, .06] : [.15, 0, 1.7, 2.5, RED, .06]); dress(bikes, hats); if (w) pins.push({ at: [-6, 1.2, 2.75], html: `${w} ${w === 1 ? 'rider waits' : 'riders wait'}`, cls: 'tag' }); pins.push({ at: [2.75, 1.75, -1.7], html: `${s.ready} ${s.ready === 1 ? 'spare' : 'spares'}`, cls: `tag ${s.ready ? 'ok' : 'red'}` }); st.pins(pins)
}
function step() {
  if (n >= RIDERS.length) return finish(); const r = RIDERS[n], s = state(); yard(s, r); const line = s.jobs.filter(j => !(j.start <= s.at)).length
  $('no').textContent = `Rider ${n + 1} of 10`; $('now').textContent = hh(r.at); $('who').textContent = r.what; $('msg').textContent = `This repair takes about ${hours(r.hours)}. A spare comes back to you only when the broken scooter is fixed.`; $('more').innerHTML = `<dl><div><dt>Spares ready</dt><dd>${s.ready}</dd></div><div><dt>In the line</dt><dd>${line}</dd></div><div><dt>Hours lost</dt><dd>${s.lost.toFixed(1)}</dd></div></dl>`
  $('acts').innerHTML = `<button class="go" id="yes" ${s.ready ? '' : 'disabled'}>Give a spare</button><button id="no2">Ask to wait</button>`; $('yes').onclick = () => pick(1); $('no2').onclick = () => pick(0); (s.ready ? $('yes') : $('no2')).focus({ preventScroll: true })
}
function pick(v) { give[n++] = v; v ? snd.good() : snd.tone([392], 'sine'); step() }
function finish() {
  out = morning(i => give[i]); const b = best(), g = morning(() => 1), w = morning(() => 0), rows = [['You', out.lost, 1], ['Best possible', b.lost], ['Spare for whoever comes first', g.lost], ['Everyone waits', w.lost]].sort((a, z) => a[1] - z[1] || (z[2] ?? 0) - (a[2] ?? 0)); goto('end', 2); dress([spare(0), spare(1)], []); st.pins([])
  $('no').textContent = 'End of the morning'; $('now').textContent = ''; $('who').textContent = `${out.lost.toFixed(1)} hours lost`; $('msg').textContent = out.lost < b.lost + .05 ? 'Nobody could do better with two spares.' : `The best plan gave spares to riders ${b.used.map((x, i) => x ? i + 1 : 0).filter(Boolean).join(', ').replace(/, (\d+)$/, ' and $1')}. Holding a spare back for a longer wait can beat using it at once.`
  $('more').innerHTML = `<table>${rows.map(r => `<tr class="${r[2] ? 'me' : ''}"><td>${r[0]}</td><td>${r[1].toFixed(1)} h</td></tr>`).join('')}</table>`; $('acts').innerHTML = '<button class="go" id="next">See a hub for 1,000 riders</button><button id="again">Try again</button>'; $('next').onclick = compare; $('again').onclick = begin; $('next').focus({ preventScroll: true })
}

// ---------- the hub for 1,000 riders ----------
const row = k => D.table[`${k}-${k === 'spare' || k === 'early' ? S.standby : 0}-${S.techs}`]
function compare() { const f = () => { show('cmp'); goto('cmp', mode === 'intro' ? 2 : 0, .3); snd.room(.07, 600); clock = 11; table() }; mode === 'intro' ? f() : veil(f) }
function table() {
  const N = Math.round, b = row('order'), s = row(S.rule), cut = N(100 * (1 - s.lost / b.lost)), less = cut > 1 ? `Riders lose ${cut}% fewer hours than with plain repairs in order.` : 'That changes almost nothing here.'; old = -1
  $('tabs').innerHTML = Object.keys(NAME).map(k => { const r = row(k); return `<button data-r="${k}" aria-pressed="${k === S.rule}"><span>${NAME[k]}</span><b>${N(r.lost)} hours</b><span>lost a day, with ${N(r.stopped)} stops</span></button>` }).join(''); $('tabs').querySelectorAll('button').forEach(e => e.onclick = () => { S.rule = e.dataset.r; table(); $('tabs').querySelector(`[data-r=${S.rule}]`).focus() })
  $('say').textContent = { order: `Each rider waits for the same scooter to be repaired, first come first served. A stop costs a rider ${b.each.toFixed(1)} earning hours on average.`, quick: `A puncture jumps ahead of a motor fault. ${less}`, spare: S.standby ? `The rider leaves with a spare in about ten minutes, and the repair happens later. ${less}${S.techs === 2 ? ' With only two technicians, repairs pile up and the spares run out.' : ''}` : 'With no spares at the hub, this is the same as repairing in order.', early: S.standby ? `Every morning a score picks scooters that look worn, and swaps them for a spare before they stop. ${less}` : 'With no spares, there is nothing to swap, so no scooter is called in.' }[S.rule]
  const L = D.standby, i = L.indexOf(S.standby); $('knobs').innerHTML = [['standby', 'Spares', S.standby, i > 0, i < L.length - 1], ['techs', 'Technicians', S.techs, S.techs > 2, S.techs < 4]].map(([k, l, v, a, z]) => `<div><span>${l}</span><button data-k="${k}" data-d="-1" aria-label="Fewer ${l.toLowerCase()}" ${a ? '' : 'disabled'}>−</button><b>${v}</b><button data-k="${k}" data-d="1" aria-label="More ${l.toLowerCase()}" ${z ? '' : 'disabled'}>+</button></div>`).join('')
  $('knobs').querySelectorAll('button').forEach(e => e.onclick = () => { const { k, d } = e.dataset; k === 'standby' ? S.standby = L[i + +d] : S.techs += +d; table(); ($('knobs').querySelector(`[data-k=${k}][data-d="${d}"]:not(:disabled)`) ?? $('knobs').querySelector(`[data-k=${k}]:not(:disabled)`)).focus() }); if (H) hub(true)
}
function hub(force) {
  const c = { ...C, standby: S.standby, technicians: S.techs }, run = cache[[S.rule, S.standby, S.techs]] ??= play(c, S.rule, 1, D.score), t = 33 * 24 + clock, q = Math.floor(clock * 6); if (q === old && !force) return; old = q
  const near = run.jobs.filter(j => j.ready <= t && ((j.done ?? 1e9) > t || (j.back ?? 1e9) > t)), fix = near.filter(j => j.start <= t && j.done > t), line = near.filter(j => (j.start ?? 1e9) > t), wait = near.filter(j => (j.back ?? 1e9) > t && j.kind !== 'early'); let pool = 0; for (const [a, k] of run.pools) { if (a > t) break; pool = k }
  const bikes = fix.slice(0, 4).map(j => [LIFT[j.tech], j.tech < 3 ? .66 : 0, -4.5, 0, j.kind === 'early' ? BLUE : RED]); line.slice(0, 48).forEach((j, i) => { const [x, z] = YARD(i); bikes.push([x, 0, z, 0, j.kind === 'early' ? BLUE : j.part ? '#9a8f86' : RED, .06]) }); for (let i = 0; i < Math.min(20, pool); i++) bikes.push(spare(i)); dress(bikes, wait.slice(0, 14).map((j, i) => sit(i, j.i)))
  st.pins([{ at: [-6, 1.35, 3], html: `${wait.length} ${wait.length === 1 ? 'rider waits' : 'riders wait'}`, cls: `tag ${wait.length > 3 ? 'red' : ''}` }, { at: [-2.4, 1.75, -.9], html: `${line.length} to repair`, cls: 'tag' }, { at: [8.6, 1.9, -3.4], html: `${pool} ${pool === 1 ? 'spare' : 'spares'}`, cls: `tag ${pool ? 'ok' : 'red'}` }, { at: [.2, 5.2, -1.4], html: hh(clock), cls: 'tag' }])
}
st.frame = (now, dt) => { if (H && mode === 'cmp' && !calm) { clock += dt * .35; if (clock > 19.8) clock = 9; hub() } }
st.resized = () => { if (H && st.home) { st.fly(...VIEW[mode](), 0, .15); if (mode === 'play' && !$('ticket').hidden) yard(state(), 1) } }
$('start').onclick = begin; $('skip').onclick = compare; $('about').onclick = () => $('info').showModal(); $('shut').onclick = () => $('info').close(); st.free = .6
document.fonts.load('800 40px Head').finally(() => { if (st.gl) { H = makeGarage(); st.scene(H.scene, { exposure: .86, bloom: .1, threshold: 1.4, vignette: .35 }); dress([[LIFT[0], .66, -4.5, 0, RED], [LIFT[1], .66, -4.5, 0, AMBER], [1.7, 0, 2.6, 2.4, BLUE, .06], ...[0, 1, 2, 3, 4, 5].map(spare), ...[0, 1, 2, 3].map(i => { const [x, z] = YARD(i); return [x, 0, z, 0, i % 2 ? RED : AMBER, .06] })], [0, 1, 3].map(i => sit(i, i))) } st.start(); st.fly(...VIEW.intro(), 0, .4); if (H) { st.bake(H.scene, H.room, [0, 1.5, 3], .4); st.shadows() } })
window.__go = { begin, pick, compare }
