import { useState, type ReactNode } from "react";
import { Bell, BookOpen, CalendarDays, ChevronLeft, ChevronRight, FileBarChart, Lock, Pencil, Plane, Plus, Search, Settings, Users, X, FileText, Fuel, History, MessageSquare, UserCheck, Ban } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useFlights } from "@/hooks/use-flights";
import {
  AIRCRAFT, ATTACH_KINDS, CABIN, MONTHS, PILOTS, STATUS, STATUS_ORDER, WD, cityOf, dayNum, fmtDate, fmtLong, isLocked, validAckCount, weekDays, weekOffsetOf,
  type Crew, type Flight, type FlightStatus,
} from "@/lib/flights";
import { Changed, Chip, FlightCard, Logo, Pill, RouteText, Seg, SlotBadge, StatusBadge, UploadBox } from "./primitives";

export type WebScreen = "login" | "layout" | "agenda" | "novo" | "detalhe" | "voos" | "passageiros" | "relatorios" | "briefings" | "admin";
export type WebRole = "coord" | "chefe";
export interface WebProps {
  screen: WebScreen;
  role: WebRole;
  voo: string | null;
  go: (s: WebScreen, voo?: string) => void;
  onRoleChange?: (role: WebRole) => void;
}
export const WEB_USER: Record<WebRole, { name: string; role: string }> = {
  coord: { name: "Daniela Souza", role: "Coordenação de Voo" },
  chefe: { name: "Sérgio Prado", role: "Piloto Chefe" },
};

const NAV: { s: WebScreen; label: string; icon: typeof Plane }[] = [
  { s: "agenda", label: "Agenda", icon: CalendarDays },
  { s: "voos", label: "Voos", icon: Plane },
  { s: "passageiros", label: "Passageiros", icon: Users },
  { s: "relatorios", label: "Relatórios", icon: FileBarChart },
  { s: "briefings", label: "Briefings", icon: BookOpen },
  { s: "admin", label: "Administração", icon: Settings },
];

export function Shell({ screen, role, go, onRoleChange, children, overlay }: WebProps & { children: ReactNode; overlay?: ReactNode }) {
  const { alerts } = useFlights();
  const [bell, setBell] = useState(false);
  const unread = alerts.filter((a) => !a.read).length;
  const user = WEB_USER[role];
  const active = screen === "detalhe" || screen === "novo" || screen === "layout" ? "agenda" : screen;
  return (
    <div className="flex h-dvh min-h-[650px] min-w-[1280px] flex-col bg-background text-[13px]">
      <header className="flex h-14 shrink-0 items-center border-b bg-card">
        <div className="flex w-[232px] items-center px-5">
          <Logo />
        </div>
        <div className="flex flex-1 items-center gap-4 px-6">
          <div className="relative w-full max-w-[440px]">
            <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <input aria-label="Busca global" placeholder="Buscar voo, aeronave, passageiro ou aeroporto…" className="h-9 w-full rounded-lg border bg-background pl-9 pr-3 outline-hidden focus:border-primary" />
          </div>
          <div className="relative ml-auto flex items-center gap-4">
            <button type="button" aria-label="Notificações" onClick={() => setBell((b) => !b)} className="relative grid size-9 place-items-center rounded-lg hover:bg-accent">
              <Bell className="size-[18px]" />
              {unread > 0 && <span className="absolute -right-0.5 -top-0.5 grid size-4 place-items-center rounded-full bg-destructive text-[9px] font-bold text-destructive-foreground">{unread}</span>}
            </button>
            {bell && (
              <div className="absolute right-40 top-11 z-30 w-80 rounded-lg border bg-popover p-2 shadow-lg">
                <div className="px-2 pb-1 text-xs font-semibold text-muted-foreground">Notificações</div>
                {alerts.slice(0, 5).map((a) => (
                  <button key={a.id} type="button" onClick={() => { setBell(false); go("detalhe", a.flightId); }} className="flex w-full gap-2 rounded-md px-2 py-1.5 text-left hover:bg-accent">
                    <span className={cn("mt-1.5 size-2 shrink-0 rounded-full", a.read ? "bg-border" : "bg-destructive")} />
                    <span className="min-w-0">
                      <span className="block font-mono text-[11px] text-muted-foreground">{a.flightId} · {a.when}</span>
                      <span className="block text-xs">{a.text}</span>
                    </span>
                  </button>
                ))}
              </div>
            )}
            <label className="text-[11px] text-muted-foreground">Perfil de demonstração
              <select aria-label="Perfil de demonstração" value={role} onChange={(e) => onRoleChange?.(e.target.value === "chefe" ? "chefe" : "coord")} className="mt-1 block rounded border bg-card p-1 text-foreground">
                <option value="coord">Coordenação</option><option value="chefe">Piloto Chefe</option>
              </select>
            </label>
            <button type="button" onClick={() => go("login")} className="text-xs text-primary">Sair</button>
            <div className="flex items-center gap-2.5 border-l pl-4">
              <span className="grid size-9 place-items-center rounded-full bg-primary/10 text-sm font-semibold text-primary">{user.name.charAt(0)}</span>
              <span className="leading-tight">
                <span className="block font-semibold">{user.name}</span>
                <span className="block text-[11px] text-muted-foreground">{user.role}</span>
              </span>
            </div>
          </div>
        </div>
      </header>
      <div className="relative flex min-h-0 flex-1">
        <aside className="flex w-[232px] shrink-0 flex-col border-r bg-card p-3">
          <nav className="space-y-1">
            {NAV.map((n) => (
              <button key={n.s} type="button" onClick={() => go(n.s)} className={cn("flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left font-medium transition", active === n.s ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-accent hover:text-accent-foreground")}>
                <n.icon className="size-[18px]" />
                {n.label}
              </button>
            ))}
          </nav>
          <div className="mt-auto rounded-lg border bg-background p-3 text-[11px] text-muted-foreground">
            Secretaria não tem acesso ao sistema — é comunicada pela Coordenação.
          </div>
        </aside>
        <main className="min-w-0 flex-1 overflow-y-auto p-6">{children}</main>
        {overlay}
      </div>
    </div>
  );
}

export function PageHead({ title, sub, children }: { title: string; sub?: string; children?: ReactNode }) {
  return (
    <div className="mb-4 flex items-end justify-between gap-4">
      <div>
        <h2 className="text-xl font-semibold tracking-tight">{title}</h2>
        {sub && <p className="text-muted-foreground">{sub}</p>}
      </div>
      <div className="flex items-center gap-2">{children}</div>
    </div>
  );
}

/* ---------- 2 · Layout base ---------- */
export function LayoutBase() {
  const Zone = ({ n, t, d, className }: { n: number; t: string; d: string; className?: string }) => (
    <div className={cn("grid place-items-center rounded-lg border-2 border-dashed border-primary/30 bg-accent/40 p-6 text-center", className)}>
      <div>
        <span className="mx-auto grid size-7 place-items-center rounded-full bg-primary font-mono text-xs font-bold text-primary-foreground">{n}</span>
        <div className="mt-2 font-semibold">{t}</div>
        <div className="mx-auto max-w-sm text-muted-foreground">{d}</div>
      </div>
    </div>
  );
  return (
    <div className="flex h-full flex-col gap-4">
      <PageHead title="Layout base" sub="Estrutura comum a todas as telas da Web" />
      <div className="grid gap-4 grid-cols-3">
        <Zone n={1} t="Topbar" d="Logo, busca global, sino de notificações e avatar com nome e perfil." />
        <Zone n={2} t="Sidebar fixa" d="Agenda, Voos, Passageiros, Relatórios, Briefings, Administração." />
        <Zone n={3} t="Cabeçalho da página" d="Título, filtros e ação principal (ex.: + Novo Voo)." />
      </div>
      <Zone n={4} t="Área de conteúdo" d="Calendário, formulários e tabelas. Rola de forma independente da sidebar." className="flex-1" />
      <Zone n={5} t="Drawer lateral (540 px)" d="Abre sobre o conteúdo, pela direita, com o detalhe do voo. Não troca de página." />
    </div>
  );
}

/* ---------- 3 · Agenda ---------- */
export function Agenda({ go, voo, screen }: WebProps) {
  const { flights } = useFlights();
  const [view, setView] = useState<"semana" | "mes">("semana");
  const [offset, setOffset] = useState(0);
  const [air, setAir] = useState("todas");
  const [st, setSt] = useState<FlightStatus | "todos">("todos");
  const days = weekDays(offset);
  const list = flights.filter((f) => (air === "todas" || f.aircraft === air) && (st === "todos" || f.status === st));
  const week = flights.filter((f) => days.includes(f.date));
  const first = days[0] ?? "";
  const last = days[6] ?? "";
  const kpis = [
    { l: "Voos na semana", v: week.filter((f) => f.status !== "cancelado").length, c: "text-primary" },
    { l: "Pendentes de visualização", v: week.filter((f) => f.status === "pendente_visualizacao").length, c: "text-destructive-ink" },
    { l: "Sem ACK válido", v: week.filter(isLocked).length, c: "text-warning-ink" },
    { l: "Slots confirmados", v: week.filter((f) => f.slot === "confirmado" && f.status !== "cancelado").length, c: "text-success-ink" },
  ];
  const sel = screen === "detalhe" ? voo : null;
  return (
    <>
      <PageHead title="Agenda" sub="Voos da operação por semana ou mês">
        <Seg value={view} onChange={setView} options={[{ value: "semana", label: "Semana" }, { value: "mes", label: "Mês" }]} />
        <Button onClick={() => go("novo")}><Plus /> Novo Voo</Button>
      </PageHead>
      <div className="mb-4 grid grid-cols-4 gap-3">
        {kpis.map((k) => (
          <div key={k.l} className="rounded-lg border bg-card px-4 py-3">
            <div className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">{k.l}</div>
            <div className={cn("font-mono text-2xl font-semibold", k.c)}>{k.v}</div>
          </div>
        ))}
      </div>
      <div className="mb-3 flex flex-wrap items-center gap-x-5 gap-y-2 rounded-lg border bg-card px-3 py-2">
        <div className="flex items-center gap-1">
          <button type="button" aria-label="Semana anterior" disabled={view === "mes"} onClick={() => setOffset((o) => o - 1)} className="grid size-7 place-items-center rounded-md border hover:bg-accent disabled:opacity-40"><ChevronLeft className="size-4" /></button>
          <span className="min-w-[150px] text-center font-semibold">
            {view === "mes" ? "Dezembro 2026" : `${dayNum(first)} ${MONTHS[Number(first.slice(5, 7)) - 1] ?? ""} – ${dayNum(last)} ${MONTHS[Number(last.slice(5, 7)) - 1] ?? ""} ${last.slice(0, 4)}`}
          </span>
          <button type="button" aria-label="Próxima semana" disabled={view === "mes"} onClick={() => setOffset((o) => o + 1)} className="grid size-7 place-items-center rounded-md border hover:bg-accent disabled:opacity-40"><ChevronRight className="size-4" /></button>
          <input type="date" aria-label="Ir para data" value={first} onChange={(e) => e.target.value && setOffset(weekOffsetOf(e.target.value))} className="ml-2 h-7 rounded-md border bg-background px-2 text-xs" />
        </div>
        <div className="flex items-center gap-1.5">
          <span className="text-xs text-muted-foreground">Aeronave</span>
          <Chip active={air === "todas"} onClick={() => setAir("todas")}>Todas</Chip>
          {AIRCRAFT.map((a) => <Chip key={a.reg} active={air === a.reg} onClick={() => setAir(a.reg)}>{a.reg}</Chip>)}
        </div>
        <div className="flex items-center gap-1.5">
          <span className="text-xs text-muted-foreground">Status</span>
          <Chip active={st === "todos"} onClick={() => setSt("todos")}>Todos</Chip>
          {STATUS_ORDER.map((s) => <Chip key={s} active={st === s} onClick={() => setSt(s)}>{STATUS[s].label}</Chip>)}
        </div>
      </div>
      {view === "semana" ? (
        <div className="grid grid-cols-7 gap-2">
          {days.map((d, i) => {
            const fs = list.filter((f) => f.date === d).sort((a, b) => a.time.localeCompare(b.time));
            return (
              <div key={d} className="min-h-[430px] rounded-lg border bg-card/60">
                <div className="flex items-baseline justify-between border-b px-2.5 py-2">
                  <span className="text-xs font-semibold uppercase text-muted-foreground">{WD[i]}</span>
                  <span className="font-mono text-base font-semibold">{dayNum(d)}</span>
                </div>
                <div className="space-y-2 p-2">
                  {fs.map((f) => <FlightCard key={f.id} f={f} selected={sel === f.id} onClick={() => go("detalhe", f.id)} />)}
                  {fs.length === 0 && <div className="py-6 text-center text-[11px] text-muted-foreground">Sem voos</div>}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="overflow-hidden rounded-lg border bg-card">
          <div className="grid grid-cols-7 border-b bg-muted text-center text-[11px] font-semibold uppercase text-muted-foreground">
            {WD.map((w) => <div key={w} className="py-1.5">{w}</div>)}
          </div>
          <div className="grid grid-cols-7">
            {Array.from({ length: 35 }, (_, i) => {
              const day = i; // 1º de dezembro de 2026 é terça
              const valid = day >= 1 && day <= 31;
              const d = `2026-12-${String(day).padStart(2, "0")}`;
              const fs = valid ? list.filter((f) => f.date === d) : [];
              return (
                <div key={i} className={cn("min-h-[104px] border-b border-r p-1.5", !valid && "bg-muted/50")}>
                  {valid && <div className="mb-1 font-mono text-xs font-semibold text-muted-foreground">{day}</div>}
                  <div className="space-y-1">
                    {fs.map((f) => (
                      <button key={f.id} type="button" onClick={() => go("detalhe", f.id)} className={cn("flex w-full items-center gap-1.5 rounded border px-1.5 py-0.5 text-left text-[11px]", f.status === "pendente_visualizacao" ? "border-destructive/50 bg-destructive/10" : "bg-background", f.status === "cancelado" && "line-through opacity-60")}>
                        <span className={cn("size-1.5 shrink-0 rounded-full", f.status === "validado" ? "bg-success" : f.status === "pendente_visualizacao" || f.status === "recusado" ? "bg-destructive" : f.status === "pendente_sg" ? "bg-warning" : f.status === "cancelado" ? "bg-muted-foreground" : "bg-info")} />
                        <span className="font-mono">{f.time}</span>
                        <span className="truncate font-mono font-semibold">{f.from}→{f.to || "—"}</span>
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </>
  );
}

/* ---------- 5 · Drawer de detalhe ---------- */
function Sec({ icon: Icon, title, right, children }: { icon: typeof Plane; title: string; right?: ReactNode; children: ReactNode }) {
  return (
    <section className="border-t px-5 py-4">
      <div className="mb-2.5 flex items-center justify-between">
        <h4 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground"><Icon className="size-3.5" />{title}</h4>
        {right}
      </div>
      {children}
    </section>
  );
}
const Row = ({ k, children }: { k: string; children: ReactNode }) => (
  <div className="flex items-baseline justify-between gap-4 py-1">
    <span className="text-muted-foreground">{k}</span>
    <span className="text-right font-medium">{children}</span>
  </div>
);

export function FlightDrawer({ f, role, onClose }: { f: Flight; role: WebRole; onClose: () => void }) {
  const store = useFlights();
  const [editTime, setEditTime] = useState<string | null>(null);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [note, setNote] = useState("");
  const [crew, setCrew] = useState<Crew>(f.crew);
  const locked = isLocked(f);
  const cancelled = f.status === "cancelado";
  const crewOk = !!crew.pic && !!crew.sic && !!crew.cabin && crew.pic !== crew.sic;
  const crewDirty = crew.pic !== f.crew.pic || crew.sic !== f.crew.sic || crew.cabin !== f.crew.cabin;
  const Pick = ({ label, list, k }: { label: string; list: string[]; k: keyof Crew }) => (
    <div className="mb-2">
      <div className="mb-1 text-[11px] text-muted-foreground">{label}</div>
      <div className="flex flex-wrap gap-1.5">
        {list.map((p) => <Chip key={p} active={crew[k] === p} onClick={() => setCrew((c) => ({ ...c, [k]: p }))}>{p}</Chip>)}
      </div>
    </div>
  );
  return (
    <>
      <button type="button" aria-label="Fechar detalhe" onClick={onClose} className="absolute inset-0 z-10 bg-foreground/25" />
      <aside aria-label="Detalhe do voo" className="absolute inset-y-0 right-0 z-20 flex w-[540px] flex-col border-l bg-card shadow-2xl">
        <div className="flex items-start justify-between gap-3 px-5 py-4">
          <div>
            <div className="flex items-center gap-2 font-mono text-xs text-muted-foreground">
              Voo {f.id} <span className="rounded border px-1.5">v{f.version}</span>
            </div>
            <RouteText from={f.from} to={f.to} className="mt-1 text-2xl" />
            <div className="text-muted-foreground">{cityOf(f.from) || "—"} → {cityOf(f.to) || "destino não informado"}</div>
            <div className="mt-2 flex flex-wrap gap-1.5"><StatusBadge status={f.status} /><SlotBadge slot={f.slot} /></div>
          </div>
          <button type="button" aria-label="Fechar" onClick={onClose} className="grid size-8 place-items-center rounded-md hover:bg-accent"><X className="size-4" /></button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto">
          {locked && (
            <div className="mx-5 mb-4 flex gap-2.5 rounded-lg border border-destructive/40 bg-destructive/10 p-3 text-destructive-ink">
              <Lock className="mt-0.5 size-4 shrink-0" />
              <div>
                <div className="font-semibold">Operação bloqueada (travamento pré-voo)</div>
                {f.validatedVersion === null
                  ? "Voo ainda sem os dois ACKs. Sem ACK o voo não pode ser executado."
                  : `Versão atual v${f.version} é diferente da versão validada v${f.validatedVersion}. São necessários dois novos ACKs.`}
                <span className="mt-1 block font-semibold">ACKs válidos nesta versão: {validAckCount(f)} de 2.</span>
              </div>
            </div>
          )}
          {f.status === "recusado" && f.refusedReason && (
            <div className="mx-5 mb-4 rounded-lg border border-destructive/40 bg-destructive/10 p-3">
              <div className="font-semibold text-destructive-ink">Motivo da recusa</div>
              {f.refusedReason}
            </div>
          )}
          <Sec icon={Plane} title="Dados do voo" right={role === "coord" && !cancelled && editTime === null ? <Button size="sm" variant="outline" onClick={() => setEditTime(f.time)}><Pencil /> Alterar horário</Button> : undefined}>
            <Row k="Aeronave">{f.aircraft} · {AIRCRAFT.find((a) => a.reg === f.aircraft)?.model}</Row>
            <Row k="Saída">{fmtLong(f.date)} · <Changed on={f.changedFields.includes("time")}>{f.time}</Changed></Row>
            <Row k="Partida">{f.from} · {cityOf(f.from)}</Row>
            <Row k="Destino">{f.to ? `${f.to} · ${cityOf(f.to)}` : <span className="text-warning-ink">Não informado</span>}</Row>
            {editTime !== null && (
              <div className="mt-2 flex items-center gap-2 rounded-lg border bg-background p-2">
                <input type="time" aria-label="Novo horário" value={editTime} onChange={(e) => setEditTime(e.target.value)} className="h-8 rounded-md border bg-card px-2 font-mono" />
                <Button size="sm" onClick={() => { store.changeTime(f.id, editTime); setEditTime(null); }}>Salvar alteração</Button>
                <Button size="sm" variant="ghost" onClick={() => setEditTime(null)}>Cancelar</Button>
                <span className="text-[11px] text-muted-foreground">Gera nova versão e notifica a tripulação.</span>
              </div>
            )}
          </Sec>
          <Sec icon={UserCheck} title="Tripulação" right={role === "chefe" ? <Pill tone="primary">Designação: Piloto Chefe</Pill> : undefined}>
            {role === "chefe" && !cancelled ? (
              <>
                <Pick label="Comandante" list={PILOTS} k="pic" />
                <Pick label="Copiloto" list={PILOTS} k="sic" />
                <Pick label="Assistente de cabine" list={CABIN} k="cabin" />
                {crew.pic && crew.pic === crew.sic && <p className="text-xs text-destructive-ink">Comandante e copiloto devem ser pessoas diferentes.</p>}
                <Button size="sm" className="mt-1" disabled={!crewOk || !crewDirty} onClick={() => store.assign(f.id, crew)}>Designar e notificar</Button>
              </>
            ) : (
              <>
                <Row k="Comandante">{f.crew.pic ?? <span className="text-warning-ink">A designar</span>}</Row>
                <Row k="Copiloto">{f.crew.sic ?? <span className="text-warning-ink">A designar</span>}</Row>
                <Row k="Assistente de cabine">{f.crew.cabin ?? <span className="text-warning-ink">A designar</span>}</Row>
              </>
            )}
          </Sec>
          <Sec icon={Users} title={`Passageiros (${f.passengers.length})`}>
            <div className="flex flex-wrap gap-1.5">
              {f.passengers.map((p) => <span key={p} className="rounded-md border bg-background px-2 py-1">{p}</span>)}
              {f.passengers.length === 0 && <span className="text-warning-ink">Nenhum passageiro informado</span>}
            </div>
            <div className="mt-3"><Row k="Serviço de bordo">{f.service || "—"}</Row></div>
          </Sec>
          <Sec icon={Lock} title="Slot" right={<span className="text-[11px] text-muted-foreground">Somente leitura · atualizado pela tripulação</span>}>
            <SlotBadge slot={f.slot} />
          </Sec>
          <Sec icon={MessageSquare} title="Observações">
            <div className="grid grid-cols-2 gap-3">
              {([["Coordenação", f.obsCoord], ["Tripulação", f.obsCrew]] as const).map(([t, ns]) => (
                <div key={t} className="rounded-lg border bg-background p-2.5">
                  <div className="mb-1 text-[11px] font-semibold text-muted-foreground">{t}</div>
                  {ns.map((n, i) => <p key={i} className="py-0.5"><b className="font-mono text-primary">{n.by}:</b> {n.text}</p>)}
                  {ns.length === 0 && <p className="text-muted-foreground">Sem observações</p>}
                </div>
              ))}
            </div>
            {role === "coord" && (
              <form className="mt-2 flex gap-2" onSubmit={(e) => { e.preventDefault(); store.addNote(f.id, "coord", "D", note); setNote(""); }}>
                <input aria-label="Nova observação da Coordenação" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Nova observação da Coordenação…" className="h-8 flex-1 rounded-md border bg-background px-2" />
                <Button size="sm" variant="outline" type="submit" disabled={!note.trim()}>Adicionar</Button>
              </form>
            )}
          </Sec>
          <Sec icon={FileText} title="Anexos">
            <div className="mb-2 space-y-1.5">
              {ATTACH_KINDS.map((k) => (
                <div key={k} className="flex items-center justify-between rounded-md border bg-background px-2.5 py-1.5">
                  <span className="flex items-center gap-2"><FileText className="size-4 text-muted-foreground" />{k}</span>
                  {f.attachments.includes(k) ? <Pill tone="success">Anexado</Pill> : <Pill tone="neutral">Pendente</Pill>}
                </div>
              ))}
            </div>
            <UploadBox label="Enviar PASG, nota de combustível ou diário de bordo" />
          </Sec>
          <Sec icon={Fuel} title="Combustível utilizado">
            <span className="font-mono text-base font-semibold">{f.fuel ?? "—"}</span>
            {!f.fuel && <span className="ml-2 text-muted-foreground">Informado após o voo, com a nota de combustível.</span>}
          </Sec>
          <Sec icon={History} title="Histórico de versões">
            <ol className="space-y-2">
              {[...f.history].reverse().map((h, i) => (
                <li key={i} className="flex gap-2.5">
                  <span className="grid size-6 shrink-0 place-items-center rounded-full border bg-background font-mono text-[10px] font-bold">#{h.n}</span>
                  <div>
                    <div className="text-[11px] text-muted-foreground">{h.when} · {h.author}</div>
                    <div>
                      <span className="font-medium">{h.field}: </span>
                      {h.from !== null ? (<><span className="text-muted-foreground line-through">{h.from}</span> → <Changed on>{h.to}</Changed></>) : h.to}
                    </div>
                  </div>
                </li>
              ))}
            </ol>
          </Sec>
        </div>
        {role === "coord" && !cancelled && (
          <div className="flex items-center gap-2 border-t bg-background px-5 py-3">
            {confirmCancel ? (
              <>
                <span className="mr-auto text-xs">Cancelar o voo? A tripulação é notificada imediatamente.</span>
                <Button size="sm" variant="ghost" onClick={() => setConfirmCancel(false)}>Voltar</Button>
                <Button size="sm" variant="destructive" onClick={() => { store.cancel(f.id); setConfirmCancel(false); }}>Confirmar cancelamento</Button>
              </>
            ) : (
              <>
                <span className="mr-auto text-[11px] text-muted-foreground">Voo {f.id} · registrado em {f.history[0]?.when ?? fmtDate(f.date)}</span>
                <Button size="sm" variant="outline" className="border-destructive/40 text-destructive-ink hover:bg-destructive/10" onClick={() => setConfirmCancel(true)}><Ban /> Cancelar voo</Button>
              </>
            )}
          </div>
        )}
      </aside>
    </>
  );
}
