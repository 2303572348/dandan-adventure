import type { GameAudioEvents, GameState, PersistentProgress, PlayerState } from './types';
import { gatePosition, TRIALS } from './trialCourses';
import { GHOST_LIMIT, readTrialRecord, submitTrial, type TrialRecord } from './trialRecords';

export interface TimeTrial extends TrialRecord {
  course: number;
  returnProgress: PersistentProgress;
  previous: TrialRecord | null;
  improved: boolean;
  saved: boolean;
  falls: number;
  feedback: 'rescue' | 'split' | null;
  feedbackUntil: number;
}

export function makeTrial(course: number, returnProgress: PersistentProgress): TimeTrial {
  return {
    course, returnProgress, previous: readTrialRecord(course), improved: false, saved: false, falls: 0,
    ticks: 0, splits: [], ghost: [], feedback: null, feedbackUntil: 0,
  };
}

export function recordPosition(run: TimeTrial, p: PlayerState) {
  if (run.ghost.length >= GHOST_LIMIT || run.ghost[run.ghost.length - 1]?.[0] === run.ticks) return;
  const pose = p.dashTimer > 0 ? 13 : !p.onGround ? (p.vy < 0 ? 3 : 4)
    : Math.abs(p.vx) > 10 ? 5 + Math.floor(p.animTime * 15) % 8 : 1;
  run.ghost.push([run.ticks, Math.round(p.x + p.w / 2), Math.round(p.y + p.h), pose * p.facing]);
}

export function rescueRunner(s: GameState, audio: GameAudioEvents) {
  const run = s.trial!;
  const p = s.player;
  const last = TRIALS[run.course].bells[run.splits.length - 1];
  const pad = last ? gatePosition(last) : { x: 55, y: 202 };
  const x = pad.x - p.w / 2, y = pad.y + 22 - p.h;
  Object.assign(p, {
    x, y, lastSafeX: x, lastSafeY: y, onGround: true, vx: 0, vy: 0, facing: 1, canJettJump: true,
    canAirDash: true, dashTimer: 0, dashCooldown: 0, dodgeAvailable: false, dashAfterimages: [],
    liftTimer: 0, bufferedDash: null, jumpBufferTimer: 0, coyoteTimer: 0,
  });
  Object.assign(s.cat, {
    x: x - 15, y: y + p.h - s.cat.h, facing: 1, teamMove: null, mood: 'calm', afterimages: [],
    vx: 0, vy: 0, onGround: true, idleAction: 'none',
  });
  run.falls++;
  run.ticks += 120;
  run.feedback = 'rescue';
  run.feedbackUntil = run.ticks + 78;
  recordPosition(run, p);
  audio.catMeow = true;
}

export function checkTrialGate(s: GameState, audio: GameAudioEvents) {
  const run = s.trial!;
  const p = s.player;
  const route = TRIALS[run.course];
  const { x, y } = gatePosition(route.bells[run.splits.length]);
  const dx = p.x + p.w / 2 - x, dy = p.y + p.h / 2 - y;
  // The luminous ring is a forgiving target, including its edges. The flat
  // base allows running under the bell on its landing without a tiny hop.
  if (Math.abs(dx) <= 21 && Math.abs(dy) <= 26 && Math.abs(dx) + Math.abs(dy) <= 40) {
    run.splits.push(run.ticks);
    run.feedback = 'split';
    run.feedbackUntil = run.ticks + 61;
    p.canAirDash = true;
    p.canJettJump = true;
    p.dashCooldown = 0;
    audio.windChime = true;
    for (let i = 0; i < 20; i++) {
      const a = Math.PI * i / 10;
      s.particles.push({
        x, y, vx: Math.cos(a) * (i % 2 ? 60 : 89), vy: Math.sin(a) * 73 - 23, size: i % 3 ? 2 : 1,
        color: i % 3 ? '#ffdf67' : '#89fff4', life: .46, maxLife: .46, gravity: 82, glow: true,
      });
    }
    if (run.splits.length === route.bells.length) {
      recordPosition(run, p);
      Object.assign(run, submitTrial(run.course, run));
      s.mode = 'trial_finish';
      audio.stageClear = true;
    }
  }
  if (run.ticks % 5 === 0) recordPosition(run, p);
}
