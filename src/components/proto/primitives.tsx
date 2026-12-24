import type { ReactNode } from "react";
import { ArrowRight, Plane, UploadCloud } from "lucide-react";
import { cn } from "@/lib/utils";
import { AIRCRAFT, SLOT, STATUS, fmtDate, type Flight, type FlightStatus, type SlotStatus, type Tone } from "@/lib/flights";

export const TONE: Record<Tone, string> = {
  danger: "bg-destructive/10 text-destructive-ink border-destructive/35",
  dangerSolid: "bg-destructive text-destructive-foreground border-destructive",
  warning: "bg-warning/15 text-warning-ink border-warning/45",
  success: "bg-success/12 text-success-ink border-success/35",
  info: "bg-info/15 text-info-ink border-info/45",
  neutral: "bg-muted text-muted-foreground border-border",
  primary: "bg-primary/10 text-primary border-primary/25",
};

export function Pill({ tone, children, className }: { tone: Tone; children: ReactNode; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2 py-0.5 text-[11px] font-semibold leading-4", TONE[tone], className)}>
      <span className="size-1.5 rounded-full bg-current" />
      {children}
    </span>
  );
}
export const StatusBadge = ({ status }: { status: FlightStatus }) => <Pill tone={STATUS[status].tone}>{STATUS[status].label}</Pill>;
export const SlotBadge = ({ slot }: { slot: SlotStatus }) => <Pill tone={SLOT[slot].tone}>{SLOT[slot].label}</Pill>;

export function Logo({ compact }: { compact?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2">
      <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-primary text-primary-foreground">
        <Plane className="size-4 -rotate-45" />
      </span>
      {!compact && <span className="text-[15px] font-semibold tracking-tight">Agenda de Voos</span>}
    </span>
  );
}

/** Rota em IATA: "CWB → BSB". */
export function RouteText({ from, to, className }: { from: string; to: string; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1.5 font-mono font-semibold tracking-tight", className)}>
      {from || "—"}
      <ArrowRight className="size-[0.9em] text-muted-foreground" />
      {to || "—"}
    </span>
  );
}

/** Valor que fica em vermelho quando o campo foi alterado. */
export function Changed({ on, children }: { on: boolean; children: ReactNode }) {
  return on ? <span className="rounded bg-destructive/10 px-1 font-semibold text-destructive-ink ring-1 ring-destructive/30">{children}</span> : <>{children}</>;
}

/** Card de voo (reutilizado na agenda web e no app). */
export function FlightCard({ f, onClick, showDate, selected }: { f: Flight; onClick?: () => void; showDate?: boolean; selected?: boolean }) {
  const unseen = f.status === "pendente_visualizacao";
  const model = AIRCRAFT.find((a) => a.reg === f.aircraft)?.model;
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "relative w-full overflow-hidden rounded-lg border bg-card p-2.5 pl-3.5 text-left shadow-xs transition hover:shadow-md",
        unseen && "border-destructive/50 bg-destructive/5",
        f.status === "cancelado" && "opacity-60",
        selected && "ring-2 ring-primary",
      )}
    >
      <span className={cn("absolute inset-y-0 left-0 w-1", unseen ? "bg-destructive" : f.status === "validado" ? "bg-success" : f.status === "cancelado" ? "bg-border" : "bg-info")} />
      <span className="flex items-center justify-between gap-2 text-[11px] text-muted-foreground">
        <span className="font-mono">
          {showDate && <>{fmtDate(f.date)} · </>}
          <Changed on={f.changedFields.includes("time")}>{f.time}</Changed>
        </span>
        <span className="flex items-center gap-1 font-mono">
          {f.isNew && unseen && <span className="rounded bg-destructive px-1 text-[9px] font-bold text-destructive-foreground">NOVO</span>}
          {f.id}
        </span>
      </span>
      <RouteText from={f.from} to={f.to} className={cn("mt-1 text-[15px]", f.status === "cancelado" && "line-through")} />
      <span className="mt-0.5 block truncate text-[11px] text-muted-foreground">
        {f.aircraft}
        {model ? ` · ${model}` : ""}
      </span>
      <span className="mt-2 block">
        <StatusBadge status={f.status} />
      </span>
    </button>
  );
}

/** Área de upload (apenas visual nesta demonstração). */
export function UploadBox({ label }: { label: string }) {
  return (
    <div className="flex items-center gap-3 rounded-lg border border-dashed border-primary/40 bg-accent/50 px-3 py-2.5">
      <UploadCloud className="size-5 shrink-0 text-primary" />
      <div className="min-w-0 text-xs">
        <div className="font-medium">{label}</div>
        <div className="text-muted-foreground">Arraste o arquivo ou clique · envio não conectado nesta demonstração</div>
      </div>
    </div>
  );
}

export function Seg<T extends string>({ value, options, onChange, size = "md" }: { value: T; options: { value: T; label: string }[]; onChange: (v: T) => void; size?: "sm" | "md" }) {
  return (
    <div className="inline-flex rounded-lg border bg-muted p-0.5">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          onClick={() => onChange(o.value)}
          className={cn("rounded-md font-medium transition", size === "sm" ? "px-2 py-1 text-[11px]" : "px-3 py-1.5 text-xs", value === o.value ? "bg-card text-primary shadow-xs" : "text-muted-foreground hover:text-foreground")}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" onClick={onClick} className={cn("whitespace-nowrap rounded-full border px-2.5 py-1 text-xs font-medium transition", active ? "border-primary bg-primary text-primary-foreground" : "bg-card text-muted-foreground hover:border-primary/40 hover:text-foreground")}>
      {children}
    </button>
  );
}
