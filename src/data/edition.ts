/**
 * The same code builds two sites. The endless one has no levels, waves, modes or timed stops:
 * every game is one run that slowly gets harder. Set VITE_ENDLESS=1 to build it.
 */
export const ENDLESS = import.meta.env?.VITE_ENDLESS === '1';
