// Screen router: one 1024x640 canvas, four views, no DOM panels.
import { PALETTE, VIEW } from './config.js';
import { drawTitle } from './titleView.js';
import { drawFlight } from './flightView.js';
import { drawTurnaround } from './turnaroundView.js';
import { drawDebrief } from './debriefView.js';

export function createRenderer(canvas) {
  canvas.width = VIEW.width;
  canvas.height = VIEW.height;
  const ctx = canvas.getContext('2d', { alpha: false });
  function draw(state, pointer = null) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    ctx.fillStyle = PALETTE.navy;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    if (state.screen === 'title') drawTitle(ctx, state);
    else if (state.screen === 'flight') drawFlight(ctx, state);
    else if (state.screen === 'turnaround') drawTurnaround(ctx, state, pointer);
    else if (state.screen === 'debrief-final' || state.screen === 'debrief-sortie') drawDebrief(ctx, state);
    else drawTitle(ctx, state);
  }
  return { draw, ctx };
}
