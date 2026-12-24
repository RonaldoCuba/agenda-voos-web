import { useState } from "react";
import { AlertTriangle, Check, CheckCircle2, CircleDashed, FileDown, FileSpreadsheet, Plus, Search, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import { useFlights } from "@/hooks/use-flights";
import { AIRCRAFT, AIRPORTS, BRIEFINGS, EMPTY_DRAFT, checklist, cityOf, fmtDate, nextId, type Draft } from "@/lib/flights";
import { Chip, Logo, Pill, RouteText, Seg, SlotBadge, StatusBadge, UploadBox } from "./primitives";
import { Agenda, FlightDrawer, LayoutBase, PageHead, Shell, type WebProps } from "./web-shell";

const demo = (what: string) => toast(`${what} não está conectado nesta demonstração.`);
const inputCls = "h-9 w-full rounded-lg border bg-card px-3 outline-hidden focus:border-primary";
const norm = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

/* ---------- 1 · Login ---------- */
function Login({ go, role, onRoleChange }: WebProps) {
  return (
    <div className="grid min-h-dvh min-w-[1280px] grid-cols-[1.1fr_1fr] text-[13px]">
      <div className="flex flex-col justify-between bg-primary p-14 text-primary-foreground">
        <span className="inline-flex items-center gap-2 text-lg font-semibold">✈ Agenda de Voos</span>
        <div>
          <div className="font-mono text-sm opacity-80">CWB → BSB · 09:15 · PR-LXA</div>
          <h2 className="mt-3 max-w-md text-4xl font-semibold leading-tight tracking-tight">Cada voo numerado. Cada alteração registrada.</h2>
          <p className="mt-4 max-w-md opacity-85">Coordenação, Piloto Chefe e tripulação na mesma agenda — sem grupos de mensagens, com histórico confiável.</p>
        </div>
        <span className="text-xs opacity-70">Acesso Web: Coordenação de Voo e Piloto Chefe</span>
      </div>
      <div className="grid place-items-center bg-background">
        <form className="w-[380px] rounded-xl border bg-card p-8 shadow-sm" onSubmit={(e) => { e.preventDefault(); go("agenda"); }}>
          <Logo />
          <h3 className="mt-6 text-xl font-semibold">Entrar</h3>
          <p className="text-muted-foreground">Use sua conta corporativa.</p>
          <label className="mt-4 block text-xs font-medium">Perfil de demonstração
            <select aria-label="Perfil de demonstração" value={role} onChange={(e) => onRoleChange?.(e.target.value === "chefe" ? "chefe" : "coord")} className={cn(inputCls, "mt-1")}>
              <option value="coord">Coordenação</option><option value="chefe">Piloto Chefe</option>
            </select>
          </label>
          <label className="mt-5 block text-xs font-medium">E-mail
            <input type="email" placeholder="nome@empresa.com.br" className={cn(inputCls, "mt-1")} />
          </label>
          <label className="mt-3 block text-xs font-medium">Senha
            <input type="password" placeholder="••••••••" className={cn(inputCls, "mt-1")} />
          </label>
          <Button type="submit" className="mt-5 w-full">Entrar</Button>
          <div className="my-4 flex items-center gap-3 text-[11px] text-muted-foreground"><span className="h-px flex-1 bg-border" />ou<span className="h-px flex-1 bg-border" /></div>
          <Button type="button" variant="outline" className="w-full" onClick={() => go("agenda")}>
            <span className="grid grid-cols-2 gap-px"><i className="size-1.5 bg-destructive" /><i className="size-1.5 bg-success" /><i className="size-1.5 bg-info" /><i className="size-1.5 bg-warning" /></span>
            Entrar com SSO Microsoft 365
          </Button>
          <p className="mt-5 rounded-lg border border-warning/45 bg-warning/15 p-2.5 text-[11px] text-warning-ink">
            Demonstração: o login ainda não está conectado. Os botões abrem a agenda sem verificar e-mail ou senha.
          </p>
        </form>
      </div>
    </div>
  );
}

/* ---------- 4 · Criação / edição ---------- */
function AirportInput({ label, value, onChange, error }: { label: string; value: string; onChange: (iata: string) => void; error?: string | null }) {
  const [text, setText] = useState("");
  const [open, setOpen] = useState(false);
  const q = norm(text);
  const hits = q ? AIRPORTS.filter((a) => norm(`${a.city} ${a.iata} ${a.name}`).includes(q)) : AIRPORTS;
  return (
    <div className="relative">
      <label className="block text-xs font-medium">{label}
        <div className="relative mt-1">
          <input
            value={text}
            placeholder="Digite a cidade (ex.: Curitiba)"
            onFocus={() => setOpen(true)}
            onBlur={() => setOpen(false)}
            onChange={(e) => { setText(e.target.value); setOpen(true); onChange(""); }}
            className={cn(inputCls, "pr-14", error && "border-destructive")}
          />
          {value && <span className="absolute right-2 top-1/2 -translate-y-1/2 rounded bg-primary px-1.5 py-0.5 font-mono text-[11px] font-bold text-primary-foreground">{value}</span>}
        </div>
      </label>
      {open && !value && (
        <ul className="absolute z-20 mt-1 max-h-52 w-full overflow-y-auto rounded-lg border bg-popover p-1 shadow-lg">
          {hits.map((a) => (
            <li key={a.iata}>
              <button type="button" onMouseDown={(e) => { e.preventDefault(); onChange(a.iata); setText(`${a.city} — ${a.name}`); setOpen(false); }} className="flex w-full items-center justify-between rounded-md px-2 py-1.5 text-left hover:bg-accent">
                <span>{a.city} <span className="text-muted-foreground">· {a.name}</span></span>
                <span className="font-mono font-semibold text-primary">{a.iata}</span>
              </button>
            </li>
          ))}
          {hits.length === 0 && <li className="px-2 py-1.5 text-muted-foreground">Nenhum aeroporto encontrado</li>}
        </ul>
      )}
      {error && <p className="mt-1 text-[11px] text-destructive-ink">{error}</p>}
    </div>
  );
}

function FlightForm({ go }: WebProps) {
  const store = useFlights();
  const [d, setD] = useState<Draft>(EMPTY_DRAFT);
  const [tried, setTried] = useState(false);
  const set = (p: Partial<Draft>) => setD((x) => ({ ...x, ...p }));
  const items = checklist(d);
  const ok = (k: string) => items.find((i) => i.key === k)?.ok ?? false;
  const err = (k: string) => (tried && !ok(k) ? (items.find((i) => i.key === k)?.hint ?? null) : null);
  const allOk = items.every((i) => i.ok);
  const sameRoute = !!d.from && d.from === d.to;
  const Card = ({ title, children }: { title: string; children: React.ReactNode }) => (
    <div className="rounded-lg border bg-card p-4">
      <h3 className="mb-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground">{title}</h3>
      {children}
    </div>
  );
  return (
    <>
      <PageHead title="Novo voo" sub="O mesmo formulário é usado para editar um voo existente">
        <Button variant="ghost" onClick={() => go("agenda")}>Descartar</Button>
        <Button variant="outline" onClick={() => { const id = store.save(d, false); go("detalhe", id); }}>Salvar rascunho</Button>
        <Button onClick={() => { setTried(true); if (allOk) { const id = store.save(d, true); go("detalhe", id); } }}>Publicar voo</Button>
      </PageHead>
      <div className="grid grid-cols-[1fr_320px] items-start gap-4">
        <div className="space-y-4">
          {Card({ title: "Identificação", children: (
            <div className="grid grid-cols-[180px_1fr] gap-4">
              <label className="block text-xs font-medium">ID do voo
                <input readOnly value={nextId(store.flights)} className={cn(inputCls, "mt-1 bg-muted font-mono")} />
                <span className="mt-1 block text-[11px] font-normal text-muted-foreground">Gerado automaticamente</span>
              </label>
              <div>
                <div className="text-xs font-medium">Aeronave (frota)</div>
                <div className="mt-1 flex flex-wrap gap-2">
                  {AIRCRAFT.map((a) => (
                    <button key={a.reg} type="button" onClick={() => set({ aircraft: a.reg })} className={cn("rounded-lg border px-3 py-1.5 text-left", d.aircraft === a.reg ? "border-primary bg-primary/10" : "bg-card hover:border-primary/40", err("aircraft") && "border-destructive")}>
                      <span className="block font-mono font-semibold">{a.reg}</span>
                      <span className="block text-[11px] text-muted-foreground">{a.model}</span>
                    </button>
                  ))}
                </div>
                {err("aircraft") && <p className="mt-1 text-[11px] text-destructive-ink">{err("aircraft")}</p>}
              </div>
            </div>
          ) })}
          {Card({ title: "Rota e horário", children: (
            <div className="grid grid-cols-2 gap-4">
              <AirportInput label="Aeroporto de partida" value={d.from} onChange={(v) => set({ from: v })} error={err("from")} />
              <AirportInput label="Aeroporto de destino" value={d.to} onChange={(v) => set({ to: v })} error={sameRoute ? "Destino igual à partida" : err("to")} />
              <label className="block text-xs font-medium">Data de saída
                <input type="date" value={d.date} onChange={(e) => set({ date: e.target.value })} className={cn(inputCls, "mt-1", tried && !d.date && "border-destructive")} />
              </label>
              <label className="block text-xs font-medium">Hora de decolagem
                <input type="time" value={d.time} onChange={(e) => set({ time: e.target.value })} className={cn(inputCls, "mt-1 font-mono", tried && !d.time && "border-destructive")} />
              </label>
              {err("when") && <p className="col-span-2 -mt-2 text-[11px] text-destructive-ink">{err("when")}</p>}
            </div>
          ) })}
          {Card({ title: "Passageiros e serviço de bordo", children: (
            <div className="grid grid-cols-2 gap-4">
              <label className="block text-xs font-medium">Passageiros (um por linha)
                <textarea rows={4} value={d.passengers} onChange={(e) => set({ passengers: e.target.value })} placeholder={"H. Figueiredo\nM. Albuquerque"} className={cn(inputCls, "mt-1 h-auto py-2", err("pax") && "border-destructive")} />
                {err("pax") && <span className="text-[11px] font-normal text-destructive-ink">{err("pax")}</span>}
              </label>
              <label className="block text-xs font-medium">Serviço de bordo (lanches/refeições)
                <textarea rows={4} value={d.service} onChange={(e) => set({ service: e.target.value })} placeholder="Café da manhã completo; 1 refeição sem glúten" className={cn(inputCls, "mt-1 h-auto py-2", err("service") && "border-destructive")} />
                {err("service") && <span className="text-[11px] font-normal text-destructive-ink">{err("service")}</span>}
              </label>
            </div>
          ) })}
          {Card({ title: "Observações (separadas)", children: (
            <div className="grid grid-cols-2 gap-4">
              <label className="block text-xs font-medium">Para a Coordenação
                <textarea rows={2} value={d.obsCoord} onChange={(e) => set({ obsCoord: e.target.value })} placeholder="Confirmar catering" className={cn(inputCls, "mt-1 h-auto py-2")} />
              </label>
              <label className="block text-xs font-medium">Para a Tripulação
                <textarea rows={2} value={d.obsCrew} onChange={(e) => set({ obsCrew: e.target.value })} placeholder="Passageiro com mobilidade reduzida" className={cn(inputCls, "mt-1 h-auto py-2")} />
              </label>
              <p className="col-span-2 text-[11px] text-muted-foreground">Cada observação é gravada com a inicial do autor — ex.: <b className="font-mono text-primary">D:</b> Confirmar catering.</p>
            </div>
          ) })}
          {Card({ title: "Tripulação, anexos e combustível", children: (
            <div className="grid grid-cols-2 gap-4">
              <div className="rounded-lg border bg-background p-3">
                <div className="font-medium">Tripulação: 2 pilotos + 1 assistente</div>
                <p className="text-muted-foreground">Designada pelo Piloto Chefe depois da publicação.</p>
                <Pill tone="warning" className="mt-2">Aguardando designação</Pill>
              </div>
              <div className="space-y-2">
                <UploadBox label="PASG, nota de combustível, diário de bordo" />
                <p className="text-[11px] text-muted-foreground">Combustível utilizado é preenchido após o voo.</p>
              </div>
            </div>
          ) })}
        </div>
        <aside className="sticky top-0 rounded-lg border bg-card p-4">
          <h3 className="flex items-center gap-2 font-semibold"><ShieldCheck className="size-4 text-primary" /> Checklist passivo</h3>
          <p className="mb-3 text-[11px] text-muted-foreground">Valida o cadastro enquanto você preenche.</p>
          <ul className="space-y-2">
            {items.map((i) => (
              <li key={i.key} className="flex items-start gap-2">
                {i.ok ? <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-success" /> : i.key === "route" && sameRoute ? <AlertTriangle className="mt-0.5 size-4 shrink-0 text-destructive" /> : <CircleDashed className="mt-0.5 size-4 shrink-0 text-muted-foreground" />}
                <span>
                  <span className={cn("block", i.ok && "text-muted-foreground")}>{i.label}</span>
                  {!i.ok && <span className="block text-[11px] text-muted-foreground">{i.hint}</span>}
                </span>
              </li>
            ))}
          </ul>
          <div className={cn("mt-4 rounded-lg border p-2.5 text-xs", allOk ? "border-success/35 bg-success/12 text-success-ink" : "border-warning/45 bg-warning/15 text-warning-ink")}>
            {allOk ? "Cadastro completo. Ao publicar, o voo entra como Pendente Visualização e a tripulação é notificada." : "Cadastro incompleto. Salvar agora deixa o voo como Pendente SG; só é possível publicar com tudo validado."}
          </div>
        </aside>
      </div>
    </>
  );
}

/* ---------- Voos (lista) ---------- */
const Th = ({ children }: { children: React.ReactNode }) => <th className="px-3 py-2 text-left text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">{children}</th>;
const Td = ({ children, className }: { children: React.ReactNode; className?: string }) => <td className={cn("px-3 py-2", className)}>{children}</td>;

function VoosList({ go }: WebProps) {
  const { flights } = useFlights();
  return (
    <>
      <PageHead title="Voos" sub="Todos os voos, numerados"><Button onClick={() => go("novo")}><Plus /> Novo Voo</Button></PageHead>
      <div className="overflow-hidden rounded-lg border bg-card">
        <table className="w-full">
          <thead className="border-b bg-muted"><tr><Th>ID</Th><Th>Data</Th><Th>Rota</Th><Th>Aeronave</Th><Th>Versão</Th><Th>Slot</Th><Th>Status</Th></tr></thead>
          <tbody>
            {[...flights].sort((a, b) => b.id.localeCompare(a.id)).map((f) => (
              <tr key={f.id} onClick={() => go("detalhe", f.id)} className={cn("cursor-pointer border-b last:border-0 hover:bg-accent/60", f.status === "pendente_visualizacao" && "bg-destructive/5")}>
                <Td className="font-mono font-semibold">{f.id}</Td>
                <Td className="font-mono">{fmtDate(f.date)} {f.time}</Td>
                <Td><RouteText from={f.from} to={f.to} /></Td>
                <Td>{f.aircraft}</Td>
                <Td className="font-mono">v{f.version}</Td>
                <Td><SlotBadge slot={f.slot} /></Td>
                <Td><StatusBadge status={f.status} /></Td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

/* ---------- 6 · Relatórios ---------- */
function Reports() {
  const { flights } = useFlights();
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const rows = flights
    .filter((f) => f.status !== "cancelado" && (!from || f.date >= from) && (!to || f.date <= to))
    .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time))
    .flatMap((f) => f.passengers.map((p) => ({ f, p })));
  return (
    <>
      <PageHead title="Relatórios" sub="Passageiros por voo">
        <Button variant="outline" onClick={() => demo("Exportar PDF")}><FileDown /> Exportar PDF</Button>
        <Button variant="outline" onClick={() => demo("Exportar Excel")}><FileSpreadsheet /> Exportar Excel</Button>
      </PageHead>
      <div className="mb-3 flex items-end gap-4 rounded-lg border bg-card p-3">
        <label className="text-xs font-medium">De
          <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className={cn(inputCls, "mt-1 w-44")} />
        </label>
        <label className="text-xs font-medium">Até
          <input type="date" value={to} onChange={(e) => setTo(e.target.value)} className={cn(inputCls, "mt-1 w-44")} />
        </label>
        <Button variant="ghost" onClick={() => { setFrom(""); setTo(""); }}>Limpar</Button>
        <span className="mb-2 text-[11px] text-muted-foreground">Período sem limite: deixe em branco para todo o histórico.</span>
        <span className="mb-2 ml-auto font-mono text-xs">{rows.length} passageiros · {new Set(rows.map((r) => r.f.id)).size} voos</span>
      </div>
      <div className="overflow-hidden rounded-lg border bg-card">
        <table className="w-full">
          <thead className="border-b bg-muted"><tr><Th>Voo</Th><Th>Data</Th><Th>Rota</Th><Th>Aeronave</Th><Th>Passageiro</Th><Th>Status do voo</Th></tr></thead>
          <tbody>
            {rows.map(({ f, p }, i) => (
              <tr key={f.id + p} className={cn("border-b last:border-0", i % 2 === 1 && "bg-background")}>
                <Td className="font-mono font-semibold">{f.id}</Td>
                <Td className="font-mono">{fmtDate(f.date)}/{f.date.slice(0, 4)}</Td>
                <Td><RouteText from={f.from} to={f.to} /></Td>
                <Td>{f.aircraft}</Td>
                <Td>{p}</Td>
                <Td><StatusBadge status={f.status} /></Td>
              </tr>
            ))}
            {rows.length === 0 && <tr><Td className="py-8 text-center text-muted-foreground">Nenhum passageiro no período</Td></tr>}
          </tbody>
        </table>
      </div>
    </>
  );
}

/* ---------- 7 · Airport Briefing ---------- */
function Briefings() {
  const [q, setQ] = useState("");
  const [sel, setSel] = useState("BSB");
  const [ver, setVer] = useState(3);
  const list = BRIEFINGS.filter((b) => norm(`${b.iata} ${cityOf(b.iata)}`).includes(norm(q)));
  const br = BRIEFINGS.find((b) => b.iata === sel);
  const v = br?.versions.find((x) => x.v === ver) ?? br?.versions[0];
  return (
    <>
      <PageHead title="Airport Briefing" sub="Briefing operacional por aeroporto, com controle de versões">
        <Button onClick={() => demo("Novo Briefing")}><Plus /> Novo Briefing</Button>
      </PageHead>
      <div className="grid grid-cols-[300px_1fr] items-start gap-4">
        <div className="rounded-lg border bg-card p-3">
          <div className="relative mb-2">
            <Search className="absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <input aria-label="Buscar aeroporto" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar por cidade ou IATA" className={cn(inputCls, "pl-8")} />
          </div>
          {list.map((b) => (
            <button key={b.iata} type="button" onClick={() => { setSel(b.iata); setVer(b.versions[0]?.v ?? 1); }} className={cn("flex w-full items-center gap-3 rounded-lg px-2.5 py-2 text-left", sel === b.iata ? "bg-primary/10" : "hover:bg-accent")}>
              <span className="w-11 rounded bg-primary py-1 text-center font-mono text-xs font-bold text-primary-foreground">{b.iata}</span>
              <span className="min-w-0 flex-1">
                <span className="block font-medium">{cityOf(b.iata)}</span>
                <span className="block text-[11px] text-muted-foreground">v{b.versions[0]?.v} · {b.versions[0]?.date}</span>
              </span>
            </button>
          ))}
        </div>
        {br && v && (
          <div className="rounded-lg border bg-card">
            <div className="flex items-start justify-between border-b p-4">
              <div>
                <div className="font-mono text-2xl font-semibold">{br.iata}</div>
                <div className="text-muted-foreground">{cityOf(br.iata)} · {AIRPORTS.find((a) => a.iata === br.iata)?.name}</div>
              </div>
              <div className="text-right">
                <Seg size="sm" value={String(v.v)} onChange={(x) => setVer(Number(x))} options={br.versions.map((x) => ({ value: String(x.v), label: `v${x.v}${x.v === br.versions[0]?.v ? " · atual" : ""}` }))} />
                <div className="mt-1.5 text-[11px] text-muted-foreground">Atualizado em {v.date} por {v.author}</div>
              </div>
            </div>
            <div className="divide-y">
              {v.sections.map((s) => (
                <div key={s.title} className="grid grid-cols-[200px_1fr] gap-4 p-4">
                  <div className="font-medium">{s.title}{s.changed && <Pill tone="danger" className="ml-2">Alterado na v{v.v}</Pill>}</div>
                  <p className={cn(s.changed && "rounded bg-destructive/10 px-2 py-1 text-destructive-ink")}>{s.text}</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </>
  );
}

/* ---------- 8 · Administração ---------- */
const USERS = [
  ["Daniela Souza", "daniela@exemplo.com.br", "Coordenação de Voo", "Web"],
  ["Sérgio Prado", "sergio@exemplo.com.br", "Piloto Chefe", "Web + App"],
  ["Rafael Antunes", "rafael@exemplo.com.br", "Piloto", "App"],
  ["Bruno Teixeira", "bruno@exemplo.com.br", "Piloto", "App"],
  ["Carla Menezes", "carla@exemplo.com.br", "Piloto", "App"],
  ["Marina Lopes", "marina@exemplo.com.br", "Comissária", "App"],
  ["Paula Reis", "paula@exemplo.com.br", "Comissária", "App"],
] as const;
const PROFILES = ["Coordenação", "Piloto Chefe", "Piloto", "Comissária"];
const PERMS: [string, boolean[]][] = [
  ["Registrar, alterar e cancelar voos", [true, false, false, false]],
  ["Ver painel de indicadores", [true, true, false, false]],
  ["Designar tripulação", [false, true, false, false]],
  ["Validar ACK / recusar voo", [false, true, true, false]],
  ["Atualizar status do slot", [false, true, true, false]],
  ["Ver voos atribuídos e serviço de bordo", [true, true, true, true]],
  ["Editar Airport Briefing", [true, true, false, false]],
  ["Exportar relatórios", [true, true, false, false]],
];
const CRITICAL = ["Horário de saída", "Aeronave", "Aeroporto de partida", "Aeroporto de destino", "Tripulação", "Passageiros", "Serviço de bordo", "Observações"];

function Admin() {
  const [tab, setTab] = useState<"usuarios" | "perfis" | "campos">("usuarios");
  const [crit, setCrit] = useState<string[]>(CRITICAL.slice(0, 5));
  return (
    <>
      <PageHead title="Administração" sub="Usuários, perfis, permissões e campos críticos">
        {tab === "usuarios" && <Button onClick={() => demo("Novo usuário")}><Plus /> Novo usuário</Button>}
      </PageHead>
      <div className="mb-3">
        <Seg value={tab} onChange={setTab} options={[{ value: "usuarios", label: "Usuários" }, { value: "perfis", label: "Perfis e permissões" }, { value: "campos", label: "Campos críticos" }]} />
      </div>
      {tab === "usuarios" && (
        <div className="overflow-hidden rounded-lg border bg-card">
          <table className="w-full">
            <thead className="border-b bg-muted"><tr><Th>Nome</Th><Th>E-mail</Th><Th>Perfil</Th><Th>Acesso</Th><Th>Situação</Th></tr></thead>
            <tbody>
              {USERS.map(([n, e, p, a]) => (
                <tr key={e} className="border-b last:border-0">
                  <Td><span className="flex items-center gap-2.5"><span className="grid size-7 place-items-center rounded-full bg-primary/10 text-xs font-semibold text-primary">{n.charAt(0)}</span><span className="font-medium">{n}</span></span></Td>
                  <Td className="text-muted-foreground">{e}</Td>
                  <Td><Pill tone="primary">{p}</Pill></Td>
                  <Td>{a}</Td>
                  <Td><Pill tone="success">Ativo</Pill></Td>
                </tr>
              ))}
              <tr><Td className="text-muted-foreground">Secretaria</Td><Td className="text-muted-foreground">—</Td><Td><Pill tone="neutral">Sem acesso</Pill></Td><Td>—</Td><Td className="text-[11px] text-muted-foreground">Comunicada pela Coordenação</Td></tr>
            </tbody>
          </table>
        </div>
      )}
      {tab === "perfis" && (
        <div className="overflow-hidden rounded-lg border bg-card">
          <table className="w-full">
            <thead className="border-b bg-muted"><tr><Th>Permissão</Th>{PROFILES.map((p) => <Th key={p}>{p}</Th>)}</tr></thead>
            <tbody>
              {PERMS.map(([label, vals]) => (
                <tr key={label} className="border-b last:border-0">
                  <Td className="font-medium">{label}</Td>
                  {vals.map((ok, i) => <Td key={i}>{ok ? <span className="grid size-5 place-items-center rounded bg-success text-primary-foreground"><Check className="size-3.5" /></span> : <span className="block size-5 rounded border bg-background" />}</Td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {tab === "campos" && (
        <div className="max-w-2xl rounded-lg border bg-card">
          <p className="border-b p-4 text-muted-foreground">Alterar um campo crítico devolve o voo para <b className="text-destructive-ink">Pendente Visualização</b>, destaca o campo em vermelho e exige novo ACK.</p>
          {CRITICAL.map((c) => (
            <label key={c} className="flex items-center justify-between border-b px-4 py-2.5 last:border-0">
              <span className="font-medium">{c}</span>
              <span className="flex items-center gap-3">
                {crit.includes(c) && <Pill tone="danger">Exige novo ACK</Pill>}
                <Switch checked={crit.includes(c)} onCheckedChange={(on) => setCrit((x) => (on ? [...x, c] : x.filter((y) => y !== c)))} />
              </span>
            </label>
          ))}
        </div>
      )}
    </>
  );
}

function Passageiros() {
  return (
    <>
      <PageHead title="Passageiros" sub="Cadastro de passageiros frequentes" />
      <div className="grid h-80 place-items-center rounded-lg border-2 border-dashed bg-card text-center text-muted-foreground">
        <div>Tela fora do escopo deste esboço.<br />A lista de passageiros por voo está em Relatórios.</div>
      </div>
    </>
  );
}

export function WebPrototype(p: WebProps) {
  const { get } = useFlights();
  if (p.screen === "login") return <Login {...p} />;
  const f = p.screen === "detalhe" ? get(p.voo) ?? get("V-0143") : undefined;
  return (
    <Shell {...p} overlay={f ? <FlightDrawer key={f.id} f={f} role={p.role} onClose={() => p.go("agenda")} /> : undefined}>
      {p.screen === "layout" && <LayoutBase />}
      {(p.screen === "agenda" || p.screen === "detalhe") && <Agenda {...p} />}
      {p.screen === "novo" && <FlightForm {...p} />}
      {p.screen === "voos" && <VoosList {...p} />}
      {p.screen === "passageiros" && <Passageiros />}
      {p.screen === "relatorios" && <Reports />}
      {p.screen === "briefings" && <Briefings />}
      {p.screen === "admin" && <Admin />}
    </Shell>
  );
}
