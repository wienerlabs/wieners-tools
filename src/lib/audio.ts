"use client";

let shared: AudioContext | null = null;

export function audioContext() {
  shared ??= new AudioContext();
  if (shared.state === "suspended") void shared.resume();
  return shared;
}

export function beep(times = 3, frequency = 880) {
  const context = audioContext();
  const start = context.currentTime + 0.02;
  for (let index = 0; index < times; index += 1) {
    const at = start + index * 0.32;
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.exponentialRampToValueAtTime(0.3, at + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.24);
    oscillator.connect(gain).connect(context.destination);
    oscillator.start(at);
    oscillator.stop(at + 0.26);
  }
}
