#!/usr/bin/env python3
"""Round 1 rebuild: scene-01.html ... scene-06.html for velocity-2026-12-10-2.

SVG drawn as code, window.txMotion moves the parts (never the whole picture; a camera group only
jumps on a planned in-scene cut), deterministic, no external URL. Words in .kick/.hook (hidden by
the plate). Layout in scene pixels, from scripts/deck_reel.py (art pasted at frame y 700, width
1080 to 1156): y 0-200 melts into the reel's backdrop, y 204-318 is the clear strip above the
caption band, x 130-890 by y 330-548 is the caption band (no faces, no key numbers there), y 550+
is the main action. Every time constant is an estimate at 2.6 words a second: refill from words.json.
"""
from pathlib import Path
import math
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
import timing_r1 as T  # noqa: E402

OUT = Path(__file__).resolve().parents[1]
P, G, L, I, B, S, A = "#EFE6D2", "#C2826F", "#2E5B48", "#1F1D24", "#B98A3C", "#3D4F66", "#D63A25"
K1, K2, LT, LD, BD = "#D2A592", "#895F55", "#5E7E6B", "#29483D", "#8E6A2E"

COMMON_JS = r"""
const cl=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
const eo=x=>1-Math.pow(1-cl(x),3);
const ei=x=>Math.pow(cl(x),3);
const eio=x=>{x=cl(x);return x<.5?4*x*x*x:1-Math.pow(-2*x+2,3)/2;};
const seg=(t,a,b)=>cl((t-a)/(b-a));
const lerp=(a,b,u)=>a+(b-a)*u;
const back=x=>{x=cl(x);const c1=1.70158,c3=c1+1;return 1+c3*Math.pow(x-1,3)+c1*Math.pow(x-1,2);};
const $=id=>document.getElementById(id);
const at=(id,o)=>{const e=$(id);if(!e)return;for(const k in o)e.setAttribute(k,o[k]);};
const tf=(id,s)=>{const e=$(id);if(e)e.setAttribute('transform',s);};
const op=(id,v)=>{const e=$(id);if(e)e.setAttribute('opacity',v);};
const tx=(id,s)=>{const e=$(id);if(e)e.textContent=s;};
const blink=(t,every,first)=>{const p=((t-first)%every+every)%every;return p<0.14?Math.abs(Math.cos(Math.PI*p/0.14)):1;};
const breath=(t,period)=>1+0.012*Math.sin(2*Math.PI*t/period);
// in-scene cuts: the camera group jumps to the shot's framing at the shot's time and holds still there
const shotAt=(t,shots)=>{let s=shots[0];for(const x of shots) if(t>=x.t) s=x;return s;};
const camera=(t,shots)=>{const s=shotAt(t,shots);tf('cam',`translate(${s.X},${s.Y}) scale(${s.k}) translate(${-s.cx},${-s.cy})`);return shots.indexOf(s);};
// two-bone reach: elbow for a shoulder, a hand and two bone lengths, bent to side `bend` (+1 or -1)
const elbow=(sx,sy,hx,hy,l1,l2,bend)=>{const dx=hx-sx,dy=hy-sy;let d=Math.hypot(dx,dy);d=Math.min(d,l1+l2-0.01);
  const a=(l1*l1-l2*l2+d*d)/(2*d),h=Math.sqrt(Math.max(0,l1*l1-a*a));const mx=sx+a*dx/d,my=sy+a*dy/d;
  return [mx+bend*h*(-dy)/d,my+bend*h*dx/d];};
"""

HEAD = """<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8">
<title>Scene {n:02d}</title>
<link rel="stylesheet" href="@@ASSETS@@/fonts/fonts.css">
<style>
html,body{{margin:0;padding:0;width:1080px;height:1350px;overflow:hidden;background:{bg}}}
#art{{position:absolute;left:0;top:0;display:block}}
.kick{{position:absolute;left:84px;top:74px;font-family:'JetBrains Mono';font-weight:700;font-size:30px;letter-spacing:4px;text-transform:uppercase;color:{kc}}}
.hook{{position:absolute;left:84px;top:122px;width:900px;font-family:'Fraunces';font-weight:800;font-size:66px;line-height:1.02;letter-spacing:-1px;color:{hc}}}
.hook b{{font-family:'JetBrains Mono';font-weight:700;font-size:60px;letter-spacing:-2px;color:{fc}}}
svg text{{font-family:'JetBrains Mono';font-weight:700}}
</style></head><body>
"""

TAIL = """<div class="kick">{kicker}</div>
<div class="hook">{headline}</div>
<script>
{common}
{script}
window.txMotion = {{seconds: 10, frame: async (t, opts) => {{ draw(t); }}}};
window.renderReady = document.fonts.ready.then(() => {{ draw(0); }});
</script>
</body></html>
"""


def page(n, svg, js, bg, kc=A, hc=I, fc=A):
    _, kicker, _, headline_html, _, _, _ = T.SLIDES[n - 1]
    html = HEAD.format(n=n, bg=bg, kc=kc, hc=hc, fc=fc)
    html += f'<svg id="art" width="1080" height="1350" viewBox="0 0 1080 1350">{svg}</svg>\n'
    return html + TAIL.format(kicker=kicker, headline=headline_html, common=COMMON_JS, script=js)


def consts(**kw):
    """Word times as JS constants, each marked as an estimate to refill from words.json."""
    return "\n".join(f"const {k} = {v:.2f};   // estimate, refill from words.json" for k, v in kw.items())


def strip_label(id_, claim, source, x=150):
    """The sourced label CLAIM · PER SOURCE, in the clear strip above the caption band, 48 px."""
    w = int(max(len(claim), len(source) + 2) * 28.8 + 44)
    return (f'<g id="{id_}" opacity="0"><rect x="{x}" y="204" width="{w}" height="114" fill="{I}"/>'
            f'<rect x="{x}" y="204" width="8" height="114" fill="{A}"/>'
            f'<text x="{x + 24}" y="252" font-size="48" fill="{A}">{claim}</text>'
            f'<text x="{x + 24}" y="305" font-size="48" fill="{P}">· {source}</text></g>')


def coin(id_, cx, cy, r):
    """The one real object: a brass coin struck with the Bitcoin sign, drawn as a plain letter B with
    two strokes (a currency sign, not a logo, no brand colour)."""
    sw = max(3, r * 0.08)
    return (f'<g id="{id_}" transform="translate({cx},{cy})">'
            f'<circle r="{r}" fill="{B}" stroke="{I}" stroke-width="{sw:.1f}"/>'
            f'<circle r="{r * 0.8:.1f}" fill="none" stroke="{BD}" stroke-width="{max(2, r * 0.05):.1f}"/>'
            f'<rect x="{-r * 0.17:.1f}" y="{-r * 0.66:.1f}" width="{r * 0.09:.1f}" height="{r * 1.32:.1f}" fill="{I}"/>'
            f'<rect x="{r * 0.05:.1f}" y="{-r * 0.66:.1f}" width="{r * 0.09:.1f}" height="{r * 1.32:.1f}" fill="{I}"/>'
            f'<text x="0" y="{r * 0.38:.1f}" font-size="{r * 1.1:.1f}" text-anchor="middle" fill="{I}">B</text></g>')


def hand(id_, x, y, skin, rot=0, flip=False, s=1.0):
    sx = -s if flip else s
    return (f'<g id="{id_}" transform="translate({x},{y}) rotate({rot}) scale({sx},{s})">'
            f'<ellipse cx="0" cy="0" rx="36" ry="50" fill="{skin}" stroke="{I}" stroke-width="4"/>'
            + "".join(f'<rect x="10" y="{-40 + k * 21}" width="46" height="19" rx="9.5" fill="{skin}" stroke="{I}" stroke-width="3.5"/>'
                      for k in range(4))
            + f'<ellipse cx="-6" cy="-50" rx="13" ry="22" transform="rotate(-35 -6 -50)" fill="{skin}" stroke="{I}" stroke-width="3.5"/></g>')


def money_stack(prefix, band_text, x0=330, x1=750, top=600, bottom=1000, split=800):
    """A banded stack of state bills in two halves (hi on top of lo), with a side and a top face."""
    edge = f"{prefix}edges"
    d = 34
    return f"""
<defs><pattern id="{edge}" width="12" height="13" patternUnits="userSpaceOnUse"><rect width="12" height="13" fill="{L}"/><rect y="10" width="12" height="3" fill="{P}" opacity="0.55"/></pattern></defs>
<g id="{prefix}lo"><rect x="{x0}" y="{split}" width="{x1 - x0}" height="{bottom - split}" fill="url(#{edge})" stroke="{I}" stroke-width="4"/>
<polygon points="{x1},{split} {x1 + 30},{split - d} {x1 + 30},{bottom - d} {x1},{bottom}" fill="{LD}" stroke="{I}" stroke-width="4"/>
<polygon points="{x0},{split} {x1},{split} {x1 + 30},{split - d} {x0 + 30},{split - d}" fill="{LT}" stroke="{I}" stroke-width="4"/>
<rect x="{x0}" y="{bottom - 100}" width="{x1 - x0}" height="48" fill="{P}" stroke="{I}" stroke-width="3"/>
<text x="{(x0 + x1) / 2}" y="{bottom - 64}" font-size="34" text-anchor="middle" fill="{I}">{band_text}</text></g>
<g id="{prefix}hi"><rect x="{x0}" y="{top}" width="{x1 - x0}" height="{split - top}" fill="url(#{edge})" stroke="{I}" stroke-width="4"/>
<polygon points="{x1},{top} {x1 + 30},{top - d} {x1 + 30},{split - d} {x1},{split}" fill="{LD}" stroke="{I}" stroke-width="4"/>
<polygon points="{x0},{top} {x1},{top} {x1 + 30},{top - d} {x0 + 30},{top - d}" fill="{LT}" stroke="{I}" stroke-width="4"/></g>
"""


def bill(id_):
    return (f'<g id="{id_}" opacity="0"><rect x="-75" y="-34" width="150" height="68" rx="4" fill="{L}" stroke="{I}" stroke-width="3"/>'
            f'<rect x="-62" y="-23" width="124" height="46" fill="none" stroke="{P}" stroke-width="2.5"/>'
            f'<ellipse cx="0" cy="0" rx="17" ry="20" fill="{LT}" stroke="{P}" stroke-width="2"/></g>')


def holding_hands(prefix, lx=330, rx=750, y=930):
    return (f'<g id="{prefix}armL"><polygon points="60,1400 300,1400 {lx + 40},{y + 70} {lx - 30},{y + 30}" fill="{S}" stroke="{I}" stroke-width="4"/>'
            f'{hand(prefix + "handL", lx - 12, y, K1, 0)}</g>'
            f'<g id="{prefix}armR"><polygon points="1020,1400 780,1400 {rx - 40},{y + 70} {rx + 30},{y + 30}" fill="{S}" stroke="{I}" stroke-width="4"/>'
            f'{hand(prefix + "handR", rx + 12, y, K1, 0, flip=True)}</g>')


def ghost(id_, x0=330, x1=750, top=600, bottom=1000):
    return (f'<g id="{id_}"><rect x="{x0}" y="{top}" width="{x1 - x0}" height="{bottom - top}" fill="none" stroke="{A}" stroke-width="6" stroke-dasharray="20 13"/>'
            f'<polygon points="{x0},{top} {x1},{top} {x1 + 30},{top - 34} {x0 + 30},{top - 34}" fill="none" stroke="{A}" stroke-width="6" stroke-dasharray="20 13"/></g>')


def tag(id_, text):
    return (f'<g id="{id_}"><rect x="250" y="206" width="580" height="108" fill="{P}" stroke="{I}" stroke-width="5"/>'
            f'<circle cx="276" cy="260" r="9" fill="{S}" stroke="{I}" stroke-width="3"/>'
            f'<text x="556" y="292" font-size="84" text-anchor="middle" fill="{I}">{text}</text></g>')


scenes = {}

# =========================================================== 1. the state's stack loses half, then buys coins
t1 = dict(HALF=T.at(0, "half"), CUT=T.slide_times(0)["head_end"] + 0.3, BTC=T.at(0, "Bitcoin"))
svg1 = f"""
<rect x="-400" y="-200" width="1900" height="1700" fill="{P}"/>
<g id="cam">
<rect x="-400" y="900" width="1900" height="600" fill="{L}"/><rect x="-400" y="896" width="1900" height="10" fill="{I}"/>
<ellipse cx="560" cy="1008" rx="300" ry="22" fill="{I}" opacity="0.3"/>
<g id="press"><rect x="836" y="620" width="200" height="380" fill="{B}" stroke="{I}" stroke-width="5"/>
<rect x="866" y="650" width="140" height="300" fill="{BD}" stroke="{I}" stroke-width="4"/>
<g id="ram"><rect x="876" y="660" width="120" height="50" fill="{I}"/><rect x="926" y="590" width="20" height="74" fill="{I}"/></g>
<rect x="824" y="738" width="24" height="52" fill="{I}"/><rect x="824" y="930" width="24" height="60" fill="{I}"/>
<rect x="836" y="980" width="200" height="22" fill="{BD}" stroke="{I}" stroke-width="4"/></g>
{money_stack("s", "STATE OF TEXAS")}
{ghost("ghost")}
<line id="cutline" x1="316" y1="800" x2="792" y2="766" stroke="{A}" stroke-width="9" stroke-dasharray="477.2" stroke-dashoffset="477.2"/>
{bill("lb0")}{bill("lb1")}{bill("lb2")}{bill("pb0")}{bill("pb1")}{bill("pb2")}
{coin("newcoin", 820, 960, 52)}
{holding_hands("s")}
{tag("tag", "$10 MILLION")}
</g>
"""
js1 = consts(**t1) + r"""
const SHOTS = [{t:-1, k:1, cx:540, cy:800, X:540, Y:800},
               {t:CUT, k:1.25, cx:760, cy:860, X:540, Y:850}];
const quad = (a, c, b, e) => (1-e)*(1-e)*a + 2*(1-e)*e*c + e*e*b;
function draw(t){
  camera(t, SHOTS);
  // a red cut runs across the stack in the half second before 'half'
  at('cutline', {'stroke-dashoffset': 477.2*(1 - eio(seg(t, HALF - 0.45, HALF)))});
  op('cutline', t < HALF + 0.35 ? 1 : 0);
  // the top half lifts a hair (anticipation), then breaks loose on 'half' and drops out of frame right
  const lift = t < HALF ? -7*eo(seg(t, HALF - 0.2, HALF)) : 0;
  const g = seg(t, HALF, HALF + 0.7), e = ei(g);
  tf('shi', `translate(${700*e},${lift + 330*e*e - 40*Math.sin(Math.PI*g)}) rotate(${26*e} 560 700)`);
  op('shi', g < 1 ? 1 : 0);
  op('ghost', 0.5 + 0.5*eo(seg(t, HALF, HALF + 0.35)));
  // loose bills already flutter off the top at frame 0, so the first frame is moving
  for (let k = 0; k < 3; k++) {
    const s0 = -0.5 + k*0.3, p = seg(t, s0, s0 + 1.0), u = eio(p);
    tf('lb'+k, `translate(${quad(470 + 70*k, 720, 1180, u)},${quad(580, 430 - 30*k, 470 + 40*k, u)}) rotate(${-8 + 120*u + 30*k}) scale(1,${0.6 + 0.4*Math.abs(Math.cos(u*4))})`);
    op('lb'+k, p > 0 && p < 1 ? 1 : 0);
  }
  // the hands clamp on the word, then tremble down
  const sq = t > HALF ? eo(seg(t, HALF, HALF + 0.18))*(1 - 0.6*eo(seg(t, HALF + 0.2, HALF + 1.4))) : 0;
  const tr = t > HALF ? 2.4*Math.sin((t - HALF)*21)*Math.exp(-(t - HALF)*1.3) : 0;
  tf('sarmL', `translate(${12*sq + tr},${-4*sq})`);
  tf('sarmR', `translate(${-12*sq - tr},${-4*sq})`);
  const kick = t > HALF ? 7*Math.exp(-(t - HALF)*2.2)*Math.sin((t - HALF)*13) : 0;
  tf('tag', `rotate(${2.5*Math.sin(2*Math.PI*t/2.6) + kick} 540 206)`);
  // shot b: three bills slide off the half stack into the press slot
  for (let k = 0; k < 3; k++) {
    const s0 = CUT + 0.1 + k*0.36, p = seg(t, s0, s0 + 0.5), u = eio(p);
    tf('pb'+k, `translate(${quad(560 + 40*k, 700, 836, u)},${quad(780, 690, 764, u)}) rotate(${lerp(-4, 8, u)}) scale(${1 - 0.5*u},${1 - 0.3*u})`);
    op('pb'+k, p > 0 && p < 1 ? 1 : 0);
  }
  // the ram rises (anticipation) and strikes on 'Bitcoin'; a coin pops out and rolls toward camera
  let ry = 0;
  if (t > BTC - 0.4 && t <= BTC - 0.12) ry = -22*eo(seg(t, BTC - 0.4, BTC - 0.12));
  else if (t > BTC - 0.12 && t <= BTC) ry = lerp(-22, 210, ei(seg(t, BTC - 0.12, BTC)));
  else if (t > BTC) ry = 210*(1 - eo(seg(t, BTC + 0.1, BTC + 0.8)));
  tf('ram', `translate(0,${ry})`);
  const c = seg(t, BTC, BTC + 1.0), cu = eo(c);
  const hop = -70*Math.sin(Math.PI*cl(c*1.6));
  tf('newcoin', `translate(${lerp(836, 650, cu)},${lerp(960, 1060, cu) + (c < 0.62 ? hop : 0)}) rotate(${-300*cu}) scale(${0.4 + 0.6*eo(seg(t, BTC, BTC + 0.15))})`);
  op('newcoin', t >= BTC ? 1 : 0);
}
"""
scenes[1] = page(1, svg1, js1, bg=P)

# =========================================================== 2. the clerk makes the first buy
t2 = dict(COIN=T.at(1, "coin"), CUT=T.slide_times(1)["head_end"] + 0.3, NOV=T.at(1, "November"))
flips = [T.at(1, "ninety-one") - 0.12, T.at(1, "ninety-one"), T.at(1, "ninety-one") + 0.2,
         T.at(1, "thousand"), T.at(1, "three"), T.at(1, "hundred") + 0.1, T.at(1, "thirty-six")]
chars = "$91,336"
cells = ""
for k, ch in enumerate(chars):
    x = 140 + k * 64
    cells += (f'<g id="d{k}"><rect x="{x}" y="636" width="58" height="104" fill="#2B2932" stroke="{I}" stroke-width="2"/>'
              f'<line x1="{x}" y1="688" x2="{x + 58}" y2="688" stroke="{I}" stroke-width="3"/>'
              f'<text id="dt{k}" x="{x + 29}" y="722" font-size="96" text-anchor="middle" fill="{P}">-</text></g>')
svg2 = f"""
<rect x="-400" y="-200" width="1900" height="1700" fill="{P}"/>
<g id="cam">
<rect x="-400" y="820" width="1900" height="44" fill="{G}"/>
<g id="cal"><rect x="-260" y="202" width="190" height="116" fill="{P}" stroke="{I}" stroke-width="4"/>
<rect x="-260" y="202" width="190" height="24" fill="{A}" stroke="{I}" stroke-width="4"/>
<text x="-165" y="272" font-size="46" text-anchor="middle" fill="{I}">NOV</text><text x="-165" y="310" font-size="34" text-anchor="middle" fill="{I}">2025</text>
<g id="pgTop"><rect x="-260" y="226" width="190" height="92" fill="{P}" stroke="{I}" stroke-width="3"/>
<text x="-165" y="272" font-size="46" text-anchor="middle" fill="{I}">OCT</text><text x="-165" y="310" font-size="34" text-anchor="middle" fill="{I}">2025</text>
<g id="thand">{hand("th", -64, 304, K2, 200, s=0.42)}</g></g>
<rect x="-230" y="194" width="10" height="16" fill="{I}"/><rect x="-110" y="194" width="10" height="16" fill="{I}"/></g>
<rect x="110" y="566" width="500" height="248" fill="{I}"/>
<text x="140" y="618" font-size="40" fill="{B}">FIRST BUY · A COIN</text>
{cells}
<text x="140" y="790" font-size="34" fill="{P}">· COMPTROLLER'S OFFICE</text>
<g id="clerk">
<path d="M628,900 C622,470 662,372 760,364 C858,372 898,470 892,900 Z" fill="{S}" stroke="{I}" stroke-width="4"/>
<path d="M730,364 L760,420 L790,364 Z" fill="{P}" stroke="{I}" stroke-width="3"/>
<rect x="740" y="300" width="40" height="70" fill="{K2}" stroke="{I}" stroke-width="4"/>
<g id="head"><ellipse cx="760" cy="262" rx="50" ry="56" fill="{K2}" stroke="{I}" stroke-width="4"/>
<path d="M710,254 C708,214 736,206 760,206 C786,206 812,216 810,256 C800,232 782,228 760,228 C738,228 720,234 710,254 Z" fill="{I}"/>
<path d="M698,236 C730,222 790,222 822,236 L828,248 C790,238 730,238 692,248 Z" fill="{L}" stroke="{I}" stroke-width="3"/>
<ellipse cx="710" cy="268" rx="8" ry="12" fill="{K2}" stroke="{I}" stroke-width="3"/><ellipse cx="810" cy="268" rx="8" ry="12" fill="{K2}" stroke="{I}" stroke-width="3"/>
<ellipse id="eyeL" cx="742" cy="264" rx="5" ry="6" fill="{I}"/><ellipse id="eyeR" cx="778" cy="264" rx="5" ry="6" fill="{I}"/>
<line id="browL" x1="732" y1="250" x2="750" y2="249" stroke="{I}" stroke-width="4" stroke-linecap="round"/>
<line id="browR" x1="770" y1="249" x2="788" y2="250" stroke="{I}" stroke-width="4" stroke-linecap="round"/>
<path d="M760,268 L755,286 L764,286" fill="none" stroke="{I}" stroke-width="3" stroke-linejoin="round"/>
<path id="mouth" d="M748,300 Q760,305 772,300" fill="none" stroke="{I}" stroke-width="4" stroke-linecap="round"/></g>
<line x1="656" y1="420" x2="624" y2="850" stroke="{S}" stroke-width="50" stroke-linecap="round"/>
{hand("restL", 620, 862, K2, 100, flip=True, s=0.8)}
</g>
<rect x="-400" y="860" width="1900" height="42" fill="{B}" stroke="{I}" stroke-width="4"/>
<rect x="-400" y="902" width="1900" height="600" fill="{G}"/>
{''.join(f'<line x1="{x}" y1="902" x2="{x}" y2="1400" stroke="{I}" stroke-width="3" opacity="0.3"/>' for x in (270, 540, 810))}
<rect x="900" y="846" width="100" height="18" fill="{I}"/>
<g id="ticket"><rect x="640" y="828" width="220" height="44" fill="{P}" stroke="{I}" stroke-width="3"/>
<text x="652" y="860" font-size="28" fill="{I}">FIRST BUY</text>
<g id="paid" opacity="0"><rect x="776" y="830" width="74" height="40" fill="none" stroke="{A}" stroke-width="4" transform="rotate(-8 813 850)"/>
<text x="813" y="858" font-size="22" text-anchor="middle" fill="{A}" transform="rotate(-8 813 850)">PAID</text></g></g>
<g id="arm"><line id="upperO" stroke="{I}" stroke-width="60" stroke-linecap="round"/><line id="foreO" stroke="{I}" stroke-width="52" stroke-linecap="round"/>
<line id="upper" stroke="{S}" stroke-width="52" stroke-linecap="round"/>
<line id="fore" stroke="{S}" stroke-width="44" stroke-linecap="round"/>
<g id="stamp"><rect x="-20" y="-78" width="40" height="66" rx="8" fill="{I}"/><circle cy="-92" r="22" fill="{B}" stroke="{I}" stroke-width="4"/>
<rect x="-44" y="-14" width="88" height="20" fill="{I}"/><rect x="-40" y="6" width="80" height="9" fill="{A}"/>
<circle cx="0" cy="-48" r="28" fill="{K2}" stroke="{I}" stroke-width="4"/></g></g>
</g>
"""
js2 = consts(**t2) + f"\nconst FLIPS = {[round(f, 2) for f in flips]};   // estimate, one digit per spoken number word\nconst CHARS = '{chars}';\n" + r"""
const SHOTS = [{t:-1, k:1, cx:540, cy:260, X:540, Y:260},
               {t:CUT, k:2.6, cx:-165, cy:262, X:540, Y:760}];
function stampAt(t){
  // dabs the ink pad, carries the stamp to the ticket, lifts (anticipation) and lands on 'coin'
  const pad = [950, 846], tick = [812, 828];
  if (t < 1.0) return [pad[0], pad[1] - 30 + 30*Math.abs(Math.sin(t*Math.PI*1.6))];
  if (t < COIN - 0.9) { const u = eio(seg(t, 1.0, COIN - 0.9)); return [lerp(pad[0], tick[0], u), lerp(pad[1] - 20, tick[1] - 90, u) - 60*Math.sin(Math.PI*u)]; }
  if (t < COIN - 0.15) return [tick[0], lerp(tick[1] - 90, tick[1] - 120, eo(seg(t, COIN - 0.9, COIN - 0.15)))];
  if (t < COIN) return [tick[0], lerp(tick[1] - 120, tick[1], ei(seg(t, COIN - 0.15, COIN)))];
  return [tick[0], lerp(tick[1], tick[1] - 80, eo(seg(t, COIN + 0.15, COIN + 0.8)))];
}
function draw(t){
  const shot = camera(t, SHOTS);
  // the split-flap board settles on $91,336 one digit per number word
  for (let k = 0; k < CHARS.length; k++) {
    const f = seg(t, FLIPS[k], FLIPS[k] + 0.16);
    const s = Math.abs(Math.cos(Math.PI*f));
    tx('dt'+k, f >= 0.5 ? CHARS[k] : '-');
    const x = 169 + k*64;
    tf('d'+k, `translate(${x},688) scale(1,${f > 0 && f < 1 ? Math.max(0.05, s) : 1}) translate(${-x},-688)`);
  }
  // the stamp and the arm that holds it
  const [sx, sy] = stampAt(t);
  tf('stamp', `translate(${sx},${sy - 14})`);
  const sh = [852, 410], hd = [sx + 4, sy - 62];
  const el = elbow(sh[0], sh[1], hd[0], hd[1], 250, 230, 1);
  for (const o of ['', 'O']) {
    at('upper'+o, {x1: sh[0], y1: sh[1], x2: el[0], y2: el[1]});
    at('fore'+o, {x1: el[0], y1: el[1], x2: hd[0], y2: hd[1]});
  }
  op('paid', t >= COIN ? 1 : 0);
  const jolt = t >= COIN && t < COIN + 0.25 ? 4*Math.sin(Math.PI*(t - COIN)/0.25) : 0;
  tf('ticket', `translate(0,${jolt})`);
  // the clerk: watches the board while it flips, looks down at the ticket for the stamp, nods on 'coin'
  const b = breath(t, 3.0);
  tf('clerk', `translate(760,900) scale(1,${b}) translate(-760,-900)`);
  const onBoard = t < COIN - 1.0;
  const lx = onBoard ? -6 : 3, ly = onBoard ? 2 : 5;
  const bl = blink(t, 3.3, 2.0);
  at('eyeL', {cx: 742 + lx, cy: 264 + ly, ry: 6*bl});
  at('eyeR', {cx: 778 + lx, cy: 264 + ly, ry: 6*bl});
  const nod = t > COIN && t < COIN + 0.45 ? 5*Math.sin(Math.PI*(t - COIN)/0.45) : 0;
  tf('head', `rotate(${nod + (onBoard ? -3 : 2)} 760 316)`);
  at('mouth', {d: t > COIN + 0.2 ? 'M748,300 Q760,309 772,300' : 'M748,300 Q760,305 772,300'});
  // shot b: the clerk's hand tears October off the wall calendar and November shows on 'November'
  const r = seg(t, NOV - 0.45, NOV + 0.05), e = eio(r);
  tf('pgTop', `translate(${40*e},${170*e}) rotate(${-28*e} -260 226)`);
  op('pgTop', r < 1 ? 1 : 0);
  op('thand', shot === 1 ? 1 : 0);
}
"""
scenes[2] = page(2, svg2, js2, bg=P)

# =========================================================== 3. the mechanism: AI probes the lock's math
t3 = dict(WEAK=T.at(2, "weak"), CUT=T.slide_times(2)["head_end"] + 0.3, OAI=T.at(2, "OpenAI"), ANT=T.at(2, "Anthropic"))
tiles = ""
for k, lab in enumerate(["7F", "C4", "19", "E0"]):
    x = 400 + k * 75
    tiles += (f'<g id="tile{k}"><rect id="tr{k}" x="{x}" y="660" width="70" height="70" rx="6" fill="{I}" stroke="{I}" stroke-width="3"/>'
              f'<text x="{x + 35}" y="708" font-size="40" text-anchor="middle" fill="{P}">{lab}</text></g>')


def machine(id_, x0, lens_id):
    return (f'<g id="{id_}"><rect x="{x0}" y="590" width="220" height="300" rx="14" fill="{I}" stroke="{B}" stroke-width="6"/>'
            f'<rect x="{x0 + 20}" y="610" width="180" height="120" rx="8" fill="#2B2932"/>'
            f'<circle id="{lens_id}" cx="{x0 + 110}" cy="670" r="34" fill="{S}" stroke="{B}" stroke-width="5"/>'
            + "".join(f'<circle cx="{x0 + 30 + 40 * j}" cy="780" r="7" fill="{B}"/>' for j in range(5))
            + f'<text x="{x0 + 110}" y="856" font-size="40" text-anchor="middle" fill="{B}">AI MODEL</text></g>')


def probe(id_):
    return (f'<g id="{id_}"><line id="{id_}u" stroke="{BD}" stroke-width="30" stroke-linecap="round"/>'
            f'<line id="{id_}f" stroke="{B}" stroke-width="24" stroke-linecap="round"/>'
            f'<circle id="{id_}j" r="20" fill="{B}" stroke="{I}" stroke-width="4"/>'
            f'<g id="{id_}tip"><polygon points="-14,-40 14,-40 4,0 -4,0" fill="{B}" stroke="{I}" stroke-width="4"/></g></g>')


svg3 = f"""
<rect x="-600" y="-200" width="2300" height="1700" fill="{S}"/>
<g id="cam">
<rect x="-600" y="960" width="2300" height="600" fill="{LD}"/><rect x="-600" y="956" width="2300" height="8" fill="{I}"/>
<ellipse cx="540" cy="962" rx="230" ry="16" fill="{I}" opacity="0.4"/>
<g id="lock"><path d="M440,640 V520 A100,100 0 0 1 640,520 V640" fill="none" stroke="{I}" stroke-width="54"/>
<path d="M440,640 V520 A100,100 0 0 1 640,520 V640" fill="none" stroke="{B}" stroke-width="40"/>
<rect x="380" y="620" width="320" height="320" rx="20" fill="{B}" stroke="{I}" stroke-width="6"/>
{tiles}
<circle cx="540" cy="820" r="26" fill="{I}"/><rect x="530" y="830" width="20" height="60" fill="{I}"/>
<polyline id="crack2" points="585,730 572,770 594,810 578,860 590,938" fill="none" stroke="{A}" stroke-width="9" stroke-linejoin="round" stroke-dasharray="219.1" stroke-dashoffset="219.1"/>
<polyline id="crack3" points="660,730 676,780 654,830 670,890 660,938" fill="none" stroke="{A}" stroke-width="9" stroke-linejoin="round" stroke-dasharray="218.3" stroke-dashoffset="218.3"/></g>
{machine("mA", -10, "lensA")}{machine("mB", 870, "lensB")}
{probe("pa")}{probe("pb")}
</g>
{strip_label("lab", "WEAK SPOTS IN SOME MATH", "NSA, PER AP")}
<g id="names" opacity="0"><rect id="nA" x="120" y="1000" width="300" height="78" fill="{I}" stroke="{B}" stroke-width="4"/>
<text x="270" y="1054" font-size="50" text-anchor="middle" fill="{P}">OPENAI</text>
<rect id="nB" x="590" y="1000" width="300" height="78" fill="{I}" stroke="{B}" stroke-width="4"/>
<text x="740" y="1054" font-size="46" text-anchor="middle" fill="{P}">ANTHROPIC</text></g>
"""
js3 = consts(**t3) + r"""
const SHOTS = [{t:-1, k:1, cx:540, cy:700, X:540, Y:700},
               {t:CUT, k:0.8, cx:540, cy:760, X:540, Y:820}];
const TX = [435, 510, 585, 660], TY = 662;
// probe A hops tile to tile, already scanning at frame 0, and lands on the weak tile on 'weak'
const HOPS_A = [[-0.4, 0], [0.3, 1], [0.9, 3], [WEAK, 2], [OAI, 2]];
function tipA(t){
  let i = 0; while (i < HOPS_A.length - 1 && t >= HOPS_A[i+1][0] - 0.34) i++;
  const [h0, a] = HOPS_A[i], nxt = HOPS_A[Math.min(i+1, HOPS_A.length-1)];
  const u = i < HOPS_A.length - 1 ? eio(seg(t, nxt[0] - 0.34, nxt[0])) : 0;
  const b = nxt[1];
  let x = lerp(TX[a], TX[b], u), y = TY - 46*Math.sin(Math.PI*u) - (a === b ? 26*Math.sin(Math.PI*u) : 0);
  // after the weak spot it rests pressed on the tile, then backs off a little
  if (t > WEAK && t < OAI - 0.34) y = TY - 18*eo(seg(t, WEAK + 0.5, WEAK + 1.2));
  return [x, y];
}
function tipB(t){
  // probe B hovers over the last tile, reading it, and taps it on 'Anthropic'
  let y = TY - 40 - 8*Math.sin(t*3.1);
  if (t > ANT - 0.34 && t <= ANT) y = lerp(TY - 40 - 8*Math.sin((ANT - 0.34)*3.1), TY, ei(seg(t, ANT - 0.34, ANT)));
  if (t > ANT) y = TY - 14*eo(seg(t, ANT + 0.3, ANT + 0.9));
  return [TX[3] + 6*Math.sin(t*1.7)*(t < ANT - 0.4 ? 1 : 0), y];
}
function arm(id, j, tip, bend){
  const el = elbow(j[0], j[1], tip[0], tip[1] - 40, 230, 230, bend);
  at(id+'u', {x1: j[0], y1: j[1], x2: el[0], y2: el[1]});
  at(id+'f', {x1: el[0], y1: el[1], x2: tip[0], y2: tip[1] - 40});
  at(id+'j', {cx: el[0], cy: el[1]});
  tf(id+'tip', `translate(${tip[0]},${tip[1]})`);
}
function draw(t){
  const shot = camera(t, SHOTS);
  arm('pa', [200, 700], tipA(t), -1);
  arm('pb', [880, 700], tipB(t), 1);
  // the weak tile goes red on 'weak' and the crack runs down the lock; the lock jolts
  at('tr2', {fill: t >= WEAK ? '#D63A25' : '#1F1D24'});
  at('crack2', {'stroke-dashoffset': 219.1*(1 - eo(seg(t, WEAK, WEAK + 0.45)))});
  at('tr3', {fill: t >= ANT ? '#D63A25' : '#1F1D24'});
  at('crack3', {'stroke-dashoffset': 218.3*(1 - eo(seg(t, ANT, ANT + 0.45)))});
  let j = 0;
  for (const h of [WEAK, ANT]) if (t > h && t < h + 0.6) j += 6*Math.sin((t - h)*30)*Math.exp(-(t - h)*6);
  tf('lock', `translate(${j},0)`);
  // each machine's lens flashes when its probe finds something
  const flash = (h) => t > h && t < h + 0.5 ? 1 - seg(t, h, h + 0.5) : 0;
  at('lensA', {fill: (flash(WEAK) + flash(OAI)) > 0.05 ? '#D63A25' : '#3D4F66'});
  at('lensB', {fill: flash(ANT) > 0.05 ? '#D63A25' : '#3D4F66'});
  // the sourced label stamps into the strip just after the red spot
  const lu = seg(t, WEAK + 0.22, WEAK + 0.5);
  op('lab', lu > 0 ? 1 : 0);
  tf('lab', `translate(150,261) scale(${lerp(1.12, 1, eo(lu))}) translate(-150,-261)`);
  // shot b: the pull back shows both makers' models; each nameplate lights on its name
  op('names', shot === 1 ? 1 : 0);
  at('nA', {fill: t >= OAI ? '#D63A25' : '#1F1D24'});
  at('nB', {fill: t >= ANT ? '#D63A25' : '#1F1D24'});
}
"""
scenes[3] = page(3, svg3, js3, bg=S, kc=B, hc=P, fc=B)

# =========================================================== 4. traders sell, the ticker steps down
t4 = dict(SOLD=T.at(3, "sold"), FELL=T.at(3, "fell"), CUT=T.slide_times(3)["head_end"] + 0.3, DEC=T.at(3, "December"))
traders = ""
looks = [(250, K1, L, "M206,236 C204,200 226,196 250,196 C276,196 298,204 296,240 C286,220 268,216 250,216 C232,216 214,222 206,236 Z"),
         (540, K2, BD, "M494,250 C486,196 520,190 540,190 C566,190 598,200 588,252 C584,226 564,214 540,214 C520,214 498,226 494,250 Z"),
         (830, "#B07A66", S, "M786,232 C788,198 810,194 830,194 C852,194 874,200 874,234 C862,216 846,212 830,212 C814,212 798,216 786,232 Z")]
for k, (cx, skin, coat, hair) in enumerate(looks):
    traders += f"""
<g id="tr{k}">
<path d="M{cx - 120},880 C{cx - 124},430 {cx - 90},350 {cx},344 C{cx + 90},350 {cx + 124},430 {cx + 120},880 Z" fill="{coat}" stroke="{I}" stroke-width="4"/>
<rect x="{cx - 18}" y="300" width="36" height="52" fill="{skin}" stroke="{I}" stroke-width="4"/>
<g id="h{k}"><ellipse cx="{cx}" cy="262" rx="46" ry="54" fill="{skin}" stroke="{I}" stroke-width="4"/>
<path d="{hair}" fill="{I}"/>
<ellipse id="eL{k}" cx="{cx - 16}" cy="262" rx="5" ry="6" fill="{I}"/><ellipse id="eR{k}" cx="{cx + 16}" cy="262" rx="5" ry="6" fill="{I}"/>
<line id="bL{k}" x1="{cx - 26}" y1="246" x2="{cx - 8}" y2="246" stroke="{I}" stroke-width="4" stroke-linecap="round"/>
<line id="bR{k}" x1="{cx + 8}" y1="246" x2="{cx + 26}" y2="246" stroke="{I}" stroke-width="4" stroke-linecap="round"/>
<path id="m{k}" d="M{cx - 10},296 Q{cx},300 {cx + 10},296" fill="none" stroke="{I}" stroke-width="4" stroke-linecap="round"/></g>
<line id="arm{k}O" x1="{cx + 70}" y1="420" x2="{cx + 60}" y2="800" stroke="{I}" stroke-width="52" stroke-linecap="round"/>
<line id="arm{k}" x1="{cx + 70}" y1="420" x2="{cx + 60}" y2="800" stroke="{coat}" stroke-width="44" stroke-linecap="round"/>
<g id="hd{k}"><circle r="26" fill="{skin}" stroke="{I}" stroke-width="4"/></g>
</g>"""
keys = "".join(f'<rect x="{cx - 80}" y="846" width="120" height="18" fill="{I}"/>'
               f'<g id="key{k}"><rect x="{cx + 44}" y="838" width="76" height="28" rx="5" fill="{A}" stroke="{I}" stroke-width="3"/>'
               f'<text x="{cx + 82}" y="860" font-size="20" text-anchor="middle" fill="{P}">SELL</text></g>'
               for k, (cx, _, _, _) in enumerate(looks))
svg4 = f"""
<defs><clipPath id="tick"><rect x="122" y="932" width="836" height="166"/></clipPath></defs>
<rect x="-400" y="-200" width="1900" height="1700" fill="{G}"/>
<g id="cam">
{traders}
<rect x="-400" y="866" width="1900" height="40" fill="{B}" stroke="{I}" stroke-width="4"/>
{keys}
<rect x="-400" y="906" width="1900" height="600" fill="{I}"/>
<rect x="110" y="920" width="860" height="190" fill="#2B2932" stroke="{B}" stroke-width="6"/>
<g clip-path="url(#tick)">
{''.join(f'<line x1="122" y1="{y}" x2="958" y2="{y}" stroke="{P}" stroke-width="2" opacity="0.15"/>' for y in (970, 1015, 1060))}
<polyline id="series" fill="none" stroke="{P}" stroke-width="7" stroke-linejoin="round" points=""/>
<polyline id="drop" fill="none" stroke="{A}" stroke-width="10" stroke-linejoin="round" stroke-linecap="round" points=""/>
<g id="pin" opacity="0"><line x1="0" y1="-70" x2="0" y2="0" stroke="{P}" stroke-width="5"/><circle cy="-76" r="14" fill="{A}" stroke="{P}" stroke-width="4"/></g>
</g>
</g>
{strip_label("lab", "8.1% DROP, DECEMBER 4", "ASSOCIATED PRESS")}
"""
js4 = consts(**t4) + r"""
const SHOTS = [{t:-1, k:1, cx:540, cy:600, X:540, Y:600},
               {t:CUT, k:1.55, cx:560, cy:1010, X:540, Y:800}];
const CX = [250, 540, 830];
const SPEED = 60, HEADX = 760, DROPPX = 62;
const F = t => SPEED*t;
const UD = HEADX + F(FELL) - 24;              // the drop reaches the line's head on 'fell'
const Yat = (x, t) => { const u = x + F(t); return 958 + 0.07*(x - 122) + 8*Math.sin(u/43) + DROPPX*eo(cl((u - UD)/24)); };
function draw(t){
  camera(t, SHOTS);
  // the ticker: a line already sliding, scrolling left; it steps down on 'fell' and the step scrolls away
  const pts = [], red = [];
  for (let x = 122; x <= HEADX; x += 6) {
    const y = Yat(x, t); pts.push(`${x},${y.toFixed(1)}`);
    const u = x + F(t); if (u >= UD - 8 && u <= UD + 30) red.push(`${x},${y.toFixed(1)}`);
  }
  at('series', {points: pts.join(' ')});
  at('drop', {points: red.join(' ')});
  // each trader slams a red SELL key on 'sold', a beat apart; the keys sink
  for (let k = 0; k < 3; k++) {
    const h = SOLD + (k - 1)*0.06;
    let hy = 800 + 6*Math.sin(t*5 + k);
    if (t > h - 0.3 && t <= h - 0.1) hy = lerp(800, 770, eo(seg(t, h - 0.3, h - 0.1)));
    else if (t > h - 0.1 && t <= h) hy = lerp(770, 836, ei(seg(t, h - 0.1, h)));
    else if (t > h) hy = lerp(836, 812, eo(seg(t, h + 0.2, h + 0.8)));
    const hx = CX[k] + 82;
    tf('hd'+k, `translate(${hx},${hy})`);
    at('arm'+k, {x2: hx, y2: hy}); at('arm'+k+'O', {x2: hx, y2: hy});
    tf('key'+k, `translate(0,${t > h && t < h + 0.35 ? 6 : 0})`);
    // on 'fell' every face swaps to alarm (brows up, mouth open, head back) and holds it
    const a = eo(seg(t, FELL - 0.08, FELL + 0.05));
    const bl = blink(t, 3.6 + 0.4*k, 2.4 + 0.7*k);
    at('eL'+k, {ry: (6 + 2*a)*bl}); at('eR'+k, {ry: (6 + 2*a)*bl});
    at('bL'+k, {y1: 246 - 9*a, y2: 246 - 5*a}); at('bR'+k, {y1: 246 - 5*a, y2: 246 - 9*a});
    const c = CX[k];
    at('m'+k, {d: a > 0.5 ? `M${c - 9},294 Q${c},312 ${c + 9},294 Q${c},286 ${c - 9},294` : `M${c - 10},296 Q${c},300 ${c + 10},296`});
    tf('h'+k, `translate(0,${-7*a}) rotate(${(k - 1)*3*a} ${c} 316)`);
    tf('tr'+k, `translate(${CX[k]},880) scale(1,${breath(t + k, 2.8)}) translate(${-CX[k]},-880)`);
  }
  // shot b: the date pin drops onto the step on 'December'
  const xd = UD - F(t);
  const pu = seg(t, DEC - 0.25, DEC);
  tf('pin', `translate(${xd + 12},${Yat(xd + 12, t) - 90*(1 - ei(pu))})`);
  op('pin', t > DEC - 0.25 ? 1 : 0);
  op('lab', t > CUT + 0.12 ? 1 : 0);
}
"""
scenes[4] = page(4, svg4, js4, bg=G, kc=I, hc=I, fc=A)

# =========================================================== 5. the dial: a coin falls to $47,804, half
t5 = dict(LAND=T.at(4, "forty-seven"), CUT=T.slide_times(4)["head_end"] + 0.3, HALF=T.at(4, "half"))
CX5, CY5 = 540, 860
ticks = ""
for k in range(0, 11):
    a = math.radians(-210 + 24 * k)
    r1, r2 = (212, 252) if k % 5 == 0 else (228, 252)
    ticks += (f'<line x1="{CX5 + r1 * math.cos(a):.1f}" y1="{CY5 + r1 * math.sin(a):.1f}" x2="{CX5 + r2 * math.cos(a):.1f}" '
              f'y2="{CY5 + r2 * math.sin(a):.1f}" stroke="{I}" stroke-width="{6 if k % 5 == 0 else 4}"/>')
for k, lab in ((0, "0"), (5, "50K"), (10, "100K")):
    a = math.radians(-210 + 24 * k)
    ticks += (f'<text x="{CX5 + 186 * math.cos(a):.1f}" y="{CY5 + 186 * math.sin(a) + 11:.1f}" font-size="32" '
              f'text-anchor="middle" fill="{I}">{lab}</text>')
a91 = math.radians(-210 + 240 * 91336 / 100000)
svg5 = f"""
<rect x="-400" y="-200" width="1900" height="1700" fill="{L}"/>
<g id="cam">
{''.join(f'<rect x="{x}" y="560" width="18" height="800" fill="{LD}"/>' for x in (80, 982))}
<rect x="-400" y="1140" width="1900" height="400" fill="{S}"/><rect x="-400" y="1136" width="1900" height="8" fill="{I}"/>
<circle cx="{CX5}" cy="{CY5}" r="292" fill="{B}" stroke="{I}" stroke-width="6"/>
<circle cx="{CX5}" cy="{CY5}" r="262" fill="{P}" stroke="{I}" stroke-width="5"/>
<path id="lost" d="" fill="none" stroke="{A}" stroke-width="18"/>
{ticks}
<g id="mark"><line x1="{CX5 + 214 * math.cos(a91):.1f}" y1="{CY5 + 214 * math.sin(a91):.1f}" x2="{CX5 + 262 * math.cos(a91):.1f}" y2="{CY5 + 262 * math.sin(a91):.1f}" stroke="{I}" stroke-width="9"/>
<g id="markt" opacity="0"><text x="{CX5 + 205 * math.cos(a91):.1f}" y="{CY5 + 205 * math.sin(a91) - 14:.1f}" font-size="30" text-anchor="end" fill="{I}">FIRST BUY</text></g></g>
<rect x="410" y="908" width="260" height="66" fill="{I}"/>
<text id="readout" x="540" y="958" font-size="54" text-anchor="middle" fill="{P}">$--,---</text>
<g id="bars" opacity="0"><rect x="380" y="992" width="320" height="26" fill="{B}" stroke="{I}" stroke-width="3"/>
<rect x="380" y="1030" width="320" height="26" fill="none" stroke="{I}" stroke-width="3"/>
<rect id="barNow" x="380" y="1030" width="0" height="26" fill="{A}"/></g>
<g id="needle"><polygon points="-10,0 10,0 2,-236 -2,-236" fill="{A}" stroke="{I}" stroke-width="3"/></g>
{coin("hub", CX5, CY5, 40)}
</g>
{strip_label("lab", "52% OF THE FIRST PRICE", "TEXAS TRIBUNE")}
"""
js5 = consts(**t5) + f"\nconst CX = {CX5}, CY = {CY5};\n" + r"""
const SHOTS = [{t:-1, k:1, cx:540, cy:860, X:540, Y:860},
               {t:CUT, k:1.7, cx:540, cy:1000, X:540, Y:800}];
const ang = v => (-210 + 240*v/100000)*Math.PI/180;
function arc(v0, v1){
  const a0 = ang(v0), a1 = ang(v1), r = 272;
  return `M${CX + r*Math.cos(a0)},${CY + r*Math.sin(a0)} A${r},${r} 0 ${Math.abs(a1 - a0) > Math.PI ? 1 : 0} 1 ${CX + r*Math.cos(a1)},${CY + r*Math.sin(a1)}`;
}
function draw(t){
  camera(t, SHOTS);
  // the needle sweeps down from the first buy and lands on $47,804 on 'forty-seven', with a small overshoot
  const f = back(seg(t, 0.25, LAND));
  const v = lerp(91336, 47804, f);
  const settle = t > LAND ? 900*Math.exp(-(t - LAND)*3.5)*Math.sin((t - LAND)*16) : 0;
  tf('needle', `translate(${CX},${CY}) rotate(${(-210 + 240*(v + settle)/100000) + 90})`);
  at('lost', {d: arc(Math.min(v, 91336), 91336)});
  // the readout shows nothing until the needle lands, then only the sourced figure
  tx('readout', t >= LAND ? '$47,804' : '$--,---');
  const pop = t >= LAND && t < LAND + 0.3 ? Math.sin(Math.PI*(t - LAND)/0.3) : 0;
  tf('readout', `translate(540,940) scale(${1 + 0.1*pop}) translate(-540,-940)`);
  // the coin at the hub turns a little as it loses value
  tf('hub', `translate(${CX},${CY}) rotate(${-40*eo(seg(t, 0.25, LAND))})`);
  // shot b: the first price as a full bar, the coin now as a red bar that fills to 52% on 'half'
  op('bars', t >= CUT ? 1 : 0);
  op('markt', t >= CUT ? 1 : 0);
  at('barNow', {width: 320*0.523*eo(seg(t, HALF - 0.3, HALF))});
  const lu = seg(t, HALF + 0.22, HALF + 0.5);
  op('lab', lu > 0 ? 1 : 0);
  tf('lab', `translate(150,261) scale(${lerp(1.12, 1, eo(lu))}) translate(-150,-261)`);
}
"""
scenes[5] = page(5, svg5, js5, bg=L, kc=B, hc=P, fc=B)

# =========================================================== 6. your city: the Texan lifts the stack, looks at you
st6 = T.slide_times(5)
t6 = dict(BILL=T.at(5, "bill"), CITY=T.at(5, "city"), CUT=st6["head_end"] + 0.3, YOU=T.at(5, "you"), LOOP=st6["end"] + 0.15)
svg6 = f"""
<rect x="-400" y="-200" width="1900" height="1700" fill="{S}"/>
<g id="cam">
<g id="kitchen">
<g id="texan">
<path d="M330,1060 C326,860 400,790 540,784 C680,790 754,860 750,1060 Z" fill="{S}" stroke="{I}" stroke-width="5"/>
<path d="M330,1060 C326,860 400,790 540,784 C680,790 754,860 750,1060 Z" fill="{I}" opacity="0.18"/>
<rect x="510" y="730" width="60" height="64" fill="{K1}" stroke="{I}" stroke-width="4"/>
<g id="head"><ellipse cx="540" cy="655" rx="78" ry="90" fill="{K1}" stroke="{I}" stroke-width="5"/>
<path d="M462,640 C456,578 500,560 540,562 C584,560 626,578 618,642 C608,606 580,594 540,594 C500,594 474,606 462,640 Z" fill="{I}"/>
<ellipse cx="462" cy="664" rx="11" ry="18" fill="{K1}" stroke="{I}" stroke-width="4"/><ellipse cx="618" cy="664" rx="11" ry="18" fill="{K1}" stroke="{I}" stroke-width="4"/>
<ellipse cx="512" cy="656" rx="13" ry="10" fill="{P}" stroke="{I}" stroke-width="3"/><ellipse cx="568" cy="656" rx="13" ry="10" fill="{P}" stroke="{I}" stroke-width="3"/>
<circle id="pL" cx="512" cy="656" r="7" fill="{I}"/><circle id="pR" cx="568" cy="656" r="7" fill="{I}"/>
<rect id="lidL" x="497" y="644" width="30" height="0" fill="{K1}"/><rect id="lidR" x="553" y="644" width="30" height="0" fill="{K1}"/>
<line id="browL" x1="496" y1="632" x2="526" y2="630" stroke="{I}" stroke-width="6" stroke-linecap="round"/>
<line id="browR" x1="554" y1="630" x2="584" y2="632" stroke="{I}" stroke-width="6" stroke-linecap="round"/>
<path d="M540,664 L532,690 L546,690" fill="none" stroke="{I}" stroke-width="4" stroke-linejoin="round"/>
<path id="mouth" d="M522,710 Q540,716 558,710" fill="none" stroke="{I}" stroke-width="5" stroke-linecap="round"/></g>
</g>
<rect x="-400" y="1040" width="1900" height="500" fill="{BD}"/><rect x="-400" y="1036" width="1900" height="10" fill="{I}"/>
<g id="page"><rect x="560" y="1062" width="330" height="128" fill="{P}" stroke="{I}" stroke-width="4" transform="rotate(-4 725 1126)"/>
<g transform="rotate(-4 725 1126)"><text x="584" y="1122" font-size="54" fill="{I}">HB 815</text>
<text x="584" y="1168" font-size="28" fill="{A}">UP TO $10M EACH</text></g></g>
<g id="armR"><line id="uRO" x1="680" y1="830" stroke="{I}" stroke-width="66" stroke-linecap="round"/><line id="fRO" stroke="{I}" stroke-width="58" stroke-linecap="round"/><line id="uR" x1="680" y1="830" stroke="{S}" stroke-width="58" stroke-linecap="round"/><line id="fR" stroke="{S}" stroke-width="50" stroke-linecap="round"/>
<g id="handR"><circle r="30" fill="{K1}" stroke="{I}" stroke-width="4"/></g></g>
<g id="armL"><line id="uLO" x1="400" y1="830" stroke="{I}" stroke-width="66" stroke-linecap="round"/><line id="fLO" stroke="{I}" stroke-width="58" stroke-linecap="round"/><line id="uL" x1="400" y1="830" stroke="{S}" stroke-width="58" stroke-linecap="round"/><line id="fL" stroke="{S}" stroke-width="50" stroke-linecap="round"/>
<g id="cityStack"><rect x="-130" y="-118" width="260" height="104" fill="url(#cedges)" stroke="{I}" stroke-width="4"/>
<polygon points="-130,-118 130,-118 150,-140 -110,-140" fill="{LT}" stroke="{I}" stroke-width="4"/>
<polygon points="130,-118 150,-140 150,-36 130,-14" fill="{LD}" stroke="{I}" stroke-width="4"/>
<rect x="-130" y="-86" width="260" height="44" fill="{P}" stroke="{I}" stroke-width="3"/>
<text x="0" y="-52" font-size="36" text-anchor="middle" fill="{I}">YOUR CITY</text></g>
<g id="handL"><circle r="30" fill="{K1}" stroke="{I}" stroke-width="4"/></g></g>
</g>
<g id="loopShot" opacity="0">
<rect x="-400" y="-200" width="1900" height="1700" fill="{P}"/>
<rect x="-400" y="900" width="1900" height="600" fill="{L}"/><rect x="-400" y="896" width="1900" height="10" fill="{I}"/>
<ellipse cx="560" cy="1008" rx="300" ry="22" fill="{I}" opacity="0.3"/>
{money_stack("c", "YOUR CITY")}
{ghost("cghost")}
{holding_hands("c")}
{tag("ctag", "$10 MILLION")}
</g>
</g>
<defs><pattern id="cedges" width="12" height="13" patternUnits="userSpaceOnUse"><rect width="12" height="13" fill="{L}"/><rect y="10" width="12" height="3" fill="{P}" opacity="0.55"/></pattern></defs>
"""
js6 = consts(**t6) + r"""
const SHOTS = [{t:-1, k:1, cx:540, cy:900, X:540, Y:900},
               {t:CUT, k:1.45, cx:540, cy:680, X:540, Y:780},
               {t:LOOP, k:1, cx:540, cy:800, X:540, Y:800}];
function draw(t){
  const shot = camera(t, SHOTS);
  op('kitchen', shot < 2 ? 1 : 0);
  op('loopShot', shot === 2 ? 1 : 0);
  // the right hand slides the HB 815 page across the table, arriving on 'bill' (already moving at frame 0)
  const pg = eo(seg(t, -0.4, BILL));
  tf('page', `translate(${lerp(160, 0, pg)},${lerp(30, 0, pg)}) rotate(${lerp(6, 0, pg)} 725 1126)`);
  const hR = [850 + lerp(160, 0, pg), 1104 + lerp(30, 0, pg)];
  const eR = elbow(680, 830, hR[0], hR[1], 190, 190, -1);
  for (const o of ['', 'O']) { at('uR'+o, {x2: eR[0], y2: eR[1]}); at('fR'+o, {x1: eR[0], y1: eR[1], x2: hR[0], y2: hR[1]}); }
  tf('handR', `translate(${hR[0]},${hR[1]})`);
  // the left hand lifts the YOUR CITY stack up into view, dipping first, peaking on 'city'
  let ly;
  if (t < CITY - 0.7) ly = 640 + 6*Math.sin(t*2.4);
  else if (t < CITY - 0.45) ly = lerp(640, 668, eo(seg(t, CITY - 0.7, CITY - 0.45)));
  else ly = lerp(668, 330, eo(seg(t, CITY - 0.45, CITY)));
  if (t > CITY) ly = 330 + 4*Math.sin((t - CITY)*2.2);
  const hL = [292, ly];
  const eL = elbow(400, 830, hL[0], hL[1] + 20, 260, 260, -1);
  for (const o of ['', 'O']) { at('uL'+o, {x2: eL[0], y2: eL[1]}); at('fL'+o, {x1: eL[0], y1: eL[1], x2: hL[0], y2: hL[1] + 20}); }
  tf('handL', `translate(${hL[0]},${hL[1] + 20})`);
  tf('cityStack', `translate(${hL[0]},${hL[1] + 6}) rotate(${-3*eo(seg(t, CITY - 0.45, CITY))})`);
  // eyes: on the page, then up to the stack it lifts, then straight at you on 'you', held
  let px = 6, py = 6, head = 3;
  if (t > CITY - 0.5) { px = -8; py = -7; head = -4; }
  if (t >= YOU - 0.07) { px = 0; py = 0; head = 0; }
  const swing = eo(seg(t, YOU - 0.07, YOU));
  at('pL', {cx: 512 + px, cy: 656 + py}); at('pR', {cx: 568 + px, cy: 656 + py});
  const bl = 1 - blink(t, 3.5, 1.3);
  at('lidL', {height: 22*bl}); at('lidR', {height: 22*bl});
  const up = t >= YOU ? 7*swing : 0;
  at('browL', {y1: 632 - up, y2: 630 - up}); at('browR', {y1: 630 - up, y2: 632 - up});
  at('mouth', {d: t >= YOU ? 'M524,712 Q540,708 556,712' : 'M522,710 Q540,716 558,710'});
  tf('head', `rotate(${head} 540 745)`);
  tf('texan', `translate(540,1060) scale(1,${breath(t, 3.2)}) translate(-540,-1060)`);
  // the last shot rhymes with the film's first frame: the stack in two hands, now YOUR CITY
  tf('ctag', `rotate(${2.5*Math.sin(2*Math.PI*t/2.6)} 540 206)`);
  const g = 1.2*Math.sin(t*3.0);
  tf('carmL', `translate(${g},0)`); tf('carmR', `translate(${-g},0)`);
}
"""
scenes[6] = page(6, svg6, js6, bg=S, kc=B, hc=P, fc=B)

if __name__ == "__main__":
    for n, html in scenes.items():
        (OUT / f"scene-{n:02d}.html").write_text(html)
        print("wrote", f"scene-{n:02d}.html", len(html))
