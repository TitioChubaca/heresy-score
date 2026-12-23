// Uso local. Não exportar posições, texto ou linhas do tempo privadas.
const { units } = require('../../docs/LEGION_V020_STRUCTURE_SAFE.json');
require('../../scripts/score-alignment-qa.js');

function estimate(unit, durationsMs = [], anchors = null) {
  const words = unit.wordCountApprox;
  if (!Number.isSafeInteger(words) || words <= 0 ||
      !Array.isArray(durationsMs) || durationsMs.some(d => !Number.isSafeInteger(d) || d <= 0))
    throw Error('Contagem ou duração inválida');
  let total = 0;
  const startsMs = durationsMs.map(d => {
    const start = total;
    total += d;
    return start;
  });
  return [135, 145, 165].map(ppm => {
    const minutes = words / ppm;
    const readingMs = Math.round(minutes * 60000);
    const row = { unitId: unit.unitId, ppm, readingMs };
    if (!durationsMs.length) return row;
    const points = anchors?.criticalPoints;
    const result = Array.isArray(points) && points.length && points.every(p =>
      p && Number.isFinite(p.at) && Number.isInteger(p.index)) ?
      globalThis.HSScoreAlignment.check({
        estimatedMinutes: minutes,
        recordingReferences: durationsMs.map(() => ({})),
        editorialPositions: anchors.positions,
        sceneAnchorQA: { criticalPoints: points }
      }, durationsMs.map(d => d / 1000)) : null;
    return { ...row, startsMs, balanceMs: total - readingMs,
      uncoveredMs: Math.max(0, readingMs - total),
      alignment: result?.status ?? 'NOT_TESTED',
      criticalFailed: result?.criticalFailed ?? null };
  });
}
module.exports = { estimate };
if (require.main === module) {
  const rows = units.flatMap(u => estimate(u));
  console.table(rows.map(({unitId, ppm, readingMs}) => {
    const seconds = Math.round(readingMs / 1000);
    return { unitId, ppm, estimate: Math.floor(seconds / 60) + ':' +
      String(seconds % 60).padStart(2, '0') };
  }));
}
