import { createFileRoute, Link } from '@tanstack/react-router';
import { ArrowRight, ArrowUpRight, CalendarDays, Ticket, Store, Sparkles, Layers, ShieldCheck, Network } from 'lucide-react';
import { SiteShell } from '@/components/brand/site-shell';
import { Button } from '@/components/ui/button';
import audience from '@/assets/evora-plateia.webp.asset.json';

export const Route = createFileRoute('/')({
  head: () => ({ meta: [ {title: 'EVORA — O ecossistema completo de eventos'}, {name:'description', content:'Planeje, conecte, gerencie e monetize. Conheça a proposta do ecossistema EVORA, em desenvolvimento.'}, {property:'og:title',content:'EVORA — O ecossistema completo de eventos'}, {property:'og:description',content:'Quatro produtos. Uma visão integrada para eventos.'}, {property:'og:type',content:'website'}, {name:'twitter:card',content:'summary_large_image'} ] }),
  component: Home,
});
const products = [
  {name:'Platform', number:'01', icon:CalendarDays, text:'Do primeiro plano ao último detalhe.', description:'Eventos, tarefas, equipe, documentos e financeiro conectados.', phase:'Fundação na Fase 1 · Gestão a partir da Fase 2'},
  {name:'Tickets', number:'02', icon:Ticket, text:'Uma experiência que começa antes da entrada.', description:'Ingressos, inscrições, pagamentos e credenciamento.', phase:'Planejado para a Fase 5'},
  {name:'Market', number:'03', icon:Store, text:'As conexões certas para fazer acontecer.', description:'Fornecedores, propostas e contratação em um só fluxo.', phase:'Planejado para a Fase 6'},
  {name:'Production', number:'04', icon:Sparkles, text:'Estratégia e execução, lado a lado.', description:'Serviços profissionais, oportunidades e acompanhamento comercial.', phase:'Planejado para a Fase 7'},
];
function Home() {
 return <SiteShell>
  <section className="home-hero">
    <div className="hero-copy"><div className="eyebrow"><span/> EVENTOS. CONEXÕES. POSSIBILIDADES.</div><h1>Um universo de<br/>possibilidades.<br/><span>Um só ecossistema.</span></h1><p>Tudo para seu evento acontecer, em um só lugar. Uma nova forma de planejar, conectar, gerenciar e monetizar.</p><div className="hero-actions"><Button asChild size="lg"><a href="#ecossistema">Explore a EVORA <ArrowRight/></a></Button><Button asChild variant="outline" size="lg"><Link to="/marca">Conheça a marca <ArrowUpRight/></Link></Button></div><div className="development-note"><span/> Fase 1 em desenvolvimento · Recursos ainda não disponíveis</div></div>
    <div className="hero-visual"><img src={audience.url} alt="Plateia e iluminação de um evento, imagem ilustrativa" width="1200" height="800" fetchPriority="high"/><div className="image-shade"/><div className="visual-top">CONECTANDO PESSOAS.<br/>IMPULSIONANDO EVENTOS.</div><div className="visual-brand"><img src="/brand/evora-simbolo.svg" alt="" width="112" height="112"/><p>O ecossistema completo<br/>de <strong>eventos.</strong></p></div><div className="visual-bottom"><span>UMA VISÃO. QUATRO PRODUTOS.</span><Network size={22}/></div></div>
  </section>
  <section className="principles-strip" aria-label="Princípios da plataforma"><div><Layers/><span>Uma visão integrada</span></div><div><Network/><span>Conexões que fazem acontecer</span></div><div><ShieldCheck/><span>Segurança desde a fundação</span></div></section>
  <section className="section-wrap" id="ecossistema"><div className="section-heading"><div><div className="eyebrow">O ECOSSISTEMA EVORA</div><h2>Cada parte importa.<br/><span>Juntas, transformam.</span></h2></div><p>Quatro produtos planejados para compartilhar organizações, acesso e informação. Sem fragmentar a operação do seu evento.</p></div><div className="product-grid">{products.map(p => <article className="product-card" key={p.name}><div className="product-top"><p.icon size={27}/><span>{p.number}</span></div><h3>EVORA <strong>{p.name}</strong></h3><h4>{p.text}</h4><p>{p.description}</p><div className="product-status">{p.phase}</div></article>)}</div></section>
  <section className="vision-section section-wrap"><div className="eyebrow">DA VISÃO À REALIDADE</div><h2>Construir com propósito.<br/><span>Evoluir com responsabilidade.</span></h2><p>A EVORA está sendo desenvolvida por fases, com validação antes de cada avanço. O planejamento foi aprovado; a fundação é o próximo passo. Módulos futuros não são anunciados como recursos prontos.</p><Button asChild variant="outline"><Link to="/sistema-visual">Veja a base visual <ArrowRight/></Link></Button></section>
 </SiteShell>;
}
