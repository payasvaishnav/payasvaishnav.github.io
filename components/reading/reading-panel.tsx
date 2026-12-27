import { Minus, Plus } from "lucide-react";
import { DEFAULTS, MAX_SIZE, updateSettings, useReadingSettings } from "./settings";

function Switch({ label, checked, onChange }: { label: string; checked: boolean; onChange: (on: boolean) => void }) {
  return (
    <div className="reading-row">
      <span>{label}</span>
      <button
        type="button"
        className="reading-switch"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        onClick={() => onChange(!checked)}
      />
    </div>
  );
}

export default function ReadingPanel({ focusMode = false }: { focusMode?: boolean }) {
  const settings = useReadingSettings();
  const { size, font, spacing, dim, textOnly } = settings;
  const changed =
    size !== DEFAULTS.size ||
    font !== DEFAULTS.font ||
    spacing !== DEFAULTS.spacing ||
    (focusMode && (dim || textOnly));

  return (
    <div className="reading-panel" role="group" aria-label="Reading settings">
      <div className="reading-row">
        <span>Text size</span>
        <div className="reading-stepper">
          <button
            type="button"
            aria-label="Smaller text"
            disabled={size <= 0}
            onClick={() => updateSettings({ size: size - 1 })}
          >
            <Minus size={14} aria-hidden="true" />
          </button>
          <button
            type="button"
            aria-label="Larger text"
            disabled={size >= MAX_SIZE}
            onClick={() => updateSettings({ size: size + 1 })}
          >
            <Plus size={14} aria-hidden="true" />
          </button>
        </div>
      </div>
      <Switch
        label="Easy-read font"
        checked={font === "readable"}
        onChange={(on) => updateSettings({ font: on ? "readable" : "default" })}
      />
      <Switch
        label="Wider spacing"
        checked={spacing === "wide"}
        onChange={(on) => updateSettings({ spacing: on ? "wide" : "default" })}
      />
      {focusMode && (
        <>
          <Switch label="Dim other paragraphs" checked={dim} onChange={(on) => updateSettings({ dim: on })} />
          <Switch label="Hide images" checked={textOnly} onChange={(on) => updateSettings({ textOnly: on })} />
        </>
      )}
      {changed && (
        <button
          type="button"
          className="reading-reset"
          onClick={() => {
            const { size, font, spacing } = DEFAULTS;
            updateSettings(focusMode ? DEFAULTS : { size, font, spacing });
          }}
        >
          Reset
        </button>
      )}
    </div>
  );
}
