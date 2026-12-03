"use client";

import { useEffect, useState } from "react";
import type { Locale } from "@/lib/i18n";
import type { ToolDefinition, ToolI18n } from "@/lib/tools/types";
import { FieldRow, OptionsPanel, TextInput } from "@/components/options-panel";

export default function CountdownTimerTool({ locale, i18n }: { locale: Locale; tool: ToolDefinition; i18n: ToolI18n }) {
  const opt = i18n.options ?? {};
  const [title, setTitle] = useState(opt.defaultTitle ?? "New Year");
  const [date, setDate] = useState("2027-01-01");
  const [clock, setClock] = useState("00:00");
  const [now, setNow] = useState(0);

  useEffect(() => {
    const tick = () => setNow(Date.now());
    const first = requestAnimationFrame(tick);
    const id = window.setInterval(tick, 1000);
    return () => {
      cancelAnimationFrame(first);
      window.clearInterval(id);
    };
  }, []);

  const target = new Date(`${date}T${clock || "00:00"}`).getTime();
  const diff = Number.isFinite(target) && now ? target - now : 0;
  const past = diff < 0;
  const absolute = Math.abs(diff);
  const parts = [
    [Math.floor(absolute / 86400000), opt.days ?? "days"],
    [Math.floor(absolute / 3600000) % 24, opt.hours ?? "hours"],
    [Math.floor(absolute / 60000) % 60, opt.minutes ?? "minutes"],
    [Math.floor(absolute / 1000) % 60, opt.seconds ?? "seconds"]
  ] as const;

  return (
    <div className="ws-widget">
      <OptionsPanel>
        <FieldRow label={opt.title ?? "Title"}>
          <TextInput value={title} onChange={setTitle} />
        </FieldRow>
        <FieldRow label={opt.date ?? "Date"}>
          <input className="ws-text-input" type="date" value={date} onChange={(event) => setDate(event.target.value)} />
        </FieldRow>
        <FieldRow label={opt.time ?? "Time"}>
          <input className="ws-text-input" type="time" value={clock} onChange={(event) => setClock(event.target.value)} />
        </FieldRow>
      </OptionsPanel>
      <p className="ws-widget-title" dir="auto">
        {title}
      </p>
      <div className="ws-widget-units" role="timer">
        {parts.map(([value, label]) => (
          <div key={label}>
            <strong>{now ? String(value).padStart(2, "0") : "--"}</strong>
            <span>{label}</span>
          </div>
        ))}
      </div>
      <p className="ws-widget-hint">
        {past ? opt.since ?? "since" : opt.until ?? "until"}{" "}
        {Number.isFinite(target) ? new Intl.DateTimeFormat(locale, { dateStyle: "full", timeStyle: "short" }).format(target) : ""}
      </p>
    </div>
  );
}
