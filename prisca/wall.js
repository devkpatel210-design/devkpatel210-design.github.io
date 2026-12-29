/*
  The flower wall.
  One flat rectangle and one shader. The roses are a photograph stored as light and
  shade only, so the same file can be dyed white, pink, lavender or red in the browser.
  A relief map lets the light move across the petals and lets the wooden name drop a
  shadow that follows them. Everything is measured in feet, floor = 0.
*/
const COLORS = {
  // shadow, middle, light: first for the pale roses, then for the deep ones
  white:    ['#a39a8b', '#f0eae0', '#ffffff', '#96897a', '#e9e0d3', '#fffdf8'],
  pink:     ['#94565a', '#f6dad4', '#fffaf6', '#741c35', '#e58a9c', '#ffd3d3'],
  lavender: ['#6b5688', '#dccbe9', '#fcf7fd', '#34265c', '#8a70b6', '#cdbce6'],
  red:      ['#2b0208', '#a11222', '#ee6a6c', '#1a0104', '#7a0512', '#cf2a35'],
};
const UPLIGHT = { white: '#ffd9a8', pink: '#ff9fb0', lavender: '#b79bff', red: '#ff5a48' };

const VERT = `#version 300 es
in vec2 a; void main(){ gl_Position = vec4(a, 0., 1.); }`;

const FRAG = `#version 300 es
precision highp float;
uniform vec2 uRes, uView, uEye; uniform float uPpf, uDist;
uniform sampler2D tNear, tFar, tSign, tRoom, tUp, tSofa, tL, tG, tWood;
uniform vec4 uNear;            // centre x, y and half size of the close-up photo
uniform float uNearH, uHasNear, uHasFar, uHasRoom, uHasSofa;
uniform vec3 cA[6], cB[6]; uniform float uSwap; uniform vec2 uSwapFrom;
uniform vec4 uSign;            // centre and half size of the lettering
uniform float uSignOn;
uniform vec3 uLight; uniform float uHouse, uBulb, uUp; uniform vec3 uUpTint;
uniform vec4 uL;               // letters: centre x, half width, height above floor, half height
uniform float uLz, uLetters, uArch, uArchX, uSofaX, uFarPpf, uKey, uReach;
out vec4 o;

float hash(vec2 p){ p = fract(p*vec2(123.34, 456.21)); p += dot(p, p+45.32); return fract(p.x*p.y); }

vec3 ramp(float s, vec3 a, vec3 b, vec3 l){
  vec3 c = mix(a*.03, a, smoothstep(.02,.40,s));
  c = mix(c, b, smoothstep(.26,.72,s));
  return mix(c, l, smoothstep(.66,1.,s));
}

// the two photos: shading on top, then pigment and relief at half size
vec2 inset(vec2 v, float e){ return clamp(v, vec2(e), vec2(1.-e)); }
vec3 nearAt(vec2 v, float lod){           // shade, pigment, relief
  float h = 1./1.5; v = clamp(v, .002, .998);
  float s = textureLod(tNear, vec2(v.x, v.y*h), lod).r;
  float k = textureLod(tNear, vec2(v.x*.5, h + v.y*(1.-h)), 0.).r;
  float d = textureLod(tNear, vec2(.5+v.x*.5, h + v.y*(1.-h)), 0.).r;
  return vec3(s, k, d);
}
float nearD(vec2 v, float lod){ float h = 1./1.5; v = clamp(v, .004+.0008*exp2(lod), .996-.0008*exp2(lod)); return textureLod(tNear, vec2(.5+v.x*.5, h + v.y*(1.-h)), lod).r; }
vec4 farAt(vec2 v, float lod){            // shade, pigment, relief, outline
  vec2 t = inset(v, .004 + .0012*exp2(lod));
  float s = textureLod(tFar, vec2(t.x, t.y*.5), lod).r;
  float k = textureLod(tFar, vec2(t.x*.5, .5+t.y*.25), max(lod-1.,0.)).r;
  float d = textureLod(tFar, vec2(.5+t.x*.5, .5+t.y*.25), max(lod-1.,0.)).r;
  float a = textureLod(tFar, vec2(t.x*.5, .75+t.y*.25), max(lod-1.,0.)).r;
  return vec4(s, k, d, a);
}
float farD(vec2 v){ v = inset(v,.004); return texture(tFar, vec2(.5+v.x*.5, .5+v.y*.25)).r; }
float archA(vec2 v, float lod){ v = inset(v,.004); return textureLod(tFar, vec2(.5+v.x*.5, .75+v.y*.25), lod).r; }

const float HALF = 4.2708;
vec2 farUv(vec2 p){ return vec2((p.x+HALF)/(2.*HALF), (8.2708-p.y)/(2.*HALF)); }
float inBox(vec2 v){ vec2 s = step(vec2(0.), v)*step(v, vec2(1.)); return s.x*s.y; }

vec3 dye(vec2 p, vec3 m){
  // the color travels outward from where it was chosen, a rose at a time
  vec2 g = floor(p/.29 + .5*mod(floor(p.yx/.29),2.)); float r = hash(g);
  float t = smoothstep(0., .9, uSwap*(uReach+2.2) - distance(g*.29, uSwapFrom) - r*1.3);
  vec3 a = mix(ramp(m.x,cA[0],cA[1],cA[2]), ramp(m.x,cA[3],cA[4],cA[5]), m.y);
  vec3 b = mix(ramp(m.x,cB[0],cB[1],cB[2]), ramp(m.x,cB[3],cB[4],cB[5]), m.y);
  return mix(a, b, t);
}
float signM(vec2 p, float lod){
  vec2 v = (p - uSign.xy)/(2.*uSign.zw) + .5; v.y = 1.-v.y;
  if (inBox(v) < .5) return 0.;
  return textureLod(tSign, v, lod).r;
}
vec2 onPlane(vec2 p, float z){ return uEye + (p-uEye)*(uDist-z)/uDist; }

// light on the petals, relative to what the photo already has
float shine(vec2 p, vec2 slope, float amp){
  vec3 n = normalize(vec3(-slope, 1.)); vec3 l = uLight - vec3(p, 0.); float d = length(l); l /= d;
  float r = dot(n, l)/max(l.z, .3);
  return clamp(1.-amp+amp*r, .08, 1.8) * mix(1., 1.35/(1.+.055*d*d), .6);
}
vec3 bulbs(vec2 p, float reach){
  float x = max(abs(p.x-uL.x)-uL.y, 0.), y = max(abs(p.y-uL.z)-uL.w*.8, 0.);
  return vec3(1.,.63,.30)*exp(-(x*x+y*y)/(reach*reach))*uBulb*uLetters;
}

// at night one narrow light stays on the name
vec3 pin(vec2 p){ vec2 d = (p-uSign.xy-vec2(0.,.1))/vec2(2.7,1.5); return vec3(1.,.80,.56)*.30*exp(-dot(d,d))*uUp*uSignOn; }

vec4 wallAt(vec2 p){
  // look slightly around each rose as the eye moves
  vec2 q = p; vec3 m; float a = 1., soft = .5; vec2 slope;
  vec2 nv = (p-uNear.xy)/(2.*uNear.zw)+.5; nv.y = 1.-nv.y;
  vec2 fv = farUv(p);
  float useNear = uHasNear*inBox(nv)*step(uFarPpf*.8, uPpf);
  float relief = useNear>.5 ? nearD(nv, 3.4) : (uHasFar>.5 ? farAt(fv, 3.6).z : .5);   // softened, or petals tear at their edges
  vec2 shift = (uEye-p)/uDist*(relief-.5)*.20; q = p + shift; fv = farUv(q);
  if (uHasFar > .5) a = inBox(farUv(p))*smoothstep(.35, .65, farAt(fv, max(0., log2(uFarPpf/uPpf))).a);
  if (useNear > .5){
    nv = (q-uNear.xy)/(2.*uNear.zw)+.5; nv.y = 1.-nv.y; m = nearAt(nv, 0.); soft = nearD(nv, 3.5);
    vec2 e = vec2(.014)/(2.*uNear.zw);
    slope = vec2(nearD(nv+vec2(e.x,0.),.6)-nearD(nv-vec2(e.x,0.),.6), nearD(nv-vec2(0.,e.y),.6)-nearD(nv+vec2(0.,e.y),.6))*3.1;
  } else {
    if (uHasFar < .5 || a < .01) return vec4(0.);
    vec4 f = farAt(fv, max(0., log2(uFarPpf/uPpf))); m = f.xyz; soft = f.z;
    vec2 e = vec2(.014)/(2.*HALF);
    slope = vec2(farD(fv+vec2(e.x,0.))-farD(fv-vec2(e.x,0.)), farD(fv-vec2(0.,e.y))-farD(fv+vec2(0.,e.y)))*4.2;
  }
  vec3 c = dye(q, m);
  float amb = shine(q, slope, .38)*uKey; vec3 shade3 = vec3(1.);
  // the wooden name stands off the petals, so its shadow bends over them
  if (uSignOn > .01 && abs(p.x-uSign.x) < uSign.z+.9 && abs(p.y-uSign.y) < uSign.w+1.1){
    float zr = (soft-.5)*.42; vec2 to = (uLight.xy-q)/uLight.z; float up = .30 - zr;
    float s1 = signM(q+to*up, 2.8), s2 = signM(q+to*up*1.25, 3.6), s3 = signM(q, 5.);
    float sh = clamp(max(s1*.80, s2*.74)+s3*.20, 0., .92)*uSignOn; shade3 = mix(vec3(1.), vec3(.36,.22,.23), sh);
  }
  vec3 lit = c*shade3*(amb*mix(.085, 1., uHouse)*mix(vec3(.80,.86,1.1), vec3(1.), uHouse)) + c*bulbs(p, 2.1)*.62*(.6+.4*amb) + c*uUpTint*uUp*.05 + c*pin(p)*(.35+.65*amb);
  return vec4(lit, a);
}

vec3 wood(vec2 p, float m){
  vec2 v = vec2(p.x*.42, p.y*.42); float g = texture(tWood, v).r;
  vec3 c = mix(vec3(.44,.215,.090), vec3(.90,.585,.335), smoothstep(.08,.95,g));
  return c;
}
void plaque(vec2 p, inout vec3 col){
  if (uSignOn < .01 || abs(p.x-uSign.x) > uSign.z*1.12+.1 || abs(p.y-uSign.y) > uSign.w*1.2+.15) return;
  float zs = .30, th = .085; vec2 f = onPlane(p, zs); float face = signM(f, 0.);
  float side = 0., lay = 0.;
  for (int i=1; i<=8; i++){ float z = zs - th*float(i)/8.; vec2 q = onPlane(p, z) + vec2(0., .0045*float(i)); float s = signM(q, 0.); if (s > side){ side = s; lay = float(i)/8.; } }
  float away = smoothstep(190., 60., uPpf);      // from across the room the cut edge is only a thin line
  vec3 dark = mix(mix(vec3(.16,.078,.03), vec3(.055,.025,.010), lay), vec3(.26,.135,.055), away);
  float light = shine(f, vec2(0.), .5)*mix(.10,1.,uHouse)*(1.+.35*away);
  vec3 warm = bulbs(p, 2.4)*.7 + pin(p)*1.9;
  col = mix(col, dark*(light*.9 + warm), smoothstep(.35,.65,side)*uSignOn);
  // a soft worn edge that catches the light
  float e = .006; vec2 b = vec2(signM(f+vec2(e,0.),1.)-signM(f-vec2(e,0.),1.), signM(f+vec2(0.,e),1.)-signM(f-vec2(0.,e),1.));
  vec3 l = normalize(uLight-vec3(f,zs)); float edge = dot(-b, l.xy);
  vec3 w = wood(f, face)*(light*(1.02+edge*.55) + warm);
  col = mix(col, w, smoothstep(.35,.65,face)*uSignOn);
}
vec3 room(vec2 p){
  float k = (uDist+1.9)/uDist*(30./31.9); vec2 q = uEye + (p-uEye)*k;
  vec2 v = vec2(1.-abs(mod((q.x+14.)/28.,2.)-1.), clamp((13.3-q.y)/17.5, .001, .999));
  vec3 a = pow(texture(tRoom, v).rgb, vec3(2.2)), u = pow(texture(tUp, v).rgb, vec3(2.2));
  vec3 c = a*mix(.030, 1.14, uHouse)*mix(vec3(.75,.84,1.2), vec3(1.), uHouse) + u*uUpTint*uUp*1.15;
  return c + a*bulbs(p, 2.8)*.20;
}
vec4 letters(vec2 p, float lod, out vec3 glow){
  vec2 q = onPlane(p, uLz); vec2 v = vec2((q.x-uL.x)/(2.*uL.y)+.5, .5-(q.y-uL.z)/(2.*uL.w)); glow = vec3(0.);
  if (inBox(v) < .5) return vec4(0.);
  glow = pow(textureLod(tG, v, lod).rgb, vec3(2.2))*3.4;
  vec4 a = textureLod(tL, v, lod); a.rgb = pow(a.rgb/max(a.a,.004), vec3(2.2))*1.25*a.a; return a;
}
void main(){
  vec2 s = gl_FragCoord.xy; vec2 p = uView + (s-.5*uRes)/uPpf;
  vec3 col = uHasRoom > .5 ? room(p) : vec3(.72,.70,.67);
  if (p.y < 0. && uHasFar > .5){
    // the floor is polished, so everything above it shows again below, softer the further it is
    float d = -p.y; vec2 r = vec2(p.x + (hash(floor(s*.5))-.5)*.02*d, d*1.02);
    float str = (.20+.10*smoothstep(0.,3.,d))*exp(-d*.16);
    vec2 v = farUv(r); if (inBox(v) > .5){ vec4 f = farAt(v, 3.2+min(d,3.)*.5); vec3 c = dye(r, f.xyz)*(mix(.07,.85,uHouse) + bulbs(r,2.1)*.6); col = mix(col, c*vec3(1.,.86,.70), f.a*str); }
    if (uArch > .01){ vec2 r2 = vec2(-(r.x-uArchX), r.y); vec2 w = farUv(r2); if (inBox(w)>.5){ float a = archA(w, 2.6); vec4 f = farAt(w, 3.2+min(d,3.)*.5); vec3 c = dye(r, f.xyz)*mix(.07,.85,uHouse); col = mix(col, c*vec3(1.,.86,.70), a*str*uArch); } }
  }
  if (uArch > .01 && uHasFar > .5 && p.x > uArchX-4.9){
    // the arch is the same roses turned around, with its own outline
    vec2 r = vec2(-(p.x-uArchX), p.y), v = farUv(r);
    vec2 sv = farUv(r + vec2(.42,.30)); if (inBox(sv) > .5 && p.y > 0.) col *= 1.-.34*uArch*archA(sv, 3.6)*uHouse;
    if (inBox(v) > .5){
      float a = smoothstep(.35,.65, archA(v, 0.)); vec4 f = farAt(v, .3);
      vec2 e = vec2(.014)/(2.*HALF); vec2 sl = vec2(farD(v-vec2(e.x,0.))-farD(v+vec2(e.x,0.)), farD(v-vec2(0.,e.y))-farD(v+vec2(0.,e.y)))*5.;
      float am = shine(p, sl, .42)*uKey; vec3 c = dye(p, f.xyz); col = mix(col, c*(am*mix(.085,1.,uHouse)*mix(vec3(.80,.86,1.1),vec3(1.),uHouse)) + c*uUpTint*uUp*.06, a*uArch);
    }
  }
  if (p.y > -.35 && abs(p.x) < 4.6 && p.y < 8.6){ vec4 w = wallAt(p); col = mix(col, w.rgb, w.a); }
  if (p.y > -.3) plaque(p, col);
  if (uHasSofa > .5){
    vec2 P = uEye + (p-uEye)*(uDist-1.75)/uDist, q = vec2(0.,4.6) + (P-vec2(uSofaX,4.6))*30./28.25;
    vec2 v = vec2(q.x/6.4+.5, (3.65-q.y)/4.4);
    if (inBox(v) > .5){ vec4 c = texture(tSofa, v); float ed = smoothstep(0.,.10,min(min(v.x,1.-v.x),1.-v.y)); c *= ed; c.rgb = pow(c.rgb/max(c.a,.004), vec3(2.2))*c.a*vec3(.93,.92,.90); col = col*(1.-c.a) + c.rgb*mix(.075,1.,uHouse) + c.rgb*bulbs(P,3.2)*.5; }
  }
  if (uLetters > .01){
    vec3 g, g2; vec2 q = onPlane(p, uLz); float d = -q.y;
    { float x = max(abs(q.x-uL.x)-uL.y+.75, 0.), y = q.y+.06; col *= 1.-.55*uLetters*exp(-(x*x*9.+y*y*(y>0.?300.:26.)))*mix(.5,1.,uHouse); }
    if (d > 0.){ vec2 m = uEye + (vec2(q.x, d)-uEye)*uDist/(uDist-uLz); vec4 a = letters(m, 3.+min(d,2.)*.6, g2); float k = .22*exp(-d*.35); col = col*(1.-a.a*k*uLetters) + (a.rgb*mix(.06,.9,uHouse) + g2*uBulb*.9)*k*uLetters; }
    vec4 a = letters(p, 0., g); a *= uLetters; col = col*(1.-a.a) + a.rgb*mix(.07,1.,uHouse) + g*uBulb*uLetters*mix(1.,.72,uHouse);
  }
  vec2 n = (s/uRes-.5); col *= 1.-dot(n,n)*mix(.55,.22,uHouse);
  col = col/(1.+max(col-.82,0.)*.55);
  col = pow(max(col,0.), vec3(1./2.2)); col += (hash(s)-.5)/160.;
  o = vec4(col, 1.);
}`;

const lin = h => [1, 3, 5].map(i => (parseInt(h.slice(i, i + 2), 16) / 255) ** 2.2);
const dyes = Object.fromEntries(Object.entries(COLORS).map(([k, v]) => [k, new Float32Array(v.flatMap(lin))]));

// AVIF first, WebP for older phones. Decoded away from the main thread so scrolling stays smooth.
const picture = async (src) => {
  for (const ext of ['avif', 'webp']) {
    try { const r = await fetch(`${src}.${ext}`); if (r.ok) return await createImageBitmap(await r.blob(), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }); } catch { /* try the next one */ }
  }
  return load(`${src}.webp`);
};
const load = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });

const LETTER = 120;            // pixels per foot in the letter pictures
const GLOW = 70;               // extra room around each one for its light

export async function createWall(canvas, { img, letters: table, small }) {
  const close = picture(`${img}roses-${small ? 's' : 'l'}`);
  const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' });
  if (!gl) return null;
  const prog = gl.createProgram(), parts = [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]].map(([t, src]) => { const x = gl.createShader(t); gl.shaderSource(x, src); gl.compileShader(x); gl.attachShader(prog, x); return x; });
  gl.bindAttribLocation(prog, 0, 'a'); gl.linkProgram(prog);
  // let the graphics driver finish in the background where it can
  const later = gl.getExtension('KHR_parallel_shader_compile');
  while (later && !gl.isContextLost() && !gl.getProgramParameter(prog, later.COMPLETION_STATUS_KHR)) await new Promise(r => setTimeout(r, 16));
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { console.warn('wall:', gl.getProgramInfoLog(prog), ...parts.map(x => gl.getShaderInfoLog(x))); return null; }
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);

  const at = {}; const U = (n) => at[n] ??= gl.getUniformLocation(prog, n);
  const names = ['tNear', 'tFar', 'tSign', 'tRoom', 'tUp', 'tSofa', 'tL', 'tG', 'tWood'], tex = {};
  names.forEach((n, i) => {
    tex[n] = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, tex[n]);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 0])); gl.uniform1i(U(n), i);
  });
  const put = (n, src, one, repeat) => {
    gl.activeTexture(gl.TEXTURE0 + names.indexOf(n)); gl.bindTexture(gl.TEXTURE_2D, tex[n]);
    if (one) gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, src);
    else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
    gl.generateMipmap(gl.TEXTURE_2D); src.close?.();
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    const w = repeat ? gl.MIRRORED_REPEAT : gl.CLAMP_TO_EDGE;
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, w); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, w);
  };

  const s = {
    view: [0, 4.9], ppf: 200, dist: 7, eye: [0, 4.9], light: [-1.6, 7, 3.2],
    house: 1, bulb: 0, up: 0, arch: 0, letters: 0, lx: -5.8, lz: 1.6, sofa: 1.1,
    signAt: [0, 4.9], signW: 4, signH: 1.9, fill: .9, tall: .3, sign: 0, swap: 1, from: [0, 4.9], a: 'white', b: 'white', lw: 1, key: 1, reach: 8,
  };
  const has = { near: 0, far: 0, room: 0, sofa: 0 };
  let dirty = true, raf = 0, dead = false;
  const nudge = () => { dirty = true; if (!raf && !dead) raf = requestAnimationFrame(frame); };
  const frame = () => { raf = 0; if (dirty) draw(); };

  // ---- the name, drawn once in white and then cut out of wood by the shader
  const board = document.createElement('canvas'); board.width = small ? 1024 : 2048; board.height = board.width / 4;
  const pen = board.getContext('2d', { willReadFrequently: false });
  function name(text) {
    const W = board.width, H = board.height; pen.fillStyle = '#000'; pen.fillRect(0, 0, W, H);
    text = text.trim();
    if (text) {
      let size = H * .62; const font = () => pen.font = `${size}px "Great Vibes"`; font();
      const box = () => { const m = pen.measureText(text); return { l: m.actualBoundingBoxLeft, w: m.actualBoundingBoxLeft + m.actualBoundingBoxRight, u: m.actualBoundingBoxAscent, h: m.actualBoundingBoxAscent + m.actualBoundingBoxDescent }; };
      let b = box(); size *= Math.min(W * .90 / b.w, H * .86 / b.h); font(); b = box();
      pen.fillStyle = pen.strokeStyle = '#fff'; pen.lineJoin = pen.lineCap = 'round'; pen.lineWidth = size * .021;
      const x = (W - b.w) / 2 + b.l, y = (H - b.h) / 2 + b.u; pen.strokeText(text, x, y); pen.fillText(text, x, y); s.fill = b.w / W; s.tall = b.h / b.w;
    }
    put('tSign', board, true); nudge();
  }

  // ---- 4 ft letters, one picture each, only the ones that are used
  const stock = {}; let asked = '';
  const glyph = (c) => stock[c] ??= Promise.all([load(`${img}lights/${c.charCodeAt(0).toString(16)}.webp`), load(`${img}lights/${c.charCodeAt(0).toString(16)}-on.webp`)]);
  async function letters(text) {
    text = [...text.toUpperCase()].filter(c => table[c]).join(''); asked = text;
    if (!text) { s.lw = 0; nudge(); return; }
    const all = await Promise.all([...text].map(glyph)); if (asked != text) return;
    const adv = [...text].map(c => table[c][3]), total = adv.reduce((x, y) => x + y, 0);
    const w = Math.ceil(total * LETTER) + 2 * (GLOW + 30), h = table[text[0]][1] + 2 * GLOW;
    const sheet = () => Object.assign(document.createElement('canvas'), { width: w, height: h }).getContext('2d');
    const day = sheet(), night = sheet(); night.fillStyle = '#000'; night.fillRect(0, 0, w, h); night.globalCompositeOperation = 'lighter';
    let x = GLOW + 30;
    all.forEach(([off, on], i) => { const x0 = x + table[text[i]][2] * LETTER; day.drawImage(off, x0, GLOW); night.drawImage(on, x0 - GLOW, 0); x += adv[i] * LETTER; });
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); put('tL', day.canvas); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); put('tG', night.canvas);
    s.lw = w / LETTER; s.span = total; s.lh = h / LETTER; nudge();
  }

  function draw() {
    dirty = false;
    const w = canvas.width, h = canvas.height, k = w / canvas.clientWidth || 1; gl.viewport(0, 0, w, h);
    gl.uniform2f(U('uRes'), w, h); gl.uniform2f(U('uView'), ...s.view); gl.uniform2f(U('uEye'), ...s.eye);
    gl.uniform1f(U('uPpf'), s.ppf * k); gl.uniform1f(U('uDist'), s.dist);
    gl.uniform4f(U('uNear'), 0, 5.3095, small ? 2.9787 : 4.2708, 2.9613); gl.uniform1f(U('uFarPpf'), (small ? 1024 : 1536) / 8.5416);
    for (const n in has) gl.uniform1f(U('uHas' + n[0].toUpperCase() + n.slice(1)), has[n]);
    gl.uniform3fv(U('cA'), dyes[s.a]); gl.uniform3fv(U('cB'), dyes[s.b]); gl.uniform1f(U('uSwap'), s.swap); gl.uniform2f(U('uSwapFrom'), ...s.from);
    const sw = Math.min(s.signW, s.signH / s.tall) / s.fill / 2; gl.uniform4f(U('uSign'), ...s.signAt, sw, sw / 4); gl.uniform1f(U('uSignOn'), s.sign);
    gl.uniform3f(U('uLight'), ...s.light); gl.uniform1f(U('uHouse'), s.house); gl.uniform1f(U('uBulb'), s.bulb); gl.uniform1f(U('uUp'), s.up);
    const t1 = lin(UPLIGHT[s.a]), t2 = lin(UPLIGHT[s.b]); gl.uniform3f(U('uUpTint'), ...t1.map((x, i) => x + (t2[i] - x) * Math.min(1, s.swap)));
    gl.uniform4f(U('uL'), s.lx, Math.max(s.lw, .1) / 2, 2, (s.lh || 6.2) / 2); gl.uniform1f(U('uLz'), s.lz); gl.uniform1f(U('uLetters'), s.lw ? s.letters : 0);
    gl.uniform1f(U('uArch'), s.arch); gl.uniform1f(U('uArchX'), 9.1); gl.uniform1f(U('uSofaX'), s.sofa); gl.uniform1f(U('uKey'), s.key); gl.uniform1f(U('uReach'), s.reach);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  const size = (max = 2) => {
    const k = Math.min(devicePixelRatio || 1, max), w = Math.round(canvas.clientWidth * k), h = Math.round(canvas.clientHeight * k);
    if (w && h && (w != canvas.width || h != canvas.height)) { canvas.width = w; canvas.height = h; nudge(); }
  };
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); dead = true; canvas.dispatchEvent(new Event('lost')); });

  return {
    s, has, nudge, draw, size, name, letters,
    set(o) { Object.assign(s, o); nudge(); },
    near: () => close.then(i => { put('tNear', i, true); has.near = 1; nudge(); }),
    wood: () => load(`${img}wood.webp`).then(i => { put('tWood', i, true, true); nudge(); }),
    far: () => picture(`${img}wall-${small ? 's' : 'l'}`).then(i => { put('tFar', i, true); has.far = 1; nudge(); }),
    hall: () => Promise.all([picture(`${img}room`), picture(`${img}room-up`)]).then(([a, b]) => { put('tRoom', a); put('tUp', b); has.room = 1; nudge(); }),
    seat: () => load(`${img}loveseat.webp`).then(i => { gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); put('tSofa', i); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); has.sofa = 1; nudge(); }),
  };
}
