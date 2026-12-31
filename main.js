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
`in vec3 N,V,P; in float A; out vec4 o; uniform float glow;
float line(float v,float w){ float d=abs(fract(v-.5)-.5)/fwidth(v); return 1.-smoothstep(w-.5,w+.5,d); }
void main(){
 vec3 n=normalize(N), v=normalize(V); float m=max(0.,-n.x), cp=m*m;
 float key=max(0.,dot(v,normalize(vec3(.35,.8,.45)))), rim=pow(1.-max(0.,v.z),3.);
 float spec=pow(max(0.,dot(v,normalize(vec3(.3,.65,.9)))),40.);
 vec3 col=vec3(.03,.032,.035)+vec3(.3,.31,.32)*key*key+vec3(.3)*rim*.7+vec3(.25)*spec;
 float back=step(.42,P.x+.6)*step(length(P.yz),.985);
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

let yaw = .72, pitch = .24, vy = 0, vp = 0, aoa = 18, target = 18, glow = still.matches ? 1 : 0, time = 0, last = 0, seen = true, raf = 0;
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
  yaw += vy; pitch = Math.max(-1.2, Math.min(1.2, pitch + vp));
  drag = [e.clientX, e.clientY]; wake();
});
['pointerup', 'pointercancel'].forEach(t => cv.addEventListener(t, () => { drag = null; if (still.matches) vy = vp = 0; }));

const use = (s, small, w, h) => {
  gl.useProgram(s.p);
  const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
  gl.uniformMatrix3fv(s.u('view'), false, [cy, -sp * -sy, cp * -sy, 0, cp, sp, sy, -sp * cy, cp * cy]);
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
  if (!drag) { yaw += vy; pitch = Math.max(-1.2, Math.min(1.2, pitch + vp)); vy *= .94; vp *= .94; }
  const r = Math.min(devicePixelRatio, 2), w = Math.round(cv.clientWidth * r), h = Math.round(cv.clientHeight * r);
  if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
  const small = innerWidth <= 820;
  gl.viewport(0, 0, w, h); gl.clearColor(8 / 255, 9 / 255, 10 / 255, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  gl.enable(gl.DEPTH_TEST);
  use(body, small, w, h); gl.uniform1f(body.u('aoa'), -aoa * Math.PI / 180);
  gl.bindVertexArray(bodyV); gl.drawElements(gl.TRIANGLES, idx.length, gl.UNSIGNED_SHORT, 0);
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.depthMask(false);
  use(wind, small, w, h); gl.uniform1f(wind.u('time'), time); gl.uniform1f(wind.u('power'), small ? .5 : .65);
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
