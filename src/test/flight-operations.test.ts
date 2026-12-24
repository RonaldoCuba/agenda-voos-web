import { describe, expect, it } from "vitest";
import {
  PLANNING_ITEMS,
  refuseAssignedFlightInput,
  registerFlightAckInput,
} from "@/lib/flight-operations";

const base = {
  flightId: "8f4a1f2b-81f2-4b5d-9c06-c69f1538e7b1",
  expectedVersion: 3,
  idempotencyKey: "dd50116d-07d0-4a2f-bde1-8126db398b5a",
};

describe("contrato compartilhado das operações", () => {
  it("aceita o ACK somente com os seis itens distintos", () => {
    expect(
      registerFlightAckInput.safeParse({ ...base, items: PLANNING_ITEMS.slice(0, 5) }).success,
    ).toBe(false);
    expect(
      registerFlightAckInput.safeParse({ ...base, items: [...PLANNING_ITEMS.slice(0, 5), "notam"] })
        .success,
    ).toBe(false);
    expect(registerFlightAckInput.safeParse({ ...base, items: PLANNING_ITEMS }).success).toBe(true);
  });

  it("não aceita recusa sem motivo", () => {
    expect(refuseAssignedFlightInput.safeParse({ ...base, reason: "   " }).success).toBe(false);
    expect(
      refuseAssignedFlightInput.safeParse({ ...base, reason: "Jornada incompatível" }).success,
    ).toBe(true);
  });

  it("exige uma versão positiva para impedir comandos fora do versionamento", () => {
    expect(
      registerFlightAckInput.safeParse({ ...base, expectedVersion: 0, items: PLANNING_ITEMS })
        .success,
    ).toBe(false);
    expect(
      registerFlightAckInput.safeParse({ ...base, expectedVersion: 4, items: PLANNING_ITEMS })
        .success,
    ).toBe(true);
  });
});
