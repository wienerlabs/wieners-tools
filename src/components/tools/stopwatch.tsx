"use client";

import { useEffect, useRef, useState } from "react";
import { Flag, Pause, Play, RotateCcw } from "lucide-react";
import type { Locale } from "@/lib/i18n";
import type { ToolDefinition, ToolI18n } from "@/lib/tools/types";

function stopwatchText(ms: number) {
  const total = Math.floor(ms / 10);
  const pad = (value: number) => String(value).padStart(2, "0");
  const hours = Math.floor(total / 360000);
  return `${hours ? `${hours}:` : ""}${pad(Math.floor(total / 6000) % 60)}:${pad(Math.floor(total / 100) % 60)}.${pad(total % 100)}`;
}

const typing = (target: EventTarget | null) => target instanceof HTMLElement && target.closest("input, textarea, select, [contenteditable]") !== null;

export default function StopwatchTool({ i18n }: { locale: Locale; tool: ToolDefinition; i18n: ToolI18n }) {
  const opt = i18n.options ?? {};
  const [elapsed, setElapsed] = useState(0);
  const [running, setRunning] = useState(false);
  const [laps, setLaps] = useState<number[]>([]);
  const origin = useRef(0);

  useEffect(() => {
    if (!running) return;
    let frame = requestAnimationFrame(function tick() {
      setElapsed(performance.now() - origin.current);
      frame = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(frame);
  }, [running]);

  const toggle = () => {
    if (running) {
      setElapsed(performance.now() - origin.current);
      setRunning(false);
    } else {
      origin.current = performance.now() - elapsed;
      setRunning(true);
    }
  };
  const lap = () => setLaps((current) => [performance.now() - origin.current, ...current]);
  const reset = () => {
    setRunning(false);
    setElapsed(0);
    setLaps([]);
  };

  const actions = useRef({ toggle, lap, reset, running });
  useEffect(() => {
    actions.current = { toggle, lap, reset, running };
  });

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (typing(event.target) || event.metaKey || event.ctrlKey || event.altKey) return;
      if (event.code === "Space") {
        event.preventDefault();
        actions.current.toggle();
      } else if (event.key.toLowerCase() === "l" && actions.current.running) actions.current.lap();
      else if (event.key.toLowerCase() === "r") actions.current.reset();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const ordered = [...laps].reverse();

  return (
    <div className="ws-widget">
      <div className="ws-widget-display" role="timer" aria-live="off">
        {stopwatchText(elapsed)}
      </div>
      <div className="ws-actions ws-widget-controls">
        <button type="button" className="ws-button ws-button-primary" onClick={toggle}>
          {running ? <Pause size={16} aria-hidden="true" /> : <Play size={16} aria-hidden="true" />}
          {running ? opt.pause ?? "Pause" : elapsed ? opt.resume ?? "Resume" : opt.start ?? "Start"}
        </button>
        <button type="button" className="ws-button ws-button-ghost" onClick={lap} disabled={!running}>
          <Flag size={16} aria-hidden="true" />
          {opt.lap ?? "Lap"}
        </button>
        <button type="button" className="ws-button ws-button-ghost" onClick={reset} disabled={!elapsed && laps.length === 0}>
          <RotateCcw size={16} aria-hidden="true" />
          {opt.reset ?? "Reset"}
        </button>
      </div>
      <p className="ws-widget-hint">{opt.keys ?? "Space starts and stops, L records a lap, R resets."}</p>
      {ordered.length > 0 ? (
        <div className="ws-engine-table-wrap">
          <table className="ws-engine-table">
            <thead>
              <tr>
                <th>{opt.lapNumber ?? "Lap"}</th>
                <th>{opt.lapTime ?? "Lap time"}</th>
                <th>{opt.total ?? "Total"}</th>
              </tr>
            </thead>
            <tbody>
              {ordered
                .map((total, index) => ({ index, total, split: total - (ordered[index - 1] ?? 0) }))
                .reverse()
                .map((row) => (
                  <tr key={row.index}>
                    <td>{row.index + 1}</td>
                    <td>{stopwatchText(row.split)}</td>
                    <td>{stopwatchText(row.total)}</td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      ) : null}
    </div>
  );
}
