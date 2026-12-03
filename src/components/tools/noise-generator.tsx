"use client";

import { useEffect, useRef, useState } from "react";
import { Play, Square } from "lucide-react";
import type { Locale } from "@/lib/i18n";
import type { ToolDefinition, ToolI18n } from "@/lib/tools/types";
import { FieldRow, OptionsPanel, Select, Slider } from "@/components/options-panel";
import { audioContext } from "@/lib/audio";

type Noise = "white" | "pink" | "brown";

function noiseBuffer(context: AudioContext, kind: Noise) {
  const length = context.sampleRate * 4;
  const buffer = context.createBuffer(1, length, context.sampleRate);
  const data = buffer.getChannelData(0);
  const random = new Uint32Array(length);
  for (let offset = 0; offset < length; offset += 16384) globalThis.crypto.getRandomValues(random.subarray(offset, Math.min(length, offset + 16384)));
  let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0, last = 0;
  for (let index = 0; index < length; index += 1) {
    const white = (random[index] / 4294967295) * 2 - 1;
    if (kind === "white") data[index] = white * 0.5;
    else if (kind === "pink") {
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.969 * b2 + white * 0.153852;
      b3 = 0.8665 * b3 + white * 0.3104856;
      b4 = 0.55 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.016898;
      data[index] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.11;
      b6 = white * 0.115926;
    } else {
      last = (last + 0.02 * white) / 1.02;
      data[index] = last * 3.5;
    }
  }
  return buffer;
}

export default function NoiseGeneratorTool({ i18n }: { locale: Locale; tool: ToolDefinition; i18n: ToolI18n }) {
  const opt = i18n.options ?? {};
  const [kind, setKind] = useState<Noise>("pink");
  const [volume, setVolume] = useState(30);
  const [playing, setPlaying] = useState(false);
  const gainRef = useRef<GainNode | null>(null);

  useEffect(() => {
    if (!playing) return;
    const context = audioContext();
    const source = context.createBufferSource();
    const gain = context.createGain();
    source.buffer = noiseBuffer(context, kind);
    source.loop = true;
    gain.gain.setValueAtTime(0.0001, context.currentTime);
    source.connect(gain).connect(context.destination);
    source.start();
    gainRef.current = gain;
    return () => {
      const at = context.currentTime;
      gain.gain.cancelScheduledValues(at);
      gain.gain.setTargetAtTime(0.0001, at, 0.05);
      source.stop(at + 0.3);
      gainRef.current = null;
    };
  }, [playing, kind]);

  useEffect(() => {
    gainRef.current?.gain.setTargetAtTime(Math.max(0.0001, volume / 100), audioContext().currentTime, 0.05);
  }, [volume, playing, kind]);

  return (
    <div className="ws-widget">
      <OptionsPanel>
        <FieldRow label={opt.color ?? "Noise color"}>
          <Select<Noise>
            value={kind}
            options={(["white", "pink", "brown"] as Noise[]).map((value) => ({ value, label: opt[`color:${value}`] ?? value }))}
            onChange={setKind}
          />
        </FieldRow>
        <FieldRow label={opt.volume ?? "Volume"}>
          <Slider value={volume} min={0} max={100} onChange={setVolume} format={(value) => `${value}%`} />
        </FieldRow>
      </OptionsPanel>
      <div className={`ws-noise is-${kind}${playing ? " is-playing" : ""}`} aria-hidden="true">
        {Array.from({ length: 48 }, (_, index) => (
          <span key={index} style={{ animationDelay: `${(index % 12) * -0.11}s` }} />
        ))}
      </div>
      <p className="ws-widget-hint">{opt[`about:${kind}`] ?? ""}</p>
      <div className="ws-actions ws-widget-controls">
        <button type="button" className="ws-button ws-button-primary" onClick={() => setPlaying((value) => !value)}>
          {playing ? <Square size={16} aria-hidden="true" /> : <Play size={16} aria-hidden="true" />}
          {playing ? opt.stop ?? "Stop" : opt.play ?? "Play"}
        </button>
      </div>
    </div>
  );
}
