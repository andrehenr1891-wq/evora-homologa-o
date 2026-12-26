"""Gera a família de logotipos da EVORA em SVG vetorial e PNG.

Fonte única das curvas: este arquivo. Saídas:
  public/brand/*.svg e *.png     arquivos para download
  public/favicon.svg             ícone do navegador
  src/components/brand/logo-paths.json  curvas usadas pelos componentes React

Uso: python3 scripts/brand/build_brand.py /caminho/Montserrat[wght].ttf
Requer: fonttools e rsvg-convert. As curvas usam as coordenadas do board original.
"""
import json, subprocess, sys
from pathlib import Path
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "public/brand"
OUT.mkdir(parents=True, exist_ok=True)

TOP = "M71.5 148.2C65.6 136 65.2 121.7 70 109.7C75.8 94.6 88 83.8 106 79.6L196 60.6C211 57.6 222.4 65.6 222.6 77.2C222.8 85.2 217.6 91.8 209 93.6L120 112.2C97 117.4 77.4 128 71.5 148.2Z"
FOLD = "M190 115.6C195.8 117.4 199.2 123.4 199.2 130.2C199.2 139 193.4 146.8 185 148.5L122 161.6C105.6 165.4 90.6 177.6 87 194.2C84.2 208 89.6 218.4 98.6 222.7C80 222.4 65.8 205 65.8 184.6C65.8 158.4 85 137.4 112 131.6Z"
BASE = "M98.5 171C103 180.6 110.2 184.3 119.4 182.3L207.6 162.5C220.8 159.8 230.8 168.4 230.8 181C230.8 190.8 223.4 199.2 213.6 201.4L118 222.1C111 223.6 104.6 223.6 98.6 222.7L80 205L80 185Z"
BASE_MONO = "M105.4 178C108.8 181.8 113.8 183.5 119.4 182.3L207.6 162.5C220.8 159.8 230.8 168.4 230.8 181C230.8 190.8 223.4 199.2 213.6 201.4L118 222.1C112.4 223.3 107.4 223.6 102.6 223.2C94.4 217.4 90.8 207.4 92.8 195.6C94.4 187.8 98.8 182 105.4 178Z"
EV = "M335.5 89L403.6 89C407 89 409.2 90.4 410.6 93.4L435.6 143.8C436.8 146.2 438.8 146.2 440 143.8L464.8 92.4C466 90 467.6 89 470 89L483.2 89L452 152C449 158.2 444.4 161 437.8 161C431.2 161 427 158.2 423.8 152L394 93.8L389.4 93.8L387.4 99.8C386.9 101.3 386.2 101.8 384.6 101.8L342.4 101.8C336.8 101.8 334.4 104 334.4 109.4L334.4 118.2L384.8 118.2C386.6 118.2 387.4 119 387.4 120.8L387.4 127.4C387.4 129.2 386.6 130 384.8 130L334.4 130L334.4 140C334.4 145.6 336.8 147.8 342.4 147.8L386.4 147.8C388 147.8 388.8 148.6 388.8 150.2L388.4 157.2C388.2 159.2 387.2 160 385.4 160L336.5 160C325.4 160 318.6 153 318.6 142L318.6 106.4C318.6 95.4 325 89 335.5 89Z"
O = "M485.2 124.7C485.2 98 495.4 88 527.6 88C559.8 88 570 98 570 124.7C570 151.4 559.8 161.4 527.6 161.4C495.4 161.4 485.2 151.4 485.2 124.7ZM500.8 124.7C500.8 142.4 506.6 148.4 527.6 148.4C548.8 148.4 554.6 142.4 554.6 124.7C554.6 107 548.8 101 527.6 101C506.6 101 500.8 107 500.8 124.7Z"
R = "M584.8 89L639.4 89C654.6 89 663.4 98 663.4 112.4C663.4 126.4 655 135.2 640.8 135.8L664.8 160L648 160C645.8 160 644.4 159.4 642.8 157.8L608.6 126.2C606.6 124.2 607.2 123.2 609.8 123.2L638 123.2C644.4 123.2 647.9 119.4 647.9 112.6C647.9 105.8 644.4 101.8 638 101.8L602 101.8C598.4 101.8 596.8 103.4 596.8 107L596.8 157C596.8 159 595.8 160 593.8 160L581 160L581 92.8C581 90.2 582.2 89 584.8 89Z"
A = "M668.6 160L703.4 97.4C707 91 711.4 87.8 718 87.8C724.6 87.8 729 91 732.6 97.4L768.4 160L754.2 160C752.2 160 751 159.4 750 157.6L721 106C719.2 103 716.8 103 715 106L687.2 157.4C686.2 159.2 685 160 683 160Z"
T = "M716.9 136.6C717.5 135.5 718.7 135.5 719.3 136.6L732.8 160L703.4 160Z"

SYM = (65, 59, 166, 165)      # x, y, largura, altura
WORD = (318.6, 87.8, 449.8, 73.4)
WHITE, INK, CYAN, BLUE = "#F8FAFC", "#0B1220", "#06B6D4", "#2563EB"

GRADS = """<defs>
<linearGradient id="evt" gradientUnits="userSpaceOnUse" x1="70" y1="146" x2="214" y2="70"><stop offset="0" stop-color="#005CE0"/><stop offset=".34" stop-color="#0090FF"/><stop offset=".7" stop-color="#00C8FF"/><stop offset="1" stop-color="#00E5FF"/></linearGradient>
<linearGradient id="evf" gradientUnits="userSpaceOnUse" x1="196" y1="122" x2="80" y2="216"><stop offset="0" stop-color="#2FB4FF"/><stop offset=".42" stop-color="#1F78FF"/><stop offset=".7" stop-color="#4A38FF"/><stop offset="1" stop-color="#5E1BF2"/></linearGradient>
<linearGradient id="evb" gradientUnits="userSpaceOnUse" x1="92" y1="204" x2="226" y2="176"><stop offset="0" stop-color="#0A0F63"/><stop offset=".22" stop-color="#3A18AE"/><stop offset=".55" stop-color="#8F2FF6"/><stop offset="1" stop-color="#D63FFF"/></linearGradient>
<linearGradient id="evc" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#00D4FF"/><stop offset="1" stop-color="#1E6BFF"/></linearGradient>
<linearGradient id="evv" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#7C3AED"/><stop offset="1" stop-color="#C13CFF"/></linearGradient>
<linearGradient id="evi" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#12305F"/><stop offset="1" stop-color="#050B1A"/></linearGradient>
</defs>"""

def symbol(x, y, h, mono=None):
    s = h / SYM[3]
    t = f'transform="translate({x - SYM[0]*s:.3f} {y - SYM[1]*s:.3f}) scale({s:.5f})"'
    if mono:
        return f'<g {t} fill="{mono}"><path d="{TOP}"/><path d="{FOLD}"/><path d="{BASE_MONO}"/></g>'
    return f'<g {t}><path d="{TOP}" fill="url(#evt)"/><path d="{BASE}" fill="url(#evb)"/><path d="{FOLD}" fill="url(#evf)"/></g>'

def word(x, y, h, color, accent):
    s = h / WORD[3]
    t = f'transform="translate({x - WORD[0]*s:.3f} {y - WORD[1]*s:.3f}) scale({s:.5f})"'
    return f'<g {t} fill="{color}"><path d="{EV}"/><path d="{O}" fill-rule="evenodd"/><path d="{R}"/><path d="{A}"/><path d="{T}" fill="{accent}"/></g>', WORD[2]*s

_fonts = {}
def text(s, x, baseline, size, weight, fill, tracking=0.0):
    if weight not in _fonts:
        _fonts[weight] = instantiateVariableFont(TTFont(sys.argv[1]), {"wght": weight})
    f = _fonts[weight]; gs = f.getGlyphSet(); cmap = f.getBestCmap(); k = size / f["head"].unitsPerEm
    pen = SVGPathPen(gs, ntos=lambda v: f"{v:.2f}".rstrip("0").rstrip("."))
    for ch in s:
        g = gs[cmap[ord(ch)]]
        g.draw(TransformPen(pen, (k, 0, 0, -k, x, baseline)))
        x += g.width * k + tracking
    return f'<path d="{pen.getCommands()}" fill="{fill}"/>', x - tracking

def save(name, w, h, body, title, grads=True, png=None, folder=OUT):
    svg = (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w:.2f} {h:.2f}" role="img"><title>{title}</title>'
           f'{GRADS if grads else ""}{body}</svg>\n')
    p = folder / f"{name}.svg"; p.write_text(svg)
    for px in png or []:
        subprocess.run(["rsvg-convert", "-w", str(px), str(p), "-o", str(OUT / f"{name}-{px}.png")], check=True)

# 1. Horizontal, 2. vertical, negativas/positivas e monocromáticas
def horizontal(name, color, accent, mono=None):
    H = 120; sw = symbol(0, 0, H, mono); w0 = SYM[2]*H/SYM[3]
    wd, ww = word(w0 + 34, 28, 64, color, accent)
    save(name, w0 + 34 + ww, H, sw + wd, "EVORA", mono is None, [1200])

def vertical(name, color, accent):
    wd, ww = word(0, 168, 52, color, accent); w0 = SYM[2]*140/SYM[3]
    save(name, ww, 220, symbol((ww - w0)/2, 0, 140) + wd, "EVORA", True, [1024])

def signature(name, color, accent, word_accent):
    H = 166; w0 = SYM[2]*H/SYM[3]; x = w0 + 88
    wd, ww = word(x, 30, 73.4, color, CYAN)
    t1, end = text("O ecossistema completo de ", x, 142, 26.2, 500, color)
    t2, end = text("eventos.", end, 142, 26.2, 700, word_accent)
    save(name, max(x + ww, end) + 2, H, symbol(0, 0, H) + f'<rect x="{w0+42}" y="6" width="2" height="150" fill="{color}" opacity=".8"/>' + wd + t1 + t2, "EVORA. O ecossistema completo de eventos.", True, [1600])

horizontal("evora-horizontal-fundo-escuro", WHITE, CYAN)
horizontal("evora-horizontal-fundo-claro", INK, CYAN)
horizontal("evora-monocromatica-branca", "#FFFFFF", "#FFFFFF", "#FFFFFF")
horizontal("evora-monocromatica-preta", INK, INK, INK)
vertical("evora-vertical-fundo-escuro", WHITE, CYAN)
vertical("evora-vertical-fundo-claro", INK, CYAN)
signature("evora-assinatura-fundo-escuro", WHITE, CYAN, "#22D3EE")
signature("evora-assinatura-fundo-claro", INK, CYAN, BLUE)
W = SYM[2]*160/SYM[3]
save("evora-simbolo", W, 160, symbol(0, 0, 160), "EVORA", True, [512])
save("evora-simbolo-branco", W, 160, symbol(0, 0, 160, "#FFFFFF"), "EVORA", False, [512])
save("evora-simbolo-preto", W, 160, symbol(0, 0, 160, INK), "EVORA", False, [512])
wd, ww = word(0, 0, 60, INK, INK)
save("evora-simplificada-documentos", ww, 60, wd, "EVORA", False, [800])

# Ícones
icon = symbol(107, 107, 298)
save("evora-icone-app", 512, 512, f'<rect width="512" height="512" fill="url(#evi)"/>{icon}', "EVORA", True, [1024, 512, 192, 180])
save("favicon", 512, 512, f'<rect width="512" height="512" rx="112" fill="url(#evi)"/>{symbol(86, 86, 340)}', "EVORA", folder=ROOT / "public")

# Submarcas do ecossistema
TICKET = '<g transform="rotate(-38 48 48)"><path d="M10 26H86A6 6 0 0 1 92 32V40A8.5 8.5 0 0 0 92 57V65A6 6 0 0 1 86 71H10A6 6 0 0 1 4 65V57A8.5 8.5 0 0 0 4 40V32A6 6 0 0 1 10 26ZM30 33V41H34V33ZM30 45V53H34V45ZM30 57V65H34V57Z" fill="url(#evv)" fill-rule="evenodd"/></g>'
CART = '<g fill="url(#evc)"><path d="M6 10H17C20 10 22 11.600 22.800 14.400L25 22H84C88.500 22 91.200 25.800 90 30L82.600 56C81.700 59.200 79.200 61 76 61H33C29.600 61 27.200 59 26.300 55.800L15.400 18H6A4 4 0 0 1 6 10ZM36 32L41.500 51H73.500L79 32Z" fill-rule="evenodd"/><circle cx="38" cy="76" r="8.500"/><circle cx="72" cy="76" r="8.500"/></g>'
STAR = '<path d="M43.400 8.800C45.300 4.800 50.700 4.800 52.600 8.800L62.700 30.600L86.400 33.700C90.800 34.300 92.500 39.500 89.300 42.600L71.900 59L76.300 82.500C77.100 86.900 72.700 90.100 68.800 88L48 76.500L27.200 88C23.300 90.100 18.900 86.900 19.700 82.500L24.100 59L6.700 42.600C3.500 39.500 5.200 34.300 9.600 33.700L33.300 30.600Z" fill="url(#evc)"/>'
for slug, label, art in [("platform", "PLATFORM", symbol(0, 2, 92)), ("tickets", "TICKETS", TICKET), ("market", "MARKET", CART), ("production", "PRODUCTION", STAR)]:
    for tone, color in [("fundo-escuro", WHITE), ("fundo-claro", INK)]:
        wd, ww = word(118, 14, 30, color, CYAN)
        tx, end = text(label, 118, 82, 27, 500, color, 1.2)
        save(f"evora-{slug}-{tone}", max(118 + ww, end) + 2, 96, art + wd + tx, f"EVORA {label.title()}", True, [900] if tone == "fundo-escuro" else None)

(ROOT / "src/components/brand/logo-paths.json").write_text(json.dumps(
    {"top": TOP, "fold": FOLD, "base": BASE, "baseMono": BASE_MONO, "ev": EV, "o": O, "r": R, "a": A, "triangle": T}, indent=2) + "\n")
