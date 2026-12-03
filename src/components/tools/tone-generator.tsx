"use client";

import { useEffect, useRef, useState } from "react";
import { Play, Square } from "lucide-react";
import type { Locale } from "@/lib/i18n";
import type { ToolDefinition, ToolI18n } from "@/lib/tools/types";
import { FieldRow, NumberInput, OptionsPanel, Select, Slider } from "@/components/options-panel";
import { audioContext } from "@/lib/audio";

const PRESETS: Array<[string, number]> = [["A4", 440], ["C4", 261.63], ["1 kHz", 1000], ["100 Hz", 100], ["10 kHz", 10000]];
type Wave = "sine" | "square" | "sawtooth" | "triangle";

export default function ToneGeneratorTool({ i18n }: { locale: Locale; tool: ToolDefinition; i18n: ToolI18n }) {
  const opt = i18n.options ?? {};
  const [frequency, setFrequency] = useState(440);
  const [wave, setWave] = useState<Wave>("sine");
  const [volume, setVolume] = useState(20);
  const [playing, setPlaying] = useState(false);
  const nodes = useRef<{ oscillator: OscillatorNode; gain: GainNode } | null>(null);

  useEffect(() => {
    if (!playing) return;
    const context = audioContext();
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    gain.gain.setValueAtTime(0.0001, context.currentTime);
    oscillator.connect(gain).connect(context.destination);
    oscillator.start();
    nodes.current = { oscillator, gain };
    return () => {
      const at = context.currentTime;
      gain.gain.cancelScheduledValues(at);
      gain.gain.setTargetAtTime(0.0001, at, 0.02);
      oscillator.stop(at + 0.15);
      nodes.current = null;
    };
  }, [playing]);

  useEffect(() => {
    const current = nodes.current;
    if (!current) return;
    const context = audioContext();
    current.oscillator.type = wave;
    current.oscillator.frequency.setTargetAtTime(Math.min(20000, Math.max(20, frequency)), context.currentTime, 0.01);
    current.gain.gain.setTargetAtTime(Math.max(0.0001, (volume / 100) * 0.5), context.currentTime, 0.02);
  }, [frequency, wave, volume, playing]);

  const sliderValue = Math.round(Math.log10(Math.min(20000, Math.max(20, frequency))) * 100);

  return (
    <div className="ws-widget">
      <OptionsPanel>
        <FieldRow label={opt.frequency ?? "Frequency (Hz)"}>
          <NumberInput value={frequency} min={20} max={20000} step={1} onChange={setFrequency} />
        </FieldRow>
        <FieldRow label={opt.sweep ?? "Sweep"}>
          <Slider value={sliderValue} min={130} max={430} onChange={(value) => setFrequency(Math.round(10 ** (value / 100)))} format={() => `${frequency} Hz`} />
        </FieldRow>
        <FieldRow label={opt.waveform ?? "Waveform"}>
          <Select<Wave>
            value={wave}
            options={(["sine", "square", "sawtooth", "triangle"] as Wave[]).map((value) => ({ value, label: opt[`wave:${value}`] ?? value }))}
            onChange={setWave}
          />
        </FieldRow>
        <FieldRow label={opt.volume ?? "Volume"}>
          <Slider value={volume} min={0} max={100} onChange={setVolume} format={(value) => `${value}%`} />
        </FieldRow>
      </OptionsPanel>
      <div className="ws-chip-row ws-widget-presets">
        {PRESETS.map(([label, value]) => (
          <button key={label} type="button" className="ws-chip" onClick={() => setFrequency(value)}>
            {label}
          </button>
        ))}
      </div>
      <div className="ws-widget-display">
        {frequency} <small>Hz</small>
      </div>
      <p className="ws-widget-hint">{opt.warning ?? "Start quietly. High volumes and frequencies can damage hearing and speakers."}</p>
      <div className="ws-actions ws-widget-controls">
        <button type="button" className="ws-button ws-button-primary" onClick={() => setPlaying((value) => !value)}>
          {playing ? <Square size={16} aria-hidden="true" /> : <Play size={16} aria-hidden="true" />}
          {playing ? opt.stop ?? "Stop" : opt.play ?? "Play"}
        </button>
      </div>
    </div>
  );
}
