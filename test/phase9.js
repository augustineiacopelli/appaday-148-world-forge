// Phase 9 acceptance: hideaways. With hideawaysPerChapter on, the whole page pipeline (overworld, interiors, zones, the
// checks, Final) still passes, and every chapter has a quest-only cave map. Run from test/: node phase9.js
'use strict';
const { boot148, wait } = require('./world');
const results = [];
function check(name, ok, detail) { results.push({ name, ok: !!ok, detail }); }
(async () => {
  const { win } = await boot148();
  const errs = []; win.addEventListener('error', (e) => errs.push(e.message));
  const { Kit, WORLD } = win;
  WORLD.loadFixture('four'); await wait(20);
  const b = Kit.bundle.current(); b.world.seed = 42;
  const h0 = (() => { delete b.world.settings.hideawaysPerChapter; return WORLD.overworld.paramHash(b); })();
  b.world.settings.hideawaysPerChapter = 0; const h00 = WORLD.overworld.paramHash(b);
  b.world.settings.hideawaysPerChapter = 1; const h1 = WORLD.overworld.paramHash(b);
  check('the setting at 0 leaves the world hash as it was before the setting existed, so old worlds are not made stale; on, it changes it', h0 === h00 && h1 !== h0, [h0, h00, h1]);
  WORLD.overworld.apply(); Kit.bundle.touch('t'); WORLD.interiors.apply(); WORLD.zones.apply();
  const res = Kit.refreshValidation();
  const chs = b.charter.sections.chapters.length, dg = Object.values(b.world.records.dgn_ || {}), hide = dg.filter((d) => /hideaway/.test(d.role || d.key || ''));
  check('one hideaway site per chapter is in the world records', hide.length === chs, [hide.length, chs, dg.map((d) => d.role)]);
  check('each hideaway has its interior map', hide.every((d) => Array.isArray(d.maps) && d.maps.length >= 1 && d.maps.every((m) => b.world.records.map_[m])));
  check('the world validates with no errors and no broken references', !res.errors.length && !res.broken.length, res.errors.slice(0, 2).concat(res.broken.slice(0, 2)));
  check('Final is not blocked', WORLD.finalBlock(b) === null, WORLD.finalBlock(b));
  check('no page errors', !errs.length, errs.slice(0, 3));
  // The Start card has the switch.
  Kit.bundle.load(win.WORLD_DEMO.fixture('demo')); await wait(10);
  Kit.go('start'); await wait(20);
  const d = win.document, card = () => Array.prototype.find.call(d.querySelectorAll('#ws .w8-prog'), Boolean);
  const sw = () => Array.prototype.find.call(card().querySelectorAll('label.switch'), (l) => /Hideaways/.test(l.textContent));
  const b2 = () => Kit.bundle.current();
  check('the Progression card has a Hideaways switch, off by default, and the setting is absent', !!sw() && !sw().querySelector('input').checked && b2().world.settings.hideawaysPerChapter === undefined);
  sw().querySelector('input').checked = true; sw().querySelector('input').dispatchEvent(new win.Event('change', { bubbles: true })); await wait(30);
  check('turning it on sets one hideaway per chapter', b2().world.settings.hideawaysPerChapter === 1);
  WORLD.progression.apply(b2());
  check('laying out again then adds the hideaway nodes', WORLD.progression.graph(b2()).nodes.some((n) => /^hideaway/.test(n.role)));
  sw().querySelector('input').checked = false; sw().querySelector('input').dispatchEvent(new win.Event('change', { bubbles: true })); await wait(30);
  check('turning it off removes the setting again', b2().world.settings.hideawaysPerChapter === undefined);
  const pass = results.filter((x) => x.ok).length;
  results.forEach((x) => console.log((x.ok ? 'PASS ' : 'FAIL ') + x.name + (x.ok ? '' : '  ' + String(JSON.stringify(x.detail)).slice(0, 600))));
  console.log('\n' + pass + ' of ' + results.length + ' passed');
  process.exit(pass === results.length ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(1); });
