const assert = require('node:assert/strict');
const { estimate } = require('./pace.cjs');
const { units } = require('../../docs/LEGION_V020_STRUCTURE_SAFE.json');
const status = require('../../docs/editorial/LEGION_STATUS.json');
assert.deepEqual(units.map(u => u.unitId), status.units.map(u => u.unitId));
assert.equal(units.flatMap(u => estimate(u)).length, 78);
assert.deepEqual(estimate(units[5]).map(r => r.readingMs), [2400889, 2235310, 1964364]);
for (const bad of [0, -1, NaN, '120000']) assert.throws(() => estimate(units[5], [bad]));

// Casos sintéticos. Dois minutos de desvio mesmo com duração total exata.
const unit = { wordCountApprox: 1450 };
const anchors = { positions: [0, .5], criticalPoints: [{index: 1, at: .5, mode: 'entry'}] };
const drift = estimate(unit, [420000, 180000], anchors)[1];
assert.equal(drift.balanceMs, 0);
assert.equal(drift.criticalFailed, 1);
assert.equal(drift.alignment, 'NARRATIVE_DRIFT');
const exact = estimate(unit, [300000, 300000], anchors);
assert.equal(exact[1].alignment, 'TEMPORALLY_ALIGNED');
assert.ok(exact[0].uncoveredMs > 0);
assert.equal(exact[2].criticalFailed, 1);
const cover = { positions: [0, .5], criticalPoints: [{index: 1, at: .75, mode: 'cover'}] };
assert.equal(estimate(unit, [300000, 300000], cover)[1].criticalFailed, 0);
assert.equal(estimate(unit, [300000, 300000])[1].alignment, 'NOT_TESTED');
