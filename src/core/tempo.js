// One clock for the music and the waves. Beats per minute per world, and how often a wave leaves a bell.
export const BPM = [96, 88, 120, 112, 80];
export function waves(world, fast) {
  const quick = BPM[world] > 100;
  return fast ? { spb: 60 / BPM[world], every: quick ? 8 : 6, bar: 2, speed: 5.2, hold: 3.6 } : { spb: 60 / BPM[world], every: quick ? 12 : 8, bar: 4, speed: 3.4, hold: 4.8 };
}
export const PHRASES = 16, REACH_OUT = 34; // waves in a full song (each carries two short phrases, one bar); how far a wave travels
