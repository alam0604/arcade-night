/** The one state machine every cabinet uses. Unknown events leave the state alone. */
export type Phase = 'brief' | 'playing' | 'paused' | 'over';
export type PhaseEvent = 'start' | 'pause' | 'resume' | 'finish' | 'restart' | 'hidden' | 'brief';

const TABLE: Record<Phase, Partial<Record<PhaseEvent, Phase>>> = {
  brief: { start: 'playing' },
  playing: { pause: 'paused', hidden: 'paused', finish: 'over', restart: 'playing' },
  paused: { resume: 'playing', restart: 'playing', brief: 'brief' },
  over: { restart: 'playing', brief: 'brief' },
};
export const nextPhase = (p: Phase, e: PhaseEvent): Phase => TABLE[p][e] ?? p;
