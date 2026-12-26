import { Link, useNavigate } from '@tanstack/react-router';
import { useEffect, useState, type ReactNode } from 'react';
import { Moon, Sun, ArrowUpRight } from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useSession } from '@/modules/identity/session';
import { Button } from '@/components/ui/button';

export function SiteShell({ children }: { children: ReactNode }) {
  const { signedIn, ready: sessionReady } = useSession();
  const queryClient=useQueryClient();
  const navigate=useNavigate();
  const [signingOut,setSigningOut]=useState(false);
  const [logoutError,setLogoutError]=useState(false);
  async function logout(){setSigningOut(true);setLogoutError(false);try{await queryClient.cancelQueries();queryClient.clear();const {error}=await supabase.auth.signOut();if(error)throw error;await navigate({to:"/auth",replace:true});}catch{setLogoutError(true);}finally{setSigningOut(false);}}
  const [light, setLight] = useState(false);
  const [ready, setReady] = useState(false);
  useEffect(() => { setReady(true); }, []);
  return <div className={light ? 'evora-site' : 'evora-site dark'}>
    <a className="skip-link" href="#conteudo">Pular para o conteúdo</a>
    <header className="site-header"><Link to="/" aria-label="EVORA — início"><img src={light ? '/brand/evora-horizontal-fundo-claro.svg' : '/brand/evora-horizontal-fundo-escuro.svg'} alt="EVORA" width="164" height="40" /></Link>
      <nav aria-label="Navegação principal"><Link to="/">Ecossistema</Link><Link to="/marca">Identidade</Link><Link to="/sistema-visual">Sistema visual</Link></nav>
      <div className="flex items-center gap-2">{sessionReady && signedIn ? <><Link to="/organizacoes" className="text-sm">Organizações</Link><Button variant="ghost" disabled={signingOut} onClick={logout}>Sair</Button></> : <Button asChild variant="outline"><Link to="/auth">Entrar</Link></Button>}
      <Button variant="outline" size="icon" aria-label={light ? 'Ativar tema escuro' : 'Ativar tema claro'} disabled={!ready} onClick={() => setLight(!light)}>{light ? <Moon /> : <Sun />}</Button></div>
    </header>
    {logoutError&&<p role="alert" className="mx-auto max-w-xl p-4">Não foi possível sair. Tente novamente.</p>}
    <main id="conteudo">{children}</main>
    <footer className="site-footer"><img src={light ? '/brand/evora-horizontal-fundo-claro.svg' : '/brand/evora-horizontal-fundo-escuro.svg'} alt="EVORA" width="140" height="34" /><p>Planeje. Conecte. Gerencie. Monetize.</p><Link to="/marca">Conheça a identidade <ArrowUpRight size={14}/></Link><small>Fase 1 em desenvolvimento · Não disponível para operação comercial</small></footer>
  </div>;
}
