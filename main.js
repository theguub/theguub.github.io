(() => {
const $ = s => document.querySelector(s);
const still = matchMedia('(prefers-reduced-motion:reduce)');

/* Header and current section */
const header = $('header');
const onScroll = () => header.classList.toggle('solid', scrollY > innerHeight * .8);
addEventListener('scroll', onScroll, {passive: true}); onScroll();
const links = [...document.querySelectorAll('nav a')];
const spy = new IntersectionObserver(es => es.forEach(e => {
  const a = links.find(l => l.hash === '#' + e.target.id);
  if (e.isIntersecting) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
}), {rootMargin: '-45% 0px -54% 0px'});
document.querySelectorAll('section').forEach(s => spy.observe(s));

/* Heat pump cycle */
const stages = [
  'The compressor raises the refrigerant’s pressure and temperature.',
  'The refrigerant condenses and gives its heat to the cabin.',
  'A valve drops the pressure, which cools the refrigerant.',
  'The cold refrigerant evaporates and absorbs heat from outside air.'];
const legs = document.querySelectorAll('.leg'), btns = document.querySelectorAll('.steps button');
const pick = i => {
  legs.forEach((l, j) => l.classList.toggle('on', i === j));
  btns.forEach((b, j) => b.setAttribute('aria-pressed', i === j));
  $('#stage').textContent = stages[i];
};
btns.forEach((b, i) => b.addEventListener('click', () => pick(i)));
pick(0);

/* Generated tomography slice */
{
  let seed = 7;
  const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const c = $('#ct'), g = c.getContext('2d'), N = 320, img = g.createImageData(N, N);
  const blobs = Array.from({length: 420}, (_, i) => {
    const a = rnd() * 6.283, q = Math.sqrt(rnd()) * 138;
    return {x: 160 + q * Math.cos(a), y: 160 + q * Math.sin(a), z: rnd() * 320, r: i < 260 ? 6 + rnd() * 16 : 5 + rnd() * 13, v: i < 260 ? 115 + rnd() * 75 : 14, w: i < 260 ? .2 : .07, h: rnd() * 6.283};
  });
  const noise = Float32Array.from({length: N * N}, () => (rnd() - .5) * 20);
  const draw = () => {
    const z = $('#slice').value * 3.2, f = new Float32Array(N * N);
    for (let y = 0, i = 0; y < N; y++) for (let x = 0; x < N; x++, i++) f[i] = Math.hypot(x - 160, y - 160) < 150 ? 88 : 8;
    for (const b of blobs) {
      const r2 = b.r * b.r - (b.z - z) ** 2;
      if (r2 <= 0) continue;
      const r = Math.sqrt(r2);
      const m = r * 1.35;
      for (let y = Math.max(0, b.y - m | 0); y <= Math.min(N - 1, b.y + m + 1); y++)
        for (let x = Math.max(0, b.x - m | 0); x <= Math.min(N - 1, b.x + m + 1); x++) {
          const t = Math.atan2(y - b.y, x - b.x), e = r * (1 + b.w * (Math.sin(2 * t + b.h) + .6 * Math.sin(3 * t + b.h * 2.7) + .3 * Math.sin(5 * t + b.h * 4)));
          const k = Math.min(1, Math.max(0, e - Math.hypot(x - b.x, y - b.y)) / 1.5), i = y * N + x;
          if (Math.hypot(x - 160, y - 160) < 149) f[i] += (b.v - f[i]) * k;
        }
    }
    for (let i = 0; i < N * N; i++) { const v = f[i] + noise[i]; img.data.set([v, v, v, 255], i * 4); }
    g.putImageData(img, 0, 0);
    $('#sliceOut').textContent = $('#slice').value + '%';
  };
  $('#slice').addEventListener('input', draw);
  draw();
}

/* Exhaust manifold: simplified model of convection, restrained thermal expansion and 316 stainless yield */
{
  const c = $('#manifold'), g = c.getContext('2d'), W = 560, H = 280, tops = [110, 200, 290, 380], ends = [230, 290, 370, 440], bends = [110, 200, 290, 380];
  const runs = tops.map((x, i) => {
    const p = [];
    for (let t = 0; t <= 6; t++) p.push([x, 50 + t * 10]);
    for (let t = 1; t <= 20; t++) { const u = t / 20, v = 1 - u; p.push([v * v * x + 2 * u * v * bends[i] + u * u * ends[i], v * v * 110 + 2 * u * v * 190 + u * u * 200]); }
    for (let t = 1; t <= 6; t++) p.push([ends[i] + (470 - ends[i]) * t / 6, 200]);
    return p;
  });
  const spots = [[226, 182, 30, .5], [304, 182, 30, .58], [386, 180, 30, .66], [130, 165, 34, .3], ...tops.map(x => [x, 52, 24, .42]), [468, 200, 24, .22]];
  const base = new Float32Array((W + 1) * (H + 1));
  let top = 0;
  for (let y = 0, i = 0; y <= H; y++) for (let x = 0; x <= W; x++, i++) {
    base[i] = .34 + spots.reduce((a, [sx, sy, r, k]) => a + k * Math.exp(-((x - sx) ** 2 + (y - sy) ** 2) / (2 * r * r)), 0);
    top = Math.max(top, y < 200 ? base[i] : 0);
  }
  for (let i = 0; i < base.length; i++) base[i] = Math.min(1, base[i] / top);
  const yields = [[293, 207], [373, 178], [473, 145], [573, 127], [673, 115], [773, 108], [900, 100]];
  const strength = T => { let i = 1; while (i < yields.length - 1 && T > yields[i][0]) i++; const [a, b] = yields[i - 1], [d, e] = yields[i]; return b + (e - b) * (T - a) / (d - a); };
  const stops = [[0, 58, 70, 78], [.35, 92, 74, 68], [.65, 176, 72, 36], [.9, 240, 112, 58], [1, 255, 150, 90], [1.8, 255, 238, 220]];
  const tint = u => { let i = 1; while (i < stops.length - 1 && u > stops[i][0]) i++; const a = stops[i - 1], b = stops[i], t = Math.min(1, Math.max(0, (u - a[0]) / (b[0] - a[0]))); return [1, 2, 3].map(k => a[k] + (b[k] - a[k]) * t); };
  const field = document.createElement('canvas'); field.width = W; field.height = H;
  const fg = field.getContext('2d'), img = fg.createImageData(W, H), skin = document.createElement('canvas'); skin.width = W * 2; skin.height = H * 2;
  const sg = skin.getContext('2d');
  let s = {}, off = 0, prev = 0, id = 0, vis = false;
  const move = ([x, y], k) => { const d = (y - 50) / 150; return [x + k * 30 * d * Math.abs(d) * (x - 110) / 360, y + k * 20 * d]; };
  const trace = (q, p, k) => { q.beginPath(); p.forEach((a, i) => q[i ? 'lineTo' : 'moveTo'](...move(a, k))); };
  const flange = (q, k) => { const [x, y] = move([470, 200], k); q.strokeRect(80, 38, 330, 12); q.strokeRect(x, y - 28, 12, 56); };
  const solve = () => {
    const flow = $('#flow').value / 100, gas = +$('#gas').value, hot = 120 * flow ** .8, wall = 293 + (gas - 293) * hot / (hot + 25);
    const stress = .12 * 193e3 * 16e-6 * (wall - 293) + 15 * flow * flow, use = stress / strength(wall);
    s = {flow, gas, use, k: (wall - 293) / 500};
    for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i += 4) {
      const d = (y - 50) / 150, X = Math.max(0, Math.min(W, x - s.k * 30 * d * Math.abs(d) * (x - 110) / 360 + .5 | 0)), Y = Math.max(0, Math.min(H, y - s.k * 20 * d + .5 | 0));
      const u = Math.floor(base[Y * (W + 1) + X] * use * 14) / 14, t = tint(u);
      img.data[i] = t[0]; img.data[i + 1] = t[1]; img.data[i + 2] = t[2]; img.data[i + 3] = 255;
    }
    fg.putImageData(img, 0, 0);
    sg.setTransform(2, 0, 0, 2, 0, 0); sg.globalCompositeOperation = 'source-over'; sg.clearRect(0, 0, W, H);
    sg.lineWidth = 32; runs.forEach(p => { trace(sg, p, s.k); sg.stroke(); });
    sg.globalCompositeOperation = 'source-in'; sg.drawImage(field, 0, 0);
    $('#flowOut').textContent = $('#flow').value + '%'; $('#gasOut').textContent = gas + ' K';
    $('#wall').textContent = Math.round(wall) + ' K'; $('#peak').textContent = Math.round(stress) + ' MPa'; $('#share').textContent = Math.round(use * 100) + '%';
    $('#mark').style.left = Math.min(100, use / 1.8 * 100) + '%';
    const v = use >= 1 ? 'Above yield. The metal would bend permanently.' : use > .75 ? 'Close to yield. There is little margin left.' : 'Below yield. The metal springs back when it cools.';
    if ($('#verdict').textContent !== v) $('#verdict').textContent = v;
    paint();
  };
  const paint = () => {
    g.setTransform(2, 0, 0, 2, 0, 0); g.clearRect(0, 0, W, H); g.lineJoin = 'round';
    g.strokeStyle = '#f1f1ee'; g.lineWidth = 35; runs.forEach(p => { trace(g, p, s.k); g.stroke(); });
    g.drawImage(skin, 0, 0, W, H);
    const w = 1.5 + s.flow * 2.5;
    [['rgba(8,9,10,.75)', w + 3], ['#fff', w]].forEach(([col, lw]) => {
      g.strokeStyle = col; g.lineWidth = lw; g.setLineDash([10, 22]); g.lineDashOffset = -off; runs.forEach(p => { trace(g, p, s.k); g.stroke(); });
    });
    g.setLineDash([3, 4]); g.strokeStyle = '#8b8f91'; g.lineWidth = 1; flange(g, 0);
    g.setLineDash([]); g.strokeStyle = '#f1f1ee'; g.lineWidth = 1.5; flange(g, s.k);
  };
  const loop = now => { id = 0; const dt = Math.min(.05, (now - prev) / 1000); prev = now; off = (off + dt * (12 + 190 * s.flow)) % 32; paint(); go(); };
  const go = () => { if (!id && vis && !document.hidden && !still.matches) id = requestAnimationFrame(loop); };
  new IntersectionObserver(([e]) => { vis = e.isIntersecting; go(); }).observe(c);
  document.addEventListener('visibilitychange', go);
  ['#flow', '#gas'].forEach(q => $(q).addEventListener('input', solve));
  solve();
}

/* Reentry capsule */
const cv = $('#capsule'), gl = cv.getContext('webgl2', {antialias: true, alpha: false});
if (!gl) { cv.hidden = true; return; }

// Profile: spherical nose, rounded shoulder, conical backshell. Each entry is [x, r, nx, nr].
const Rn = 2.2, rs = .1, pm = Math.asin((1 - rs) / (Rn - rs)), pe = 123 * Math.PI / 180, prof = [];
for (let i = 0; i <= 40; i++) { const p = pm * i / 40; prof.push([Rn - Rn * Math.cos(p), Rn * Math.sin(p), -Math.cos(p), Math.sin(p)]); }
const tx = Rn - (Rn - rs) * Math.cos(pm);
for (let i = 1; i <= 16; i++) { const p = pm + (pe - pm) * i / 16; prof.push([tx - rs * Math.cos(p), 1 - rs + rs * Math.sin(p), -Math.cos(p), Math.sin(p)]); }
const [ex, er, enx, enr] = prof.at(-1), slope = Math.sin(pe) / -Math.cos(pe), rt = .3;
for (let i = 1; i <= 12; i++) { const r = er + (rt - er) * i / 12; prof.push([ex + (er - r) * slope, r, enx, enr]); }
const xt = prof.at(-1)[0];
prof.push([xt, rt, 1, 0], [xt, 0, 1, 0]);

const M = 128, mesh = [], idx = [];
prof.forEach(([x, r, nx, nr]) => {
  for (let j = 0; j <= M; j++) { const t = j / M * 2 * Math.PI, c = Math.cos(t), s = Math.sin(t); mesh.push(x - .6, r * c, r * s, nx, nr * c, nr * s, j / M); }
});
for (let i = 0; i < prof.length - 1; i++) for (let j = 0; j < M; j++) { const a = i * (M + 1) + j, b = a + M + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }

// Newtonian lift to drag, summed over the surface that faces the flow.
const liftToDrag = a => {
  let L = 0, D = 0;
  for (let i = 0; i < prof.length - 1; i++) {
    const p = prof[i], q = prof[i + 1], ds = Math.hypot(q[0] - p[0], q[1] - p[1]) * (p[1] + q[1]) / 2;
    const nx = (p[2] + q[2]) / 2, nr = (p[3] + q[3]) / 2;
    for (let j = 0; j < 72; j++) {
      const ny = nr * Math.cos(j * Math.PI / 36), X = nx * Math.cos(a) - ny * Math.sin(a), Y = nx * Math.sin(a) + ny * Math.cos(a);
      if (X < 0) { D -= X * X * X * ds; L -= X * X * Y * ds; }
    }
  }
  return Math.abs(L / D);
};

const prog = (v, f) => {
  const p = gl.createProgram();
  [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]].forEach(([t, s]) => {
    const o = gl.createShader(t); gl.shaderSource(o, '#version 300 es\nprecision highp float;\n' + s); gl.compileShader(o);
    if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(o));
    gl.attachShader(p, o);
  });
  gl.linkProgram(p);
  return {p, u: n => gl.getUniformLocation(p, n)};
};
const proj = `uniform mat3 view; uniform vec2 scale, shift; const float D=7.;
vec4 project(vec3 w){ vec3 e=view*w; float z=D-e.z; return vec4(e.xy*scale*D+shift*z, (z-6.)/4.*z, z); }`;
const body = prog(`layout(location=0) in vec3 pos; layout(location=1) in vec3 nor; layout(location=2) in float ang;
uniform float aoa; ${proj} out vec3 N,V; out vec3 P; out float A;
void main(){ float c=cos(aoa),s=sin(aoa); mat3 R=mat3(c,s,0,-s,c,0,0,0,1); N=R*nor; V=view*N; P=pos; A=ang; gl_Position=project(R*pos); }`,
`in vec3 N,V,P; in float A; out vec4 o; uniform float glow; uniform vec3 sunV,earthV;
float line(float v,float w){ float d=abs(fract(v-.5)-.5)/fwidth(v); return 1.-smoothstep(w-.5,w+.5,d); }
void main(){
 vec3 n=normalize(N), v=normalize(V); float m=max(0.,-n.x), cp=m*m;
 float key=max(0.,dot(v,normalize(vec3(.35,.8,.45)))), rim=pow(1.-max(0.,v.z),3.);
 float spec=pow(max(0.,dot(v,normalize(vec3(.3,.65,.9)))),40.);
 float sun=max(0.,dot(v,sunV)), shine=max(0.,dot(v,earthV)*.6+.4);
 vec3 col=vec3(.035,.037,.04)+vec3(.13)*key*key+vec3(.3,.295,.28)*sun+vec3(.05,.09,.15)*shine+vec3(.2,.24,.3)*rim*.6+vec3(.1)*spec;
 float back=step(.42,P.x+.6)*step(length(P.yz),.985)*step(P.x+.6,${(xt - .004).toFixed(4)});
 float seams=max(line(A*16.,.6),line((P.x+.6)*3.2,.6))*back;
 col*=1.-.55*seams;
 float t=smoothstep(.25,1.,cp);
 vec3 heat=mix(vec3(.16,.025,.01),vec3(.94,.36,.14),smoothstep(0.,.75,t));
 heat=mix(heat,vec3(1.,.9,.79),smoothstep(.72,1.,t));
 float on=smoothstep(.1,.5,cp)*glow;
 col=mix(col,heat*(.82+.18*max(0.,v.z)),on);
 col*=1.-.3*line(cp*20.,.5)*on;
 o=vec4(col,1.);
}`);
const wind = prog(`layout(location=0) in vec4 pos; ${proj} out float X,S; void main(){ X=pos.x; S=pos.w; gl_Position=project(pos.xyz); }`,
`in float X,S; out vec4 o; uniform float time,glow,power; void main(){ float d=fract(X*.35-time*.55+S); float a=smoothstep(.55,1.,d)*smoothstep(-5.,-2.8,X)*(1.-smoothstep(-1.7,-.75,X)); o=vec4(vec3(.5,.52,.54)*a*glow*power,1.); }`);

// Earth image: NASA Blue Marble (public domain).
// Solar system. Bodies sit at infinity, so nothing can clip into the capsule. Sizes are not to scale.
const mul = (m, [x, y, z]) => [m[0] * x + m[3] * y + m[6] * z, m[1] * x + m[4] * y + m[7] * z, m[2] * x + m[5] * y + m[8] * z];
const mulT = (m, [x, y, z]) => [m[0] * x + m[1] * y + m[2] * z, m[3] * x + m[4] * y + m[5] * z, m[6] * x + m[7] * y + m[8] * z];
const norm = a => { const l = Math.hypot(...a); return a.map(c => c / l); };
const turn = (a, b, m) => { // rotate m by yaw a, then pitch b, about the screen axes
  const ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b), R = [ca, sb * sa, -cb * sa, 0, cb, sb, sa, -sb * ca, cb * ca];
  const c = [0, 3, 6].map(i => mul(R, m.slice(i, i + 3)));
  const x = norm(c[0]), d = x[0] * c[1][0] + x[1] * c[1][1] + x[2] * c[1][2], y = norm(c[1].map((v, i) => v - d * x[i]));
  return [...x, ...y, x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]];
};
let view = turn(.72, .24, [1, 0, 0, 0, 1, 0, 0, 0, 1]);
const home = view;
const bodies = [ // name, direction in the opening view, angular radius in degrees
  ['Sun', [.85, .3, -.5], 4.5], ['Neptune', [-.3, -.55, .8], 7], ['Uranus', [.5, .1, .95], 7], ['Saturn', [.1, .55, .9], 10],
  ['Jupiter', [-1, .35, .15], 15], ['Mars', [-.5, .75, -.5], 6.5], ['Venus', [.9, .55, .35], 6], ['Mercury', [.95, .05, .25], 4],
  ['Moon', [-.62, -0.181, -1], 4.5], ['Earth', [-.2, -.77, -.64], 40]
].map(([name, d, a]) => ({name, dir: mulT(home, norm(d)), rad: Math.sin(a * Math.PI / 180)}));
const sunDir = bodies[0].dir, earthDir = bodies[9].dir;
const sky = prog(`out vec2 q; void main(){ q=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.); gl_Position=vec4(q,0.,1.); }`,
`in vec2 q; out vec4 o; uniform mat3 view; uniform vec2 shift; uniform float fov,aspect,px,ready,time; uniform vec4 B[10]; uniform sampler2D map;
float hash(vec3 p){ p=fract(p*vec3(.1031,.1030,.0973)); p+=dot(p,p.yxz+33.33); return fract((p.x+p.y)*p.z); }
float noise(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
 return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),
  mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z); }
float fbm(vec3 p){ float s=0.,a=.5; for(int i=0;i<5;i++){ s+=a*noise(p); p=p*2.03+7.1; a*=.5; } return s; }
vec3 skin(int i,vec3 n){
 if(i==1) return mix(vec3(.16,.3,.66),vec3(.3,.48,.82),smoothstep(.35,.65,fbm(n*vec3(1.5,7.,1.5))));
 if(i==2) return mix(vec3(.5,.73,.78),vec3(.62,.82,.84),n.y*.5+.5);
 if(i==3) return mix(vec3(.62,.51,.34),vec3(.86,.77,.58),fbm(vec3(n.y*9.,n.xz*.4)));
 if(i==4){ float y=n.y+(fbm(n*5.)-.5)*.07, b=noise(vec3(y*11.,3.,1.))*.65+noise(vec3(y*27.,8.,2.))*.35;
  vec3 c=mix(vec3(.5,.31,.2),vec3(.87,.79,.67),smoothstep(.25,.7,b));
  return c*(.82+.3*fbm(n*vec3(7.,26.,7.))); }
 if(i==5) return mix(mix(vec3(.36,.17,.1),vec3(.76,.4,.23),smoothstep(.3,.62,fbm(n*2.6+4.))),vec3(.9,.86,.82),smoothstep(.9,.95,n.y+.05*fbm(n*9.)));
 if(i==6) return mix(vec3(.72,.6,.4),vec3(.92,.84,.66),fbm(n*vec3(2.,5.,2.)));
 float m=fbm(n*(i==7?6.:3.2)+9.), f=noise(n*24.);
 return vec3(.62,.6,.57)*(.38+.75*smoothstep(.3,.62,m)+.16*f);
}
void main(){
 vec2 s=(q-shift)*vec2(aspect,1.)*fov; float k0=dot(s,s); // stereographic, so every sphere stays a circle on screen
 vec3 d=normalize(transpose(view)*vec3(s*4.,k0-4.)), L=B[0].xyz, col=vec3(8.,9.,10.)/255.;
 vec3 g=d*70., id=floor(g); float h=hash(id);
 if(h>.955){ vec3 c=normalize(id+.35+.3*vec3(hash(id+5.),hash(id+9.),hash(id+13.))); col+=(.12+.5*fract(h*917.))*smoothstep(1.5*px,.3*px,length(d-c)); }
 float su=acos(clamp(dot(d,L),-1.,1.));
 col+=vec3(1.,.9,.76)*(.35*exp(-su*9.)+.6*exp(-su*34.));
 col=mix(col,vec3(1.,.97,.91),1.-smoothstep(B[0].w-px,B[0].w+px,su));
 for(int i=1;i<10;i++){
  vec3 c=B[i].xyz; float R=B[i].w, b=dot(d,c); if(b<=0.) continue;
  float p=sqrt(max(0.,1.-b*b)), reach=i==3?2.4:i==9?1.3:1.1; if(p>R*reach) continue;
  float cov=1.-smoothstep(R-px,R+px,p), t=b-sqrt(max(0.,R*R-p*p)); vec3 n=normalize(d*t-c);
  float lam=dot(n,L), day=smoothstep(-.06,.5,lam)*max(lam,.0)+.006, facing=max(0.,-dot(n,d));
  if(i==9){
   // Atmosphere outside the disc fades to nothing and only glows on the sunlit side.
   vec3 out_=normalize(d*b-c); float lit=smoothstep(-.35,.45,dot(out_,L)), a=exp(-max(0.,p-R)/R*26.)*lit;
   col=mix(col,vec3(.24,.5,.95),a*.62*step(R-px,p)*smoothstep(1.3,1.12,p/R));
   vec3 k=vec3(dot(n,normalize(vec3(.92,.0,-.39))),n.y*.92+n.z*.36,0.); k.z=dot(n,cross(normalize(vec3(.92,0.,-.39)),vec3(0.,.92,.36)));
   k=normalize(k);
   vec2 uv=vec2(fract(atan(k.x,k.z)/6.28318+.30)*.996+.001,acos(clamp(k.y,-1.,1.))/3.14159);
   vec3 e=mix(vec3(.02,.06,.16),pow(textureLod(map,uv,clamp(-log2(max(facing,.04))-.3,0.,4.)).rgb,vec3(1.15)),ready);
   float ocean=smoothstep(.02,.12,e.b-e.r);
   vec3 w=k*3.2; float cl=smoothstep(.5,.78,fbm(w+1.6*fbm(w*1.4+time*.004)+vec3(time*.003,0.,0.)));
   e=mix(e*.95,vec3(.78,.81,.85),cl*.8);
   float sp=pow(max(0.,dot(reflect(d,n),L)),30.)*ocean*(1.-cl)*.35;
   vec3 s=e*day*.85+vec3(1.,.85,.65)*sp*step(0.,lam);
   float haze=pow(1.-facing,3.);
   s+=vec3(.2,.45,.95)*haze*smoothstep(-.25,.5,lam)*.75;
   col=mix(col,s,cov);
  } else {
   if(i==3){
    vec3 k=normalize(vec3(.32,.88,.2)); float tr=dot(c,k)/dot(d,k); vec3 rp=d*tr-c; float rr=length(rp)/R;
    float ring=smoothstep(1.25,1.29,rr)*smoothstep(2.3,2.26,rr)*(.35+.65*noise(vec3(rr*22.,1.,1.)))*(1.-.85*smoothstep(.04,.02,abs(rr-1.98)));
    float al=dot(rp,L), shade=al<0.&&length(rp-L*al)<R?.12:1.; vec3 rc=vec3(.82,.73,.58)*shade*.75;
    if(tr>t) col=mix(col,rc,ring*step(0.,tr));
    col=mix(col,skin(i,n)*day*.95,cov);
    if(tr<=t) col=mix(col,rc,ring*step(0.,tr));
   } else col=mix(col,skin(i,n)*day*(i==8?1.1:.95),cov);
  }
 }
 o=vec4(col+(hash(vec3(gl_FragCoord.xy,1.))-.5)/255.,1.);
}`);
const skyV = gl.createVertexArray();
const map = gl.createTexture(); let ready = 0, haveMap = false;
const pic = new Image();
pic.onload = () => {
  gl.bindTexture(gl.TEXTURE_2D, map); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, pic); gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  haveMap = true; wake();
};
pic.src = 'img/earth.jpg';
const names = bodies.map(b => { const e = document.createElement('span'); e.textContent = b.name; $('#names').append(e); return e; });
const label = (small, fov, aspect, sx, sy) => {
  const W = cv.clientWidth, H = cv.clientHeight, floor = $('.hero-foot').offsetTop;
  bodies.forEach((b, i) => {
    const e = mul(view, b.dir), z = -e[2]; let on = z > -.2 && i !== 9, x, y;
    if (on) {
      const m = 2 / (1 + z) / fov, cx = e[0] * m / aspect + sx, cy = e[1] * m + sy, k = b.rad * (i === 3 ? 1.5 : 1) * m * H / 2;
      x = (cx + 1) / 2 * W; y = (1 - cy) / 2 * H - k - 26;
      const dx = x - (sx + 1) / 2 * W, dy = y - (1 - sy) / 2 * H;
      on = x > 40 && x < W - 40 && y > 70 && y < floor - 24 && Math.hypot(dx, dy) > H * (small ? .2 : .3);
    }
    names[i].style.opacity = on ? 1 : 0;
    if (on) names[i].style.transform = `translate(${x}px,${y}px) translateX(-50%)`;
  });
};

// Freestream lines stay straight until they reach the bow shock.
const wl = [];
for (let y = -5; y <= 5; y++) for (let z = -5; z <= 5; z++) {
  const Y = y * .3, Z = z * .3, r2 = Y * Y + Z * Z;
  if (r2 > 2.4) continue;
  const s = Math.abs(Math.sin(y * 12.99 + z * 78.23) * 43758.5) % 1, end = -.86 + r2 * .3;
  for (let i = 0; i < 24; i++) wl.push(-5 + (end + 5) * i / 24, Y, Z, s, -5 + (end + 5) * (i + 1) / 24, Y, Z, s);
}

const vao = (data, attrs, stride) => {
  const a = gl.createVertexArray(); gl.bindVertexArray(a);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW);
  attrs.forEach(([n, off], i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, stride * 4, off * 4); });
  return a;
};
const bodyV = vao(mesh, [[3, 0], [3, 3], [1, 6]], 7);
gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(idx), gl.STATIC_DRAW);
const windV = vao(wl, [[4, 0]], 4);

let vy = 0, vp = 0, aoa = 18, target = 18, glow = still.matches ? 1 : 0, time = 0, last = 0, seen = true, raf = 0;
const slider = $('#aoa');
$('.control').hidden = false;
const setAoa = () => {
  target = +slider.value;
  $('#aoaOut').textContent = target + '°';
  $('#ld').textContent = liftToDrag(target * Math.PI / 180).toFixed(2);
  wake();
};
slider.addEventListener('input', setAoa);

let drag = null;
cv.addEventListener('pointerdown', e => { drag = [e.clientX, e.clientY]; vy = vp = 0; cv.setPointerCapture(e.pointerId); });
cv.addEventListener('pointermove', e => {
  if (!drag) return;
  vy = (e.clientX - drag[0]) * .006; vp = (e.clientY - drag[1]) * .006;
  view = turn(vy, vp, view);
  drag = [e.clientX, e.clientY]; wake();
});
['pointerup', 'pointercancel'].forEach(t => cv.addEventListener(t, () => { drag = null; if (still.matches) vy = vp = 0; }));

cv.addEventListener('keydown', e => {
  const k = {ArrowLeft: [-.12, 0], ArrowRight: [.12, 0], ArrowUp: [0, -.12], ArrowDown: [0, .12]}[e.key];
  if (k) { e.preventDefault(); view = turn(k[0], k[1], view); wake(); }
});

const use = (s, small, w, h) => {
  gl.useProgram(s.p);
  gl.uniformMatrix3fv(s.u('view'), false, view);
  const k = small ? Math.min(.62 * w / h, .36) : Math.min(.46, .3 * w / h);
  gl.uniform2f(s.u('scale'), k * h / w, k);
  gl.uniform2f(s.u('shift'), small ? .08 : .2, small ? .42 : .3);
  gl.uniform1f(s.u('glow'), glow);
};
const frame = now => {
  raf = 0;
  const gap = last ? Math.min(.25, (now - last) / 1000) : .016, dt = Math.min(.05, gap); last = now;
  if (still.matches) { aoa = target; glow = 1; }
  else { time += dt; aoa += (target - aoa) * Math.min(1, dt * 7); glow = Math.min(1, glow + gap * 1.1); }
  if (!drag && Math.abs(vy) + Math.abs(vp) > 1e-5) { view = turn(vy, vp, view); vy *= .94; vp *= .94; }
  const r = Math.min(devicePixelRatio, 2), w = Math.round(cv.clientWidth * r), h = Math.round(cv.clientHeight * r);
  if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
  const small = innerWidth <= 820;
  gl.viewport(0, 0, w, h); gl.clearColor(8 / 255, 9 / 255, 10 / 255, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  const fov = small ? .9 : .72, sx = small ? .08 : .2, sy = small ? .42 : .3;
  ready = still.matches ? +haveMap : Math.min(1, ready + haveMap * gap * 1.5);
  gl.disable(gl.DEPTH_TEST); gl.useProgram(sky.p); gl.uniformMatrix3fv(sky.u('view'), false, view);
  gl.uniform2f(sky.u('shift'), sx, sy); gl.uniform1f(sky.u('fov'), fov); gl.uniform1f(sky.u('aspect'), w / h); gl.uniform1f(sky.u('px'), fov / h * 1.6);
  gl.uniform1f(sky.u('ready'), ready); gl.uniform1f(sky.u('time'), time); gl.uniform4fv(sky.u('B'), bodies.flatMap(b => [...b.dir, b.rad]));
  gl.bindTexture(gl.TEXTURE_2D, map); gl.bindVertexArray(skyV); gl.drawArrays(gl.TRIANGLES, 0, 3);
  label(small, fov, w / h, sx, sy);
  gl.enable(gl.DEPTH_TEST);
  use(body, small, w, h); gl.uniform1f(body.u('aoa'), -aoa * Math.PI / 180);
  gl.uniform3fv(body.u('sunV'), mul(view, sunDir)); gl.uniform3fv(body.u('earthV'), mul(view, earthDir));
  gl.bindVertexArray(bodyV); gl.drawElements(gl.TRIANGLES, idx.length, gl.UNSIGNED_SHORT, 0);
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.depthMask(false);
  use(wind, small, w, h); gl.uniform1f(wind.u('time'), time); gl.uniform1f(wind.u('power'), small ? .35 : .45);
  gl.bindVertexArray(windV); gl.drawArrays(gl.LINES, 0, wl.length / 4);
  gl.depthMask(true); gl.disable(gl.BLEND);
  if (!still.matches) wake();
};
const wake = () => { if (!raf && seen && !document.hidden) raf = requestAnimationFrame(frame); };
new IntersectionObserver(([e]) => { seen = e.isIntersecting; wake(); }).observe(cv);
document.addEventListener('visibilitychange', wake);
addEventListener('resize', wake);
setAoa();
})();
