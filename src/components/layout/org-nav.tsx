import { Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";

export function OrgNav({
  organizationId,
  organizationName,
  planName,
  active,
}: {
  organizationId?: string | undefined;
  organizationName?: string | undefined;
  planName?: string | undefined;
  active:
    | "organizacoes"
    | "eventos"
    | "financeiro"
    | "parceiros"
    | "tickets"
    | "checkin"
    | "meus-ingressos"
    | "market"
    | "producao"
    | "esportes"
    | "ia"
    | "assinatura"
    | "whitelabel"
    | "omnichannel"
    | "command-center";
}) {
  const search = organizationId ? { org: organizationId } : {};

  const items: Array<{
    key: typeof active;
    to:
      | "/organizacoes"
      | "/command-center"
      | "/eventos"
      | "/financeiro"
      | "/parceiros"
      | "/tickets"
      | "/checkin"
      | "/meus-ingressos"
      | "/market"
      | "/producao"
      | "/esportes"
      | "/ia"
      | "/assinatura"
      | "/whitelabel"
      | "/omnichannel";
    label: string;
  }> = [
    { key: "organizacoes", to: "/organizacoes", label: "Visão 360° & Org" },
    { key: "command-center", to: "/command-center", label: "Command Center" },
    { key: "eventos", to: "/eventos", label: "Eventos" },
    { key: "financeiro", to: "/financeiro", label: "Orçamento & Financeiro" },
    { key: "parceiros", to: "/parceiros", label: "Fornecedores & Patrocínio" },
    { key: "tickets", to: "/tickets", label: "Tickets" },
    { key: "checkin", to: "/checkin", label: "Check-in Campo" },
    { key: "meus-ingressos", to: "/meus-ingressos", label: "Meus Ingressos" },
    { key: "market", to: "/market", label: "EVORA Market" },
    { key: "producao", to: "/producao", label: "EVORA Production" },
    { key: "esportes", to: "/esportes", label: "Esportes & Fotos" },
    { key: "ia", to: "/ia", label: "IA & Automações" },
    { key: "assinatura", to: "/assinatura", label: "Plano & Assinatura" },
    { key: "whitelabel", to: "/whitelabel", label: "White-label" },
    { key: "omnichannel", to: "/omnichannel", label: "Omnichannel & BI" },
  ];

  return (
    <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card p-3">
      <div className="flex flex-wrap items-center gap-2">
        {items.map((item) => (
          <Button
            key={item.key}
            asChild
            size="sm"
            variant={active === item.key ? "default" : "outline"}
          >
            <Link to={item.to} search={search}>
              {item.label}
            </Link>
          </Button>
        ))}
      </div>
      <div className="flex items-center gap-2 text-xs">
        {organizationName && (
          <span className="font-medium text-foreground">{organizationName}</span>
        )}
        {planName && (
          <span className="rounded-full border border-primary/40 bg-primary/10 px-2.5 py-0.5 font-mono text-[11px] font-medium text-primary">
            Plano: {planName}
          </span>
        )}
      </div>
    </div>
  );
}
