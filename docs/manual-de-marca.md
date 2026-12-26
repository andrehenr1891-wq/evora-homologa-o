# EVORA — Manual de marca

Versão 1.0 · 26/12/2026 · Identidade atual aprovada por André em 26/12/2026. Regras quantitativas são recomendações técnicas propostas. Não implica disponibilidade jurídica.

## 1. Essência

EVORA é um ecossistema EventTech que conecta organização, produção, comercialização e execução de eventos. A marca transmite conexão, organização, movimento, tecnologia, confiança e profissionalismo.

- Posicionamento: **O ecossistema completo de eventos.**
- Assinatura: **Planeje. Conecte. Gerencie. Monetize.**
- Frase comercial: **Tudo para seu evento acontecer, em um só lugar.**
- Personalidade: moderna, confiável, inovadora, acessível e orientada a resultados.
- Voz: clara, profissional e acolhedora. Explicar o benefício sem exageros. Nunca inventar clientes, depoimentos, métricas ou recursos disponíveis.

## 2. Construção do logo

O símbolo E é composto por três faixas curvas conectadas visualmente, com movimento ascendente e transição ciano/azul/violeta. O lettering EVORA é desenho vetorial próprio dos arquivos existentes, com detalhe ciano no A; não deve ser refeito digitando o nome em Montserrat. Montserrat é fonte de comunicação, não substituta do logo.

Os arquivos SVG contêm curvas reais. O gerador `scripts/brand/build_brand.py` e as curvas em `src/components/brand/logo-paths.json` são a referência técnica existente. Manter proporção, curvas, espaçamento, separador e posição da assinatura dos arquivos fornecidos. Não reconstruir o símbolo a partir de círculos ou retângulos aproximados.

## 3. Família e escolha de versão

| Versão | Uso recomendado |
|---|---|
| Horizontal | Cabeçalhos, assinaturas de comunicação e espaços largos |
| Vertical | Apresentações e composições com espaço vertical |
| Assinatura com posicionamento | Peças institucionais com espaço para leitura da frase |
| Símbolo isolado | Avatar, favicon, ícone e locais em que a marca já está identificada |
| Monocromática branca | Fundo escuro, impressão de uma cor ou gravação |
| Monocromática preta | Fundo claro, impressão de uma cor ou gravação |
| Simplificada documental | Documentos e credenciais com restrição de espaço |
| Ícone de aplicativo | Composição quadrada fornecida; não equivale a aplicativo lançado |

Em fundos claros usar lettering escuro; em fundos escuros usar lettering claro. O gradiente pertence ao símbolo original; não aplicar gradiente ao lettering inteiro. Usar símbolo preto ou branco quando a reprodução não preservar o gradiente.

## 4. Área de proteção

Definir **H** como a altura visível do símbolo na composição e **x = H/4**. Reservar no mínimo x livre em cada lado do limite externo de toda a composição, incluindo frase quando presente. Nenhum texto, borda, imagem ou outro logo entra nessa área.

No símbolo isolado usar sua própria altura como H. Na versão documental sem símbolo usar a altura visível do lettering como H. Para ícones quadrados, preservar a margem interna do arquivo e não preencher o quadrado ampliando o símbolo. A proteção é externa ao arquivo, não motivo para cortar ou redesenhar suas curvas.

## 5. Redução mínima proposta

| Versão | Tela | Impressão |
|---|---:|---:|
| Horizontal sem frase | Altura do símbolo ≥ 32 px | Altura do símbolo ≥ 8 mm |
| Vertical | Largura total ≥ 140 px | Largura total ≥ 35 mm |
| Assinatura com frase | Largura total ≥ 320 px | Largura total ≥ 80 mm |
| Símbolo isolado | Altura ≥ 24 px | Altura ≥ 6 mm |
| Simplificada documental | Largura ≥ 120 px | Largura ≥ 30 mm |

São limites de aplicação propostos, não resultados de ensaio de impressão. Abaixo deles trocar por versão mais simples, nunca eliminar detalhes manualmente. Favicon é exceção: usar o arquivo quadrado próprio e conferir em 16 e 32 px. Não usar a assinatura longa em avatar.

Antes de impressão final, conferir prova no tamanho real, legibilidade, papel, tinta e processo; aumentar o tamanho se necessário. Não declarar aprovação de impressão com base em tela.

## 6. Paleta

| Nome | HEX | Papel |
|---|---|---|
| Midnight | #0B1220 | Fundo escuro principal |
| Navy | #111C32 | Superfícies e navegação |
| Cyan | #06B6D4 | Destaques e conexão |
| Blue | #2563EB | Ações principais |
| Violet | #7C3AED | Inovação e acentos |
| White | #F8FAFC | Texto claro e superfícies |
| Muted | #94A3B8 | Texto secundário em contexto apropriado |
| Success | #16A34A | Sucesso |
| Warning | #F59E0B | Atenção |
| Danger | #DC2626 | Erro e criticidade |

Usar Midnight/Navy como base do tema escuro e White como base clara. O gradiente principal combina Cyan, Blue e Violet em áreas de destaque, não em todo elemento. Preservar os gradientes internos dos SVG; eles incluem tonalidades intermediárias próprias do desenho.

HEX é referência sRGB digital. Não inventar equivalência Pantone ou converter CMYK como valor universal: o fornecedor deve usar perfil de cor do processo e aprovar prova. Cor de marca não garante contraste: textos e controles precisam de tokens ajustados ao fundo. Não comunicar estado só por cor.

## 7. Tipografia

- Montserrat: títulos, apresentações e comunicação institucional; pesos 500–700 como referência.
- Inter: interface, formulários, parágrafos e legendas; pesos 400–600.
- JetBrains Mono: identificadores e dados técnicos; não usar em textos longos.
- Escala digital de referência: títulos 32–56 px, subtítulos 24–32 px, corpo 16 px, legendas 12–14 px. Adaptar ao dispositivo sem reduzir a legibilidade.
- Espaçamento e entrelinha favorecem leitura; não comprimir letras para caber. Fontes alternativas de sistema só como fallback técnico.

## 8. Ecossistema e submarcas

EVORA Platform: gestão. EVORA Tickets: ingressos e credenciamento. EVORA Market: conexão com fornecedores. EVORA Production: serviços profissionais. Usar os arquivos específicos claros/escuros sem alterar ícones ou escrever uma submarca improvisada junto ao símbolo.

Em comunicação conjunta, EVORA é a marca principal. Submarcas recebem espaço e hierarquia consistentes, sem quatro aplicações ou identidades independentes. Sempre indicar quando o produto está planejado ou em desenvolvimento; identidade não comprova recurso operacional.

## 9. Aplicações digitais e institucionais

- Site: logo horizontal no cabeçalho, claro sobre base escura ou escuro sobre base clara; preservar área de proteção.
- Avatar e ícone: símbolo centralizado, sem frase; usar os arquivos quadrados fornecidos quando aplicável.
- Apresentação: assinatura na capa, versões simples nos slides internos; evitar frase ilegível em rodapé.
- Documento e credencial: versão simplificada ou monocromática com contraste, separada dos dados do participante e QR Code; nunca incorporar o logo ao token.
- Fotografia: usar placa uniforme quando a imagem comprometer contraste; não sobrepor o símbolo em região visualmente ruidosa.
- Co-branding: separar parceiros por área de proteção; não fundir símbolos nem sugerir parceria que não existe.
- Impressão de uma cor, bordado e gravação: versão mono, prova de produção e ajuste de tamanho sem redesenho.

## 10. Usos incorretos

Não distorcer, girar, recortar, alterar cores, trocar fonte do lettering, retirar o detalhe do A, acrescentar contorno/sombra/efeito, reorganizar faixas, modificar espaçamento, colocar em fundo sem contraste ou usar tamanho que torne a frase ilegível. Não usar screenshot ou JPEG como matriz de impressão. Não apresentar a arte ilustrativa do board como tela de produto funcional.

## 11. Arquivos e produção

SVG: matriz vetorial escalável. PNG: aplicação rasterizada em tamanho adequado; manter transparência quando fornecida. Os nomes indicam versão e fundo. Nunca ampliar PNG pequeno para impressão; preferir SVG. Os arquivos existentes ficam em `public/brand/`; PNGs incluem versões de 512/1024/1200/1600 px conforme a composição. O favicon existente fica em `public/favicon.svg`.

Não prometer pacote em formatos não produzidos, como AI, EPS ou PDF. Alterações no logo exigem nova aprovação e atualização coordenada das versões e deste manual. Não substituir arquivos aprovados por recriação aproximada.

## 12. Checklist e governança

Antes de usar: versão correta, proporção preservada, proteção livre, redução respeitada, contraste e leitura conferidos, arquivo adequado, informação comercial verdadeira. Para impressão, prova aprovada pelo responsável. Para publicação, confirmar escopo realmente disponível.

André aprova a direção e eventuais revisões. Estado atual: identidade visual aprovada por André e manual v1.0 completo; medidas de proteção/redução são recomendações técnicas propostas e prova de impressão não foi realizada. INPI, domínio e redes sociais continuam não verificados: este manual não declara disponibilidade jurídica nem registro da marca.
