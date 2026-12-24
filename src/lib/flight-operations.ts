import { z } from "zod";

export const APP_ROLES = [
  "coordenacao",
  "piloto_chefe",
  "piloto",
  "comissaria",
  "administrador",
] as const;
export const PLANNING_ITEMS = [
  "notam",
  "regulamentacao",
  "patio",
  "hotel",
  "jornada",
  "slot",
] as const;
export const SLOT_STATUSES = ["pendente", "solicitado", "confirmado", "nao_disponivel"] as const;

const uuid = z.string().uuid();
const version = z.number().int().positive();
const flightId = z.object({ flightId: uuid });
const expectedVersion = z.object({ flightId: uuid, expectedVersion: version });
const iata = z.string().regex(/^[A-Z]{3}$/);
const passengers = z.array(z.string().trim().min(1)).min(1);
const flightSnapshot = {
  departureAt: z.string().datetime({ offset: true }),
  aircraftId: uuid,
  originIata: iata,
  destinationIata: iata,
  onboardService: z.string().trim().min(1),
  passengers,
  fuelUsedLitres: z.number().nonnegative().optional(),
};

export const createFlightInput = z.object({
  ...flightSnapshot,
  publish: z.boolean().default(true),
  changeReason: z.string().trim().min(1).default("Cadastro inicial"),
});

export const changeFlightInput = z.object({
  ...expectedVersion.shape,
  ...flightSnapshot,
  changeReason: z.string().trim().min(1),
  publish: z.boolean().default(true),
});

export const designateCrewInput = z.object({
  ...expectedVersion.shape,
  picId: uuid,
  sicId: uuid,
  cabinId: uuid,
});

export const registerFlightViewInput = expectedVersion;
export const registerFlightAckInput = z.object({
  ...expectedVersion.shape,
  items: z
    .array(z.enum(PLANNING_ITEMS))
    .length(PLANNING_ITEMS.length)
    .refine(
      (items) => new Set(items).size === PLANNING_ITEMS.length,
      "Informe os seis itens de planejamento, sem repetições.",
    ),
  idempotencyKey: uuid,
});
export const refuseAssignedFlightInput = z.object({
  ...expectedVersion.shape,
  reason: z.string().trim().min(1),
  idempotencyKey: uuid,
});
export const updateAssignedSlotInput = z.object({
  ...expectedVersion.shape,
  status: z.enum(SLOT_STATUSES),
  externalReference: z.string().trim().default(""),
  idempotencyKey: uuid,
});
export const cancelFlightInput = z.object({
  ...expectedVersion.shape,
  reason: z.string().trim().min(1),
});
export const setUserRoleInput = z.object({
  userId: uuid,
  role: z.enum(APP_ROLES),
  allowed: z.boolean(),
});
export const setProfileActiveInput = z.object({ userId: uuid, active: z.boolean() });

export type CreateFlightInput = z.infer<typeof createFlightInput>;
export type ChangeFlightInput = z.infer<typeof changeFlightInput>;
export type DesignateCrewInput = z.infer<typeof designateCrewInput>;
export type RegisterFlightAckInput = z.infer<typeof registerFlightAckInput>;
export type RefuseAssignedFlightInput = z.infer<typeof refuseAssignedFlightInput>;
export type UpdateAssignedSlotInput = z.infer<typeof updateAssignedSlotInput>;
export type CancelFlightInput = z.infer<typeof cancelFlightInput>;
export type FlightHistoryInput = z.infer<typeof flightId>;
