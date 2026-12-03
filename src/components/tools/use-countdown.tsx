"use client";

import { useEffect, useRef, useState } from "react";

export function clockText(ms: number, tenths = false) {
  const total = Math.max(0, Math.ceil(ms / (tenths ? 100 : 1000)));
  const seconds = tenths ? Math.floor(total / 10) : total;
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const pad = (value: number) => String(value).padStart(2, "0");
  const base = `${hours ? `${hours}:` : ""}${pad(minutes)}:${pad(seconds % 60)}`;
  return tenths ? `${base}.${total % 10}` : base;
}

export type CountdownControls = { start: (from: number) => void; reset: (to: number) => void };

export function useCountdown(onDone: (controls: CountdownControls) => void) {
  const [remaining, setRemaining] = useState(0);
  const [running, setRunning] = useState(false);
  const endAt = useRef(0);

  const start = (from: number) => {
    endAt.current = Date.now() + from;
    setRemaining(from);
    setRunning(from > 0);
  };

  const pause = () => {
    setRemaining(Math.max(0, endAt.current - Date.now()));
    setRunning(false);
  };

  const reset = (to: number) => {
    setRunning(false);
    setRemaining(to);
  };

  const latest = useRef({ onDone, controls: { start, reset } });

  useEffect(() => {
    latest.current = { onDone, controls: { start, reset } };
  });

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      const left = Math.max(0, endAt.current - Date.now());
      setRemaining(left);
      if (left === 0) {
        setRunning(false);
        latest.current.onDone(latest.current.controls);
      }
    }, 200);
    return () => window.clearInterval(id);
  }, [running]);

  return { remaining, running, start, pause, reset };
}

export function Ring({ progress, children }: { progress: number; children: React.ReactNode }) {
  const length = 2 * Math.PI * 54;
  return (
    <div className="ws-widget-ring">
      <svg viewBox="0 0 120 120" aria-hidden="true">
        <circle cx="60" cy="60" r="54" className="is-track" />
        <circle cx="60" cy="60" r="54" className="is-value" style={{ strokeDasharray: `${Math.max(0, Math.min(1, progress)) * length} ${length}` }} />
      </svg>
      <div className="ws-widget-ring-body">{children}</div>
    </div>
  );
}
