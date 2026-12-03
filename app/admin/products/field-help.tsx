import { CircleHelp } from "lucide-react";

export function FieldHelp({ id, label, children, placement = "center" }: { id: string; label: string; children: string; placement?: "center" | "start" }) {
  const tooltipId = `${id}-help`;

  return (
    <span className={`field-help${placement === "start" ? " field-help-start" : ""}`}>
      <button type="button" className="field-help-trigger" aria-label={`Ayuda: ${label}`} aria-describedby={tooltipId}>
        <CircleHelp aria-hidden="true" />
      </button>
      <span className="field-help-tooltip" id={tooltipId} role="tooltip">{children}</span>
    </span>
  );
}
