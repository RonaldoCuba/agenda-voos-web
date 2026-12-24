export interface ProtoSearch {
  tela?: string;
  voo?: string;
  perfil?: string;
}
/** validateSearch compartilhado pelas telas do protótipo. */
export function protoSearch(s: Record<string, unknown>): ProtoSearch {
  const out: ProtoSearch = {};
  const tela = s["tela"];
  const voo = s["voo"];
  const perfil = s["perfil"];
  if (typeof tela === "string" && tela) out.tela = tela;
  if (typeof voo === "string" && voo) out.voo = voo;
  if (typeof perfil === "string" && perfil) out.perfil = perfil;
  return out;
}
