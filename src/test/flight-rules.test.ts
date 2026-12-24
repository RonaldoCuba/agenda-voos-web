import { describe, expect, it } from "vitest";
import { SEED_FLIGHTS, ackFlight, applyChange, checklist, EMPTY_DRAFT, isLocked, openFlight, refuseFlight, validAckCount, PLANNING } from "@/lib/flights";

const get = (id: string) => {
  const f = SEED_FLIGHTS.find((x) => x.id === id);
  if (!f) throw new Error(id);
  return f;
};

describe("regras do voo", () => {
  it("alteração volta para Pendente Visualização, numera a versão e destaca o campo", () => {
    const f = applyChange(get("V-0141"), "time", "Horário de saída", "07:30", "08:00", "D", "x", { time: "08:00" });
    expect(f.status).toBe("pendente_visualizacao");
    expect(f.version).toBe(2);
    expect(f.changedFields).toEqual(["time"]);
    expect(f.history.at(-1)?.n).toBe(2);
  });
  it("trava a operação quando a versão atual difere da validada", () => {
    expect(isLocked(get("V-0141"))).toBe(false);
    expect(isLocked(get("V-0143"))).toBe(true);
    expect(isLocked(get("V-0142"))).toBe(true); // sem ACK
  });
  it("abrir voo novo vira Visualizado; voo alterado vira Lido", () => {
    expect(openFlight(get("V-0147")).status).toBe("visualizado");
    expect(openFlight(get("V-0143")).status).toBe("lido");
  });
  it("recusa exige motivo", () => {
    expect(refuseFlight(get("V-0142"), "  ").status).toBe("visualizado");
    expect(refuseFlight(get("V-0142"), "Jornada").status).toBe("recusado");
  });
  it("exige checklist completo e ACK individual dos dois pilotos para destravar", () => {
    const flight = { ...get("V-0143"), planning: [...PLANNING] };
    const incomplete = ackFlight({ ...flight, planning: [] }, "Rafael Antunes");
    expect(incomplete.status).toBe("pendente_visualizacao");
    expect(validAckCount(incomplete)).toBe(0);

    const first = ackFlight(flight, "Rafael Antunes");
    expect(validAckCount(first)).toBe(1);
    expect(first.status).toBe("lido");
    expect(isLocked(first)).toBe(true);
    expect(validAckCount(ackFlight(first, "Rafael Antunes"))).toBe(1);

    const second = ackFlight(first, "Carla Menezes");
    expect(validAckCount(second)).toBe(2);
    expect(second.status).toBe("validado");
    expect(isLocked(second)).toBe(false);
  });
  it("nova versão invalida os dois ACKs anteriores", () => {
    const flight = { ...get("V-0143"), planning: [...PLANNING] };
    const released = ackFlight(ackFlight(flight, "Rafael Antunes"), "Carla Menezes");
    const changed = applyChange(released, "time", "Horário", "09:15", "10:00", "D", "x", { time: "10:00" });
    expect(validAckCount(changed)).toBe(0);
    expect(isLocked(changed)).toBe(true);
  });
  it("checklist passivo reprova destino igual à partida", () => {
    const c = checklist({ ...EMPTY_DRAFT, from: "CWB", to: "CWB" });
    expect(c.find((i) => i.key === "route")?.ok).toBe(false);
  });
});
