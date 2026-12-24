import { createFileRoute, useHydrated } from "@tanstack/react-router";
import { WebPrototype } from "@/components/proto/web-screens";
import type { WebRole, WebScreen } from "@/components/proto/web-shell";
import { protoSearch, type ProtoSearch } from "@/lib/search";

export const Route = createFileRoute("/web")({
  validateSearch: protoSearch,
  head: () => ({ meta: [
    { title: "Agenda de Voos — Web" },
    { name: "description", content: "Agenda de voos para Coordenação e Piloto Chefe." },
    { property: "og:title", content: "Agenda de Voos — Web" },
    { property: "og:description", content: "Agenda, tripulação, relatórios e briefings operacionais." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: WebPage,
});

const screens: WebScreen[] = ["login", "agenda", "novo", "detalhe", "voos", "passageiros", "relatorios", "briefings", "admin"];
function WebPage() {
  const hydrated = useHydrated();
  const s = Route.useSearch();
  const navigate = Route.useNavigate();
  const screen = screens.find((value) => value === s.tela) ?? "login";
  const role: WebRole = s.perfil === "chefe" ? "chefe" : "coord";
  const go = (tela: WebScreen, voo?: string) => {
    const search: ProtoSearch = { tela, perfil: role };
    if (voo) search.voo = voo;
    void navigate({ to: ".", search, resetScroll: false });
  };
  const onRoleChange = (perfil: WebRole) => {
    const search: ProtoSearch = { tela: screen, perfil };
    if (s.voo) search.voo = s.voo;
    void navigate({ to: ".", search, resetScroll: false });
  };
  return <div data-testid={hydrated ? "web-ready" : undefined}><WebPrototype screen={screen} role={role} voo={s.voo ?? null} go={go} onRoleChange={onRoleChange} /></div>;
}
