"use client";

import { useEffect, useState } from "react";
import { Pause, Play, RotateCcw } from "lucide-react";
import type { Locale } from "@/lib/i18n";
import type { ToolDefinition, ToolI18n } from "@/lib/tools/types";
import { FieldRow, NumberInput, OptionsPanel } from "@/components/options-panel";
import { beep } from "@/lib/audio";
import { Ring, clockText, useCountdown } from "./use-countdown";

const PRESETS = [1, 3, 5, 10, 15, 25];

export default function TimerTool({ i18n }: { locale: Locale; tool: ToolDefinition; i18n: ToolI18n }) {
  const opt = i18n.options ?? {};
  const [minutes, setMinutes] = useState(5);
  const [seconds, setSeconds] = useState(0);
  const [finished, setFinished] = useState(false);
  const duration = (Math.max(0, minutes) * 60 + Math.max(0, seconds)) * 1000;
  const countdown = useCountdown(() => {
    setFinished(true);
    beep(4);
  });
  const idle = !countdown.running && countdown.remaining === 0;
  const shown = idle ? duration : countdown.remaining;

  useEffect(() => {
    if (!countdown.running) return;
    const original = document.title;
    document.title = `${clockText(countdown.remaining)} | ${original}`;
    return () => {
      document.title = original;
    };
  }, [countdown.running, countdown.remaining]);

  const choose = (value: number) => {
    setMinutes(value);
    setSeconds(0);
    setFinished(false);
    countdown.reset(0);
  };

  return (
    <div className="ws-widget">
      <OptionsPanel>
        <FieldRow label={opt.minutes ?? "Minutes"}>
          <NumberInput value={minutes} min={0} max={1440} onChange={(value) => { setMinutes(value); countdown.reset(0); }} />
        </FieldRow>
        <FieldRow label={opt.seconds ?? "Seconds"}>
          <NumberInput value={seconds} min={0} max={59} onChange={(value) => { setSeconds(value); countdown.reset(0); }} />
        </FieldRow>
      </OptionsPanel>
      <div className="ws-chip-row ws-widget-presets">
        {PRESETS.map((value) => (
          <button key={value} type="button" className="ws-chip" onClick={() => choose(value)}>
            {value} {opt.minutesShort ?? "min"}
          </button>
        ))}
      </div>
      <Ring progress={duration ? shown / duration : 0}>
        <div className={`ws-widget-display${finished ? " is-done" : ""}`} role="timer">
          {clockText(shown)}
        </div>
        {finished ? <p className="ws-widget-hint">{opt.done ?? "Time is up"}</p> : null}
      </Ring>
      <div className="ws-actions ws-widget-controls">
        <button
          type="button"
          className="ws-button ws-button-primary"
          disabled={!duration}
          onClick={() => {
            setFinished(false);
            if (countdown.running) countdown.pause();
            else countdown.start(idle ? duration : countdown.remaining);
          }}
        >
          {countdown.running ? <Pause size={16} aria-hidden="true" /> : <Play size={16} aria-hidden="true" />}
          {countdown.running ? opt.pause ?? "Pause" : idle ? opt.start ?? "Start" : opt.resume ?? "Resume"}
        </button>
        <button type="button" className="ws-button ws-button-ghost" onClick={() => { setFinished(false); countdown.reset(0); }}>
          <RotateCcw size={16} aria-hidden="true" />
          {opt.reset ?? "Reset"}
        </button>
      </div>
    </div>
  );
}
