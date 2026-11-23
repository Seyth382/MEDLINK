import { type RefObject, useId, useLayoutEffect, useRef } from 'react';
import {
  treatmentColorLabels,
  treatmentColors,
  type TreatmentColor,
} from './treatmentColors';

export function TreatmentColorPicker({
  color,
  label,
  open,
  disabled,
  triggerRef,
  onToggle,
  onSelect,
}: {
  color: TreatmentColor;
  label: string;
  open: boolean;
  disabled: boolean;
  triggerRef: RefObject<HTMLButtonElement | null>;
  onToggle: () => void;
  onSelect: (color: TreatmentColor) => void;
}) {
  const id = useId();
  const palette = useRef<HTMLDivElement>(null);
  const lastChoice = useRef<TreatmentColor | null>(null);
  const description = `${label}. Color actual: ${treatmentColorLabels[color]}`;

  useLayoutEffect(() => {
    if (!open) lastChoice.current = null;
    if (!open || disabled) return;
    const buttons = palette.current?.querySelectorAll('button');
    const previous = Array.from(buttons ?? []).find(
      (button) => button.dataset.treatmentColor === lastChoice.current,
    );
    (previous ?? buttons?.[0])?.focus();
  }, [open, disabled]);

  return (
    <div
      className="treatment-color-control"
      onKeyDown={(event) => {
        if (event.key !== 'Escape' || !open || disabled) return;
        event.stopPropagation();
        onToggle();
      }}
    >
      <button
        type="button"
        ref={triggerRef}
        className="treatment-color-trigger"
        data-treatment-color={color}
        aria-label={description}
        title={description}
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        disabled={disabled}
        onClick={onToggle}
      >
        <svg
          className="treatment-color-icon"
          viewBox="0 0 24 24"
          aria-hidden="true"
          focusable="false"
        >
          <path
            d="M12 3a9 9 0 0 0 0 18h1.5a1.5 1.5 0 0 0 .9-2.7 1.2 1.2 0 0 1 .7-2.2H17a4 4 0 0 0 4-4 9 9 0 0 0-9-9.1Z"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.7"
          />
          <g fill="currentColor">
            <circle cx="7.5" cy="12" r="1.15" />
            <circle cx="9.5" cy="8" r="1.15" />
            <circle cx="14" cy="7.8" r="1.15" />
            <circle cx="17.3" cy="11" r="1.15" />
          </g>
        </svg>
      </button>
      {open && (
        <div
          className="treatment-color-options"
          id={id}
          ref={palette}
          role="group"
          aria-label="Paleta de colores"
        >
          {treatmentColors
            .filter((value) => value !== color)
            .map((value) => (
              <button
                key={value}
                type="button"
                className="treatment-color-option"
                data-treatment-color={value}
                disabled={disabled}
                onClick={() => {
                  lastChoice.current = value;
                  onSelect(value);
                }}
              >
                <span className="treatment-color-swatch" aria-hidden="true" />
                {treatmentColorLabels[value]}
              </button>
            ))}
        </div>
      )}
    </div>
  );
}
