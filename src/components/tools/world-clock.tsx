"use client";

import { useEffect, useState } from "react";
import { Plus, X } from "lucide-react";
import type { Locale } from "@/lib/i18n";
import type { ToolDefinition, ToolI18n } from "@/lib/tools/types";

const DEFAULT_ZONES = ["Europe/Istanbul", "Europe/London", "Europe/Berlin", "America/New_York", "America/Los_Angeles", "Asia/Dubai", "Asia/Tokyo", "Australia/Sydney"];
const ALL_ZONES: string[] = typeof Intl.supportedValuesOf === "function" ? Intl.supportedValuesOf("timeZone") : DEFAULT_ZONES;
const city = (zone: string) => zone.split("/").pop()?.replace(/_/g, " ") ?? zone;

function offsetMinutes(zone: string, at: number) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: zone,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit"
  }).formatToParts(at);
  const get = (type: string) => Number(parts.find((part) => part.type === type)?.value ?? 0);
  return Math.round((Date.UTC(get("year"), get("month") - 1, get("day"), get("hour"), get("minute")) - Math.floor(at / 60000) * 60000) / 60000);
}

export default function WorldClockTool({ locale, i18n }: { locale: Locale; tool: ToolDefinition; i18n: ToolI18n }) {
  const opt = i18n.options ?? {};
  const [zones, setZones] = useState(DEFAULT_ZONES);
  const [adding, setAdding] = useState("Asia/Kolkata");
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

  const localOffset = now ? -new Date(now).getTimezoneOffset() : 0;

  return (
    <div className="ws-widget">
      <div className="ws-widget-add">
        <select className="ws-select" value={adding} onChange={(event) => setAdding(event.target.value)} aria-label={opt.addZone ?? "Add a time zone"}>
          {ALL_ZONES.map((zone) => (
            <option key={zone} value={zone}>
              {zone.replace(/_/g, " ")}
            </option>
          ))}
        </select>
        <button type="button" className="ws-button ws-button-ghost" onClick={() => setZones((current) => (current.includes(adding) ? current : [...current, adding]))}>
          <Plus size={16} aria-hidden="true" />
          {opt.add ?? "Add"}
        </button>
      </div>
      <ul className="ws-clock-list">
        {zones.map((zone) => {
          const difference = now ? offsetMinutes(zone, now) - localOffset : 0;
          const hours = difference / 60;
          return (
            <li key={zone}>
              <div>
                <strong>{city(zone)}</strong>
                <span>{now ? new Intl.DateTimeFormat(locale, { weekday: "long", day: "numeric", month: "long", timeZone: zone }).format(now) : ""}</span>
              </div>
              <time dir="ltr">{now ? new Intl.DateTimeFormat(locale, { hour: "2-digit", minute: "2-digit", second: "2-digit", timeZone: zone }).format(now) : "--:--"}</time>
              <em>{difference === 0 ? opt.local ?? "Your time" : `${hours > 0 ? "+" : ""}${new Intl.NumberFormat(locale, { maximumFractionDigits: 2 }).format(hours)} ${opt.hoursShort ?? "h"}`}</em>
              <button type="button" className="ws-icon-button" onClick={() => setZones((current) => current.filter((item) => item !== zone))} aria-label={opt.remove ?? "Remove"}>
                <X size={14} aria-hidden="true" />
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
