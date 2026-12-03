import { CircleHelp } from "lucide-react";

export function FieldHelp({ id, label, children }: { id: string; label: string; children: string }) {
  const tooltipId = `${id}-help`;

  return (
    <span className="field-help">
      <button type="button" className="field-help-trigger" aria-label={`Ayuda: ${label}`} aria-describedby={tooltipId}>
        <CircleHelp aria-hidden="true" />
      </button>
      <span className="field-help-tooltip" id={tooltipId} role="tooltip">{children}</span>
    </span>
  );
}
