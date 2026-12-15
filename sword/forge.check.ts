// Run: yarn run check — fails if the name list, odds table, roll judging, checkpoints, or save signing breaks.
import { boostedSuccess, checkpoint, enhance, frenzySuccess, GREAT_CHANCE, MAX_LEVEL, NAMES, odds, pack, unpack } from './forge.ts';

const assert = (ok: boolean, msg: string) => {
  if (!ok) {
    throw new Error(msg);
  }
};

assert(NAMES.length === MAX_LEVEL + 1, 'one name per level');

for (let n = 0; n < MAX_LEVEL; n++) {
  const o = odds(n);
  assert(o.success > 0 && o.success + o.destroy <= 1000, `+${n}: odds out of range`);
  if (n > 0) {
    assert(o.success <= odds(n - 1).success, `+${n}: success must not rise`);
    assert(o.destroy >= odds(n - 1).destroy, `+${n}: destroy must not fall`);
  }
  const s = odds(n).success / 1000;
  const d = odds(n).destroy / 1000;
  assert(enhance(n, () => 0).level === n + 1, `+${n}: lowest roll must succeed`);
  assert(enhance(n, () => s - 1e-9).outcome === 'success', `+${n}: roll just under success`);
  const after = enhance(n, () => s + 1e-9);
  assert(after.outcome === (d > 0 ? 'destroy' : o.drop ? 'drop' : 'fail'), `+${n}: roll just over success`);
  const worst = enhance(n, () => 0.999999);
  assert(worst.outcome === (o.drop ? 'drop' : 'fail') && worst.level === (o.drop ? n - 1 : n), `+${n}: highest roll`);
  if (d > 0) {
    assert(enhance(n, () => s + d / 2).level === checkpoint(n), `+${n}: destroy drops to its checkpoint`);
  }
}
assert(!odds(0).drop && odds(10).drop && !odds(30).drop, 'drop only in +10..+29');
assert(odds(29).destroy === 0 && odds(30).destroy === 2 && odds(99).destroy === 140, 'destroy 0.2% at +30 up to 14% at +99');
assert(checkpoint(30) === 30 && checkpoint(39) === 30 && checkpoint(47) === 40 && checkpoint(99) === 90, 'checkpoint is the first level of the sword family');
assert(enhance(99, () => odds(99).success / 1000 + 0.001).outcome === 'destroy' && enhance(99, () => odds(99).success / 1000 + 0.001).level === 90, '+99 destroy drops to +90');

const saved = { level: 42, best: 57, tries: 900, broken: 3 };
const packed = pack(saved);
assert(JSON.stringify(unpack(packed)) === JSON.stringify(saved), 'pack/unpack round trip');
assert(!packed.includes('42'), 'packed value must not show the level in plain text');
assert(unpack(null) === null && unpack('') === null && unpack('{"level":100}') === null, 'old or empty saves are rejected');
const [raw] = packed.split('.');
const forged = btoa(JSON.stringify([100, 100, 900, 3]));
assert(unpack(`${forged}.${packed.split('.')[1]}`) === null, 'edited value with old signature is rejected');
assert(unpack(`${raw}.x`) === null, 'bad signature is rejected');
assert(unpack(pack({ level: 100, best: 100, tries: 5, broken: 0 })) === null, 'level above tries x3 is rejected');
assert(unpack(pack({ level: 3, best: 3, tries: 1, broken: 0 })) !== null, 'one great success (+3 in one try) is kept');

for (let n = 0; n < MAX_LEVEL; n++) {
  const o = odds(n);
  assert(frenzySuccess(n, 0) === o.success, `+${n}: no taps, no boost`);
  assert(frenzySuccess(n, 10) >= o.success && frenzySuccess(n, 1000) <= Math.min(Math.round(o.success * 1.5), 1000 - o.destroy), `+${n}: boost capped at x1.5`);
  assert(frenzySuccess(n, 1000) + o.destroy <= 1000, `+${n}: boost leaves destroy odds alone`);
}
const rolls = (...v: number[]) => () => v.shift()!;
assert(enhance(5, rolls(0, 0)).outcome === 'success', 'no great success outside frenzy');
assert(enhance(5, rolls(0, GREAT_CHANCE - 1e-9), 0).level === 8, 'great success is +3');
assert(enhance(5, rolls(0, GREAT_CHANCE + 1e-9), 0).level === 6, 'plain success in frenzy is +1');
assert(enhance(98, rolls(0, 0), 0).level === MAX_LEVEL, 'great success stops at max');
assert(enhance(90, rolls(odds(90).success / 1000 + 0.05, 0.99), 25).outcome === 'success', 'taps turn a near miss into success');
assert(unpack(pack({ level: 101, best: 101, tries: 999, broken: 0 })) === null, 'level above max is rejected');

for (let n = 0; n < MAX_LEVEL; n++) {
  const o = odds(n);
  assert(boostedSuccess(n, 0, 0) === o.success, `+${n}: no fails, no pity`);
  assert(boostedSuccess(n, 0, 3) >= boostedSuccess(n, 0, 2), `+${n}: pity grows with fails`);
  assert(boostedSuccess(n, 0, 1000) <= Math.min(o.success * 2, 1000 - o.destroy), `+${n}: pity capped at x2`);
  assert(boostedSuccess(n, 1000, 1000) + o.destroy <= 1000, `+${n}: pity and taps leave destroy odds alone`);
}
assert(boostedSuccess(50, 0, 5) === Math.round(odds(50).success * 1.5), 'five fails give +50% of base');
assert(enhance(50, () => odds(50).success / 1000 + 0.01, null, 5).outcome === 'success', 'pity turns a near miss into success');
