import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { SiteShell } from "@/components/brand/site-shell";
import { InstitutionalHeader } from "@/components/institutional/page-header";
import { Button } from "@/components/ui/button";
import { PRODUCT_BY_SLUG, PRODUCTS, type ProductSlug } from "@/lib/evora-products";

function isProductSlug(value: string): value is ProductSlug {
  return Object.prototype.hasOwnProperty.call(PRODUCT_BY_SLUG, value);
}

export const Route = createFileRoute("/produtos/$slug")({
  loader: ({ params }) => {
    if (!isProductSlug(params.slug)) {
      throw notFound();
    }
    return { product: PRODUCT_BY_SLUG[params.slug] };
  },
  head: ({ loaderData }) => {
    const title = loaderData ? `${loaderData.product.title} — EVORA` : "Produto — EVORA";
    const description =
      loaderData?.product.summary ?? "Escopo planejado de produto do ecossistema EVORA.";
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:type", content: "website" },
        { name: "twitter:card", content: "summary" },
      ],
    };
  },
  notFoundComponent: () => (
    <SiteShell>
      <section className="section-wrap">
        <h1 className="font-display text-3xl font-semibold">Produto não encontrado</h1>
        <p className="mt-4 text-sm text-muted-foreground">
          O endereço informado não corresponde a um produto do ecossistema EVORA.
        </p>
        <div className="mt-6">
          <Button asChild variant="outline">
            <Link to="/">
              <ArrowLeft /> Voltar ao início
            </Link>
          </Button>
        </div>
      </section>
    </SiteShell>
  ),
  component: ProductDetailPage,
});

function ProductDetailPage() {
  const { product } = Route.useLoaderData();

  return (
    <SiteShell>
      <section className="section-wrap">
        <InstitutionalHeader
          eyebrow={`ECOSSISTEMA EVORA · ${product.number}`}
          title={product.title}
          description={`${product.tagline} ${product.summary}`}
          notice={`${product.status}. ${product.phase}.`}
        />

        <div className="grid gap-8 lg:grid-cols-2">
          <article className="rounded-xl border border-border bg-card p-6">
            <h2 className="font-display text-xl font-semibold">Escopo planejado</h2>
            <ul className="mt-4 list-disc space-y-2 pl-5 text-sm leading-7 text-muted-foreground">
              {product.scope.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </article>

          <article className="rounded-xl border border-border bg-card p-6">
            <h2 className="font-display text-xl font-semibold">Dependências e pré-requisitos</h2>
            <ul className="mt-4 list-disc space-y-2 pl-5 text-sm leading-7 text-muted-foreground">
              {product.dependencies.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </article>
        </div>

        <nav
          aria-label="Outros produtos EVORA"
          className="mt-12 flex flex-wrap items-center justify-between gap-4 border-t border-border pt-8"
        >
          <div className="flex flex-wrap gap-2">
            {PRODUCTS.map((item) => (
              <Button
                key={item.slug}
                asChild
                variant={item.slug === product.slug ? "default" : "outline"}
                size="sm"
              >
                <Link to="/produtos/$slug" params={{ slug: item.slug }}>
                  {item.name}
                </Link>
              </Button>
            ))}
          </div>
          <Button asChild variant="outline" size="sm">
            <Link to="/contato">
              Falar sobre o projeto <ArrowRight />
            </Link>
          </Button>
        </nav>
      </section>
    </SiteShell>
  );
}
