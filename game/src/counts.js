// The title counts, derived from the real data arrays. Never hard-code these in a view.

import { SORTIES, FRONTS, stageCount } from './sortieBoard.js';
import { REFIT_CARDS } from './refitCatalog.js';
import { FEATS } from './featLedger.js';

export const COUNTS = Object.freeze({
  sorties: SORTIES.length,
  stages: stageCount(),
  fronts: FRONTS.length,
  refits: REFIT_CARDS.length,
  feats: FEATS.length,
});

export function countsHealthy() {
  return COUNTS.sorties === 9
    && COUNTS.stages === 18
    && COUNTS.fronts === 3
    && COUNTS.refits === 18
    && COUNTS.feats === 20;
}

export function countsTitle() {
  return `${COUNTS.sorties} sorties, ${COUNTS.stages} stages, ${COUNTS.fronts} storm fronts, ${COUNTS.refits} refits, ${COUNTS.feats} feats`;
}
