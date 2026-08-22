"use client";

/**
 * Message sounds, synthesized with the Web Audio API instead of shipping an
 * audio asset — zero bytes over the wire, no licensing concerns, and no
 * autoplay-policy surprises from a hidden <audio> element.
 *
 * Browsers block audio (including AudioContext) from making sound until the
 * user has interacted with the page at least once. `unlockAudio` is wired
 * up to the first pointerdown/keydown in RealtimeBridge so playback works
 * for the rest of the session without a jarring "autoplay blocked" failure.
 */

let audioCtx: AudioContext | null = null;
let unlocked = false;

function getContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  if (!audioCtx) audioCtx = new Ctor();
  return audioCtx;
}

/** Call once, from a real user gesture, to satisfy browser autoplay policy. */
export function unlockAudio() {
  if (unlocked) return;
  const ctx = getContext();
  if (!ctx) return;
  if (ctx.state === "suspended") ctx.resume().catch(() => {});
  unlocked = true;
}

interface Tone {
  freq: number;
  start: number;
  duration: number;
  gain: number;
  type?: OscillatorType;
}

function playTones(tones: Tone[]) {
  const ctx = getContext();
  if (!ctx) return;
  if (ctx.state === "suspended") ctx.resume().catch(() => {});

  const now = ctx.currentTime;
  for (const tone of tones) {
    const osc = ctx.createOscillator();
    const gainNode = ctx.createGain();
    osc.type = tone.type ?? "sine";
    osc.frequency.setValueAtTime(tone.freq, now + tone.start);

    const peak = now + tone.start + 0.012;
    const end = now + tone.start + tone.duration;
    gainNode.gain.setValueAtTime(0, now + tone.start);
    gainNode.gain.linearRampToValueAtTime(tone.gain, peak);
    gainNode.gain.exponentialRampToValueAtTime(0.001, end);

    osc.connect(gainNode);
    gainNode.connect(ctx.destination);
    osc.start(now + tone.start);
    osc.stop(end + 0.02);
  }
}

/** Soft two-note "pop" for an incoming message — mirrors the familiar messenger cue without copying one. */
export function playIncomingSound() {
  playTones([
    { freq: 740, start: 0, duration: 0.09, gain: 0.16 },
    { freq: 988, start: 0.07, duration: 0.12, gain: 0.14 },
  ]);
}

/** A single, quieter blip for a message you just sent. */
export function playOutgoingSound() {
  playTones([{ freq: 520, start: 0, duration: 0.06, gain: 0.1 }]);
}

/** Light double-tick for reconnect / restored-connection feedback. */
export function playConnectedSound() {
  playTones([
    { freq: 660, start: 0, duration: 0.05, gain: 0.08 },
    { freq: 880, start: 0.05, duration: 0.07, gain: 0.08 },
  ]);
}
