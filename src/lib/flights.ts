// Regras e dados de exemplo do protótipo. Único ponto de leitura/escrita dos voos.
export type FlightStatus =
  | "pendente_sg"
  | "pendente_visualizacao"
  | "visualizado"
  | "lido"
  | "recusado"
  | "validado"
  | "cancelado";
export type SlotStatus = "pendente" | "solicitado" | "confirmado" | "nao_disponivel";
export type Tone = "danger" | "dangerSolid" | "warning" | "success" | "info" | "neutral" | "primary";

export const STATUS: Record<FlightStatus, { label: string; tone: Tone; desc: string }> = {
  pendente_sg: { label: "Pendente SG", tone: "warning", desc: "Cadastro incompleto ou incoerente" },
  pendente_visualizacao: {
    label: "Pendente Visualização",
    tone: "danger",
    desc: "Novo ou alterado, ainda não visto",
  },
  visualizado: { label: "Visualizado", tone: "info", desc: "Voo novo aberto pela tripulação" },
  lido: { label: "Lido", tone: "info", desc: "Alteração aberta pela tripulação" },
  recusado: { label: "Voo Recusado", tone: "dangerSolid", desc: "Recusado com motivo" },
  validado: { label: "Validado", tone: "success", desc: "ACK concluído" },
  cancelado: { label: "Cancelado", tone: "neutral", desc: "Voo cancelado" },
};
export const STATUS_ORDER = Object.keys(STATUS) as FlightStatus[];

export const SLOT: Record<SlotStatus, { label: string; tone: Tone }> = {
  pendente: { label: "Pendente Slot", tone: "warning" },
  solicitado: { label: "Slot Solicitado", tone: "info" },
  confirmado: { label: "Slot Confirmado", tone: "success" },
  nao_disponivel: { label: "Slot Não Disponível", tone: "danger" },
};
export const SLOT_ORDER = Object.keys(SLOT) as SlotStatus[];

export const AIRPORTS = [
  { iata: "CWB", city: "Curitiba", name: "Afonso Pena" },
  { iata: "BSB", city: "Brasília", name: "Pres. Juscelino Kubitschek" },
  { iata: "CGH", city: "São Paulo", name: "Congonhas" },
  { iata: "GRU", city: "São Paulo", name: "Guarulhos" },
  { iata: "SDU", city: "Rio de Janeiro", name: "Santos Dumont" },
  { iata: "FLN", city: "Florianópolis", name: "Hercílio Luz" },
  { iata: "POA", city: "Porto Alegre", name: "Salgado Filho" },
  { iata: "CNF", city: "Belo Horizonte", name: "Confins" },
];
export const cityOf = (iata: string) => AIRPORTS.find((a) => a.iata === iata)?.city ?? "";

export const AIRCRAFT = [
  { reg: "PP-JEX", model: "Phenom 300E" },
  { reg: "PR-LXA", model: "Praetor 600" },
  { reg: "PS-EXC", model: "Citation Latitude" },
];
export const PILOTS = ["Rafael Antunes", "Bruno Teixeira", "Carla Menezes", "Sérgio Prado"];
export const CABIN = ["Marina Lopes", "Paula Reis"];
export const PLANNING = ["NOTAM", "Regulamentação", "Pátio", "Hotel", "Jornada", "Slot"];
export const ATTACH_KINDS = ["PASG", "Nota de combustível", "Diário de bordo"];

export interface Note {
  by: string;
  text: string;
}
export interface Change {
  n: number;
  when: string;
  author: string;
  field: string;
  from: string | null;
  to: string;
}
export interface Crew {
  pic: string | null;
  sic: string | null;
  cabin: string | null;
}
export interface Flight {
  id: string;
  aircraft: string;
  date: string;
  time: string;
  from: string;
  to: string;
  crew: Crew;
  passengers: string[];
  service: string;
  obsCoord: Note[];
  obsCrew: Note[];
  attachments: string[];
  fuel: string | null;
  status: FlightStatus;
  slot: SlotStatus;
  version: number;
  validatedVersion: number | null;
  acks: { pic: number | null; sic: number | null };
  changedFields: string[];
  history: Change[];
  refusedReason: string | null;
  planning: string[];
  isNew: boolean;
}
export type AlertKind = "inclusao" | "alteracao" | "cancelamento" | "designacao";
export interface FlightAlert {
  id: number;
  kind: AlertKind;
  flightId: string;
  text: string;
  when: string;
  read: boolean;
}

/* ---------- Regras da máquina de estados ---------- */

/** Travamento pré-voo: sem ACK, ou versão atual diferente da validada. */
export function isLocked(f: Flight): boolean {
  return f.status !== "cancelado" && f.validatedVersion !== f.version;
}

/** Qualquer alteração: nova versão, volta para Pendente Visualização, campo destacado. */
export function applyChange(
  f: Flight,
  field: string,
  label: string,
  from: string,
  to: string,
  author: string,
  when: string,
  patch: Partial<Flight>,
): Flight {
  const version = f.version + 1;
  return {
    ...f,
    ...patch,
    version,
    status: "pendente_visualizacao",
    acks: { pic: null, sic: null },
    isNew: false,
    changedFields: [field],
    history: [...f.history, { n: version, when, author, field: label, from, to }],
  };
}

/** Abrir a ficha: voo novo vira Visualizado; voo alterado vira Lido. */
export function openFlight(f: Flight): Flight {
  if (f.status !== "pendente_visualizacao") return f;
  return { ...f, status: f.version > 1 ? "lido" : "visualizado", isNew: false };
}

export const canAck = (f: Flight) => PLANNING.every((p) => f.planning.includes(p));
export const validAckCount = (f: Flight) => Number(f.acks.pic === f.version) + Number(f.acks.sic === f.version);
export const hasCurrentAck = (f: Flight, pilot: string) =>
  (f.crew.pic === pilot && f.acks.pic === f.version) || (f.crew.sic === pilot && f.acks.sic === f.version);

/** Cada piloto valida individualmente; somente dois ACKs da versão atual liberam o voo. */
export function ackFlight(f: Flight, pilot: string): Flight {
  const position = f.crew.pic === pilot ? "pic" : f.crew.sic === pilot ? "sic" : null;
  if (!position || !canAck(f) || f.status === "cancelado" || f.status === "recusado" || hasCurrentAck(f, pilot)) return f;
  const acks = { ...f.acks, [position]: f.version };
  const next = { ...f, acks };
  const complete = validAckCount(next) === 2;
  return {
    ...next,
    status: complete ? "validado" : f.version > 1 ? "lido" : "visualizado",
    validatedVersion: complete ? f.version : f.validatedVersion,
    changedFields: complete ? [] : f.changedFields,
  };
}

/** Recusa exige motivo. */
export function refuseFlight(f: Flight, reason: string): Flight {
  const r = reason.trim();
  if (!r) return f;
  return { ...f, status: "recusado", refusedReason: r };
}

export interface Draft {
  aircraft: string;
  date: string;
  time: string;
  from: string;
  to: string;
  passengers: string;
  service: string;
  obsCoord: string;
  obsCrew: string;
}
export const EMPTY_DRAFT: Draft = {
  aircraft: "",
  date: "",
  time: "",
  from: "",
  to: "",
  passengers: "",
  service: "",
  obsCoord: "",
  obsCrew: "",
};
export const isIata = (c: string) => AIRPORTS.some((a) => a.iata === c);

/** Checklist passivo do cadastro. */
export function checklist(d: Draft): { key: string; label: string; ok: boolean; hint: string }[] {
  return [
    { key: "aircraft", label: "Aeronave da frota", ok: !!d.aircraft, hint: "Selecione a aeronave" },
    { key: "when", label: "Data e hora de saída", ok: !!d.date && !!d.time, hint: "Informe data e hora" },
    { key: "from", label: "Aeroporto de partida (IATA)", ok: isIata(d.from), hint: "Escolha na lista" },
    { key: "to", label: "Aeroporto de destino (IATA)", ok: isIata(d.to), hint: "Escolha na lista" },
    {
      key: "route",
      label: "Rota coerente",
      ok: isIata(d.from) && isIata(d.to) && d.from !== d.to,
      hint: "Destino deve ser diferente da partida",
    },
    {
      key: "pax",
      label: "Passageiros",
      ok: d.passengers.trim().length > 0,
      hint: "Informe ao menos um passageiro",
    },
    {
      key: "service",
      label: "Serviço de bordo",
      ok: d.service.trim().length > 0,
      hint: "Descreva lanches/refeições",
    },
  ];
}

export function nextId(flights: Flight[]): string {
  const max = flights.reduce((m, f) => Math.max(m, Number(f.id.slice(2)) || 0), 0);
  return `V-${String(max + 1).padStart(4, "0")}`;
}

/* ---------- Datas (fixas, para o esboço) ---------- */
const DAY = 86400000;
export const WEEK_BASE = Date.UTC(2026, 11, 21);
export const WD = ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"];
export const MONTHS = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
export const iso = (t: number) => new Date(t).toISOString().slice(0, 10);
export const weekDays = (offset: number) =>
  Array.from({ length: 7 }, (_, i) => iso(WEEK_BASE + (offset * 7 + i) * DAY));
export const weekOffsetOf = (date: string) =>
  Math.floor((Date.parse(date + "T00:00:00Z") - WEEK_BASE) / (7 * DAY));
export const dayNum = (d: string) => Number(d.slice(8, 10));
export const fmtDate = (d: string) => `${d.slice(8, 10)}/${d.slice(5, 7)}`;
export const fmtLong = (d: string) => {
  const t = new Date(d + "T00:00:00Z");
  return `${WD[(t.getUTCDay() + 6) % 7] ?? ""}, ${dayNum(d)} ${MONTHS[t.getUTCMonth()] ?? ""}`;
};
export const initial = (name: string) => name.trim().charAt(0).toUpperCase();
export const isAssigned = (f: Flight, name: string) =>
  f.crew.pic === name || f.crew.sic === name || f.crew.cabin === name;

/* ---------- Dados de exemplo ---------- */
function mk(p: Partial<Flight> & Pick<Flight, "id" | "aircraft" | "date" | "time" | "from" | "to">): Flight {
  const flight: Flight = {
    crew: { pic: "Rafael Antunes", sic: "Bruno Teixeira", cabin: "Marina Lopes" },
    passengers: ["A. Vasconcelos", "L. Brandão"],
    service: "Café da manhã leve, água e sucos",
    obsCoord: [],
    obsCrew: [],
    attachments: [],
    fuel: null,
    status: "validado",
    slot: "confirmado",
    version: 1,
    validatedVersion: 1,
    acks: { pic: null, sic: null },
    changedFields: [],
    history: [{ n: 1, when: "14/12 09:10", author: "Daniela (Coord.)", field: "Voo registrado", from: null, to: "Cadastro inicial" }],
    refusedReason: null,
    planning: [...PLANNING],
    isNew: false,
    ...p,
  };
  if (flight.validatedVersion === null) return flight;
  return { ...flight, acks: { pic: flight.validatedVersion, sic: flight.validatedVersion } };
}

export const SEED_FLIGHTS: Flight[] = [
  mk({ id: "V-0131", aircraft: "PP-JEX", date: "2026-12-03", time: "10:00", from: "CWB", to: "POA", fuel: "980 L", attachments: ["PASG", "Nota de combustível", "Diário de bordo"] }),
  mk({ id: "V-0134", aircraft: "PR-LXA", date: "2026-12-09", time: "07:45", from: "CWB", to: "CNF", fuel: "1.420 L", attachments: ["PASG", "Diário de bordo"] }),
  mk({ id: "V-0137", aircraft: "PS-EXC", date: "2026-12-15", time: "13:20", from: "CGH", to: "BSB", fuel: "1.310 L", attachments: ["PASG"] }),
  mk({ id: "V-0139", aircraft: "PP-JEX", date: "2026-12-17", time: "17:05", from: "BSB", to: "CWB", fuel: "1.240 L", attachments: ["PASG", "Nota de combustível"] }),
  mk({
    id: "V-0141", aircraft: "PP-JEX", date: "2026-12-21", time: "07:30", from: "CWB", to: "CGH",
    passengers: ["A. Vasconcelos", "L. Brandão", "T. Moraes"],
    obsCoord: [{ by: "D", text: "Confirmar catering até 20/12" }],
    obsCrew: [{ by: "R", text: "Pátio 3 reservado em CGH" }],
    attachments: ["PASG"],
  }),
  mk({
    id: "V-0142", aircraft: "PP-JEX", date: "2026-12-21", time: "16:00", from: "CGH", to: "CWB",
    status: "visualizado", slot: "solicitado", validatedVersion: null, planning: ["NOTAM", "Pátio"],
    service: "Lanche da tarde, espumante",
  }),
  mk({
    id: "V-0143", aircraft: "PR-LXA", date: "2026-12-22", time: "09:15", from: "CWB", to: "BSB",
    crew: { pic: "Rafael Antunes", sic: "Carla Menezes", cabin: "Marina Lopes" },
    passengers: ["H. Figueiredo", "M. Albuquerque", "R. Siqueira", "C. Pacheco"],
    service: "Café da manhã completo; 1 refeição sem glúten",
    status: "pendente_visualizacao", slot: "solicitado", version: 3, validatedVersion: 2,
    changedFields: ["time"], planning: ["NOTAM", "Regulamentação", "Pátio", "Hotel"],
    obsCoord: [{ by: "D", text: "Confirmar catering" }, { by: "D", text: "Passageiro C. Pacheco embarca com bagagem extra" }],
    obsCrew: [{ by: "R", text: "Verificar NOTAM de obra na pista 11L de BSB" }, { by: "M", text: "Refeição sem glúten confirmada" }],
    attachments: ["PASG"],
    history: [
      { n: 1, when: "15/12 10:32", author: "Daniela (Coord.)", field: "Voo registrado", from: null, to: "Cadastro inicial" },
      { n: 2, when: "16/12 15:48", author: "Daniela (Coord.)", field: "Passageiros", from: "3 passageiros", to: "4 passageiros (+ C. Pacheco)" },
      { n: 3, when: "18/12 14:02", author: "Daniela (Coord.)", field: "Horário de saída", from: "08:30", to: "09:15" },
    ],
  }),
  mk({
    id: "V-0144", aircraft: "PR-LXA", date: "2026-12-23", time: "11:00", from: "BSB", to: "SDU",
    crew: { pic: "Carla Menezes", sic: "Bruno Teixeira", cabin: "Paula Reis" },
    status: "lido", slot: "pendente", version: 2, validatedVersion: null, planning: [],
    history: [
      { n: 1, when: "15/12 11:05", author: "Daniela (Coord.)", field: "Voo registrado", from: null, to: "Cadastro inicial" },
      { n: 2, when: "17/12 09:20", author: "Daniela (Coord.)", field: "Aeronave", from: "PS-EXC", to: "PR-LXA" },
    ],
  }),
  mk({
    id: "V-0145", aircraft: "PS-EXC", date: "2026-12-23", time: "18:40", from: "SDU", to: "CWB",
    crew: { pic: "Bruno Teixeira", sic: "Carla Menezes", cabin: "Paula Reis" },
    status: "recusado", slot: "pendente", validatedVersion: null, planning: [],
    refusedReason: "Jornada excedida — repouso mínimo não cumprido após V-0144",
  }),
  mk({
    id: "V-0146", aircraft: "PS-EXC", date: "2026-12-24", time: "08:00", from: "CWB", to: "FLN",
    status: "cancelado", slot: "nao_disponivel", version: 2, validatedVersion: null,
    history: [
      { n: 1, when: "14/12 16:40", author: "Daniela (Coord.)", field: "Voo registrado", from: null, to: "Cadastro inicial" },
      { n: 2, when: "18/12 08:15", author: "Daniela (Coord.)", field: "Status", from: "Validado", to: "Cancelado" },
    ],
  }),
  mk({
    id: "V-0147", aircraft: "PP-JEX", date: "2026-12-26", time: "10:30", from: "CWB", to: "GRU",
    passengers: ["E. Nogueira", "S. Camargo"],
    service: "Brunch, água e café",
    status: "pendente_visualizacao", slot: "pendente", validatedVersion: null, planning: [], isNew: true,
    obsCoord: [{ by: "D", text: "Passageiros chegam 20 min antes" }],
    history: [{ n: 1, when: "19/12 09:02", author: "Daniela (Coord.)", field: "Voo registrado", from: null, to: "Cadastro inicial" }],
  }),
  mk({
    id: "V-0148", aircraft: "PS-EXC", date: "2026-12-27", time: "14:00", from: "GRU", to: "",
    crew: { pic: null, sic: null, cabin: null }, passengers: [], service: "",
    status: "pendente_sg", slot: "pendente", validatedVersion: null, planning: [],
    history: [{ n: 1, when: "19/12 09:40", author: "Daniela (Coord.)", field: "Rascunho salvo", from: null, to: "Cadastro incompleto" }],
  }),
  mk({
    id: "V-0149", aircraft: "PR-LXA", date: "2026-12-27", time: "19:30", from: "CWB", to: "POA",
    crew: { pic: null, sic: null, cabin: null },
    passengers: ["V. Lacerda"], service: "Jantar leve",
    status: "pendente_visualizacao", slot: "pendente", validatedVersion: null, planning: [], isNew: true,
    history: [{ n: 1, when: "19/12 10:05", author: "Daniela (Coord.)", field: "Voo registrado", from: null, to: "Cadastro inicial" }],
  }),
];

export const SEED_ALERTS: FlightAlert[] = [
  { id: 4, kind: "inclusao", flightId: "V-0147", text: "Novo voo CWB → GRU em 26/12 às 10:30", when: "19/12 09:02", read: false },
  { id: 3, kind: "alteracao", flightId: "V-0143", text: "Horário de saída alterado: 08:30 → 09:15", when: "18/12 14:02", read: false },
  { id: 2, kind: "cancelamento", flightId: "V-0146", text: "Voo CWB → FLN de 24/12 foi cancelado", when: "18/12 08:15", read: true },
  { id: 1, kind: "designacao", flightId: "V-0142", text: "Você foi designado para CGH → CWB em 21/12", when: "16/12 11:30", read: true },
];

export interface Briefing {
  iata: string;
  versions: { v: number; date: string; author: string; sections: { title: string; text: string; changed?: boolean }[] }[];
}
const b = (iata: string, extra: string): Briefing => ({
  iata,
  versions: [
    {
      v: 3, date: "12/12/2026", author: "Sérgio Prado",
      sections: [
        { title: "Pista e operação", text: extra, changed: true },
        { title: "Pátio e handling", text: "Pátio de aviação geral; handling contratado com 24 h de antecedência." },
        { title: "Combustível", text: "Abastecimento por caminhão; solicitar com 2 h de antecedência." },
        { title: "Restrições recorrentes", text: "Slot obrigatório em horário de pico (07h–10h e 17h–20h)." },
        { title: "Hotel e transporte", text: "Hotel conveniado a 10 min; transfer agendado pela Coordenação." },
      ],
    },
    {
      v: 2, date: "03/09/2026", author: "Sérgio Prado",
      sections: [
        { title: "Pista e operação", text: "Operação normal nas duas cabeceiras." },
        { title: "Pátio e handling", text: "Pátio de aviação geral; handling contratado com 24 h de antecedência." },
        { title: "Combustível", text: "Abastecimento por caminhão; solicitar com 2 h de antecedência.", changed: true },
        { title: "Restrições recorrentes", text: "Slot obrigatório em horário de pico (07h–10h e 17h–20h)." },
        { title: "Hotel e transporte", text: "Hotel conveniado a 10 min; transfer agendado pela Coordenação." },
      ],
    },
    {
      v: 1, date: "20/03/2026", author: "Carla Menezes",
      sections: [
        { title: "Pista e operação", text: "Operação normal nas duas cabeceiras." },
        { title: "Pátio e handling", text: "Pátio de aviação geral; handling contratado com 24 h de antecedência." },
        { title: "Restrições recorrentes", text: "Slot obrigatório em horário de pico (07h–10h e 17h–20h)." },
      ],
    },
  ],
});
export const BRIEFINGS: Briefing[] = [
  b("CWB", "Atenção a nevoeiro matinal entre maio e agosto; alternativa preferencial FLN."),
  b("BSB", "Obra na pista 11L até fev/2027; operar pela 11R, táxi mais longo."),
  b("CGH", "Pista curta; operação restrita com pista molhada. Fechado das 23h às 6h."),
  b("SDU", "Aproximação visual exigente; tripulação com treinamento específico."),
  b("FLN", "Vento de través frequente à tarde; avaliar componente antes da decolagem."),
  b("GRU", "Táxi longo até o pátio de aviação executiva; prever 20 min."),
];
