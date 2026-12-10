/**
 * THE STAGE RENDERER (December 9th, 2026). One WebGL2 context per page draws every textured mesh the
 * stage needs: the painted plate as a depth mesh, and each puppet as a skinned mesh with its face on
 * top. A layer is drawn into this shared canvas and copied straight into the layer's own visible
 * canvas, so a shot with a plate, two people and a foreground costs one context, and a texture is
 * uploaded once per page however many shots use it.
 *
 * Everything drawn is a function of the arrays the caller passes. No clock, no randomness.
 */

import {STAGE_LOOK} from './look';

export type Tex = {tex: WebGLTexture; w: number; h: number};

export type DrawCall = {
  tex: Tex;
  /** screen pixels, two floats a vertex */
  pos: Float32Array;
  /** texture coordinates, 0 to 1, two floats a vertex */
  uv: Float32Array;
  /** per-vertex alpha, one float a vertex */
  alpha: Float32Array;
  /** per-vertex kind: 0 skin; inside an eye's opening 2e + w (eye e, w its share of the gaze slide) */
  kind?: Float32Array;
  index: Uint32Array;
  /** multiply on the texture's colour (grade to the room's light), rgb */
  tint?: [number, number, number];
  /** a per-vertex multiply on the colour, three floats a vertex */
  color?: Float32Array;
  /** added light from the room on the edges, rgb and strength */
  wrap?: [number, number, number, number];
  /** defocus, in screen pixels */
  blur?: number;
  /** 0..1: roll highlights off and flatten shading toward a painted card (stage/look.ts) */
  matte?: number;
  opacity?: number;
  /** how far each eye's opening slides its picture, in texture coordinates */
  gaze0?: [number, number];
  gaze1?: [number, number];
};

const VS = `#version 300 es
in vec2 aPos; in vec2 aUV; in float aAlpha; in float aKind; in vec3 aColor;
uniform vec2 uRes;
out vec2 vUV; out float vAlpha; out float vKind; out vec3 vColor;
void main() {
  vUV = aUV; vAlpha = aAlpha; vKind = aKind; vColor = aColor;
  vec2 c = aPos / uRes * 2.0 - 1.0;
  gl_Position = vec4(c.x, -c.y, 0.0, 1.0);
}`;

const FS = `#version 300 es
precision highp float;
in vec2 vUV; in float vAlpha; in float vKind; in vec3 vColor;
uniform sampler2D uTex; uniform vec2 uTexSize;
uniform vec3 uTint; uniform vec4 uWrap; uniform float uBlur; uniform float uOpacity; uniform float uMatte;
uniform vec2 uGaze0; uniform vec2 uGaze1;
out vec4 outColor;
// past the picture's edge the picture is read mirrored (the plate's apron, gaze slides near a rim)
vec2 fold(vec2 uv) { return clamp(1.0 - abs(1.0 - mod(uv, 2.0)), vec2(0.0005), vec2(0.9995)); }
vec4 tap(vec2 uv, float lod) { return textureLod(uTex, fold(uv), lod); }
void main() {
  vec2 uv = vUV;
  // eyes: kind is 2e + w, the eye e and its share w of the gaze slide (0 on the lids, 1 mid-opening)
  if (vKind > 0.001) {
    float e = step(1.999, vKind);
    float w = clamp(vKind - 2.0 * e, 0.0, 1.0);
    uv -= mix(uGaze0, uGaze1, e) * w;
  }
  // texels per screen pixel, for mip selection and for the defocus taps
  vec2 dx = dFdx(uv) * uTexSize, dy = dFdy(uv) * uTexSize;
  float tpp = max(1e-4, max(length(dx), length(dy)));
  float base = log2(max(1.0, tpp));
  vec4 c;
  if (uBlur < 0.6) {
    c = textureGrad(uTex, fold(uv), dFdx(uv), dFdy(uv));
  } else {
    float lod = max(base, log2(max(1.0, uBlur * tpp * 0.6)));
    vec2 r = uBlur * 0.55 * tpp / uTexSize;
    c = tap(uv, lod) * 0.28;
    c += tap(uv + vec2( r.x, 0.35 * r.y), lod) * 0.18;
    c += tap(uv + vec2(-r.x, -0.35 * r.y), lod) * 0.18;
    c += tap(uv + vec2(-0.35 * r.x, r.y), lod) * 0.18;
    c += tap(uv + vec2( 0.35 * r.x, -r.y), lod) * 0.18;
  }
  c.rgb *= uTint * vColor;
  // matte: a painted card, not a glossy render. Highlights roll off above a knee (no specular shine) and
  // the shading is pulled a little toward the middle, on the colour without its alpha
  if (uMatte > 0.001 && c.a > 0.002) {
    vec3 col = c.rgb / c.a;
    float l = dot(col, vec3(0.299, 0.587, 0.114));
    float knee = 0.66;
    float lr = l > knee ? knee + (l - knee) * 0.38 : l;
    col *= l > 1e-4 ? mix(1.0, lr / l, uMatte) : 1.0;
    col = mix(col, vec3(0.5) + (col - vec3(0.5)) * 0.9, uMatte);
    c.rgb = col * c.a;
  }
  // light wrap: the room's colour creeps over the thin edge of the alpha, so a person sits in the light
  float edge = c.a * (1.0 - smoothstep(0.55, 1.0, c.a));
  c.rgb += uWrap.rgb * uWrap.a * edge;
  outColor = c * vAlpha * uOpacity;
}`;

type Program = {
  prog: WebGLProgram;
  loc: Record<string, WebGLUniformLocation | null>;
  attr: Record<string, number>;
};

class Renderer {
  canvas: HTMLCanvasElement;
  gl: WebGL2RenderingContext;
  p: Program;
  buf: Record<string, WebGLBuffer>;
  textures = new Map<string, {t: Tex; used: number}>();
  tick = 0;
  frameStart = 0;
  /** Call before building a frame's draw calls. */
  beginFrame() { this.frameStart = ++this.tick; }

  constructor() {
    this.canvas = document.createElement('canvas');
    const gl = this.canvas.getContext('webgl2', {premultipliedAlpha: true, alpha: true, antialias: true,
      preserveDrawingBuffer: true}) as WebGL2RenderingContext | null;
    if (!gl) throw new Error('The stage needs WebGL2. Render with --gl=angle (remotion.config.ts sets it).');
    this.gl = gl;
    this.p = this.compile();
    this.buf = {pos: gl.createBuffer()!, uv: gl.createBuffer()!, alpha: gl.createBuffer()!, kind: gl.createBuffer()!,
      index: gl.createBuffer()!, color: gl.createBuffer()!};
  }

  compile(): Program {
    const gl = this.gl;
    const sh = (type: number, src: string) => {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error('stage shader: ' + gl.getShaderInfoLog(s));
      return s;
    };
    const prog = gl.createProgram()!;
    gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS));
    gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error('stage program: ' + gl.getProgramInfoLog(prog));
    const loc: Program['loc'] = {};
    for (const n of ['uRes', 'uTex', 'uTexSize', 'uTint', 'uWrap', 'uBlur', 'uOpacity', 'uMatte', 'uGaze0', 'uGaze1']) {
      loc[n] = gl.getUniformLocation(prog, n);
    }
    const attr: Program['attr'] = {};
    for (const n of ['aPos', 'aUV', 'aAlpha', 'aKind', 'aColor']) attr[n] = gl.getAttribLocation(prog, n);
    return {prog, loc, attr};
  }

  /** A texture for `img`, uploaded once per page; `refresh` re-uploads it (a prop drawn each frame). */
  texture(key: string, img: HTMLImageElement | HTMLCanvasElement, refresh = false): Tex {
    const have = this.textures.get(key);
    if (have && !refresh) {
      have.used = ++this.tick;
      return have.t;
    }
    if (have && refresh) {
      const gl = this.gl;
      gl.bindTexture(gl.TEXTURE_2D, have.t.tex);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
      gl.generateMipmap(gl.TEXTURE_2D);
      have.used = ++this.tick;
      return have.t;
    }
    const gl = this.gl;
    // keep the page's texture memory bounded: drop the least recently used beyond twenty-four
    // (never one this frame already uses)
    if (this.textures.size >= 24) {
      let oldest = '', when = Infinity;
      for (const [k, v] of this.textures) if (v.used < when && v.used < this.frameStart) { when = v.used; oldest = k; }
      const o = this.textures.get(oldest);
      if (o) {
        gl.deleteTexture(o.t.tex);
        this.textures.delete(oldest);
      }
    }
    const tex = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const w = (img as HTMLImageElement).naturalWidth || img.width;
    const h = (img as HTMLImageElement).naturalHeight || img.height;
    const t = {tex, w, h};
    this.textures.set(key, {t, used: ++this.tick});
    return t;
  }

  /** Draw the calls in order into the shared canvas, at `scale` device pixels per frame pixel, and copy
   * the result into `target`. */
  render(target: HTMLCanvasElement, width: number, height: number, scale: number, calls: DrawCall[]) {
    const gl = this.gl, p = this.p;
    const W = Math.round(width * scale), H = Math.round(height * scale);
    if (this.canvas.width !== W || this.canvas.height !== H) {
      this.canvas.width = W;
      this.canvas.height = H;
    }
    gl.viewport(0, 0, W, H);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.useProgram(p.prog);
    gl.uniform2f(p.loc.uRes, width, height);
    gl.uniform1i(p.loc.uTex, 0);
    gl.activeTexture(gl.TEXTURE0);
    const bind = (name: string, data: Float32Array, size: number) => {
      const a = p.attr[name];
      if (a < 0) return;
      gl.bindBuffer(gl.ARRAY_BUFFER, this.buf[{aPos: 'pos', aUV: 'uv', aAlpha: 'alpha', aKind: 'kind', aColor: 'color'}[name] as string]);
      gl.bufferData(gl.ARRAY_BUFFER, data, gl.STREAM_DRAW);
      gl.enableVertexAttribArray(a);
      gl.vertexAttribPointer(a, size, gl.FLOAT, false, 0, 0);
    };
    for (const c of calls) {
      const n = c.pos.length / 2;
      if (!n || !c.index.length) continue;
      gl.bindTexture(gl.TEXTURE_2D, c.tex.tex);
      gl.uniform2f(p.loc.uTexSize, c.tex.w, c.tex.h);
      const t = c.tint ?? [1, 1, 1];
      gl.uniform3f(p.loc.uTint, t[0], t[1], t[2]);
      const w = c.wrap ?? [0, 0, 0, 0];
      gl.uniform4f(p.loc.uWrap, w[0], w[1], w[2], w[3]);
      gl.uniform1f(p.loc.uBlur, (c.blur ?? 0) * scale);
      gl.uniform1f(p.loc.uOpacity, c.opacity ?? 1);
      gl.uniform1f(p.loc.uMatte, c.matte ?? STAGE_LOOK.matte);
      const g0 = c.gaze0 ?? [0, 0], g1 = c.gaze1 ?? [0, 0];
      gl.uniform2f(p.loc.uGaze0, g0[0], g0[1]);
      gl.uniform2f(p.loc.uGaze1, g1[0], g1[1]);
      bind('aPos', c.pos, 2);
      bind('aUV', c.uv, 2);
      bind('aAlpha', c.alpha, 1);
      bind('aKind', c.kind ?? new Float32Array(n), 1);
      bind('aColor', c.color ?? ones(n), 3);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.buf.index);
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, c.index, gl.STREAM_DRAW);
      gl.drawElements(gl.TRIANGLES, c.index.length, gl.UNSIGNED_INT, 0);
    }
    gl.flush();
    if (target.width !== W || target.height !== H) {
      target.width = W;
      target.height = H;
    }
    const ctx = target.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, W, H);
    ctx.drawImage(this.canvas, 0, 0);
  }
}

let onesBuf = new Float32Array(0);
const ones = (n: number) => {
  if (onesBuf.length < n * 3) onesBuf = new Float32Array(n * 3).fill(1);
  return onesBuf.subarray(0, n * 3);
};

let shared: Renderer | null = null;
export const renderer = (): Renderer => {
  if (!shared) shared = new Renderer();
  return shared;
};

/** Images, loaded once per page. */
const images = new Map<string, Promise<HTMLImageElement>>();
const loaded = new Map<string, HTMLImageElement>();
export const loadImage = (src: string): Promise<HTMLImageElement> => {
  let p = images.get(src);
  if (!p) {
    p = new Promise((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => { loaded.set(src, img); resolve(img); };
      img.onerror = () => reject(new Error(`stage: could not load ${src}`));
      img.src = src;
    });
    images.set(src, p);
  }
  return p;
};
export const imageNow = (src: string): HTMLImageElement | undefined => loaded.get(src);

/** A small blurred copy of a loaded image, read on the CPU: soft colour at texture coordinates. */
const samplers = new Map<string, (u: number, v: number) => [number, number, number]>();
export const softSampler = (src: string): ((u: number, v: number) => [number, number, number]) | null => {
  const have = samplers.get(src);
  if (have) return have;
  const img = loaded.get(src);
  if (!img) return null;
  const w = 72, h = Math.max(8, Math.round((72 * img.naturalHeight) / Math.max(1, img.naturalWidth)));
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d', {willReadFrequently: true})!;
  g.filter = 'blur(1.5px)';
  g.drawImage(img, 0, 0, w, h);
  const d = g.getImageData(0, 0, w, h).data;
  const f = (u: number, v: number): [number, number, number] => {
    const x = Math.min(w - 1, Math.max(0, Math.round(u * (w - 1)))), y = Math.min(h - 1, Math.max(0, Math.round(v * (h - 1))));
    const i = (y * w + x) * 4;
    return [d[i], d[i + 1], d[i + 2]];
  };
  samplers.set(src, f);
  return f;
};

/** A soft round shadow, drawn once, for contact shadows under feet and props. */
let shadowCanvas: HTMLCanvasElement | null = null;
export const shadowImage = (): HTMLCanvasElement => {
  if (shadowCanvas) return shadowCanvas;
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 64;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(128, 32, 4, 128, 32, 128);
  g.addColorStop(0, 'rgba(0,0,0,0.75)');
  g.addColorStop(0.45, 'rgba(0,0,0,0.38)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.setTransform(1, 0, 0, 0.25, 0, 24);
  ctx.fillStyle = g;
  ctx.fillRect(0, -96, 256, 256);
  shadowCanvas = c;
  return c;
};

/** A quad, as a draw call's arrays. Corners in screen pixels, clockwise from top left. */
export const quad = (corners: [number, number][], alpha = 1) => ({
  pos: new Float32Array(corners.flat()),
  uv: new Float32Array([0, 0, 1, 0, 1, 1, 0, 1]),
  alpha: new Float32Array([alpha, alpha, alpha, alpha]),
  index: new Uint32Array([0, 1, 2, 0, 2, 3]),
});
