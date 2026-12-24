import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from "react";
import {
  SEED_ALERTS,
  SEED_FLIGHTS,
  ackFlight,
  applyChange,
  nextId,
  openFlight,
  refuseFlight,
  type AlertKind,
  type Crew,
  type Draft,
  type Flight,
  type FlightAlert,
  type SlotStatus,
} from "@/lib/flights";

const stamp = () =>
  new Date().toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }).replace(",", "");

interface Store {
  flights: Flight[];
  alerts: FlightAlert[];
  get: (id: string | null | undefined) => Flight | undefined;
  save: (d: Draft, publish: boolean) => string;
  open: (id: string) => void;
  ack: (id: string, pilot: string) => void;
  refuse: (id: string, reason: string) => void;
  setSlot: (id: string, s: SlotStatus) => void;
  changeTime: (id: string, time: string) => void;
  cancel: (id: string) => void;
  assign: (id: string, crew: Crew) => void;
  addNote: (id: string, side: "coord" | "crew", by: string, text: string) => void;
  togglePlan: (id: string, item: string) => void;
  readAlert: (id: number) => void;
}
const Ctx = createContext<Store | null>(null);

export function FlightsProvider({ children }: { children: ReactNode }) {
  const [flights, setFlights] = useState<Flight[]>(SEED_FLIGHTS);
  const [alerts, setAlerts] = useState<FlightAlert[]>(SEED_ALERTS);
  const seq = useRef(100);

  const upd = useCallback((id: string, fn: (f: Flight) => Flight) => {
    setFlights((fs) => fs.map((f) => (f.id === id ? fn(f) : f)));
  }, []);
  const notify = useCallback((kind: AlertKind, flightId: string, text: string) => {
    seq.current += 1;
    const id = seq.current;
    setAlerts((a) => [{ id, kind, flightId, text, when: stamp(), read: false }, ...a]);
  }, []);

  const store = useMemo<Store>(
    () => ({
      flights,
      alerts,
      get: (id) => flights.find((f) => f.id === id),
      save: (d, publish) => {
        const id = nextId(flights);
        const when = stamp();
        const f: Flight = {
          id,
          aircraft: d.aircraft,
          date: d.date || "2026-12-27",
          time: d.time || "--:--",
          from: d.from,
          to: d.to,
          crew: { pic: null, sic: null, cabin: null },
          passengers: d.passengers.split("\n").map((p) => p.trim()).filter(Boolean),
          service: d.service.trim(),
          obsCoord: d.obsCoord.trim() ? [{ by: "D", text: d.obsCoord.trim() }] : [],
          obsCrew: d.obsCrew.trim() ? [{ by: "D", text: d.obsCrew.trim() }] : [],
          attachments: [],
          fuel: null,
          status: publish ? "pendente_visualizacao" : "pendente_sg",
          slot: "pendente",
          version: 1,
          validatedVersion: null,
          acks: { pic: null, sic: null },
          changedFields: [],
          history: [
            { n: 1, when, author: "Daniela (Coord.)", field: publish ? "Voo registrado e publicado" : "Rascunho salvo", from: null, to: publish ? "Cadastro inicial" : "Cadastro incompleto" },
          ],
          refusedReason: null,
          planning: [],
          isNew: publish,
        };
        setFlights((fs) => [...fs, f]);
        if (publish) notify("inclusao", id, `Novo voo ${d.from} → ${d.to} em ${d.date.slice(8, 10)}/${d.date.slice(5, 7)} às ${d.time}`);
        return id;
      },
      open: (id) => upd(id, openFlight),
      ack: (id, pilot) => upd(id, (f) => ackFlight(f, pilot)),
      refuse: (id, reason) => upd(id, (f) => refuseFlight(f, reason)),
      setSlot: (id, s) => upd(id, (f) => ({ ...f, slot: s })),
      changeTime: (id, time) => {
        const f = flights.find((x) => x.id === id);
        if (!f || !time || time === f.time) return;
        upd(id, (x) => applyChange(x, "time", "Horário de saída", x.time, time, "Daniela (Coord.)", stamp(), { time }));
        notify("alteracao", id, `Horário de saída alterado: ${f.time} → ${time}`);
      },
      cancel: (id) => {
        const f = flights.find((x) => x.id === id);
        if (!f || f.status === "cancelado") return;
        upd(id, (x) => ({
          ...x,
          status: "cancelado",
          version: x.version + 1,
          history: [...x.history, { n: x.version + 1, when: stamp(), author: "Daniela (Coord.)", field: "Status", from: "Ativo", to: "Cancelado" }],
        }));
        notify("cancelamento", id, `Voo ${f.from} → ${f.to || "—"} de ${f.date.slice(8, 10)}/${f.date.slice(5, 7)} foi cancelado`);
      },
      assign: (id, crew) => {
        const f = flights.find((x) => x.id === id);
        if (!f) return;
        upd(id, (x) => applyChange(
          x,
          "crew",
          "Tripulação designada",
          `${x.crew.pic ?? "—"}, ${x.crew.sic ?? "—"}, ${x.crew.cabin ?? "—"}`,
          `${crew.pic ?? "—"}, ${crew.sic ?? "—"}, ${crew.cabin ?? "—"}`,
          "Sérgio (Piloto Chefe)",
          stamp(),
          { crew },
        ));
        notify("designacao", id, `Tripulação designada para ${f.from} → ${f.to || "—"} em ${f.date.slice(8, 10)}/${f.date.slice(5, 7)}`);
      },
      addNote: (id, side, by, text) => {
        const t = text.trim();
        if (!t) return;
        upd(id, (f) => (side === "coord" ? { ...f, obsCoord: [...f.obsCoord, { by, text: t }] } : { ...f, obsCrew: [...f.obsCrew, { by, text: t }] }));
      },
      togglePlan: (id, item) =>
        upd(id, (f) => ({ ...f, planning: f.planning.includes(item) ? f.planning.filter((p) => p !== item) : [...f.planning, item] })),
      readAlert: (id) => setAlerts((a) => a.map((x) => (x.id === id ? { ...x, read: true } : x))),
    }),
    [flights, alerts, upd, notify],
  );
  return <Ctx.Provider value={store}>{children}</Ctx.Provider>;
}

export function useFlights(): Store {
  const s = useContext(Ctx);
  if (!s) throw new Error("FlightsProvider ausente");
  return s;
}
