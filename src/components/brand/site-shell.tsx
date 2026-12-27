import { Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type ReactNode } from "react";
import { Moon, Sun, ArrowUpRight } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useSession } from "@/modules/identity/session-context";
import { Button } from "@/components/ui/button";

export function SiteShell({ children }: { children: ReactNode }) {
  const { signedIn, ready: sessionReady } = useSession();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [signingOut, setSigningOut] = useState(false);
  const [logoutError, setLogoutError] = useState(false);

  async function logout() {
    setSigningOut(true);
    setLogoutError(false);
    try {
      await queryClient.cancelQueries();
      queryClient.clear();
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
      await navigate({ to: "/auth", replace: true });
    } catch {
      setLogoutError(true);
    } finally {
      setSigningOut(false);
    }
  }

  const [light, setLight] = useState(false);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    setReady(true);
  }, []);

  const logoSrc = light
    ? "/brand/evora-horizontal-fundo-claro.svg"
    : "/brand/evora-horizontal-fundo-escuro.svg";

  return (
    <div className={light ? "evora-site" : "evora-site dark"}>
      <a className="skip-link" href="#conteudo">
        Pular para o conteúdo
      </a>
      <header className="site-header">
        <Link to="/" aria-label="EVORA — início">
          <img src={logoSrc} alt="EVORA" width="164" height="40" />
        </Link>
        <nav aria-label="Navegação principal">
          <Link to="/">Ecossistema</Link>
          <Link to="/ingressos">EVORATICKETS</Link>
          <Link to="/sobre">Sobre</Link>
          <Link to="/planos">Planos</Link>
          <Link to="/ajuda">Ajuda</Link>
          <Link to="/contato">Contato</Link>
        </nav>
        <div className="flex items-center gap-2">
          {sessionReady && signedIn ? (
            <>
              <Link to="/meus-ingressos" className="text-sm">
                Meus Ingressos
              </Link>
              <Link to="/organizacoes" className="text-sm">
                Organizações
              </Link>
              <Button variant="ghost" disabled={signingOut} onClick={logout}>
                Sair
              </Button>
            </>
          ) : (
            <Button asChild variant="outline">
              <Link to="/auth">Entrar</Link>
            </Button>
          )}
          <Button
            variant="outline"
            size="icon"
            aria-label={light ? "Ativar tema escuro" : "Ativar tema claro"}
            disabled={!ready}
            onClick={() => setLight(!light)}
          >
            {light ? <Moon /> : <Sun />}
          </Button>
        </div>
      </header>
      {logoutError && (
        <p role="alert" className="mx-auto max-w-xl p-4">
          Não foi possível sair. Tente novamente.
        </p>
      )}
      <main id="conteudo">{children}</main>
      <footer className="mx-auto max-w-[1136px] border-t border-border px-8 py-10 text-xs text-muted-foreground">
        <div className="grid gap-8 md:grid-cols-4">
          <div className="space-y-3">
            <img src={logoSrc} alt="EVORA" width="140" height="34" className="object-contain" />
            <p className="leading-6">Planeje. Conecte. Gerencie. Monetize.</p>
            <Link
              to="/auth"
              className="inline-flex items-center gap-1.5 text-foreground hover:text-highlight"
            >
              Acessar conta <ArrowUpRight size={14} />
            </Link>
          </div>
          <div>
            <h2 className="mb-3 font-display text-xs font-semibold uppercase tracking-wider text-foreground">
              Produtos EVORA
            </h2>
            <ul className="space-y-2">
              <li>
                <Link
                  to="/produtos/$slug"
                  params={{ slug: "platform" }}
                  className="hover:text-highlight"
                >
                  EVORA Platform
                </Link>
              </li>
              <li>
                <Link
                  to="/produtos/$slug"
                  params={{ slug: "tickets" }}
                  className="hover:text-highlight"
                >
                  EVORA Tickets
                </Link>
              </li>
              <li>
                <Link
                  to="/produtos/$slug"
                  params={{ slug: "market" }}
                  className="hover:text-highlight"
                >
                  EVORA Market
                </Link>
              </li>
              <li>
                <Link
                  to="/produtos/$slug"
                  params={{ slug: "production" }}
                  className="hover:text-highlight"
                >
                  EVORA Production
                </Link>
              </li>
            </ul>
          </div>
          <div>
            <h2 className="mb-3 font-display text-xs font-semibold uppercase tracking-wider text-foreground">
              Institucional
            </h2>
            <ul className="space-y-2">
              <li>
                <Link to="/sobre" className="hover:text-highlight">
                  Sobre a EVORA
                </Link>
              </li>
              <li>
                <Link to="/planos" className="hover:text-highlight">
                  Planos (referência)
                </Link>
              </li>
              <li>
                <Link to="/ajuda" className="hover:text-highlight">
                  Central de ajuda
                </Link>
              </li>
              <li>
                <Link to="/contato" className="hover:text-highlight">
                  Contato e demonstração
                </Link>
              </li>
            </ul>
          </div>
          <div>
            <h2 className="mb-3 font-display text-xs font-semibold uppercase tracking-wider text-foreground">
              Legal (minutas)
            </h2>
            <ul className="space-y-2">
              <li>
                <Link to="/termos" className="hover:text-highlight">
                  Termos de uso
                </Link>
              </li>
              <li>
                <Link to="/privacidade" className="hover:text-highlight">
                  Política de privacidade
                </Link>
              </li>
              <li>
                <Link to="/cookies" className="hover:text-highlight">
                  Política de cookies
                </Link>
              </li>
              <li>
                <Link to="/cancelamento" className="hover:text-highlight">
                  Cancelamento e reembolso
                </Link>
              </li>
            </ul>
          </div>
        </div>
        <small className="mt-8 block border-t border-border pt-5 text-[11px]">
          Fase 1 em desenvolvimento · Não disponível para operação comercial
        </small>
      </footer>
    </div>
  );
}
