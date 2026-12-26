import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState, type FormEvent } from "react";
import { z } from "zod";
import { SiteShell } from "@/components/brand/site-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  listOrganizations,
  createOrganization,
  renameOrganization,
} from "@/lib/organizations.functions";
import { createOrganizationSchema } from "@/modules/identity/schemas";
const options = () =>
  queryOptions({ queryKey: ["organizations"], queryFn: () => listOrganizations(), retry: false });
export const Route = createFileRoute("/_authenticated/organizacoes")({
  validateSearch: z.object({ org: z.string().optional() }),
  loader: ({ context }) => context.queryClient.ensureQueryData(options()),
  errorComponent: () => (
    <SiteShell>
      <section className="section-wrap">
        <h1>Não foi possível abrir as organizações.</h1>
        <p>
          Confira sua sessão e tente recarregar a página. Nenhuma organização foi criada por esta
          consulta.
        </p>
      </section>
    </SiteShell>
  ),
  notFoundComponent: () => <p>Organização não encontrada.</p>,
  head: () => ({
    meta: [
      { title: "Organizações — EVORA" },
      { name: "description", content: "Selecione e gerencie suas organizações." },
      { property: "og:title", content: "Organizações — EVORA" },
      { property: "og:description", content: "Organizações da sua conta." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: Organizations,
});
function Organizations() {
  const { data } = useSuspenseQuery(options());
  const { org } = Route.useSearch();
  const navigate = useNavigate({ from: "/organizacoes" });
  const query = useQueryClient();
  const create = useServerFn(createOrganization);
  const rename = useServerFn(renameOrganization);
  const [message, setMessage] = useState("");
  const selected =
    data.find((item) => item.id === org) ?? (data.length === 1 ? data[0] : undefined);
  const creation = useMutation({
    mutationFn: create,
    onSuccess: async (result) => {
      await query.invalidateQueries({ queryKey: ["organizations"] });
      await navigate({ search: { org: result.id } });
      setMessage("Organização criada.");
    },
    onError: () => setMessage("Não foi possível criar a organização. Tente novamente."),
  });
  const editing = useMutation({
    mutationFn: rename,
    onSuccess: async () => {
      await query.invalidateQueries({ queryKey: ["organizations"] });
      setMessage("Nome atualizado.");
    },
    onError: () => setMessage("Não foi possível alterar o nome. Confira sua permissão."),
  });
  function submit(e: FormEvent<HTMLFormElement>, edit = false) {
    e.preventDefault();
    const result = createOrganizationSchema.safeParse({
      name: String(new FormData(e.currentTarget).get("name")),
    });
    if (!result.success) {
      setMessage(result.error.issues[0]?.message ?? "Nome inválido.");
      return;
    }
    if (edit && selected) editing.mutate({ data: { id: selected.id, name: result.data.name } });
    else creation.mutate({ data: result.data });
  }
  return (
    <SiteShell>
      <section className="section-wrap">
        <div className="eyebrow">SUA CONTA · ORGANIZAÇÕES</div>
        <h1 className="mt-5 text-3xl font-display font-semibold">
          {selected ? selected.name : "Minhas organizações"}
        </h1>
        <aside className="notice">
          Implementado, não validado com persistência. Aguarde o isolamento dos ambientes antes de
          usar dados reais.
        </aside>
        {org && !data.some((item) => item.id === org) && (
          <p role="alert" className="mt-4">
            Organização indisponível para esta conta.
          </p>
        )}
        <div className="mt-8 grid gap-8 md:grid-cols-2">
          <section>
            <h2 className="mb-4 text-xl">Selecionar organização</h2>
            {data.length === 0 ? (
              <p className="text-muted-foreground">Você ainda não participa de uma organização.</p>
            ) : (
              <ul className="space-y-3">
                {data.map((item) => (
                  <li key={item.id}>
                    <Button
                      variant={selected?.id === item.id ? "default" : "outline"}
                      onClick={() => navigate({ search: { org: item.id } })}
                      className="w-full justify-start whitespace-normal text-left"
                    >
                      {item.name}
                      {selected?.id === item.id ? " · Ativa" : ""}
                    </Button>
                  </li>
                ))}
              </ul>
            )}
            <p className="mt-5 text-sm text-muted-foreground">
              Convites, equipes e módulos de eventos ainda não estão disponíveis nesta entrega.
            </p>
          </section>
          <section>
            <h2 className="mb-4 text-xl">Criar organização</h2>
            <form onSubmit={(e) => submit(e)} className="space-y-4">
              <Label htmlFor="new-name">Nome da organização</Label>
              <Input id="new-name" name="name" minLength={2} maxLength={120} required />
              <Button disabled={creation.isPending || editing.isPending}>
                {creation.isPending ? "Criando…" : "Criar organização"}
              </Button>
            </form>
            {selected?.canManage && (
              <form key={selected.id} onSubmit={(e) => submit(e, true)} className="mt-8 space-y-4">
                <h2 className="text-xl">Editar organização ativa</h2>
                <Label htmlFor="edit-name">Novo nome</Label>
                <Input
                  id="edit-name"
                  name="name"
                  defaultValue={selected.name}
                  minLength={2}
                  maxLength={120}
                  required
                />
                <Button disabled={editing.isPending || creation.isPending}>
                  {editing.isPending ? "Salvando…" : "Salvar nome"}
                </Button>
              </form>
            )}
          </section>
        </div>
        {message && (
          <p role="status" className="mt-6">
            {message}
          </p>
        )}
      </section>
    </SiteShell>
  );
}
