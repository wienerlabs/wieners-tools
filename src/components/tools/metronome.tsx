"use client";

import { useEffect, useRef, useState } from "react";
import { Hand, Play, Square } from "lucide-react";
import type { Locale } from "@/lib/i18n";
import type { ToolDefinition, ToolI18n } from "@/lib/tools/types";
import { FieldRow, NumberInput, OptionsPanel, Slider, Toggle } from "@/components/options-panel";
import { audioContext } from "@/lib/audio";

function click(context: AudioContext, at: number, accent: boolean) {
  const oscillator = context.createOscillator();
  const gain = context.createGain();
  oscillator.frequency.value = accent ? 1600 : 1000;
  gain.gain.setValueAtTime(0.0001, at);
  gain.gain.exponentialRampToValueAtTime(accent ? 0.6 : 0.35, at + 0.002);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.05);
  oscillator.connect(gain).connect(context.destination);
  oscillator.start(at);
  oscillator.stop(at + 0.06);
}

export default function MetronomeTool({ i18n }: { locale: Locale; tool: ToolDefinition; i18n: ToolI18n }) {
  const opt = i18n.options ?? {};
  const [bpm, setBpm] = useState(120);
  const [beats, setBeats] = useState(4);
  const [accent, setAccent] = useState(true);
  const [running, setRunning] = useState(false);
  const [current, setCurrent] = useState(-1);
  const taps = useRef<number[]>([]);

  useEffect(() => {
    if (!running) return;
    const context = audioContext();
    const timers: number[] = [];
    let next = context.currentTime + 0.06;
    let beat = 0;
    const id = window.setInterval(() => {
      while (next < context.currentTime + 0.12) {
        const position = beat % Math.max(1, beats);
        click(context, next, accent && position === 0);
        timers.push(window.setTimeout(() => setCurrent(position), Math.max(0, (next - context.currentTime) * 1000)));
        next += 60 / Math.min(300, Math.max(20, bpm));
        beat += 1;
      }
    }, 25);
    return () => {
      window.clearInterval(id);
      timers.forEach((timer) => window.clearTimeout(timer));
    };
  }, [running, bpm, beats, accent]);

  const tap = () => {
    const now = performance.now();
    taps.current = [...taps.current.filter((time) => now - time < 3000), now].slice(-6);
    if (taps.current.length >= 2) {
      const gaps = taps.current.slice(1).map((time, index) => time - taps.current[index]);
      setBpm(Math.round(60000 / (gaps.reduce((sum, gap) => sum + gap, 0) / gaps.length)));
    }
  };

  return (
    <div className="ws-widget">
      <OptionsPanel>
        <FieldRow label={opt.tempo ?? "Tempo (BPM)"}>
          <Slider value={bpm} min={30} max={260} onChange={setBpm} />
        </FieldRow>
        <FieldRow label={opt.beats ?? "Beats per bar"}>
          <NumberInput value={beats} min={1} max={12} onChange={setBeats} />
        </FieldRow>
        <FieldRow label={opt.accent ?? "Accent the first beat"}>
          <Toggle value={accent} onChange={setAccent} label={accent ? opt.on ?? "On" : opt.off ?? "Off"} />
        </FieldRow>
      </OptionsPanel>
      <div className="ws-widget-display">
        {bpm} <small>BPM</small>
      </div>
      <div className="ws-beats" aria-hidden="true">
        {Array.from({ length: Math.max(1, beats) }, (_, index) => (
          <span key={index} className={`${index === current && running ? "is-on" : ""}${index === 0 && accent ? " is-accent" : ""}`} />
        ))}
      </div>
      <div className="ws-actions ws-widget-controls">
        <button type="button" className="ws-button ws-button-primary" onClick={() => setRunning((value) => !value)}>
          {running ? <Square size={16} aria-hidden="true" /> : <Play size={16} aria-hidden="true" />}
          {running ? opt.stop ?? "Stop" : opt.start ?? "Start"}
        </button>
        <button type="button" className="ws-button ws-button-ghost" onClick={tap}>
          <Hand size={16} aria-hidden="true" />
          {opt.tap ?? "Tap tempo"}
        </button>
      </div>
    </div>
  );
}
