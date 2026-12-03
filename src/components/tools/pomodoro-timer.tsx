"use client";

import { useState } from "react";
import { Pause, Play, RotateCcw, SkipForward } from "lucide-react";
import type { Locale } from "@/lib/i18n";
import type { ToolDefinition, ToolI18n } from "@/lib/tools/types";
import { FieldRow, NumberInput, OptionsPanel, Toggle } from "@/components/options-panel";
import { beep } from "@/lib/audio";
import { Ring, clockText, useCountdown, type CountdownControls } from "./use-countdown";

type Phase = "focus" | "short" | "long";

export default function PomodoroTimerTool({ i18n }: { locale: Locale; tool: ToolDefinition; i18n: ToolI18n }) {
  const opt = i18n.options ?? {};
  const [lengths, setLengths] = useState({ focus: 25, short: 5, long: 15 });
  const [every, setEvery] = useState(4);
  const [autoStart, setAutoStart] = useState(true);
  const [phase, setPhase] = useState<Phase>("focus");
  const [completed, setCompleted] = useState(0);
  const minutesOf = (value: Phase) => Math.max(1, lengths[value]) * 60000;

  const advance = (fromTimer: boolean, controls: CountdownControls) => {
    const doneFocus = phase === "focus";
    const total = completed + (doneFocus && fromTimer ? 1 : 0);
    const next: Phase = doneFocus ? (total > 0 && total % Math.max(1, every) === 0 ? "long" : "short") : "focus";
    setCompleted(total);
    setPhase(next);
    if (fromTimer) beep(doneFocus ? 3 : 2, doneFocus ? 660 : 880);
    if (fromTimer && autoStart) controls.start(minutesOf(next));
    else controls.reset(0);
  };

  const countdown = useCountdown((controls) => advance(true, controls));
  const idle = !countdown.running && countdown.remaining === 0;
  const shown = idle ? minutesOf(phase) : countdown.remaining;
  const labels: Record<Phase, string> = {
    focus: opt.focus ?? "Focus",
    short: opt.shortBreak ?? "Short break",
    long: opt.longBreak ?? "Long break"
  };

  return (
    <div className="ws-widget">
      <OptionsPanel>
        <FieldRow label={opt.focusMinutes ?? "Focus (minutes)"}>
          <NumberInput value={lengths.focus} min={1} max={180} onChange={(value) => setLengths((current) => ({ ...current, focus: value }))} />
        </FieldRow>
        <FieldRow label={opt.shortMinutes ?? "Short break (minutes)"}>
          <NumberInput value={lengths.short} min={1} max={60} onChange={(value) => setLengths((current) => ({ ...current, short: value }))} />
        </FieldRow>
        <FieldRow label={opt.longMinutes ?? "Long break (minutes)"}>
          <NumberInput value={lengths.long} min={1} max={120} onChange={(value) => setLengths((current) => ({ ...current, long: value }))} />
        </FieldRow>
        <FieldRow label={opt.every ?? "Long break after"}>
          <NumberInput value={every} min={1} max={12} onChange={setEvery} />
        </FieldRow>
        <FieldRow label={opt.autoStart ?? "Start the next round automatically"}>
          <Toggle value={autoStart} onChange={setAutoStart} label={autoStart ? opt.on ?? "On" : opt.off ?? "Off"} />
        </FieldRow>
      </OptionsPanel>
      <div className="ws-chip-row ws-widget-presets" role="tablist">
        {(["focus", "short", "long"] as Phase[]).map((value) => (
          <button
            key={value}
            type="button"
            role="tab"
            aria-selected={phase === value}
            className={`ws-chip${phase === value ? " is-active" : ""}`}
            onClick={() => {
              setPhase(value);
              countdown.reset(0);
            }}
          >
            {labels[value]}
          </button>
        ))}
      </div>
      <Ring progress={shown / minutesOf(phase)}>
        <p className="ws-widget-hint">{labels[phase]}</p>
        <div className="ws-widget-display" role="timer">
          {clockText(shown)}
        </div>
        <p className="ws-widget-hint">
          {opt.completed ?? "Completed"}: {completed}
        </p>
      </Ring>
      <div className="ws-actions ws-widget-controls">
        <button
          type="button"
          className="ws-button ws-button-primary"
          onClick={() => (countdown.running ? countdown.pause() : countdown.start(idle ? minutesOf(phase) : countdown.remaining))}
        >
          {countdown.running ? <Pause size={16} aria-hidden="true" /> : <Play size={16} aria-hidden="true" />}
          {countdown.running ? opt.pause ?? "Pause" : idle ? opt.start ?? "Start" : opt.resume ?? "Resume"}
        </button>
        <button type="button" className="ws-button ws-button-ghost" onClick={() => advance(false, countdown)}>
          <SkipForward size={16} aria-hidden="true" />
          {opt.skip ?? "Skip"}
        </button>
        <button
          type="button"
          className="ws-button ws-button-ghost"
          onClick={() => {
            setPhase("focus");
            setCompleted(0);
            countdown.reset(0);
          }}
        >
          <RotateCcw size={16} aria-hidden="true" />
          {opt.reset ?? "Reset"}
        </button>
      </div>
    </div>
  );
}
