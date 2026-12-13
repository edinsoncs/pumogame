import { autoplay } from './sim.mjs';
for (let m = 0; m < 3; m++) for (const mode of ['normal', 'peques']) for (const st of ['good', 'two']) {
  const rs = [7, 1, 99].map(seed => autoplay(m, mode, st, seed));
  console.log(`map${m + 1} ${mode.padEnd(6)} ${st.padEnd(4)}`, rs.map(r => `${r.won ? 'WIN ' : 'lose'} w${r.wave} sl${r.slices} tw${r.towers} ${r.seconds}s`).join(' | '));
}
