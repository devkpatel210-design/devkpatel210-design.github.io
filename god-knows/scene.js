// The room, the light and the sweatshirt. Plain WebGL 2, no libraries.
// The shirt was cut from pattern pieces, sewn and draped in a cloth simulation; the light on it was rendered once and stored in pictures.
import SHIRT from './shirt.js?v=6e46b742';
import BACK from './back.js?v=6e46b742';

const V3 = {
  sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
  cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  norm: a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; },
  mix: (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t],
};
// camera turn as a quaternion, from where it looks and which way is up
function look(dir, up) {
  const z = V3.norm([-dir[0], -dir[1], -dir[2]]), x = V3.norm(V3.cross(up, z)), y = V3.cross(z, x);
  const m = [x[0], y[0], z[0], x[1], y[1], z[1], x[2], y[2], z[2]], t = m[0] + m[4] + m[8]; let q, s;
  if (t > 0) { s = Math.sqrt(t + 1) * 2; q = [(m[7] - m[5]) / s, (m[2] - m[6]) / s, (m[3] - m[1]) / s, s / 4]; }
  else if (m[0] > m[4] && m[0] > m[8]) { s = Math.sqrt(1 + m[0] - m[4] - m[8]) * 2; q = [s / 4, (m[1] + m[3]) / s, (m[2] + m[6]) / s, (m[7] - m[5]) / s]; }
  else if (m[4] > m[8]) { s = Math.sqrt(1 + m[4] - m[0] - m[8]) * 2; q = [(m[1] + m[3]) / s, s / 4, (m[5] + m[7]) / s, (m[2] - m[6]) / s]; }
  else { s = Math.sqrt(1 + m[8] - m[0] - m[4]) * 2; q = [(m[2] + m[6]) / s, (m[5] + m[7]) / s, s / 4, (m[3] - m[1]) / s]; }
  return q;
}
function slerp(a, b, t) {
  let d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3], s = 1; if (d < 0) { d = -d; s = -1; }
  let u, v; if (d > .9995) { u = 1 - t; v = t; } else { const o = Math.acos(d), i = 1 / Math.sin(o); u = Math.sin((1 - t) * o) * i; v = Math.sin(t * o) * i; }
  v *= s; const q = [a[0] * u + b[0] * v, a[1] * u + b[1] * v, a[2] * u + b[2] * v, a[3] * u + b[3] * v], l = Math.hypot(...q); return q.map(k => k / l);
}
const rot = (q, v) => { const [x, y, z, w] = q, c = V3.cross([x, y, z], v), d = V3.cross([x, y, z], [c[0] + w * v[0], c[1] + w * v[1], c[2] + w * v[2]]); return [v[0] + 2 * d[0], v[1] + 2 * d[1], v[2] + 2 * d[2]]; };
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ease = t => t * t * (3 - 2 * t), DEG = Math.PI / 180;

// ---- the walk: stand in front of it, go in under the hem, come up through the collar, face the window, bow your head
export const KEYS = [
  { s: 0, p: [0, 1.30, 2.45], d: [0, -.016, -1], u: [0, 1, 0], view: 'front', ex: 1 },
  { s: .10, p: [0, 1.26, 2.30], d: [0, -.02, -1], u: [0, 1, 0], view: 'front', ex: 1 },
  { s: .17, p: [0, .80, 1.42], d: [0, .27, -1], u: [0, 1, .27], f: 44, ex: 1 },
  { s: .235, p: [0, .44, .58], d: [0, .80, -.62], u: [0, .62, .80], f: 58, ex: 1 },
  { s: .29, p: [0, .50, .05], d: [0, 1, -.03], u: [0, .03, 1], f: 66, ex: 1.3 },
  { s: .38, p: [.004, 1.00, .012], d: [.02, 1, -.02], u: [.96, 0, .28], f: 74, ex: 2.6 },
  { s: .47, p: [0, 1.40, -.012], d: [0, 1, .02], u: [.10, .02, -1], f: 72, ex: 1.5 },
  { s: .52, p: [0, 1.60, .01], d: [.10, .62, .78], u: [0, .78, -.62], f: 60, ex: 1 },
  { s: .585, p: [0, 1.67, .04], d: [.33, .02, .95], u: [0, 1, 0], f: 56, ex: .92 },
  { s: .665, p: [0, 1.67, .06], d: [.30, -.02, .95], u: [0, 1, 0], f: 56, ex: .92 },
  { s: .745, p: [0, 1.70, .30], d: [.08, -.86, .42], u: [0, .42, .86], f: 56, ex: 1 },
  { s: .82, p: [0, 1.70, .56], d: [0, -.805, -.593], u: [0, -.593, .805], view: 'mine', ex: 1.06 },
  { s: 1, p: [0, 1.69, .56], d: [0, -.805, -.593], u: [0, -.593, .805], view: 'mine', ex: 1.06 },
  { s: 1.035, p: [0, 1.69, .56], d: [0, -.805, -.593], u: [0, -.593, .805], view: 'mine', ex: 1.06 },
  { s: 1.105, p: [-.06, 2.46, -.36], d: [.04, -.93, .36], u: [0, .36, .93], f: 54, ex: 1.2, er: 1.04 },
  { s: 1.165, p: [-.46, 2.10, -1.45], d: [.30, -.40, .86], u: [0, .91, .42], f: 46, ex: 1.45, er: 1.02 },
  { s: 1.225, view: 'back', in: 0 },
  { s: 1.32, view: 'back', in: 1 },
];
// from behind: stand where the cross of the window rests on the shoulders
const NECK = [0, 1.60, 0], BAR = [1.173, 1.68, 3.2], RUN = Math.hypot(BAR[0], BAR[2]), AHEAD = [BAR[0] / RUN, 0, BAR[2] / RUN];
const behind = D => [NECK[0] - AHEAD[0] * D, NECK[1] - D * (BAR[1] - NECK[1]) / RUN, NECK[2] - AHEAD[2] * D];
KEYS.forEach(k => { if (k.view === 'back') { k.p = behind(2.3); k.d = AHEAD; k.u = [0, 1, 0]; k.ex = 1.62; k.er = 1.02; } });
KEYS.forEach(k => k.q = look(k.d, k.u));

const VS = `#version 300 es
layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in vec2 aU;
uniform mat4 uM; uniform vec3 uLo, uHi; uniform float uB; out vec2 vU; out vec3 vN, vP;
void main(){ vec3 p=mix(uLo,uHi,aP*.5+.5); vN=aN;
  float b=exp(-dot((p-vec3(0.,1.27,.13))*vec3(4.2,4.6,7.),(p-vec3(0.,1.27,.13))*vec3(4.2,4.6,7.)));   // the chest rises and falls: somebody is in there
  p+=vec3(0.,.35,1.)*b*uB; vU=aU; vP=p; gl_Position=uM*vec4(p,1.); }`;
const TONE = `
vec3 tone(vec3 x){ vec3 t=vec3(.62), y=mix(t+(1.-t)*tanh(min((x-t)/(1.-t),vec3(6.))),x,lessThan(x,t)); return mix(1.055*pow(max(y,1e-5),vec3(1./2.4))-.055,12.92*y,lessThan(y,vec3(.0031308))); }
float h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float n2(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+1.),f.x),f.y); }`;
const FS = `#version 300 es
precision highp float; in vec2 vU; in vec3 vN, vP; out vec4 o;
uniform sampler2D uL, uI, uD, uA, uC, uS, uB2; uniform vec3 uE; uniform float uX, uMix, uIn, uOut;
${TONE}
void main(){
  bool back=!gl_FrontFacing; vec3 N=normalize(back?-vN:vN), V=normalize(uE-vP); vec2 cm=vU*vec2(128.,147.);
  if(back&&uOut>.5&&cm.x<64.&&cm.y>28.&&cm.y<60.&&abs(cm.x-32.)>11.) back=false;                                  // cloth rolled under the arms, seen from outside
  bool lin=!back&&((cm.x>87.4&&cm.y>68.&&cm.y<114.2)||(cm.x>47.&&cm.y>133.4&&cm.y<138.)||(cm.x>38.3&&cm.y>138.4));   // the inside of the collar and cuffs
  vec3 L=back?pow(texture(uI,vU).rgb,vec3(2.2))*.8:pow(texture(uL,vU).rgb,vec3(2.2))*2.;
  float d=texture(uD,vU).r/.804;
  if(cm.y>125.2){ // ribbing on the collar, cuffs and hem
    float w=fwidth(cm.x), a=1.-smoothstep(.10,.30,w), r=.5+.5*cos(cm.x*6.28318/.40); d*=mix(.93,mix(.60,1.16,r),a);
  }
  float g=n2(cm*9.)*.5+n2(cm*21.)*.5; d*=mix(1.,.90+.20*g,1.-smoothstep(.03,.12,fwidth(cm.x)));
  float ink=0.;
  if(!back){ vec2 q=(cm-vec2(32.,.8)-vec2(-16.,24.))/32.; if(all(greaterThan(q,vec2(0.)))&&all(lessThan(q,vec2(1.)))) ink=mix(texture(uA,q).r,texture(uC,q).r,uMix);
    vec2 s=(cm-vec2(22.2,115.8)-vec2(6.2,-35.))/vec2(4.,32.); if(all(greaterThan(s,vec2(0.)))&&all(lessThan(s,vec2(1.)))) ink=max(ink,texture(uS,vec2(.5-.5*s.x,s.y)).r);   // the left sleeve's pattern lies mirrored
    s=(cm-vec2(66.,115.8)-vec2(6.2,-35.))/vec2(4.,32.); if(all(greaterThan(s,vec2(0.)))&&all(lessThan(s,vec2(1.)))) ink=max(ink,texture(uS,vec2(.5+.5*s.x,s.y)).r);
    vec2 k=(cm-vec2(96.,.8)-vec2(-14.3,24.))/vec2(26.,30.6); if(all(greaterThan(k,vec2(0.)))&&all(lessThan(k,vec2(1.)))) ink=max(ink,texture(uB2,vec2(1.-k.x,k.y)).r); }   // the back of the shirt
  vec3 alb=mix(vec3(.0118,.0118,.0126)*d,vec3(.80,.79,.775)*mix(1.,d,.35),ink);
  float nv=max(dot(N,V),0.), lum=dot(L,vec3(.3,.6,.1));
  vec3 H=normalize(V+normalize(vec3(.27,.30,.91))), K=normalize(V+normalize(vec3(-.86,.27,.43)));
  float sp=pow(max(dot(N,H),0.),11.)*.020*lum+pow(max(dot(N,K),0.),9.)*.017*lum+pow(1.-nv,3.5)*.030*lum;
  float bk=max(dot(normalize(vec3(1.173,1.95,3.2)-vP),-V),0.); sp+=pow(1.-nv,3.2)*.17*bk*bk*(.35+.65*smoothstep(-.35,.55,N.y));   // seen from behind, the window catches the edge of the cloth
  if(back||lin) sp=0.; else sp*=.80;
  vec3 c=L*alb+sp*d*(1.-ink*.8)*vec3(.93,.96,1.);
  if(back||lin) c+=vec3(.040,.042,.047)*uIn*pow(min(dot(L,vec3(.3,.6,.1))/.8,1.),.52)*d;   // eyes adjusting to the dark inside the shirt
  o=vec4(tone(c*uX),1.); }`;
const VQ = `#version 300 es
layout(location=0) in vec3 aP; layout(location=2) in vec2 aU; uniform mat4 uM; out vec2 vU; out vec3 vP; void main(){ vU=aU; vP=aP; gl_Position=uM*vec4(aP,1.); }`;
const CX = 1.173, WX = .76, WY0 = .28, WY1 = 3.56;   // the window: centre, half width, bottom, top
const FQ = `#version 300 es
precision highp float; in vec2 vU; in vec3 vP; out vec4 o; uniform sampler2D uT; uniform float uX, uK; uniform vec4 uF;
${TONE}
void main(){ vec3 c=uF.a>.5?uF.rgb:pow(texture(uT,vU).rgb,vec3(2.2))*2.;
  if(uK>.5&&uK<2.5){ float a=1.-smoothstep(.0015,.008,fwidth(vP.y)); vec2 p=vP.xy; float g=n2(p*vec2(120.,95.))+.6*n2(p*vec2(310.,260.))+.8*n2(p*vec2(26.,19.)); c*=1.+a*.030*(g-1.2); c*=1.-.42*exp(-vP.y*85.); }
  if(uK>1.5){ vec2 q=max(abs(vP.xy-vec2(${CX.toFixed(3)},${((WY0 + WY1) / 2).toFixed(3)}))-vec2(${WX.toFixed(3)},${((WY1 - WY0) / 2).toFixed(3)}),0.); float d=length(q); c+=vec3(.93,.97,1.)*(.055*exp(-d*7.)+.075*exp(-d*2.2)); }   // light spilling around the window
  if(uF.a>2.5){ float e=abs(vU.x*2.-1.); c*=mix(.80,1.,smoothstep(.0,.9,e)); c+=.34*pow(e,7.); }                       // window bars: light wraps their edges
  else if(uF.a>1.5) c*=mix(.80,1.10,smoothstep(-.95,3.2,vP.z));
  o=vec4(tone(c*uX)+(h21(gl_FragCoord.xy*.731)-.5)/200.,1.); }`;

export async function createScene(canvas, { letter, onReady } = {}) {
  const gl = canvas.getContext('webgl2', { antialias: true, alpha: false, powerPreference: 'high-performance' }); if (!gl) return null;
  const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); return x; };
  const prog = (v, f) => { const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, v)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, f)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); const u = {}; for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) { const a = gl.getActiveUniform(p, i); u[a.name] = gl.getUniformLocation(p, a.name); } return { p, u }; };
  const P1 = prog(VS, FS), P2 = prog(VQ, FQ);
  // shirt geometry
  const raw = Uint8Array.from(atob(SHIRT.data), c => c.charCodeAt(0)), nv = SHIRT.nv, nf = SHIRT.nf;
  const vao = gl.createVertexArray(); gl.bindVertexArray(vao);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, raw.subarray(0, nv * 16), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.SHORT, true, 16, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.BYTE, true, 16, 8); gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 2, gl.UNSIGNED_SHORT, true, 16, 12);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, raw.subarray(nv * 16, nv * 16 + nf * 6), gl.STATIC_DRAW); gl.bindVertexArray(null);
  // the room: wall behind, floor, window wall, and plain planes for the rest
  const quads = list => { const v = gl.createVertexArray(), A = []; gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); for (const [a, b, c, d, u] of list) for (const [p, i] of [[a, 0], [b, 1], [c, 2], [a, 0], [c, 2], [d, 3]]) A.push(...p, ...(u ? u[i] : [0, 0])); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(A), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 20, 0); gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 2, gl.FLOAT, false, 20, 12); gl.bindVertexArray(null); return { v, n: A.length / 5 }; };
  const ZB = -.95, ZW = 3.2, X = 14, HC = 3.75, ux = (x, c, w) => (x - c) / w + .5, wu = (x, y) => [ux(-x, -.6, 5.2), y / HC], pane = (x0, x1, y0, y1) => [[x1, y0, ZW], [x0, y0, ZW], [x0, y1, ZW], [x1, y1, ZW], [wu(x1, y0), wu(x0, y0), wu(x0, y1), wu(x1, y1)]];
  const L = CX - WX, R = CX + WX, Zo = ZW + .16, Z0 = ZW + .055, Z1 = ZW + .105, bars = [[L, L + .05, WY0, WY1], [R - .05, R, WY0, WY1], [L + .05, R - .05, WY0, WY0 + .06], [L + .05, R - .05, WY1 - .05, WY1], [CX - .025, CX + .025, WY0 + .06, WY1 - .05], ...[.96, 1.68, 3.12].map(h => [L + .05, R - .05, h - .025, h + .025])];
  const Q = {
    wall: quads([[[-X, 0, ZB], [X, 0, ZB], [X, HC, ZB], [-X, HC, ZB], [[ux(-X, 0, 5.2), 0], [ux(X, 0, 5.2), 0], [ux(X, 0, 5.2), 1], [ux(-X, 0, 5.2), 1]]]]),
    floor: quads([[[-X, 0, ZW], [X, 0, ZW], [X, 0, ZB], [-X, 0, ZB], [[ux(-X, .15, 3.5), 0], [ux(X, .15, 3.5), 0], [ux(X, .15, 3.5), 1], [ux(-X, .15, 3.5), 1]]]]),
    window: quads([pane(R, X, 0, HC), pane(-X, L, 0, HC), pane(L, R, 0, WY0), pane(L, R, WY1, HC)]),
    ceil: quads([[[-X, HC, ZB], [X, HC, ZB], [X, HC, ZW], [-X, HC, ZW]]]),
    sky: quads([[[R + .3, WY0 - .3, Zo], [L - .3, WY0 - .3, Zo], [L - .3, WY1 + .3, Zo], [R + .3, WY1 + .3, Zo]]]),
    sill: quads([[[L, WY0, ZW], [R, WY0, ZW], [R, WY0, Zo], [L, WY0, Zo]], ...bars.map(([, , , y], i) => i === 1 || i === 0 || i === 4 || i === 3 ? null : [[bars[i][0], y, Z0], [bars[i][1], y, Z0], [bars[i][1], y, Z1], [bars[i][0], y, Z1]]).filter(Boolean)]),
    sunny: quads([[[L, WY0, ZW], [L, WY0, Zo], [L, WY1, Zo], [L, WY1, ZW]], ...[0, 4].map(i => [[bars[i][1], bars[i][2], Z0], [bars[i][1], bars[i][2], Z1], [bars[i][1], bars[i][3], Z1], [bars[i][1], bars[i][3], Z0]])]),
    shade: quads([[[R, WY0, ZW], [R, WY0, Zo], [R, WY1, Zo], [R, WY1, ZW]], [[L, WY1, ZW], [R, WY1, ZW], [R, WY1, Zo], [L, WY1, Zo]], ...[1, 4].map(i => [[bars[i][0], bars[i][2], Z0], [bars[i][0], bars[i][2], Z1], [bars[i][0], bars[i][3], Z1], [bars[i][0], bars[i][3], Z0]]), ...[3, 5, 6, 7].map(i => [[bars[i][0], bars[i][2], Z0], [bars[i][1], bars[i][2], Z0], [bars[i][1], bars[i][2], Z1], [bars[i][0], bars[i][2], Z1]])]),
    frame: quads(bars.map(([x0, x1, y0, y1]) => [[x1, y0, Z0], [x0, y0, Z0], [x0, y1, Z0], [x1, y1, Z0], x1 - x0 < y1 - y0 ? [[1, 0], [0, 0], [0, 0], [1, 0]] : [[0, 0], [0, 0], [1, 0], [1, 0]]])),
  };
  const texture = (src, { mip = true, wrap = gl.CLAMP_TO_EDGE } = {}) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); if (src) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); if (mip && src) gl.generateMipmap(gl.TEXTURE_2D); if (an) gl.texParameterf(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, 8); return t; };
  const an = gl.getExtension('EXT_texture_filter_anisotropic');
  const img = n => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error(n)); i.src = 'img/' + n + '?v=6e46b742'; });
  const [iL, iI, iD, iW, iF, iN] = await Promise.all(['shirt.webp', 'inner.webp', 'detail.webp', 'wall.webp', 'floor.webp', 'window.webp'].map(img));
  const MR = { wrap: gl.MIRRORED_REPEAT }, T = { L: texture(iL), I: texture(iI), D: texture(iD), W: texture(iW, MR), F: texture(iF, MR), N: texture(iN, MR) };

  // ---- the print. Drawn turned around, the way his shirts are, so it faces whoever is wearing it
  const PX = 1024, word = new Path2D(letter.d), inkCv = [0, 1].map(() => { const c = document.createElement('canvas'); c.width = c.height = PX; return c; }), inkT = inkCv.map(c => texture(c)); let inkOn = 0, inkMix = 0;
  const FONT = s => `700 ${s}px "Grenze Gotisch", serif`;
  // break a line where it leaves the evenest rows, then print it as big as the chest allows
  const CJK = /[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af]/, bits = t => t.split(/\s+/).flatMap(w => CJK.test(w) ? [...w].map((c, i) => [c, i === 0]) : [[w, true]]);
  function setLine(g, text) {
    g.font = FONT(100); const w = bits(text), join = (i, j) => w.slice(i, j).map(([t, sp], k) => (sp && k ? ' ' : '') + t).join(''), width = t => g.measureText(t).width / 100; let best = null;
    const take = (rows, cap) => { const m = Math.max(...rows.map(width)), fs = Math.min(cap, 25 / m); if (!best || fs > best.fs * 1.04 || (rows.length === best.lines.length && m < best.m)) best = { lines: rows, fs, m }; };
    take([join(0, w.length)], 4); for (let i = 1; i < w.length; i++) take([join(0, i), join(i, w.length)], 3.8);
    for (let i = 1; i < w.length - 1; i++) for (let j = i + 1; j < w.length; j++) take([join(0, i), join(i, j), join(j, w.length)], 3.1); return best;
  }
  function paint(cv, text) {
    const g = cv.getContext('2d'), k = PX / 32; g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#000'; g.fillRect(0, 0, PX, PX); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
    const W = 24, h1 = W * letter.h / letter.w, { lines, fs } = text ? setLine(g, text) : { lines: [], fs: 0 };
    const lh = fs * 1.02, H = h1 + (text ? .9 + lines.length * lh : 0), mid = text ? 39.6 : 38.6;                                       // middle of the block, in cm up the front
    g.translate(PX / 2, PX - (mid - 24) * k); g.rotate(Math.PI); g.translate(0, -H / 2 * k);                                          // wearer's way up from here
    g.save(); const s = W * k / letter.w; g.scale(s, s); g.translate(-letter.w / 2, 0); g.fill(word); g.restore();
    if (text) { g.font = FONT(fs * k); lines.forEach((l, i) => g.fillText(l, 0, (h1 + .9 + lh * (i + .80)) * k)); }
  }
  const upload = i => { gl.bindTexture(gl.TEXTURE_2D, inkT[i]); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, inkCv[i]); gl.generateMipmap(gl.TEXTURE_2D); };
  const sleeve = document.createElement('canvas'); sleeve.width = 384; sleeve.height = 1536;
  { const g = sleeve.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, 384, 1536); g.fillStyle = '#fff'; [BACK.left, BACK.right].forEach((t, i) => { const k = 118 / t.h; g.setTransform(0, k, -k, 0, 192 * i + 155, i ? 30 : 60); g.fill(new Path2D(t.d)); }); }
  const sleeveT = texture(sleeve);
  const spine = document.createElement('canvas'); spine.width = 1024; spine.height = 1205;
  { const g = spine.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, 1024, 1205); const k = 1024 * 25.4 / 26 / BACK.w; g.fillStyle = '#fff'; g.translate((1024 - BACK.w * k) / 2, 10); g.scale(k, k); g.fill(new Path2D(BACK.d)); }
  const spineT = texture(spine);
  let words = ''; paint(inkCv[0], ''); paint(inkCv[1], ''); upload(0); upload(1);

  // ---- drawing
  const S = { s: 0, rect: { x: 0, y: 0, w: 1, h: 1 }, px: 0, py: 0, tpx: 0, tpy: 0, view: null, viewT: 0, from: null, breathe: true, W: 0, H: 0, dpr: 1, box: null, tight: false, tool: 0, sharp: 2, cover: 0 };   // cover: pixels on the left that the page hides
  const aim = k => { const t = k * DEG; return look([0, -Math.cos(t), -Math.sin(t)], [0, -Math.sin(t), Math.cos(t)]); };
  function framed(k, a) { // distance, lens and tilt that fit this view to the space it has
    if (k.view === 'front') {
      const f = 36, t = Math.tan(f * DEG / 2), B = S.box;
      if (B) { // [left, right, top, bottom] of the free space, as parts of the view: stand the shirt on its bottom edge, as big as fits
        const lo = SHIRT.lo, hi = SHIRT.hi, w = hi[0] - lo[0], h = hi[1] - lo[1], z = Math.min((B[1] - B[0]) * a * .955 / w, (B[3] - B[2]) / h), D = .5 / (z * t);
        return { p: [(lo[0] + hi[0]) / 2 - ((B[0] + B[1]) / 2 - .5) * a / z, (lo[1] + hi[1]) / 2 + (B[3] - h * z / 2 - .5) / z + .016 * D + k.p[1] - 1.30, .06 + D - (2.45 - k.p[2])], q: k.q, f };
      }
      const need = Math.max(.405 / (t * a), (.475 + .125 * clamp((a - 1.15) / .5)) / t, 1.4); return { p: [k.p[0], k.p[1] - .095 * clamp((.85 - a) / .38) - .05 * clamp(1 - Math.abs(a - 1) / .3), need - (2.45 - k.p[2])], q: k.q, f };
    }
    if (k.view === 'mine') {
      const m = clamp((a - .6) / .3), v = 2 * Math.atan((S.tight ? .272 : .272 + .140 * m) / a) / DEG;
      return { p: k.p, q: aim(36.4 + (S.tight ? 13.4 * S.tool : 9.6 * clamp((a - .55) / .35))), f: S.tight ? clamp(v, 35, 62) : clamp(v, 41 + 5 * clamp((a - 1.1) / .3), 62) };
    }
    if (k.view === 'back') {
      const D = 2.44 - .14 * k.in, p = behind(D), h = S.tight ? Math.max(.418 / a, .74) : .68, y = S.tight ? .79 + .60 * h : 1.42;   // half the height it shows, and the height at its middle
      return { p, q: k.q, f: 2 * Math.atan(h / D) / DEG, sh: [0, (p[1] - y) / h] };
    }
    return { p: k.p, q: k.q, f: a > 1 ? k.f * .92 : k.f + 4 };
  }
  const room = k => k.er || Math.min(k.ex, 1.7);
  const shift = (a, b, t) => { a = a || [0, 0]; b = b || [0, 0]; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; };
  function pose(s, a) {
    let i = 0; while (i < KEYS.length - 2 && s > KEYS[i + 1].s) i++; const A = KEYS[i], B = KEYS[i + 1], t = clamp((s - A.s) / (B.s - A.s)), e = i === 0 || i === KEYS.length - 2 ? t : ease(t) * .55 + t * .45, x = framed(A, a), y = framed(B, a);
    return { p: V3.mix(x.p, y.p, e), q: slerp(x.q, y.q, e), f: x.f + (y.f - x.f) * e, ex: A.ex + (B.ex - A.ex) * e, er: room(A) + (room(B) - room(A)) * e, sh: shift(x.sh, y.sh, e), dark: Math.max(0, 1 - Math.abs(s - .39) / .11), out: s < .14 || s > .72 };
  }
  function matrix(c, a, kx = 1, ox = 0) {
    const n = .02, f = 14, t = 1 / Math.tan(c.f * DEG / 2), x = rot(c.q, [1, 0, 0]), y = rot(c.q, [0, 1, 0]), z = rot(c.q, [0, 0, 1]), e = c.p, d = (m, n) => m[0] * n[0] + m[1] * n[1] + m[2] * n[2];
    const A = t / a, C = (f + n) / (n - f), D = 2 * f * n / (n - f), v = [[x[0], y[0], z[0], 0], [x[1], y[1], z[1], 0], [x[2], y[2], z[2], 0], [-d(x, e), -d(y, e), -d(z, e), 1]], o = new Float32Array(16);
    const [sx, sy] = c.sh || [0, 0]; for (let i = 0; i < 4; i++) { o[i * 4] = (v[i][0] * A - sx * v[i][2]) * kx - ox * v[i][2]; o[i * 4 + 1] = v[i][1] * t - sy * v[i][2]; o[i * 4 + 2] = v[i][2] * C + v[i][3] * D; o[i * 4 + 3] = -v[i][2]; }
    return o;
  }
  function draw(c, x, y, w, h, now, still, fit = {}) {
    const X = fit.from || 0; gl.viewport(x, y, w, h); gl.scissor(x + X, y, w - X, h); gl.enable(gl.SCISSOR_TEST); gl.enable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.clearColor(.78, .77, .75, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    const M = matrix(c, fit.a || w / h, fit.k, fit.o);
    gl.useProgram(P2.p); gl.uniformMatrix4fv(P2.u.uM, false, M); gl.uniform1f(P2.u.uX, c.er); gl.uniform1i(P2.u.uT, 0); gl.activeTexture(gl.TEXTURE0);
    const put = (q, k, col, t) => { if (t) gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform4fv(P2.u.uF, col); gl.uniform1f(P2.u.uK, k); gl.bindVertexArray(Q[q].v); gl.drawArrays(gl.TRIANGLES, 0, Q[q].n); }, no = [0, 0, 0, 0];
    if (c.p[2] > ZB + .02) put('wall', 1, no, T.W); put('floor', 0, no, T.F); put('ceil', 0, [.86, .87, .88, 2]);
    if (rot(c.q, [0, 0, -1])[2] > -.2) { put('window', 2, no, T.N); put('sky', 0, [3, 3, 3, 1]); put('sill', 0, [1.25, 1.2, 1.12, 1]); put('sunny', 0, [1.35, 1.27, 1.14, 1]); put('shade', 0, [.70, .73, .76, 1]); put('frame', 0, [.40, .405, .405, 3]); }
    gl.useProgram(P1.p); gl.uniformMatrix4fv(P1.u.uM, false, M); gl.uniform3fv(P1.u.uE, c.p); gl.uniform3fv(P1.u.uLo, SHIRT.lo); gl.uniform3fv(P1.u.uHi, SHIRT.hi); gl.uniform1f(P1.u.uX, c.ex); gl.uniform1f(P1.u.uMix, inkMix); gl.uniform1f(P1.u.uIn, c.dark); gl.uniform1f(P1.u.uOut, c.out ? 1 : 0);
    gl.uniform1f(P1.u.uB, still || !S.breathe ? 0 : .0042 * (Math.sin(now * .00135) + .25 * Math.sin(now * .0027 + .6)));
    [['uL', T.L], ['uI', T.I], ['uD', T.D], ['uA', inkT[0]], ['uC', inkT[1]], ['uS', sleeveT], ['uB2', spineT]].forEach(([n, t], i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(P1.u[n], i); });
    gl.bindVertexArray(vao); gl.drawElements(gl.TRIANGLES, nf * 3, gl.UNSIGNED_SHORT, 0); gl.bindVertexArray(null);
  }
  const VIEW = { front: 0, mine: 1, back: 1.32 };
  const api = {
    S, KEYS, gl,
    resize() { const w = canvas.clientWidth, h = canvas.clientHeight, d = Math.min(S.sharp, window.devicePixelRatio || 1), W = Math.round(w * d), H = Math.round(h * d); if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; } S.W = W; S.H = H; S.dpr = d; },
    // words under "God Knows..."; fade = cross-fade instead of an instant change
    write(text, fade) { if (text === words) return; words = text; const n = inkOn ? 0 : 1; if (fade) { paint(inkCv[n], text); upload(n); inkOn = n; } else { paint(inkCv[inkOn], text); upload(inkOn); } },
    get words() { return words; },
    show(v, ms = 1500) { if (v === S.view) return; const at = () => S.view ? VIEW[S.view] : S.s, a = at(); S.view = v; const b = at(), lo = Math.min(a, b), far = Math.max(a, b) > 1.05; S.from = { t: performance.now(), ms, a: S.now || null, along: far && lo > .97 ? a : null, round: far && lo < .5 }; },     // hold one of the two views instead of following the scroll
    render(now) {
      api.resize(); if (!S.W || !S.H) return; const r = S.rect, w = Math.max(2, r.w * S.dpr), h = Math.max(2, Math.round(r.h * S.dpr)), y = S.H - Math.round(r.y * S.dpr) - h, a = w / h, fit = { a, k: w / S.W, o: (2 * r.x * S.dpr + w) / S.W - 1, from: Math.min(S.W - 2, Math.round(S.cover * S.dpr)) };
      inkMix += (inkOn - inkMix) * .16; if (Math.abs(inkOn - inkMix) < .004) inkMix = inkOn;
      let c = pose(S.view ? VIEW[S.view] : S.s, a);
      if (S.from) { const t = clamp((now - S.from.t) / S.from.ms); if (t >= 1 || !S.from.a) S.from = null; else { const e = ease(t), b = S.from.a, up = Math.sin(e * Math.PI) * .18; if (S.from.along) { const to = S.view ? VIEW[S.view] : S.s; c = pose(S.from.along + (to - S.from.along) * e, a); c.dark = 0; c.out = true; }   // between the back and looking down: over the shoulder, the way you came
        else if (S.from.round) { const at = p => Math.atan2(p[0], p[2]), r = Math.hypot(b.p[0], b.p[2]) * (1 - e) + Math.hypot(c.p[0], c.p[2]) * e, th = at(b.p) * (1 - e) + at(c.p) * e, sn = Math.sin(th), cs = Math.cos(th); c = { ...c, p: [sn * r, b.p[1] * (1 - e) + c.p[1] * e, cs * r], q: look([-sn, 0, -cs], [0, 1, 0]), f: b.f + (c.f - b.f) * e, ex: b.ex + (c.ex - b.ex) * e, er: b.er + (c.er - b.er) * e, sh: shift(b.sh, c.sh, e), dark: 0, out: true }; }   // from the front to the back: walk around it
        else { c = { p: V3.mix(b.p, c.p, e), q: slerp(b.q, c.q, e), f: b.f + (c.f - b.f) * e, ex: b.ex + (c.ex - b.ex) * e, er: b.er + (c.er - b.er) * e, sh: shift(b.sh, c.sh, e), dark: 0, out: true }; c.p[1] += up; c.p[2] += up * .5; } } }
      S.now = { p: c.p.slice(), q: c.q.slice(), f: c.f, ex: c.ex, er: c.er, sh: c.sh };
      S.px += (S.tpx - S.px) * .06; S.py += (S.tpy - S.py) * .06; const right = rot(c.q, [1, 0, 0]), upv = rot(c.q, [0, 1, 0]), k = S.view === 'mine' || S.s > .8 ? .022 : S.s < .12 ? .10 : .012;
      c.p = [0, 1, 2].map(i => c.p[i] + (right[i] * S.px - upv[i] * S.py) * k); const yaw = -S.px * k * .36, pit = S.py * k * .36; c.q = mul(c.q, [Math.sin(pit / 2), Math.sin(-yaw / 2), 0, 1]);
      draw(c, 0, y, S.W, h, now, false, fit);
    },
    busy: () => !!S.from || Math.abs(inkOn - inkMix) > .003 || Math.abs(S.tpx - S.px) > .002 || Math.abs(S.tpy - S.py) > .002,
    // a still picture of the shirt, any size, as others see it (front) or as the wearer does (mine)
    still(v, w, h, lift = 0, o = {}) {
      const f = gl.createFramebuffer(), c0 = gl.createRenderbuffer(), d0 = gl.createRenderbuffer(), n = Math.min(4, gl.getParameter(gl.MAX_SAMPLES)); gl.bindRenderbuffer(gl.RENDERBUFFER, c0); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, n, gl.RGBA8, w, h); gl.bindRenderbuffer(gl.RENDERBUFFER, d0); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, n, gl.DEPTH_COMPONENT24, w, h);
      gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, c0); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, d0);
      const m0 = inkMix, b0 = S.box, t0 = S.tight; inkMix = inkOn; S.box = o.box || null; S.tight = !!o.tight; const c = pose(VIEW[v], w / h); if (o.f) c.f = o.f; S.box = b0; S.tight = t0; if (lift) c.p[1] -= lift; draw(c, 0, 0, w, h, 0, true); inkMix = m0;
      const g = gl.createFramebuffer(), t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, g); gl.framebufferTexture2D(gl.DRAW_FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); gl.disable(gl.SCISSOR_TEST); gl.bindFramebuffer(gl.READ_FRAMEBUFFER, f); gl.blitFramebuffer(0, 0, w, h, 0, 0, w, h, gl.COLOR_BUFFER_BIT, gl.NEAREST);
      const px = new Uint8Array(w * h * 4); gl.bindFramebuffer(gl.FRAMEBUFFER, g); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.deleteFramebuffer(f); gl.deleteFramebuffer(g); gl.deleteTexture(t); gl.deleteRenderbuffer(c0); gl.deleteRenderbuffer(d0);
      const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const q = cv.getContext('2d'), I = q.createImageData(w, h); for (let r = 0; r < h; r++) I.data.set(px.subarray((h - 1 - r) * w * 4, (h - r) * w * 4), r * w * 4); q.putImageData(I, 0, 0); return cv;
    },
  };
  function mul(a, b) { return [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]]; }
  onReady && onReady(api); return api;
}
