#!/usr/bin/env python3
"""Builds scene-01.html ... scene-08.html and hero.html for velocity-2026-12-10-2.

Every scene is SVG drawn as code, rigged with window.txMotion, deterministic (no random, no clock),
assets only through @@ASSETS@@. Words sit in .kick and .hook so the plate render hides them.
Run: python3 _build/build_scenes.py  (writes into the post folder, one level up)
"""
from pathlib import Path
import json

OUT = Path(__file__).resolve().parents[1]

P, G, L, I, B, S, A = "#EFE6D2", "#C2826F", "#2E5B48", "#1F1D24", "#B98A3C", "#3D4F66", "#D63A25"
# Tints mixed from the seven (people's skin and shade only)
K1, K2 = "#D2A592", "#895F55"          # granite into paper, granite into ink
LT, LD = "#5E7E6B", "#29483D"          # ledger lit, ledger shade
BD = "#8E6A2E"                         # brass shade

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
const money=n=>'$'+Math.round(n).toLocaleString('en-US');
// a blink: eyelids close for 0.14 s every `every` seconds, first at `first`
const blink=(t,every,first)=>{const p=((t-first)%every+every)%every;return p<0.14?Math.abs(Math.cos(Math.PI*p/0.14)):1;};
// pulsed advance: `n` eased steps per `per` seconds, each moving `step`
const pulses=(t,per,step,dur)=>{const k=Math.floor(t/per);return step*(k+eio(cl((t-k*per)/dur)));};
const breath=(t,period)=>1+0.012*Math.sin(2*Math.PI*t/period);
"""

HEAD = """<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8">
<title>{title}</title>
<link rel="stylesheet" href="@@ASSETS@@/fonts/fonts.css">
<style>
html,body{{margin:0;padding:0;width:1080px;height:1350px;overflow:hidden;background:{bg}}}
#art{{position:absolute;left:0;top:0;display:block}}
.kick{{position:absolute;left:84px;top:74px;font-family:'JetBrains Mono';font-weight:700;font-size:30px;letter-spacing:4px;text-transform:uppercase;color:{kc}}}
.hook{{position:absolute;left:84px;top:122px;width:900px;font-family:'Fraunces';font-weight:800;font-size:74px;line-height:1.02;letter-spacing:-1px;color:{hc}}}
.hook b{{font-family:'JetBrains Mono';font-weight:700;font-size:66px;letter-spacing:-2px;color:{fc}}}
svg text{{font-family:'JetBrains Mono';font-weight:700}}
</style></head><body>
"""

TAIL = """<div class="kick">{kicker}</div>
<div class="hook">{headline}</div>
<script>
{common}
{script}
window.txMotion = {{seconds: {seconds}, frame: async (t, opts) => {{ draw(t); }}}};
window.renderReady = document.fonts.ready.then(() => {{ draw(0); }});
</script>
</body></html>
"""


def label(x, y, claim, source, w=None, dark=True):
    """The sourced label, CLAIM · PER SOURCE, set by the computer on a printed plate (claim large, source under it)."""
    w = w or int(max(len(claim) * 26.6, (len(source) + 2) * 20.6) + 48)
    return (f'<g id="claimlabel"><rect x="{x}" y="{y}" width="{w}" height="104" fill="{I}" stroke="{I}" stroke-width="3"/>'
            f'<text x="{x + 24}" y="{y + 50}" font-size="44" fill="{A}">{claim}</text>'
            f'<text x="{x + 24}" y="{y + 88}" font-size="34" fill="{P}">· {source}</text></g>')


def hand(id_, x, y, skin, rot=0, flip=False):
    """A gripping hand: palm, four fingers in a row, a thumb. Drawn plainly so it reads at phone size."""
    sx = -1 if flip else 1
    return (f'<g id="{id_}" transform="translate({x},{y}) rotate({rot}) scale({sx},1)">'
            f'<ellipse cx="0" cy="0" rx="36" ry="50" fill="{skin}" stroke="{I}" stroke-width="4"/>'
            + "".join(f'<rect x="10" y="{-40 + k * 21}" width="46" height="19" rx="9.5" fill="{skin}" stroke="{I}" stroke-width="3.5"/>'
                      for k in range(4))
            + f'<ellipse cx="-6" cy="-50" rx="13" ry="22" transform="rotate(-35 -6 -50)" fill="{skin}" stroke="{I}" stroke-width="3.5"/>'
            '</g>')


def coin(id_, cx, cy, r, crack=False, crack_id=None):
    """The one real object: a brass coin struck with a padlock, the math that locks it."""
    s = r / 100
    out = (f'<g id="{id_}" transform="translate({cx},{cy})">'
           f'<circle r="{r}" fill="{B}" stroke="{I}" stroke-width="{max(3, 5 * s):.1f}"/>'
           f'<circle r="{r * 0.82:.1f}" fill="none" stroke="{BD}" stroke-width="{max(2, 4 * s):.1f}"/>'
           f'<path d="M{-26 * s:.1f},{-6 * s:.1f} v{-20 * s:.1f} a{26 * s:.1f},{26 * s:.1f} 0 0 1 {52 * s:.1f},0 v{20 * s:.1f}" fill="none" stroke="{I}" stroke-width="{max(3, 9 * s):.1f}"/>'
           f'<rect x="{-38 * s:.1f}" y="{-8 * s:.1f}" width="{76 * s:.1f}" height="{58 * s:.1f}" rx="{8 * s:.1f}" fill="{I}"/>'
           f'<circle cy="{14 * s:.1f}" r="{8 * s:.1f}" fill="{B}"/><rect x="{-3.5 * s:.1f}" y="{16 * s:.1f}" width="{7 * s:.1f}" height="{20 * s:.1f}" fill="{B}"/>')
    if crack:
        out += (f'<polyline id="{crack_id}" points="{8 * s:.1f},{-44 * s:.1f} {-4 * s:.1f},{-22 * s:.1f} {10 * s:.1f},{-2 * s:.1f} {-6 * s:.1f},{20 * s:.1f} {6 * s:.1f},{48 * s:.1f}" '
                f'fill="none" stroke="{A}" stroke-width="{max(3, 7 * s):.1f}" stroke-linejoin="round" pathLength="1" stroke-dasharray="1" stroke-dashoffset="1"/>')
    return out + '</g>'


def page(n, kicker, headline, svg, script, bg=P, kc=A, hc=I, fc=A, seconds=10, title=None):
    html = HEAD.format(title=title or f"Scene {n:02d}", bg=bg, kc=kc, hc=hc, fc=fc)
    html += f'<svg id="art" width="1080" height="1350" viewBox="0 0 1080 1350">{svg}</svg>\n'
    html += TAIL.format(kicker=kicker, headline=headline, common=COMMON_JS, script=script, seconds=seconds)
    return html


scenes = {}

# ------------------------------------------------------------------ 1. the stack loses half
bills = "".join(
    f'<g id="bill{k}"><rect x="-75" y="-34" width="150" height="68" rx="4" fill="{L}" stroke="{I}" stroke-width="3"/>'
    f'<rect x="-62" y="-23" width="124" height="46" fill="none" stroke="{P}" stroke-width="2.5"/>'
    f'<ellipse cx="0" cy="0" rx="17" ry="20" fill="{LT}" stroke="{P}" stroke-width="2"/></g>' for k in range(14))
svg1 = f"""
<defs><pattern id="edges" width="12" height="13" patternUnits="userSpaceOnUse"><rect width="12" height="13" fill="{L}"/><rect y="10" width="12" height="3" fill="{P}" opacity="0.55"/></pattern></defs>
<rect width="1080" height="1350" fill="{P}"/>
<rect y="520" width="1080" height="300" fill="{G}"/>
{''.join(f'<line x1="{x}" y1="520" x2="{x}" y2="820" stroke="{I}" stroke-width="3" opacity="0.35"/>' for x in (90, 300, 510, 720, 930))}
<line x1="0" y1="670" x2="1080" y2="670" stroke="{I}" stroke-width="3" opacity="0.35"/>
<rect y="820" width="1080" height="530" fill="{BD}"/>
<rect y="812" width="1080" height="14" fill="{I}"/>
<g transform="translate(540,1000) scale(1.3) translate(-540,-1000)">
<ellipse cx="560" cy="1012" rx="300" ry="20" fill="{I}" opacity="0.28"/>
<g id="ghost"><rect x="330" y="620" width="420" height="380" fill="none" stroke="{A}" stroke-width="5" stroke-dasharray="18 12"/>
<polygon points="330,620 750,620 780,586 360,586" fill="none" stroke="{A}" stroke-width="5" stroke-dasharray="18 12"/></g>
<g id="tag"><line x1="372" y1="598" x2="372" y2="560" stroke="{I}" stroke-width="3"/>
<rect x="250" y="500" width="250" height="62" fill="{P}" stroke="{I}" stroke-width="4"/>
<text x="375" y="543" font-size="34" text-anchor="middle" fill="{I}">$10 MILLION</text></g>
<g id="stack"><rect id="sfront" x="330" y="620" width="420" height="380" fill="url(#edges)" stroke="{I}" stroke-width="4"/>
<polygon id="sside" points="750,620 780,586 780,966 750,1000" fill="{LD}" stroke="{I}" stroke-width="4"/>
<g id="stop"><polygon points="330,620 750,620 780,586 360,586" fill="{LT}" stroke="{I}" stroke-width="4"/></g>
<rect id="band" x="330" y="900" width="420" height="44" fill="{P}" stroke="{I}" stroke-width="3"/>
<text id="bandtxt" x="540" y="931" font-size="24" text-anchor="middle" fill="{I}">STATE OF TEXAS RESERVE</text></g>
{bills}
<g id="armL"><polygon points="70,1350 290,1350 372,1000 300,960" fill="{S}" stroke="{I}" stroke-width="4"/>
<rect x="276" y="960" width="96" height="34" rx="6" fill="{P}" stroke="{I}" stroke-width="4" transform="rotate(14 324 977)"/>
{hand('handL', 318, 925, K1, 0)}</g>
<g id="armR"><polygon points="1010,1350 790,1350 708,1000 780,960" fill="{S}" stroke="{I}" stroke-width="4"/>
<rect x="708" y="960" width="96" height="34" rx="6" fill="{P}" stroke="{I}" stroke-width="4" transform="rotate(-14 756 977)"/>
{hand('handR', 762, 925, K1, 0, flip=True)}</g>
</g>
"""
js1 = """
const PEAK = 1.2;   // 'half': the stack has dropped to half by here (refill from words.json)
function draw(t){
  // the stack sinks from full to about half, fastest on the word
  const u = eo(seg(t, 0, PEAK + 0.9));
  const h = lerp(330, 198, u);
  const top = 1000 - h;
  at('sfront', {y: top, height: h});
  at('sside', {points: `750,${top} 780,${top-34} 780,966 750,1000`});
  tf('stop', `translate(0,${top-620})`);
  op('ghost', 0.35 + 0.65*eo(seg(t, 0.2, PEAK)));
  // bills peel off the top and fly out of the frame, one after another
  for (let k = 0; k < 14; k++) {
    const s0 = -1.3 + k*0.62;
    const p = cl((t - s0)/2.1);
    const e = eio(p);
    const x0 = 470 + (k%3)*70, y0 = top - 20;
    const cx = 760 + (k%2)*60, cy = 390 + (k%3)*30;
    const x1 = 1230, y1 = 420 + (k%4)*55;
    const x = (1-e)*(1-e)*x0 + 2*(1-e)*e*cx + e*e*x1;
    const y = (1-e)*(1-e)*y0 + 2*(1-e)*e*cy + e*e*y1;
    const r = -6 + e*(38 + k*9);
    tf('bill'+k, `translate(${x},${y}) rotate(${r}) scale(${1 - 0.12*e},${0.55 + 0.45*Math.abs(Math.cos(e*Math.PI*1.5))})`);
    op('bill'+k, p > 0 && p < 1 ? 1 : 0);
  }
  // the hands grip harder as it goes, and tremble
  const g = 1.6*Math.sin(2*Math.PI*t/1.7);
  tf('armL', `rotate(${g - 3*u} 180 1350)`);
  tf('armR', `rotate(${-g + 3*u} 900 1350)`);
  tf('tag', `rotate(${4*Math.sin(2*Math.PI*t/2.3)} 372 560)`);
}
"""
scenes[1] = page(1, "Texas Bitcoin reserve", "Where did half of <b>$10 million</b> go?", svg1, js1, bg=P)

# ------------------------------------------------------------------ 2. the clerk stamps two buys
svg2 = f"""
<rect width="1080" height="1350" fill="{P}"/>
<rect y="970" width="1080" height="380" fill="{G}"/>
<g transform="translate(540,970) scale(1.15) translate(-540,-880)">
<rect x="120" y="360" width="470" height="200" fill="{I}"/>
<text x="150" y="410" font-size="28" fill="{B}">PER COIN</text>
<text id="pricelbl" x="420" y="410" font-size="28" fill="{P}">BUY 1</text>
<text id="price" x="150" y="515" font-size="84" fill="{P}">$91,336</text>
<g id="cal" transform="translate(-40,0)"><rect x="860" y="360" width="150" height="170" fill="{P}" stroke="{I}" stroke-width="4"/>
<rect x="860" y="360" width="150" height="40" fill="{A}" stroke="{I}" stroke-width="4"/>
<text id="caltxt" x="935" y="478" font-size="40" text-anchor="middle" fill="{I}">NOV 20</text>
{''.join(f'<g id="calp{k}"><rect x="860" y="400" width="150" height="130" fill="{P}" stroke="{I}" stroke-width="3"/></g>' for k in range(4))}
<rect x="900" y="350" width="12" height="22" fill="{I}"/><rect x="958" y="350" width="12" height="22" fill="{I}"/></g>
<g id="clerk">
<path d="M610,880 C600,720 640,640 760,640 C880,640 920,720 910,880 Z" fill="{S}" stroke="{I}" stroke-width="4"/>
<path d="M728,640 L760,700 L792,640 Z" fill="{P}" stroke="{I}" stroke-width="3"/>
<rect x="740" y="590" width="40" height="56" fill="{K2}" stroke="{I}" stroke-width="4"/>
<g id="head"><ellipse cx="760" cy="530" rx="64" ry="76" fill="{K2}" stroke="{I}" stroke-width="4"/>
<path d="M698,520 C694,452 740,440 760,442 C800,440 828,462 824,522 C812,486 780,478 760,480 C730,480 708,492 698,520 Z" fill="{I}"/>
<path d="M680,490 C720,470 800,470 840,490 L846,504 C800,492 720,492 674,504 Z" fill="{L}" stroke="{I}" stroke-width="3"/>
<ellipse cx="696" cy="540" rx="10" ry="16" fill="{K2}" stroke="{I}" stroke-width="3"/>
<g id="eyes"><ellipse id="eyeL" cx="737" cy="534" rx="6" ry="7" fill="{I}"/><ellipse id="eyeR" cx="783" cy="534" rx="6" ry="7" fill="{I}"/></g>
<line id="browL" x1="724" y1="514" x2="748" y2="512" stroke="{I}" stroke-width="4" stroke-linecap="round"/>
<line id="browR" x1="772" y1="512" x2="796" y2="514" stroke="{I}" stroke-width="4" stroke-linecap="round"/>
<path d="M760,540 L754,566 L764,566" fill="none" stroke="{I}" stroke-width="3" stroke-linejoin="round"/>
<path id="mouth" d="M744,584 Q760,590 776,584" fill="none" stroke="{I}" stroke-width="4" stroke-linecap="round"/></g>
</g>
<polygon points="0,780 1080,780 1080,880 0,880" fill="{BD}" stroke="{I}" stroke-width="4"/>
<rect y="880" width="1080" height="470" fill="{G}"/>
<rect y="876" width="1080" height="10" fill="{I}"/>
{''.join(f'<line x1="{x}" y1="886" x2="{x}" y2="1350" stroke="{I}" stroke-width="3" opacity="0.3"/>' for x in (270, 540, 810))}
<rect x="830" y="790" width="190" height="60" fill="{I}" stroke="{I}" stroke-width="3"/>
<text x="925" y="830" font-size="24" text-anchor="middle" fill="{B}">RESERVE</text>
<g id="tickA"><rect x="380" y="792" width="200" height="72" fill="{P}" stroke="{I}" stroke-width="3"/>
<text x="396" y="822" font-size="24" fill="{I}">BUY 1</text><text x="396" y="850" font-size="24" fill="{I}">$5,000,000</text>
<g id="markA" opacity="0"><rect x="446" y="800" width="72" height="56" fill="none" stroke="{A}" stroke-width="4" transform="rotate(-8 482 828)"/>
<text x="482" y="836" font-size="24" text-anchor="middle" fill="{A}" transform="rotate(-8 482 828)">PAID</text></g></g>
<g id="tickB"><rect x="380" y="792" width="200" height="72" fill="{P}" stroke="{I}" stroke-width="3"/>
<text x="396" y="822" font-size="24" fill="{I}">BUY 2</text><text x="396" y="850" font-size="24" fill="{I}">$5,000,000</text>
<g id="markB" opacity="0"><rect x="446" y="800" width="72" height="56" fill="none" stroke="{A}" stroke-width="4" transform="rotate(-8 482 828)"/>
<text x="482" y="836" font-size="24" text-anchor="middle" fill="{A}" transform="rotate(-8 482 828)">PAID</text></g></g>
<g id="arm"><line id="upper" x1="650" y1="690" x2="600" y2="780" stroke="{S}" stroke-width="54" stroke-linecap="round"/>
<line id="fore" x1="600" y1="780" x2="540" y2="700" stroke="{S}" stroke-width="46" stroke-linecap="round"/>
<g id="stamp"><rect x="-22" y="-80" width="44" height="70" rx="8" fill="{I}"/><circle cy="-96" r="24" fill="{B}" stroke="{I}" stroke-width="4"/>
<rect x="-46" y="-14" width="92" height="22" fill="{I}"/><rect x="-42" y="8" width="84" height="10" fill="{A}"/>
<circle cx="0" cy="-48" r="30" fill="{K2}" stroke="{I}" stroke-width="4"/></g></g>
</g>
{label(130, 990, "FIRST BUY $91,336 A COIN", "COMPTROLLER'S OFFICE")}
"""
js2 = """
const HIT1 = 0.25;  // 'Bought' (refill from words.json)
const HIT2 = 5.6;   // 'later' (refill from words.json)
function stampY(t){
  // the stamp rises after each hit and drops hard into the next
  const up = 640, down = 792;
  let y = up;
  for (const h of [HIT1, HIT2]) {
    if (t >= h - 0.38 && t < h) y = lerp(up, down, ei(seg(t, h - 0.38, h)));
    else if (t >= h && t < h + 0.7) y = lerp(down, up, eo(seg(t, h, h + 0.7)));
  }
  if (t < HIT1) y = lerp(up + 60, down, ei(seg(t, -0.2, HIT1)));
  return y;
}
function draw(t){
  const sy = stampY(t), sx = 480;
  tf('stamp', `translate(${sx},${sy - 18})`);
  const sh = [650, 690], hd = [sx + 6, sy - 66];
  const el = [lerp(sh[0], hd[0], 0.5) + 70, lerp(sh[1], hd[1], 0.5) + 60];
  at('upper', {x1: sh[0], y1: sh[1], x2: el[0], y2: el[1]});
  at('fore', {x1: el[0], y1: el[1], x2: hd[0], y2: hd[1]});
  op('markA', t >= HIT1 ? 1 : 0);
  op('markB', t >= HIT2 ? 1 : 0);
  // ticket A moves to the reserve tray, ticket B comes under the stamp
  const mA = eio(seg(t, 1.4, 2.6));
  tf('tickA', `translate(${lerp(0, 470, mA)},${lerp(0, -6, mA)}) scale(${1 - 0.1*mA})`);
  const mB = eio(seg(t, 2.6, 3.6));
  tf('tickB', `translate(${lerp(-520, 0, mB)},0)`);
  op('tickB', t > 2.55 ? 1 : 0);
  const mB2 = eio(seg(t, HIT2 + 0.9, HIT2 + 2.0));
  if (t > HIT2 + 0.9) tf('tickB', `translate(${lerp(0, 470, mB2)},${lerp(0, -12, mB2)}) scale(${1 - 0.1*mB2})`);
  // the calendar tears through a month between the buys
  for (let k = 0; k < 4; k++) {
    const a = seg(t, 3.0 + k*0.55, 3.0 + k*0.55 + 0.45);
    const e = eio(a);
    op('calp'+k, a > 0 && a < 1 ? 1 : 0);
    tf('calp'+k, `translate(0,${-40*e}) rotate(${-70*e} 860 400) scale(1,${1 - 0.8*e})`);
  }
  tx('caltxt', t < 3.0 ? 'NOV 20' : 'BUY 2');
  // the board: first price, then the second buy's price
  if (t < HIT2) tx('price', '$91,336');
  else tx('price', '$86,937');
  const pop = t >= HIT2 && t < HIT2 + 0.4 ? Math.sin(Math.PI*(t - HIT2)/0.4) : 0;
  at('price', {transform: `translate(150,515) scale(${1 + 0.08*pop}) translate(-150,-515)`});
  tx('pricelbl', t < HIT2 ? 'BUY 1' : 'BUY 2');
  // the clerk breathes, blinks, glances at each ticket and back
  const b = breath(t, 3.2);
  tf('clerk', `translate(760,880) scale(1,${b}) translate(-760,-880)`);
  const look = t < 1.0 || (t > HIT2 - 0.6 && t < HIT2 + 0.8) ? -5 : (t > 7.2 ? 0 : 3*Math.sin(t*1.3));
  const bl = blink(t, 3.4, 2.2);
  at('eyeL', {cx: 737 + look, cy: 534 + (look < 0 ? 4 : 0), ry: 7*bl});
  at('eyeR', {cx: 783 + look, cy: 534 + (look < 0 ? 4 : 0), ry: 7*bl});
  const nod = (t > HIT1 && t < HIT1 + 0.5) || (t > HIT2 && t < HIT2 + 0.5) ? 4*Math.sin(Math.PI*((t > HIT2 ? t - HIT2 : t - HIT1)/0.5)) : 0;
  tf('head', `rotate(${nod + 3*Math.sin(t*1.5)} 760 600)`);
  tf('stamp', `translate(${sx},${sy - 18}) rotate(${t > HIT1 + 0.7 && t < HIT2 - 0.4 ? 3*Math.sin((t - HIT1)*2.2) : 0})`);
}
"""
scenes[2] = page(2, "Two buys", "Bought at <b>$91,336</b> a coin", svg2, js2)

# ------------------------------------------------------------------ 3. the dial falls to $47,804
ticks = ""
import math
for k in range(0, 11):
    a = math.radians(-210 + 24 * k)
    r1, r2 = (205, 245) if k % 5 == 0 else (222, 245)
    ticks += (f'<line x1="{540 + r1 * math.cos(a):.1f}" y1="{600 + r1 * math.sin(a):.1f}" x2="{540 + r2 * math.cos(a):.1f}" '
              f'y2="{600 + r2 * math.sin(a):.1f}" stroke="{I}" stroke-width="{6 if k % 5 == 0 else 4}"/>')
for k, lab in ((0, "0"), (5, "50K"), (10, "100K")):
    a = math.radians(-210 + 24 * k)
    ticks += (f'<text x="{540 + 182 * math.cos(a):.1f}" y="{600 + 182 * math.sin(a) + 10:.1f}" font-size="30" '
              f'text-anchor="middle" fill="{I}">{lab}</text>')
svg3 = f"""
<rect width="1080" height="1350" fill="{L}"/>
{''.join(f'<rect x="{x}" y="330" width="16" height="760" fill="{LD}"/>' for x in (70, 990))}
<rect y="1090" width="1080" height="260" fill="{S}"/><rect y="1086" width="1080" height="10" fill="{I}"/>
<ellipse cx="540" cy="1094" rx="220" ry="14" fill="{I}" opacity="0.35"/>
<rect x="510" y="880" width="60" height="110" fill="{B}" stroke="{I}" stroke-width="4"/>
<g id="pan"><path d="M380,1000 Q540,1070 700,1000 Z" fill="{B}" stroke="{I}" stroke-width="4"/>
<rect x="370" y="992" width="340" height="14" rx="7" fill="{BD}" stroke="{I}" stroke-width="4"/>
{coin('coin3', 540, 950, 46)}</g>
<circle cx="540" cy="600" r="290" fill="{B}" stroke="{I}" stroke-width="6"/>
<circle cx="540" cy="600" r="258" fill="{P}" stroke="{I}" stroke-width="5"/>
<path id="lost" d="" fill="none" stroke="{A}" stroke-width="16"/>
{ticks}
<g id="mark1"><polygon points="0,-262 -14,-292 14,-292" fill="{I}"/></g>
<text id="mark1t" x="0" y="0" font-size="24" fill="{P}">FIRST BUY</text>
<rect x="420" y="712" width="240" height="68" fill="{I}"/>
<text id="readout" x="540" y="762" font-size="46" text-anchor="middle" fill="{P}">$91,336</text>
<g id="needle"><polygon points="-9,0 9,0 2,-232 -2,-232" fill="{A}" stroke="{I}" stroke-width="3"/></g>
<circle cx="540" cy="600" r="24" fill="{B}" stroke="{I}" stroke-width="5"/>
<g id="fingerarm"><line x1="1120" y1="1140" x2="822" y2="874" stroke="{I}" stroke-width="72" stroke-linecap="round"/><line x1="1120" y1="1140" x2="822" y2="874" stroke="{S}" stroke-width="62" stroke-linecap="round"/>
<g transform="translate(800,830) rotate(-35)"><ellipse rx="34" ry="44" fill="{K1}" stroke="{I}" stroke-width="4"/>
<rect x="-12" y="-96" width="22" height="62" rx="11" fill="{K1}" stroke="{I}" stroke-width="3.5"/>
<rect x="-30" y="-44" width="18" height="34" rx="9" fill="{K1}" stroke="{I}" stroke-width="3"/></g></g>
{label(110, 990, "52% OF THE FIRST PRICE", "TEXAS TRIBUNE")}
"""
js3 = """
const LAND = 1.1;   // needle lands on 47,804 by 'coin' (refill from words.json)
const ang = v => (-210 + 240*v/100000) * Math.PI/180;
function arc(v0, v1){
  const a0 = ang(v0), a1 = ang(v1), r = 270;
  const p0 = [540 + r*Math.cos(a0), 600 + r*Math.sin(a0)], p1 = [540 + r*Math.cos(a1), 600 + r*Math.sin(a1)];
  return `M${p0[0]},${p0[1]} A${r},${r} 0 ${Math.abs(a1-a0) > Math.PI ? 1 : 0} 1 ${p1[0]},${p1[1]}`;
}
function draw(t){
  const fall = back(seg(t, 0.15, LAND));
  let v = lerp(91336, 47804, fall);
  // a finger taps the glass, the needle shivers each time
  const taps = [2.2, 3.4, 4.6, 5.8, 7.0, 8.2];
  let sh = 0, push = 0;
  for (const h of taps) {
    const d = t - h;
    if (d > -0.25 && d < 0) push = eo(seg(t, h - 0.25, h));
    if (d >= 0 && d < 0.3) push = 1 - eo(d/0.3);
    if (d >= 0 && d < 1.2) sh += 1100*Math.exp(-3*d)*Math.sin(d*22);
  }
  sh += t > LAND ? 380*Math.sin(t*9.0) + 220*Math.sin(t*13.7) : 0;
  const shown = Math.max(47804, v);
  tf('needle', `translate(540,600) rotate(${(-210 + 240*(v + sh)/100000) + 90})`);
  at('lost', {d: arc(Math.min(v, 91336), 91336)});
  tx('readout', money(shown));
  const a1 = ang(91336);
  tf('mark1', `translate(540,600) rotate(${(-210 + 240*91336/100000) + 90})`);
  at('mark1t', {x: 540 + 304*Math.cos(a1), y: 600 + 304*Math.sin(a1) + 34});
  // the pan rises as the coin is worth less, and rocks
  const lift = -22*eo(seg(t, 0.15, LAND + 0.4));
  tf('pan', `translate(0,${lift}) rotate(${3.5*Math.sin(2*Math.PI*t/1.6)} 540 1000)`);
  at('lost', {'stroke-width': 16 + 4*Math.sin(t*5)});
  tf('fingerarm', `translate(${-26*push},${-14*push})`);
}
"""
scenes[3] = page(3, "Tuesday morning", "Now one coin is <b>$47,804</b>", svg3, js3, bg=L, kc=B, hc=P, fc=B)

# ------------------------------------------------------------------ 4. the ticker prints the drop
svg4 = f"""
<defs><clipPath id="tapeclip"><rect x="372" y="560" width="640" height="300"/></clipPath></defs>
<rect width="1080" height="1350" fill="{S}"/>
<rect y="1000" width="1080" height="350" fill="{G}"/><rect y="996" width="1080" height="10" fill="{I}"/>
<path id="curl" d="M1010,560 Q1074,570 1066,760 Q1056,960 990,1060 L930,1030 Q990,940 994,780 Q996,640 1010,620 Z" fill="{P}" stroke="{I}" stroke-width="4"/>
<rect x="372" y="560" width="640" height="300" fill="{P}" stroke="{I}" stroke-width="4"/>
<g clip-path="url(#tapeclip)">
{''.join(f'<line x1="372" y1="{y}" x2="1012" y2="{y}" stroke="{S}" stroke-width="2" opacity="0.25"/>' for y in (620, 700, 780))}
<polyline id="series" fill="none" stroke="{I}" stroke-width="8" stroke-linejoin="round" points=""/>
<polyline id="drop" fill="none" stroke="{A}" stroke-width="11" stroke-linejoin="round" stroke-linecap="round" points=""/>
<text id="wed" font-size="30" fill="{I}">WED $59,000+</text>
<text id="fri" font-size="30" text-anchor="end" fill="{A}">FRI $48,260 -8.1%</text>
</g>
<rect x="60" y="880" width="340" height="120" fill="{I}"/>
<path d="M80,880 A160,190 0 0 1 380,880 Z" fill="{B}" stroke="{I}" stroke-width="5"/>
<g id="wheel" transform="translate(230,790)"><circle r="80" fill="{P}" stroke="{I}" stroke-width="5"/>
{''.join(f'<line x1="0" y1="-38" x2="0" y2="-74" stroke="{I}" stroke-width="7" transform="rotate({k * 30})"/>' for k in range(12))}
<circle r="20" fill="{I}"/></g>
<rect x="352" y="640" width="40" height="150" fill="{I}"/>
<g id="sheet" transform="rotate(-5 800 1050)"><rect x="600" y="920" width="400" height="250" fill="{P}" stroke="{I}" stroke-width="4"/>
<text x="628" y="968" font-size="30" fill="{I}">NSA STATEMENT</text>
{''.join(f'<rect x="628" y="{994 + k * 32}" width="{[340, 300, 330, 240][k]}" height="11" fill="{I}" opacity="0.3"/>' for k in range(4))}
<rect id="underline" x="628" y="1074" width="0" height="9" fill="{A}"/>
<text id="note" x="628" y="1150" font-size="26" fill="{A}" opacity="0">WEAK SPOTS FOUND</text></g>
<g id="readerhand">{hand('rh', 0, 0, K2, -20)}</g>
{label(60, 990, "8.1% DROP FRIDAY", "ASSOCIATED PRESS")}
"""
js4 = """
const DROP = 0.6;    // 'fell' (refill from words.json)
const WEAK = 4.6;    // 'weak' (refill from words.json)
// tape content in tape coordinates u (0 is the oldest print); x on screen = 372 + feed - u
const V = u => {
  if (u < 220) return 59400 - 300*Math.sin(u/40);
  if (u < 400) return lerp(59200, 52514, eio((u-220)/180)) + 250*Math.sin(u/23);
  if (u < 446) return lerp(52514, 48260, eio((u-400)/46));
  return 48260 + 200*Math.sin(u/19);
};
const Y = v => 590 + (60000 - v)/(60000 - 47000)*250;
const Pz = t => pulses(t + 6, 0.6, 46, 0.32);
function draw(t){
  // the ticker feeds in pulses; the red drop finishes printing just after the word 'fell'
  const printed = Math.max(0, 450 + Pz(t) - Pz(DROP + 0.3));
  let pts = [], dpts = [];
  for (let u = 0; u <= printed; u += 4) {
    const x = 372 + printed - u;
    if (x < 360 || x > 1020) continue;
    const p = `${x.toFixed(1)},${Y(V(u)).toFixed(1)}`;
    if (u >= 396 && u <= 450) dpts.push(p);
    if (u <= 400 || u >= 446) pts.push(p);
  }
  at('series', {points: pts.join(' ')});
  at('drop', {points: dpts.join(' ')});
  at('wed', {x: 372 + printed - 230, y: 700});
  at('fri', {x: 372 + printed - 462, y: 790});
  op('fri', printed > 450 ? 1 : 0);
  tf('wheel', `translate(230,790) rotate(${printed*0.9})`);
  const fl = 14*Math.sin(t*2.6), fl2 = 10*Math.sin(t*2.6 + 1.1);
  at('curl', {d: `M1010,560 Q${1074 + fl},570 ${1066 + fl},760 Q${1056 + fl2},960 ${990 + fl2},1060 L${930 + fl2},1030 Q${990 + fl2},940 ${994 + fl},780 Q996,640 1010,620 Z`});
  // the reader's hand slides the statement under the light and the line is underlined
  const pull = eio(seg(t, WEAK - 1.2, WEAK - 0.3));
  tf('readerhand', `translate(${lerp(1130, 1000, pull)},${lerp(1260, 1150, pull)})`);
  tf('sheet', `rotate(${-5 + 3*pull} 800 1050) translate(${-20*pull},${-14*pull})`);
  at('underline', {width: 300*eo(seg(t, WEAK, WEAK + 0.5))});
  op('note', eo(seg(t, WEAK + 0.3, WEAK + 0.7)));
}
"""
scenes[4] = page(4, "Friday afternoon", "Bitcoin fell <b>8.1%</b> to <b>$48,260</b>", svg4, js4, bg=S, kc=B, hc=P, fc=B)

# ------------------------------------------------------------------ 5. the mechanism
mathrows = ["7A 3F 91 C0", "E4 0B 6D 2A", "19 FF 58 B3", "C7 22 8E 04"]
cards = "".join(
    f'<g id="card{k}"><rect x="-90" y="-80" width="180" height="160" fill="{P}" stroke="{I}" stroke-width="4"/>'
    + "".join(f'<text x="-72" y="{-44 + j * 36}" font-size="24" fill="{I}">{mathrows[(j + k) % 4]}</text>' for j in range(4))
    + '</g>' for k in range(3))
pins = "".join(f'<rect id="pin{k}" x="{482 + k * 24}" y="740" width="14" height="40" fill="{P}" stroke="{I}" stroke-width="3"/>' for k in range(5))
svg5 = f"""
<defs><clipPath id="inclip"><rect x="0" y="560" width="396" height="400"/></clipPath></defs>
<rect width="1080" height="1350" fill="{P}"/>
<rect y="1000" width="1080" height="350" fill="{G}"/><rect y="996" width="1080" height="10" fill="{I}"/>
<g transform="translate(540,1000) scale(1.12) translate(-540,-1000)">
<rect x="90" y="904" width="920" height="34" rx="17" fill="{I}"/>
{''.join(f'<g id="roll{k}" transform="translate({100 + k * 110},921)"><circle r="13" fill="{S}"/><line x1="-10" y1="0" x2="10" y2="0" stroke="{P}" stroke-width="3"/></g>' for k in range(9))}
<g clip-path="url(#inclip)">{cards}</g>
<rect x="396" y="560" width="300" height="344" fill="{I}" stroke="{I}" stroke-width="4"/>
<rect x="420" y="600" width="252" height="270" fill="{S}" stroke="{P}" stroke-width="3"/>
<text x="546" y="890" font-size="24" text-anchor="middle" fill="{B}">AI MODEL</text>
<rect x="396" y="528" width="300" height="20" fill="{B}" stroke="{I}" stroke-width="4"/>
<g id="lock"><path d="M500,700 v-36 a46,46 0 0 1 92,0 v36" fill="none" stroke="{P}" stroke-width="16"/>
<rect x="468" y="700" width="156" height="128" rx="14" fill="{B}" stroke="{I}" stroke-width="5"/>
{pins}
<polyline id="crack" points="560,646 548,676 566,704 548,736 562,770 550,800 560,828" fill="none" stroke="{A}" stroke-width="8" stroke-linejoin="round" pathLength="1" stroke-dasharray="1" stroke-dashoffset="1"/></g>
<g id="probe"><rect x="-26" y="-26" width="52" height="30" fill="{B}" stroke="{I}" stroke-width="4"/>
<line x1="0" y1="4" x2="0" y2="170" stroke="{P}" stroke-width="6"/><circle id="tip" cx="0" cy="176" r="8" fill="{P}" stroke="{I}" stroke-width="3"/></g>
<rect x="770" y="560" width="54" height="330" fill="{P}" stroke="{I}" stroke-width="4"/>
{''.join(f'<line x1="770" y1="{580 + k * 30}" x2="{796 if k % 2 else 808}" y2="{580 + k * 30}" stroke="{I}" stroke-width="3"/>' for k in range(11))}
<text x="834" y="590" font-size="24" fill="{I}">$91K</text><text x="834" y="866" font-size="24" fill="{A}">$48K</text>
<circle cx="960" cy="536" r="18" fill="{B}" stroke="{I}" stroke-width="4"/>
<line id="chain" x1="960" y1="554" x2="960" y2="580" stroke="{I}" stroke-width="4" stroke-dasharray="8 5"/>
<g id="ptag"><path d="M-46,0 L46,0 L46,60 L0,84 L-46,60 Z" fill="{B}" stroke="{I}" stroke-width="4"/><circle cy="14" r="7" fill="{I}"/>
<text y="50" font-size="24" text-anchor="middle" fill="{I}">PRICE</text></g>
{''.join(f'<polygon id="chev{k}" points="0,-14 16,0 0,14" fill="{B}" stroke="{I}" stroke-width="2"/>' for k in range(2))}
</g>
<text x="200" y="1072" font-size="36" text-anchor="middle" fill="{I}">MATH IN</text>
<text x="546" y="1072" font-size="36" text-anchor="middle" fill="{A}">AI FINDS WEAK SPOT</text>
<text x="900" y="1072" font-size="36" text-anchor="middle" fill="{I}">PRICE OUT</text>
"""
js5 = """
const WEAK = 0.85;   // 'weak' (refill from words.json)
const SOLD = 5.2;    // 'sold' (refill from words.json)
function draw(t){
  // math cards ride the belt into the machine in eased pulses
  for (let k = 0; k < 3; k++) {
    const per = 2.4, s0 = -1.6 + k*1.2;
    const p = (((t - s0) % per) + per) % per / per;
    const x = lerp(190, 480, eio(p));
    op('card'+k, k < 2 ? 1 : 0);
    tf('card'+k, `translate(${x},${820 - 4*Math.sin(p*Math.PI)})`);
  }
  for (let k = 0; k < 9; k++) tf('roll'+k, `translate(${100 + k*110},921) rotate(${pulses(t, 0.8, 90, 0.5)})`);
  // the probe sweeps the lock's pins; it stops on the third and that pin goes red
  const sweep = t < WEAK - 0.5 ? 0.5 + 0.5*Math.sin(t*5) : (t < WEAK ? lerp(0.5 + 0.5*Math.sin((WEAK-0.5)*5), 0.5, eio(seg(t, WEAK-0.5, WEAK))) : 0.5 + 0.08*Math.sin((t-WEAK)*3));
  const px = 489 + 4*24*sweep;
  tf('probe', `translate(${px},560)`);
  for (let k = 0; k < 5; k++) {
    const d = Math.abs(px - (489 + k*24));
    const bob = d < 16 ? 10*(1 - d/16) : 0;
    at('pin'+k, {y: 740 - bob, fill: (k === 2 && t >= WEAK) ? '#D63A25' : '#EFE6D2'});
  }
  at('crack', {'stroke-dashoffset': 1 - eo(seg(t, WEAK, WEAK + 0.7)), opacity: t >= WEAK ? 1 : 0});
  tf('lock', `translate(${t > WEAK && t < WEAK + 0.4 ? 3*Math.sin((t-WEAK)*60) : 0},0)`);
  // the price tag drops down the ruler once the weak spot is found, then swings
  const drop = eio(seg(t, WEAK + 0.5, WEAK + 1.8));
  const ty = lerp(566, 806, drop);
  const sw = t > WEAK + 1.8 ? 9*Math.exp(-(t - WEAK - 1.8)*0.6)*Math.sin((t - WEAK - 1.8)*4.2) : 0;
  tf('ptag', `translate(960,${ty}) rotate(${sw})`);
  at('chain', {y2: ty});
  for (let k = 0; k < 2; k++) {
    const x = [356, 726][k] + 10*Math.sin(t*4 + k);
    tf('chev'+k, `translate(${x},921)`);
  }
}
"""
scenes[5] = page(5, "How AI moved it", "Math in, weak spot out, price down", svg5, js5)

# ------------------------------------------------------------------ 6. every city and county could buy in
coins6 = "".join(coin(f"c6_{k}", 0, 0, 44) for k in range(6))
svg6 = f"""
<defs><clipPath id="sky"><rect x="0" y="0" width="1080" height="1000"/></clipPath></defs>
<rect width="1080" height="1350" fill="{S}"/>
<rect y="1000" width="1080" height="350" fill="{G}"/><rect y="996" width="1080" height="10" fill="{I}"/>
{''.join(f'<line x1="{x}" y1="1006" x2="{x - 120}" y2="1350" stroke="{I}" stroke-width="3" opacity="0.3"/>' for x in (200, 420, 640, 860, 1080))}
<g transform="translate(540,1000) scale(1.2) translate(-540,-1000)">
<g clip-path="url(#sky)">{coins6}</g>
<g id="b1"><rect x="140" y="760" width="240" height="240" fill="{P}" stroke="{I}" stroke-width="4"/>
<polygon points="128,760 392,760 260,700" fill="{P}" stroke="{I}" stroke-width="4"/>
{''.join(f'<rect x="{164 + k * 52}" y="790" width="18" height="190" fill="{G}" stroke="{I}" stroke-width="3"/>' for k in range(5))}
<path d="M200,700 A60,64 0 0 1 320,700 Z" fill="{B}" stroke="{I}" stroke-width="4"/>
<rect x="232" y="628" width="56" height="12" fill="{I}"/>
<line x1="260" y1="636" x2="260" y2="560" stroke="{I}" stroke-width="5"/>
<path id="flag1" d="" fill="{P}" stroke="{I}" stroke-width="3"/></g>
<g id="b2"><rect x="420" y="700" width="240" height="300" fill="{P}" stroke="{I}" stroke-width="4"/>
{''.join(f'<rect x="{444 + (k % 4) * 54}" y="{728 + (k // 4) * 64}" width="32" height="40" fill="{S}" stroke="{I}" stroke-width="3"/>' for k in range(12))}
<rect x="508" y="920" width="64" height="80" fill="{I}"/>
<rect x="510" y="688" width="60" height="12" fill="{I}"/>
<line x1="600" y1="700" x2="600" y2="610" stroke="{I}" stroke-width="5"/>
<path id="flag2" d="" fill="{P}" stroke="{I}" stroke-width="3"/></g>
<g id="b3"><rect x="700" y="780" width="250" height="220" fill="{P}" stroke="{I}" stroke-width="4"/>
<rect x="780" y="580" width="90" height="200" fill="{P}" stroke="{I}" stroke-width="4"/>
<polygon points="770,580 880,580 825,520" fill="{B}" stroke="{I}" stroke-width="4"/>
<circle cx="825" cy="640" r="34" fill="{P}" stroke="{I}" stroke-width="4"/>
<line id="hourhand" x1="825" y1="640" x2="825" y2="620" stroke="{I}" stroke-width="5" stroke-linecap="round"/>
<line id="minhand" x1="825" y1="640" x2="825" y2="612" stroke="{I}" stroke-width="3" stroke-linecap="round"/>
{''.join(f'<rect x="{722 + k * 46}" y="810" width="26" height="150" fill="{G}" stroke="{I}" stroke-width="3"/>' for k in range(5))}
<rect x="796" y="508" width="60" height="12" fill="{I}"/></g>
</g>
{label(110, 1000, "UP TO $10M EACH", "HB 815 BILL TEXT")}
"""
js6 = """
const COUNTY = 1.2;  // 'county' (refill from words.json)
const slots = [[260, 634], [540, 694], [826, 514]];
function flag(t, x, y, ph){
  const w = 70, h = 40, f = 8*Math.sin(t*4 + ph), g = 6*Math.sin(t*4 + ph + 1.4);
  return `M${x},${y} Q${x + w*0.5},${y + f} ${x + w},${y + g} L${x + w},${y + h + g} Q${x + w*0.5},${y + h + f} ${x},${y + h} Z`;
}
function draw(t){
  // coins fall into each roof's slot in turn; the third lands on 'county'
  for (let k = 0; k < 6; k++) {
    const b = k % 3, per = 2.4;
    const s0 = COUNTY - 0.7 - (2 - b)*0.45 + (k >= 3 ? per/2 : 0) - per;
    const p = (((t - s0) % per) + per) % per;
    const fall = ei(cl(p/0.7));
    const [sx, sy] = slots[b];
    const y = lerp(sy - 520, sy, fall);
    const sink = p < 0.7 ? 1 : (p < 0.9 ? 1 - eio((p - 0.7)/0.2) : 0);
    tf('c6_'+k, `translate(${sx},${y + 30*(1 - sink)}) scale(${sink < 1 ? 1 - 0.3*(1 - sink) : 1},${sink}) rotate(${p*40})`);
    op('c6_'+k, sink > 0.02 ? 1 : 0);
  }
  // each building takes the coin with a small settle
  for (let b = 0; b < 3; b++) {
    const s0 = COUNTY - 0.7 - (2 - b)*0.45 - 2.4;
    const p = ((((t - s0) % 1.2) + 1.2) % 1.2);
    const d = p > 0.7 && p < 1.0 ? Math.sin(Math.PI*(p - 0.7)/0.3) : 0;
    const cx = [260, 540, 825][b];
    tf('b' + (b + 1), `translate(${cx},1000) scale(${1 + 0.012*d},${1 - 0.02*d}) translate(${-cx},-1000)`);
  }
  at('flag1', {d: flag(t, 260, 560, 0)});
  at('flag2', {d: flag(t, 600, 610, 2)});
  const mn = pulses(t, 1.0, 30, 0.3), hr = mn/12;
  at('minhand', {x2: 825 + 28*Math.sin(mn*Math.PI/180), y2: 640 - 28*Math.cos(mn*Math.PI/180)});
  at('hourhand', {x2: 825 + 20*Math.sin((hr + 60)*Math.PI/180), y2: 640 - 20*Math.cos((hr + 60)*Math.PI/180)});
}
"""
scenes[6] = page(6, "A bill for 2027", "Every city and county could buy in", svg6, js6, bg=S, kc=B, hc=P, fc=B)

# ------------------------------------------------------------------ 7. the scale: gambling or decades
pips = [(0, 0), (-14, -14), (14, 14)]
svg7 = f"""
<rect width="1080" height="1350" fill="{P}"/>
<rect y="1040" width="1080" height="310" fill="{G}"/><rect y="1036" width="1080" height="10" fill="{I}"/>
<ellipse cx="540" cy="1046" rx="180" ry="12" fill="{I}" opacity="0.3"/>
<g transform="translate(540,1040) scale(1.15) translate(-540,-1040)">
<rect x="440" y="1000" width="200" height="44" fill="{I}"/>
<rect x="526" y="560" width="28" height="444" fill="{B}" stroke="{I}" stroke-width="4"/>
<g id="beam"><rect x="180" y="526" width="720" height="26" rx="13" fill="{B}" stroke="{I}" stroke-width="4"/>
<circle cx="190" cy="539" r="10" fill="{I}"/><circle cx="890" cy="539" r="10" fill="{I}"/></g>
<circle cx="540" cy="539" r="26" fill="{B}" stroke="{I}" stroke-width="5"/>
<g id="panL"><line x1="0" y1="0" x2="-90" y2="230" stroke="{I}" stroke-width="3"/><line x1="0" y1="0" x2="90" y2="230" stroke="{I}" stroke-width="3"/>
<path d="M-120,230 Q0,300 120,230 Z" fill="{B}" stroke="{I}" stroke-width="4"/>
<g id="die1" transform="translate(-40,196)"><rect x="-32" y="-32" width="64" height="64" rx="10" fill="{P}" stroke="{I}" stroke-width="4"/>
{''.join(f'<circle cx="{x}" cy="{y}" r="6" fill="{I}"/>' for x, y in pips)}</g>
<g id="die2" transform="translate(42,200)"><rect x="-30" y="-30" width="60" height="60" rx="10" fill="{A}" stroke="{I}" stroke-width="4"/>
{''.join(f'<circle cx="{x}" cy="{y}" r="6" fill="{P}"/>' for x, y in [(-13, -13), (13, 13)])}</g>
<text x="0" y="330" font-size="30" text-anchor="middle" fill="{I}">GAMBLING</text></g>
<g id="panR"><line x1="0" y1="0" x2="-90" y2="230" stroke="{I}" stroke-width="3"/><line x1="0" y1="0" x2="90" y2="230" stroke="{I}" stroke-width="3"/>
<path d="M-120,230 Q0,300 120,230 Z" fill="{B}" stroke="{I}" stroke-width="4"/>
<rect x="-70" y="130" width="140" height="100" fill="{P}" stroke="{I}" stroke-width="4"/>
{''.join(f'<rect x="-70" y="{214 - k * 8}" width="140" height="8" fill="{P}" stroke="{I}" stroke-width="2"/>' for k in range(3))}
<rect x="-70" y="126" width="140" height="18" fill="{S}" stroke="{I}" stroke-width="3"/>
{''.join(f'<line x1="{-48 + c * 24}" y1="{160 + r * 14}" x2="{-36 + c * 24}" y2="{160 + r * 14}" stroke="{I}" stroke-width="3" opacity="0.5"/>' for c in range(5) for r in range(3))}
{''.join(f'<rect id="cp{k}" x="-66" y="144" width="132" height="62" fill="{P}" stroke="{I}" stroke-width="2.5"/>' for k in range(4))}
<text x="0" y="330" font-size="30" text-anchor="middle" fill="{I}">DECADES</text></g>
</g>
"""
js7 = """
const GAMB = 0.2;     // 'Gambling' (refill from words.json)
const DEC = 1.2;      // 'decades' (refill from words.json)
function draw(t){
  // the beam dips to the dice on 'gambling', swings to the calendars on 'decades', then keeps arguing
  const a0 = -9 + 1.2*Math.sin((DEC - 0.3)*6);
  let a;
  if (t < DEC - 0.3) a = -9 + 1.2*Math.sin(t*6);
  else if (t < DEC + 0.5) a = lerp(a0, 8, back(seg(t, DEC - 0.3, DEC + 0.5)));
  else a = 8 - 15*0.5*(1 - Math.cos(2*Math.PI*(t - DEC - 0.5)/5.6));
  tf('beam', `rotate(${a} 540 539)`);
  const r = a*Math.PI/180;
  const L = [540 - 350*Math.cos(r), 539 - 350*Math.sin(r)], R = [540 + 350*Math.cos(r), 539 + 350*Math.sin(r)];
  const sway = 1.5*Math.sin(t*2.4);
  tf('panL', `translate(${L[0]},${L[1]}) rotate(${sway})`);
  tf('panR', `translate(${R[0]},${R[1]}) rotate(${-sway})`);
  // the dice tumble; the calendar pages keep turning, year after year
  const roll = Math.floor(t/0.9), rp = eio(cl((t - roll*0.9)/0.4));
  tf('die1', `translate(-40,${196 - 30*Math.sin(Math.PI*rp)}) rotate(${(roll + rp)*90})`);
  tf('die2', `translate(42,${200 - 22*Math.sin(Math.PI*cl(rp*1.2))}) rotate(${-(roll + rp)*90})`);
  for (let k = 0; k < 4; k++) {
    const per = 1.6, s0 = DEC - 0.2 + k*0.4;
    const p = (((t - s0) % per) + per) % per;
    const e = eio(cl(p/0.6));
    op('cp'+k, t > s0 - per && p < 0.6 ? 1 : 0);
    at('cp'+k, {transform: `translate(0,${144*(1)}) scale(1,${1 - 2*e}) translate(0,-144)`});
  }
}
"""
scenes[7] = page(7, "Hold or sell", "Gambling to one, decades to another", svg7, js7)

# ------------------------------------------------------------------ 8. a Texan holds the coin: would you let your city?
svg8 = f"""
<rect width="1080" height="1350" fill="{P}"/>
<rect x="690" y="350" width="300" height="300" fill="{S}" stroke="{I}" stroke-width="6"/>
<line x1="840" y1="350" x2="840" y2="650" stroke="{I}" stroke-width="6"/><line x1="690" y1="500" x2="990" y2="500" stroke="{I}" stroke-width="6"/>
<circle cx="760" cy="420" r="26" fill="{B}"/>
<g transform="translate(470,920) scale(1.2) translate(-470,-920)">
<g id="person">
<path d="M300,940 C290,760 340,690 470,690 C600,690 650,760 640,940 Z" fill="{L}" stroke="{I}" stroke-width="4"/>
<rect x="448" y="610" width="44" height="90" fill="{K1}" stroke="{I}" stroke-width="4"/>
<g id="head8"><path d="M392,560 C380,450 440,420 472,420 C520,418 566,450 556,560 L560,640 C540,600 520,600 520,600 L424,600 C412,600 396,620 388,640 Z" fill="{I}"/>
<ellipse cx="472" cy="540" rx="66" ry="80" fill="{K1}" stroke="{I}" stroke-width="4"/>
<path d="M404,520 C404,456 446,444 474,444 C512,444 544,466 542,520 C520,488 470,480 430,500 Z" fill="{I}"/>
<g><ellipse id="e8L" cx="450" cy="545" rx="6.5" ry="8" fill="{I}"/><ellipse id="e8R" cx="496" cy="545" rx="6.5" ry="8" fill="{I}"/></g>
<line id="b8L" x1="436" y1="522" x2="460" y2="519" stroke="{I}" stroke-width="4" stroke-linecap="round"/>
<line id="b8R" x1="486" y1="519" x2="510" y2="522" stroke="{I}" stroke-width="4" stroke-linecap="round"/>
<path d="M474,552 L468,578 L480,578" fill="none" stroke="{I}" stroke-width="3" stroke-linejoin="round"/>
<path id="m8" d="M456,596 Q474,600 492,596" fill="none" stroke="{I}" stroke-width="4" stroke-linecap="round"/></g>
</g>
<g id="armup"><line id="ua" x1="600" y1="760" x2="660" y2="860" stroke="{L}" stroke-width="58" stroke-linecap="round"/>
<line id="fa" x1="660" y1="860" x2="690" y2="660" stroke="{L}" stroke-width="50" stroke-linecap="round"/></g>
<g id="coin8wrap">{coin('coin8', 0, 0, 96, crack=True, crack_id='crack8')}
<g id="patch" opacity="0"><rect x="-26" y="-56" width="52" height="96" rx="6" fill="{B}" stroke="{I}" stroke-width="4"/>
{''.join(f'<g id="scr{k}" transform="translate({x},{y})"><circle r="7" fill="{P}" stroke="{I}" stroke-width="3"/><line x1="-5" y1="0" x2="5" y2="0" stroke="{I}" stroke-width="3"/></g>' for k, (x, y) in enumerate([(-14, -44), (14, -44), (-14, 28), (14, 28)]))}</g></g>
<g id="hand8"><ellipse cx="0" cy="0" rx="30" ry="38" fill="{K1}" stroke="{I}" stroke-width="4"/>
<rect x="-44" y="-30" width="34" height="18" rx="9" fill="{K1}" stroke="{I}" stroke-width="3.5"/>
<rect x="10" y="-34" width="34" height="18" rx="9" fill="{K1}" stroke="{I}" stroke-width="3.5"/></g>
</g>
<rect y="920" width="1080" height="430" fill="{G}"/><rect y="914" width="1080" height="12" fill="{I}"/>
<g id="env"><rect x="160" y="960" width="280" height="150" fill="{P}" stroke="{I}" stroke-width="4"/>
<polyline points="160,960 300,1040 440,960" fill="none" stroke="{I}" stroke-width="4"/>
<text x="184" y="1094" font-size="26" fill="{I}">YOUR CITY</text></g>
<rect x="300" y="900" width="70" height="40" rx="18" fill="{K1}" stroke="{I}" stroke-width="4"/>
<g id="mug"><rect x="780" y="900" width="100" height="110" rx="10" fill="{B}" stroke="{I}" stroke-width="4"/>
<path d="M880,925 q36,0 36,30 q0,30 -36,30" fill="none" stroke="{I}" stroke-width="8"/>
{''.join(f'<path id="st{k}" d="" fill="none" stroke="{S}" stroke-width="5" stroke-linecap="round"/>' for k in range(3))}</g>
"""
js8 = """
const PATCH = 0.5;   // 'patch' (refill from words.json)
const CITY = 3.9;    // 'city' in the question: she looks at you (refill from words.json)
function draw(t){
  // she turns the coin in the light; the patch closes the crack and its screws turn home
  const lift = eo(seg(t, -0.6, 0.4));
  const cx = 700, cy = lerp(640, 560, lift) + 6*Math.sin(2*Math.PI*t/3.1);
  const turn = 0.82 + 0.18*Math.cos(2*Math.PI*t/2.6);
  tf('coin8wrap', `translate(${cx},${cy}) scale(${turn},1) rotate(${-6 + 4*Math.sin(t*0.9)})`);
  tf('hand8', `translate(${cx - 6},${cy + 96})`);
  at('fa', {x2: cx - 6, y2: cy + 110});
  at('crack8', {'stroke-dashoffset': 0});
  const pin = back(seg(t, PATCH - 0.35, PATCH + 0.15));
  op('patch', t > PATCH - 0.35 ? 1 : 0);
  tf('patch', `translate(0,${lerp(-70, 0, pin)}) scale(${lerp(1.3, 1, pin)})`);
  for (let k = 0; k < 4; k++) tf('scr'+k, `translate(${[-14,14,-14,14][k]},${[-44,-44,28,28][k]}) rotate(${pulses(cl(t - PATCH - 0.2 - k*0.25, 0, 2.2), 0.35, 60, 0.25)})`);
  // she studies the coin, then turns her eyes to you on the question
  const toYou = eio(seg(t, CITY - 0.3, CITY + 0.1));
  const ex = lerp(7, 0, toYou), ey = lerp(-4, 0, toYou);
  const bl = blink(t, 3.6, 2.4);
  at('e8L', {cx: 450 + ex, cy: 545 + ey, ry: 8*bl});
  at('e8R', {cx: 496 + ex, cy: 545 + ey, ry: 8*bl});
  const brow = -6*toYou;
  at('b8L', {y1: 522 + brow, y2: 519 + brow*1.4});
  at('b8R', {y1: 519 + brow*0.4, y2: 522 + brow*0.2});
  at('m8', {d: `M456,596 Q474,${600 - 6*toYou} 492,${596 - 3*toYou}`});
  tf('head8', `translate(0,34) rotate(${lerp(5, -2, toYou) + 1.2*Math.sin(t*1.1)} 472 620)`);
  tf('person', `translate(470,940) scale(1,${breath(t, 3.4)}) translate(-470,-940)`);
  for (let k = 0; k < 3; k++) {
    const p = ((t*0.5 + k/3) % 1);
    const x = 812 + k*20, y = 890 - 120*eo(p);
    const w = 14*Math.sin(p*6 + k);
    at('st'+k, {d: `M${x},${y + 60} q${w},-20 0,-40 q${-w},-20 0,-40`, opacity: 1 - p});
  }
}
"""
scenes[8] = page(8, "Patch within months", "A patch is expected within months", svg8, js8)

# ------------------------------------------------------------------ hero: the coin splits on the ledger
hero_svg = f"""
<rect width="1080" height="1350" fill="{L}"/>
{''.join(f'<line x1="0" y1="{y}" x2="1080" y2="{y}" stroke="{LT}" stroke-width="3"/>' for y in range(90, 1350, 70))}
<line x1="150" y1="0" x2="150" y2="1350" stroke="{A}" stroke-width="4" opacity="0.6"/>
<ellipse cx="560" cy="1060" rx="340" ry="40" fill="{I}" opacity="0.35"/>
<g transform="translate(540,700)">
<defs><clipPath id="leftHalf"><polygon points="-400,-400 30,-400 -10,-260 40,-120 -20,20 30,160 -10,300 20,400 -400,400"/></clipPath>
<clipPath id="rightHalf"><polygon points="400,-400 30,-400 -10,-260 40,-120 -20,20 30,160 -10,300 20,400 400,400"/></clipPath></defs>
<g clip-path="url(#leftHalf)">{coin('hl', 0, 0, 320)}</g>
<g transform="translate(70,60) rotate(14)"><g clip-path="url(#rightHalf)">{coin('hr', 0, 0, 320)}</g></g>
<polyline points="30,-330 -10,-260 40,-120 -20,20 30,160 -10,300" fill="none" stroke="{A}" stroke-width="12" stroke-linejoin="round"/>
</g>
<g><rect x="760" y="70" width="260" height="120" fill="{I}"/><rect x="790" y="190" width="200" height="26" fill="{S}" stroke="{I}" stroke-width="4"/>
<line x1="890" y1="216" x2="590" y2="372" stroke="{P}" stroke-width="10" stroke-linecap="round"/>
<circle cx="584" cy="376" r="14" fill="{A}" stroke="{I}" stroke-width="4"/>
<text x="890" y="140" font-size="30" text-anchor="middle" fill="{B}">AI MODEL</text></g>
"""
hero = HEAD.format(title="Hero", bg=L, kc=A, hc=I, fc=A) + \
    f'<svg id="art" width="1080" height="1350" viewBox="0 0 1080 1350">{hero_svg}</svg>\n' + \
    "<script>window.renderReady = document.fonts.ready;</script>\n</body></html>\n"

for n, html in scenes.items():
    (OUT / f"scene-{n:02d}.html").write_text(html)
(OUT / "hero.html").write_text(hero)
print(json.dumps({"scenes": sorted(scenes), "hero": True}))
