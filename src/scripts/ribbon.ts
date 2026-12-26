// Pita gradien: satu quad penuh, bentuk dan warnanya dihitung di fragment shader.
const VERT = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
const FRAG = `
precision highp float;
uniform vec2 r; uniform float t; uniform float g; // g=1: mode gelap
float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
vec3 pal(float x){
  vec3 a=vec3(1.,.90,.62),b=vec3(1.,.71,.16),c=vec3(.97,.40,.10),d=vec3(.93,.25,.20),e=vec3(1.,.55,.60);
  // sisi kiri pita digelapkan supaya judul terang tetap terbaca
  a=mix(a,vec3(.20,.05,.13),g); b=mix(b,vec3(.55,.10,.10),g);
  x=clamp(x,0.,1.)*4.;
  if(x<1.)return mix(a,b,smoothstep(0.,1.,x));
  if(x<2.)return mix(b,c,smoothstep(0.,1.,x-1.));
  if(x<3.)return mix(c,d,smoothstep(0.,1.,x-2.));
  return mix(d,e,smoothstep(0.,1.,x-3.));}
// satu lembar pita: tepi kiri l, tepi kanan q
vec4 sheet(vec2 u,float l,float q,float seed,float px){
  float w=max(q-l,.001), x=(u.x-l)/w;
  float fold=sin(x*5.2+u.y*2.6+t*.35+seed)*.13+(n(vec2(x*2.2+seed,u.y*1.6-t*.12))-.5)*.34;
  vec3 c=pal(x+fold);
  float grain=n(vec2((x+fold*.4)*150.,u.y*3.+seed))-.5;
  c+=grain*.075;
  c+=.13*pow(.5+.5*sin((x+fold)*9.+seed),6.);
  float a=smoothstep(0.,px*2.5,u.x-l)*(1.-smoothstep(-px*2.5,0.,u.x-q));
  return vec4(clamp(c,0.,1.),a);}
void main(){
  vec2 u=gl_FragCoord.xy/r; u.y=1.-u.y;
  float px=1./r.x, y=u.y, s=sin(t*.22)*.012, k=sin(t*.17+y*2.)*.014;
  float l1=.44+.50*pow(y,1.25)+s+k;
  float q1=1.12-.16*sin(y*3.1);
  vec4 A=sheet(u,l1,q1,0.,px);
  float l2=.70+.34*sin(y*2.5+.2)-.12*y+k;
  float q2=l2+.30*(1.-y)+.07+.05*sin(t*.2);
  vec4 B=sheet(vec2(u.x,y),l2,q2,2.4,px);
  float sh=smoothstep(.07,0.,abs(u.x-l2))*(1.-B.a)*.16;
  A.rgb-=sh*vec3(.5,.8,.7);
  vec3 c=mix(A.rgb,B.rgb,B.a); float a=max(A.a,B.a);
  gl_FragColor=vec4(c*a,a);}
`;

interface Pita {
  gambar: (t: number, gelap?: boolean) => void;
  buang: () => void;
  tampak: boolean;
}

function buat(host: HTMLElement): Pita | null {
  const canvas = host.querySelector('canvas');
  const gl = canvas?.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false });
  if (!canvas || !gl) return null;
  const prog = gl.createProgram()!;
  for (const [jenis, src] of [
    [gl.VERTEX_SHADER, VERT],
    [gl.FRAGMENT_SHADER, FRAG],
  ] as const) {
    const s = gl.createShader(jenis)!;
    gl.shaderSource(s, src);
    gl.compileShader(s);
    gl.attachShader(prog, s);
  }
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.bindAttribLocation(prog, 0, 'p');
  gl.vertexAttribPointer(gl.getAttribLocation(prog, 'p'), 2, gl.FLOAT, false, 0, 0);
  const uR = gl.getUniformLocation(prog, 'r');
  const uT = gl.getUniformLocation(prog, 't');
  const uG = gl.getUniformLocation(prog, 'g');
  return {
    tampak: true,
    buang: () => gl.getExtension('WEBGL_lose_context')?.loseContext(),
    gambar(t, gelap = document.documentElement.dataset.theme === 'dark') {
      const skala = Math.min(devicePixelRatio || 1, 1.5);
      const w = Math.round(host.clientWidth * skala);
      const h = Math.round(host.clientHeight * skala);
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
        gl.viewport(0, 0, w, h);
      }
      gl.uniform2f(uR, w, h);
      gl.uniform1f(uT, t);
      gl.uniform1f(uG, gelap ? 1 : 0);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
  };
}

/** Pita versi terang sebagai data URL PNG, untuk ekspor JPG. Kosong kalau WebGL tidak ada. */
export function pitaPNG(lebar: number, tinggi: number): string {
  const host = document.createElement('div');
  const canvas = document.createElement('canvas');
  // digambar 2x karena ekspornya juga berskala 2
  host.style.cssText = `position:fixed;left:-9999px;top:0;width:${lebar * 2}px;height:${tinggi * 2}px`;
  host.append(canvas);
  document.body.append(host);
  const p = buat(host);
  p?.gambar(8, false);
  const url = p ? canvas.toDataURL('image/png') : '';
  p?.buang();
  host.remove();
  return url;
}

let terpasang = false;
export function pasangPita() {
  if (terpasang) return;
  terpasang = true;

  const pita: Pita[] = [];
  let jeda = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let raf = 0;
  let waktu = 8;
  let lalu = 0;

  const semua = () => pita.forEach((p) => p.gambar(waktu));
  const putar = (now: number) => {
    waktu += Math.min((now - lalu) / 1000, 0.05);
    lalu = now;
    pita.forEach((p) => p.tampak && p.gambar(waktu));
    raf = requestAnimationFrame(putar);
  };
  const atur = () => {
    cancelAnimationFrame(raf);
    if (!jeda && pita.some((p) => p.tampak)) {
      lalu = performance.now();
      raf = requestAnimationFrame(putar);
    }
  };

  document.querySelectorAll<HTMLElement>('.gm-ribbon').forEach((host) => {
    const p = buat(host);
    if (!p) {
      host.classList.add('flat');
      return;
    }
    pita.push(p);
    new ResizeObserver(() => p.gambar(waktu)).observe(host);
    if ('diam' in host.dataset) {
      p.tampak = false;
      return;
    }
    new IntersectionObserver(([e]) => {
      p.tampak = e.isIntersecting;
      atur();
    }).observe(host);
  });
  semua();
  atur();
  // gambar ulang pita yang diam saat tema diganti
  new MutationObserver(semua).observe(document.documentElement, { attributeFilter: ['data-theme'] });

  const tombol = document.querySelector<HTMLButtonElement>('.gm-motion');
  if (tombol) {
    if (!pita.length) tombol.hidden = true;
    const label = () => {
      tombol.setAttribute('aria-pressed', String(jeda));
      tombol.setAttribute('aria-label', jeda ? 'Putar animasi latar' : 'Jeda animasi latar');
    };
    label();
    tombol.addEventListener('click', () => {
      jeda = !jeda;
      label();
      atur();
    });
  }
}
