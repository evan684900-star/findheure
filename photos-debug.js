/* findheure · thèmes « photo » : de vraies photos dont certaines zones bougent (feuilles, eau, nuages, lumière…)
   Chaque photo a un masque à 4 canaux (dessiné ici avec des formes en coordonnées 0-1 de l'image) ;
   chaque canal porte un effet (balancement, courant, vagues, lueur…) calculé par un petit shader WebGL.
   Par-dessus, une couche de particules (neige, feuilles, oiseaux…). Qualité basse ou mouvement réduit : la photo seule, immobile. */
(function () {
  'use strict';
  const FHS = window.FHScenes; if (!FHS) return;
  const { def } = FHS._;
  const DIR = './photos/';

  // ---------- types d'effet (un par canal du masque) ----------
  const T = { sway: 1, flow: 2, waves: 3, glow: 4, bend: 5, breathe: 6, twinkle: 7, blink: 8, swirl: 9, surge: 10, flap: 11 };

  const VS = 'attribute vec2 p;varying vec2 v;void main(){v=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}';
  const FS = `precision highp float;
varying vec2 v;
uniform sampler2D uImg,uMask;
uniform vec4 uCov;uniform float uT,uAsp;
uniform vec4 uTy,uP[4],uQ[4],uK[4];uniform float uDbg;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){return n(p)*.65+n(p*2.13+7.1)*.35;}
float lum(vec3 c){return dot(c,vec3(.299,.587,.114));}
vec2 toUv(vec2 q){return vec2(q.x/uAsp,q.y);}
// clé stricte (4e valeur de key) : le courant n'emprunte que des pixels clairs (la brume ne traîne pas de bouts de muraille)
float ks(int fl,vec2 u){vec4 K=fl==0?uK[0]:fl==1?uK[1]:fl==2?uK[2]:uK[3];return K.w>.5?smoothstep(K.y,K.z,lum(texture2D(uImg,u).rgb)):1.;}
void main(){
  vec2 uv=v*uCov.xy+uCov.zw, q=vec2(uv.x*uAsp,uv.y);
  vec4 M=texture2D(uMask,uv);
  vec3 c0=texture2D(uImg,uv).rgb;float L0=lum(c0);
  vec2 d=vec2(0.);vec3 add=vec3(0.);float mul=1.;
  int fl=-1;vec4 fp=vec4(0.);float fm=0.;vec4 fq=vec4(0.);
  for(int i=0;i<4;i++){
    float m=i==0?M.r:i==1?M.g:i==2?M.b:M.a;
    vec4 K=uK[i];
    if(K.x>.5&&K.x<1.5)m*=smoothstep(K.y,K.z,L0);
    else if(K.x>1.5&&K.x<2.5)m*=1.-smoothstep(K.y,K.z,L0);
    else if(K.x>2.5)m*=smoothstep(K.y,K.z,(c0.b-c0.r)+.5);
    if(m<.002)continue;
    float ty=i==0?uTy.x:i==1?uTy.y:i==2?uTy.z:uTy.w;
    vec4 P=uP[i],Q=uQ[i];
    if(ty<1.5){
      // balancement du feuillage : bruit qui se déplace + rafales qui traversent l'image
      float t=uT*P.z;
      vec2 w=vec2(fb(q*P.y+vec2(t,t*.3)),fb(q*P.y+vec2(4.7-t*.4,t)))-.5;
      float g=.55+.45*sin(q.x*1.7-uT*P.w+fb(q*.8+uT*.05)*4.);
      d+=vec2(w.x+Q.x*(g-.3),w.y*.55)*P.x*m*(.45+.75*g);
    }else if(ty<2.5){
      // courant (eau, nuages) : le décor glisse dans une direction, deux phases qui se relaient
      fl=i;fp=P;fq=Q;fm=m;
    }else if(ty<3.5){
      // vagues : bandes parallèles à l'horizon (Q.x) qui avancent vers nous, plus serrées au loin, et reflets qui scintillent
      float dep=max(.004,uv.y-Q.x);
      float ph=P.y*.05/dep-uT*P.z+fb(q*vec2(4.,1.)+uT*.1)*3.;
      d.y+=sin(ph)*P.x*dep*m;
      d.x+=(fb(q*vec2(1.5,60.)+vec2(uT*.2,0))-.5)*P.x*dep*m*2.;
      float s=pow(max(0.,sin(ph)),6.)*pow(fb(q*vec2(40.,10.)/(dep*10.+.2)+uT*.3),3.);
      add+=vec3(1.,.95,.85)*s*P.w*m*(.3+L0);
    }else if(ty<4.5){
      // lueur qui palpite (soleil, lune, lampes)
      vec2 c=vec2(P.x*uAsp,P.y);float r=length(q-c)/P.z;
      float f=exp(-r*r*2.5);
      float puls=.5+.5*sin(uT*Q.x)+ (n(vec2(uT*Q.y,1.))-.5)*Q.z;
      mul+=P.w*f*m*puls;add+=vec3(1.,.85,.6)*f*f*P.w*.25*m*puls;
    }else if(ty<5.5){
      // tige qui plie au vent : rien au pied (P.x), de plus en plus vers le haut
      float k=clamp((P.x-uv.y)/max(.05,P.x-Q.x),0.,1.);k=k*k*(3.-2.*k);
      float s=sin(uT*P.z+q.x*P.w)*.75+sin(uT*P.z*2.37+q.y*3.)*.25+(n(vec2(uT*.4,q.x))-.5)*.6;
      d+=vec2(s,-abs(s)*.15)*P.y*k*m;
    }else if(ty<6.5){
      // respiration : la zone gonfle doucement autour d'un point
      vec2 c=vec2(P.x*uAsp,P.y);float b=.5+.5*sin(uT*P.w);b=b*b*(3.-2.*b);
      d+=(q-c)*vec2(Q.x,Q.y)*P.z*b*m;
    }else if(ty<7.5){
      // scintillement : petits points (neige, givre, étoiles) qui s'allument au hasard
      vec2 g=floor(q*P.x);float r=h(g),r2=h(g+19.7);
      float s=pow(max(0.,sin(uT*P.y*(.5+r2)+r*40.)),24.)*step(P.w,r);
      vec2 f=fract(q*P.x)-.5;s*=smoothstep(.5,.0,length(f));
      add+=vec3(1.,.97,.9)*s*P.z*m;
    }else if(ty>10.5){
      // ailes : le centre (P.x) bouge à peine, le bout monte et descend de plus en plus
      float k=pow(clamp(abs(uv.x-P.x)/P.w,0.,1.),1.7),s=sin(uT*P.z)+.25*sin(uT*P.z*2.+.6);
      d.y+=(k*P.y*s-(1.-k)*Q.x*s)*m;d.x+=sin(uT*P.z*.37)*Q.y*m;
    }else if(ty>9.5){
      // ressac : la zone avance puis se retire, pas partout en même temps
      float s=sin(uT*P.z+fb(vec2(q.x*Q.x,uT*.05))*Q.y);
      d+=P.xy*s*m;
    }else if(ty>8.5){
      // banc de poissons : courant qui tourne autour de deux centres (P.xy et Q.xy)
      vec2 a=q-vec2(P.x*uAsp,P.y),b=q-vec2(Q.x*uAsp,Q.y);
      vec2 f=vec2(a.y,-a.x)/dot(a,a)+vec2(b.y,-b.x)/dot(b,b);
      fl=i;fp=vec4(f/max(.001,length(f)),P.z,P.w);fq=vec4(5.,.8,.35,0.);fm=m;
    }else{
      // clignement des yeux : le pelage au-dessus et au-dessous de l'œil glisse jusqu'à la ligne P.x (les paupières se ferment), de temps en temps
      float ph=mod(uT+Q.x,P.y),b=smoothstep(0.,P.z*.4,ph)*(1.-smoothstep(P.z*.6,P.z,ph));
      float e=uv.y-P.x;
      d.y-=e/(abs(e)+.002)*P.w*b*m;
    }
  }
  vec2 o=toUv(d);
  vec3 col;
  if(fl>=0){
    float sp=fp.z,ln=fp.w;vec2 dir=normalize(fp.xy+vec2(1e-4));
    float nz=fb(q*fq.x+vec2(0,uT*.05))*fq.y;
    dir+=vec2(-dir.y,dir.x)*(fb(q*fq.x*1.7+uT*.1)-.5)*fq.z;
    float a=fract(uT*sp+nz),b=fract(uT*sp+nz+.5);
    vec2 da=toUv(dir*ln*a*fm),db=toUv(dir*ln*b*fm);
    // on ne va jamais chercher un pixel hors de la zone (sinon un bout de château ou de rocher « coulerait » dans le ciel)
    vec4 ch=fl==0?vec4(1,0,0,0):fl==1?vec4(0,1,0,0):fl==2?vec4(0,0,1,0):vec4(0,0,0,1);
    vec2 ua=uv-o-da,ub=uv-o-db;
    vec3 A=mix(c0,texture2D(uImg,ua).rgb,step(.004,dot(texture2D(uMask,ua),ch))*ks(fl,ua)),B=mix(c0,texture2D(uImg,ub).rgb,step(.004,dot(texture2D(uMask,ub),ch))*ks(fl,ub));
    col=mix(A,B,abs(1.-2.*a));
    col+=vec3(lum(col))*fq.w*fm*(fb(q*fq.x*3.-dir*uT*sp*ln*4.)-.5);
  }else col=texture2D(uImg,uv-o).rgb;
  col=col*mul+add;
  if(uDbg>.5)col=mix(col,vec3(M.r+M.a,M.g+M.a,M.b+M.a),.55);
  gl_FragColor=vec4(col,1.);
}`;

  // ---------- masque : formes dessinées sur 4 calques, adoucies, réunies en une texture RGBA ----------
  function boxBlur(a, w, hgt, r) {
    if (r < 1) return a;
    const t = new Float32Array(a.length);
    for (let pass = 0; pass < 3; pass++) {
      for (let y = 0; y < hgt; y++) { let s = 0; const o = y * w; for (let x = -r; x <= r; x++) s += a[o + Math.min(w - 1, Math.max(0, x))]; for (let x = 0; x < w; x++) { t[o + x] = s / (2 * r + 1); s += a[o + Math.min(w - 1, x + r + 1)] - a[o + Math.max(0, x - r)]; } }
      for (let x = 0; x < w; x++) { let s = 0; for (let y = -r; y <= r; y++) s += t[Math.min(hgt - 1, Math.max(0, y)) * w + x]; for (let y = 0; y < hgt; y++) { a[y * w + x] = s / (2 * r + 1); s += t[Math.min(hgt - 1, y + r + 1) * w + x] - t[Math.max(0, y - r) * w + x]; } }
    }
    return a;
  }
  function buildMask(fx, w, hgt) {
    const out = new Uint8Array(w * hgt * 4);
    const cv = document.createElement('canvas'); cv.width = w; cv.height = hgt;
    const g = cv.getContext('2d', { willReadFrequently: true });
    fx.forEach((f, ch) => {
      if (!f) return;
      g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, w, hgt);
      (f.zones || []).forEach((z) => {
        g.globalCompositeOperation = z.sub ? 'destination-out' : 'source-over';
        const v = z.v == null ? 1 : z.v;
        if (z.grad) { const [x0, y0, a0, x1, y1, a1] = z.grad, lgd = g.createLinearGradient(x0 * w, y0 * hgt, x1 * w, y1 * hgt); lgd.addColorStop(0, `rgba(255,255,255,${a0 * v})`); lgd.addColorStop(1, `rgba(255,255,255,${a1 * v})`); g.fillStyle = lgd; }
        else g.fillStyle = `rgba(255,255,255,${v})`;
        g.beginPath();
        if (z.p) z.p.forEach(([x, y], i) => (i ? g.lineTo(x * w, y * hgt) : g.moveTo(x * w, y * hgt)));
        else if (z.e) g.ellipse(z.e[0] * w, z.e[1] * hgt, z.e[2] * w, z.e[3] * hgt, z.e[4] || 0, 0, Math.PI * 2);
        else if (z.r) g.rect(z.r[0] * w, z.r[1] * hgt, (z.r[2] - z.r[0]) * w, (z.r[3] - z.r[1]) * hgt);
        g.closePath(); g.fill();
      });
      const px = g.getImageData(0, 0, w, hgt).data, a = new Float32Array(w * hgt);
      for (let i = 0; i < a.length; i++) a[i] = px[i * 4 + 3];
      boxBlur(a, w, hgt, Math.round((f.soft == null ? 0.02 : f.soft) * w));
      // « inner » : le fondu se fait vers l'intérieur de la zone (rien ne bouge au-delà du tracé)
      for (let i = 0; i < a.length; i++) out[i * 4 + ch] = Math.min(255, Math.round(f.inner ? Math.max(0, a[i] * 2 - 255) : a[i]));
    });
    return out;
  }

  // ---------- particules (canvas 2D par-dessus) ----------
  function makeParts(list, rnd) {
    const ps = [];
    (list || []).forEach((P) => {
      for (let i = 0; i < P.n; i++) ps.push({ P, x: rnd(), y: rnd(), z: 0.35 + rnd() * 0.65, s: rnd(), ph: rnd() * 6.28, a: rnd() * 6.28, life: rnd() });
    });
    return ps;
  }
  function drawParts(g, ps, t, dt, view) {
    const { W, H, sx, sy, ox, oy } = view;
    const X = (u) => (u - ox) * sx, Y = (vv) => (vv - oy) * sy;
    ps.forEach((p) => {
      const P = p.P, a = P.area || [0, 0, 1, 1];
      if (P.k === 'snow') {
        p.y += dt * (P.speed || 0.05) * (0.5 + p.z); p.x += dt * ((P.wind || 0.01) + Math.sin(t * 0.7 + p.ph) * 0.012) * p.z;
        if (p.y > a[3]) { p.y = a[1] - 0.02; p.x = a[0] + Math.random() * (a[2] - a[0]); } if (p.x > a[2]) p.x = a[0]; if (p.x < a[0]) p.x = a[2];
        const r = (P.size || 2.2) * p.z * (W / 1600 + 0.4);
        g.globalAlpha = (P.op || 0.85) * (0.45 + 0.55 * p.z); g.fillStyle = P.c || '#ffffff'; g.beginPath(); g.arc(X(p.x), Y(p.y), r, 0, 6.283); g.fill();
      } else if (P.k === 'drift') {
        // neige soufflée au ras du sol : traits fins qui filent
        p.x += dt * (P.speed || 0.12) * (0.4 + p.z); p.y += Math.sin(t * 2 + p.ph) * dt * 0.004;
        if (p.x > a[2]) { p.x = a[0]; p.y = a[1] + Math.random() * (a[3] - a[1]); }
        const L = (P.len || 30) * p.z * (W / 1600 + 0.3), x = X(p.x), y = Y(p.y), fade = Math.sin(Math.PI * (p.x - a[0]) / (a[2] - a[0]));
        g.globalAlpha = (P.op || 0.35) * fade * p.z; g.strokeStyle = P.c || '#ffffff'; g.lineWidth = 1.2 * p.z + 0.3; g.beginPath(); g.moveTo(x - L, y + L * 0.03); g.lineTo(x, y); g.stroke();
      } else if (P.k === 'leaf') {
        p.y += dt * (P.speed || 0.04) * (0.6 + p.z); p.x += dt * ((P.wind || 0.02) + Math.sin(t * 0.9 + p.ph) * 0.03); p.a += dt * (1.5 + p.s * 2);
        if (p.y > a[3] || p.x > a[2] + 0.05) { p.y = a[1] - 0.03; p.x = a[0] + Math.random() * (a[2] - a[0]); }
        const r = (P.size || 7) * p.z * (W / 1600 + 0.4), x = X(p.x), y = Y(p.y);
        g.save(); g.translate(x, y); g.rotate(p.a); g.scale(1, Math.abs(Math.sin(p.a * 1.3)) * 0.8 + 0.2);
        g.globalAlpha = P.op || 0.9; g.fillStyle = P.cs ? P.cs[Math.floor(p.s * P.cs.length)] : '#c9802a';
        g.beginPath(); g.ellipse(0, 0, r, r * 0.55, 0, 0, 6.283); g.fill(); g.restore();
      } else if (P.k === 'mote') {
        // poussière / pollen dans la lumière : flotte et clignote doucement
        p.x += dt * (Math.sin(t * 0.3 + p.ph) * 0.006 + (P.wind || 0.003)); p.y += dt * (Math.cos(t * 0.23 + p.ph * 2) * 0.005 - (P.rise || 0.002));
        if (p.x > a[2]) p.x = a[0]; if (p.x < a[0]) p.x = a[2]; if (p.y < a[1]) p.y = a[3]; if (p.y > a[3]) p.y = a[1];
        const r = (P.size || 2) * p.z * (W / 1600 + 0.4), al = (P.op || 0.6) * (0.5 + 0.5 * Math.sin(t * (0.8 + p.s) + p.ph));
        g.globalAlpha = Math.max(0, al); g.fillStyle = P.c || '#fff3c4'; g.shadowColor = P.c || '#fff3c4'; g.shadowBlur = r * 3;
        g.beginPath(); g.arc(X(p.x), Y(p.y), r, 0, 6.283); g.fill(); g.shadowBlur = 0;
      } else if (P.k === 'bird') {
        // oiseaux lointains qui traversent, ailes qui battent
        const per = P.per || 40, u = ((t + p.s * per) % per) / per, dir = p.s > 0.5 ? 1 : -1;
        if (u > 0.85) return;
        const xx = dir > 0 ? a[0] + (a[2] - a[0] + 0.1) * (u / 0.85) - 0.05 : a[2] - (a[2] - a[0] + 0.1) * (u / 0.85) + 0.05;
        const yy = a[1] + (a[3] - a[1]) * p.y + Math.sin(t * 0.5 + p.ph) * 0.01;
        const r = (P.size || 6) * p.z * (W / 1600 + 0.4), fl = Math.sin(t * (7 + p.s * 3) + p.ph);
        g.globalAlpha = P.op || 0.75; g.strokeStyle = P.c || '#1d1b22'; g.lineWidth = Math.max(1, r * 0.28); g.lineCap = 'round';
        const x = X(xx), y = Y(yy); g.beginPath(); g.moveTo(x - r, y - r * 0.4 * fl); g.quadraticCurveTo(x - r * 0.4, y - r * 0.5 * fl - r * 0.15, x, y); g.quadraticCurveTo(x + r * 0.4, y - r * 0.5 * fl - r * 0.15, x + r, y - r * 0.4 * fl); g.stroke();
      }
    });
    g.globalAlpha = 1;
  }

  // ---------- morceaux découpés dans la photo (effacés du fond) qui se déplacent vraiment : train, ailes de moulin, requins ----------
  // positions en pixels de la photo d'origine (cfg.px = [largeur, hauteur])
  function drawSprites(g, list, t, view, px) {
    const kx = view.sx / px[0], ky = view.sy / px[1];
    list.forEach((S) => {
      const im = S.im; if (im && !im.naturalWidth) return;
      const base = () => g.setTransform(kx, 0, 0, ky, -view.ox * view.sx, -view.oy * view.sy);
      g.save(); base(); g.imageSmoothingQuality = 'high';
      if (S.k === 'train') {
        // traverse le pont de droite à gauche, puis une pause ; se perd dans la brume du côté droit (dessiné par tranches)
        const u = ((t + S.ph) % S.per) / S.run; if (u < 1) {
          const x = S.from + (S.to - S.from) * u, y = S.y + (S.x0 - x) * S.slope, w = im.naturalWidth, h = im.naturalHeight, n = 48, sw = w / n;
          g.beginPath(); g.rect(0, 0, S.fade[1], px[1]); g.clip();
          for (let i = 0; i < n; i++) { const xx = x + i * sw, a = Math.min(1, (S.fade[1] - xx) / (S.fade[1] - S.fade[0])); if (a <= 0) break; g.globalAlpha = a; g.drawImage(im, i * sw, 0, sw, h, xx, y, sw + (a < 1 ? 0 : 0.6), h); }
        }
      } else if (S.k === 'mill') {
        // les 4 ailes, tracées dans leur plan (vu de biais) ; dessinées à part pour fondre le bas dans la brume et les roseaux
        const c = S.cv || (S.cv = document.createElement('canvas')), W = g.canvas.width, H = g.canvas.height; if (c.width !== W || c.height !== H) { c.width = W; c.height = H; }
        const q = c.getContext('2d'), [ux, uy] = S.u, [vx, vy] = S.v, tf = g.getTransform();
        q.setTransform(1, 0, 0, 1, 0, 0); q.clearRect(0, 0, W, H);
        q.setTransform(tf); q.lineCap = 'round';
        for (let i = 0; i < 4; i++) {
          // repère du plan des ailes : r le long du bras, w en travers (le treillis est du côté arrière, la planche devant)
          const a = -t * S.speed + i * Math.PI / 2, C = Math.cos(a), N = Math.sin(a), ex = C * ux + N * vx, ey = C * uy + N * vy, fx = -N * ux + C * vx, fy = -N * uy + C * vy;
          const P = (r, w) => [S.c[0] + r * ex + w * fx, S.c[1] + r * ey + w * fy], line = (p, r) => { q.moveTo(p[0], p[1]); q.lineTo(r[0], r[1]); };
          q.strokeStyle = 'rgba(116,88,86,.8)'; q.lineWidth = 1.3; q.beginPath();
          for (let k = 0; k <= 26; k++) { const r = 0.17 + 0.83 * k / 26; line(P(r, 0), P(r, 0.24)); }
          q.stroke(); q.lineWidth = 1.6; q.beginPath(); [0.08, 0.16, 0.24].forEach((w) => line(P(0.17, w), P(1, w))); q.stroke();
          q.fillStyle = '#a08a84'; q.beginPath(); [[0.13, 0], [0.16, -0.085], [0.99, -0.06], [1, 0]].forEach((p, k) => { const [x, y] = P(p[0], p[1]); if (k) q.lineTo(x, y); else q.moveTo(x, y); }); q.closePath(); q.fill();
          q.strokeStyle = '#6a5256'; q.lineWidth = 9; q.beginPath(); line(P(0, 0), P(0.45, 0)); q.stroke(); q.lineWidth = 6; q.beginPath(); line(P(0.4, 0), P(0.99, 0)); q.stroke();
        }
        q.fillStyle = '#5d474c'; q.beginPath(); q.arc(S.c[0], S.c[1], 10, 0, 6.2832); q.fill();
        q.setTransform(tf); q.globalCompositeOperation = 'destination-out'; const gr = q.createLinearGradient(0, S.mist[0], 0, S.mist[1]); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(0.75, 'rgba(0,0,0,.45)'); gr.addColorStop(1, 'rgba(0,0,0,1)'); q.fillStyle = gr; q.fillRect(0, S.mist[0], px[0], px[1]); q.globalCompositeOperation = 'source-over';
        g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(c, 0, 0);
      } else if (S.k === 'shark') {
        // tourne lentement dans sa zone de sable ; le corps ondule, surtout la queue (dessiné par tranches)
        const w = im.naturalWidth, h = im.naturalHeight, n = 30, sw = w / n, at = (tt) => { const a = S.dir * tt * 6.2832 / S.per + S.ph, r = 1 + 0.12 * Math.sin(a * 2 + S.ph); const X = Math.cos(a) * S.r[0] * r, Y = Math.sin(a) * S.r[1] * r, C = Math.cos(S.rot || 0), N = Math.sin(S.rot || 0); return [S.c[0] + X * C - Y * N, S.c[1] + X * N + Y * C]; };
        const p = at(t), p0 = at(t - 0.5), p2 = at(t + 0.5), a = Math.atan2(p2[1] - p0[1], p2[0] - p0[0]);
        const body = (dx, dy, al) => { base(); g.translate(p[0] + dx, p[1] + dy); g.rotate(a); g.scale(0.5, 0.5); g.globalAlpha = al; for (let i = 0; i < n; i++) { const b = 1 - i / n; g.drawImage(im, i * sw, 0, sw, h, i * sw - w / 2, -h / 2 + Math.sin(t * 2.6 + b * 4.2) * 13 * b * b, sw + 0.8, h); } };
        if (S.sh) { g.filter = 'brightness(0)'; body(-10, 14, 0.09); g.filter = 'none'; }
        body(0, 0, 1);
      }
      g.restore();
    });
  }

  // ---------- montage d'une photo animée dans un élément ----------
  function mount(host, cfg) {
    let dead = false, raf = 0, gl = null, cv = null, pc = null;
    const root = host.closest('[data-q]');
    const qual = () => (root && root.getAttribute('data-q')) || 'medium';
    const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    const destroy = () => { dead = true; cancelAnimationFrame(raf); try { if (gl) { const x = gl.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); } } catch (e) { /* rien */ } if (cv) cv.remove(); if (pc) pc.remove(); window.removeEventListener('resize', size); };
    function size() {}
    const api = { destroy };
    if (reduce || qual() === 'low') return api;
    const img = new Image(); img.decoding = 'async'; img.src = DIR + cfg.file;
    img.onload = () => {
      if (dead) return;
      cv = document.createElement('canvas'); cv.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block;opacity:0;transition:opacity .8s ease';
      try { gl = cv.getContext('webgl', { alpha: false, antialias: false, depth: false, stencil: false, preserveDrawingBuffer: false, powerPreference: 'low-power' }); } catch (e) { gl = null; }
      if (!gl) return;
      // carte graphique qui lâche : on retire l'animation, la photo fixe reste dessous
      cv.addEventListener('webglcontextlost', () => { cancelAnimationFrame(raf); cv.remove(); if (pc) pc.remove(); });
      const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
      let pr;
      try { pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(pr)); }
      catch (e) { console.warn('photo fx', e); gl = null; return; }
      gl.useProgram(pr);
      const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
      const loc = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
      const tex = (unit, setup) => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); setup(); return t; };
      tex(0, () => gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img));
      if (gl.getError() !== gl.NO_ERROR) { gl = null; return; }
      const iw = img.naturalWidth, ih = img.naturalHeight, mw = 384, mh = Math.round(384 * ih / iw);
      const fx = cfg.fx || [];
      tex(1, () => gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, mw, mh, 0, gl.RGBA, gl.UNSIGNED_BYTE, buildMask(fx, mw, mh)));
      const U = (nme) => gl.getUniformLocation(pr, nme);
      gl.uniform1i(U('uImg'), 0); gl.uniform1i(U('uMask'), 1); gl.uniform1f(U('uAsp'), iw / ih);
      const ty = [0, 0, 0, 0], P = [], Q = [], K = [];
      for (let i = 0; i < 4; i++) { const f = fx[i]; ty[i] = f ? T[f.t] : 0; const p4 = (a) => [0, 1, 2, 3].map((j) => (a && a[j]) || 0); P.push(...p4(f && f.p)); Q.push(...p4(f && f.q)); const k = f && f.key; K.push(...(k ? [{ bright: 1, dark: 2, blue: 3 }[k[0]], k[1], k[2], k[3] || 0] : [0, 0, 0, 0])); }
      gl.uniform4f(U('uTy'), ty[0], ty[1], ty[2], ty[3]); gl.uniform4fv(U('uP'), P); gl.uniform4fv(U('uQ'), Q); gl.uniform4fv(U('uK'), K);
      const uCov = U('uCov'), uT = U('uT');
      host.appendChild(cv);
      let parts = null, view = null;
      const spr = (cfg.sprites || []).map((S) => { let im = null; if (S.file) { im = new Image(); im.src = DIR + S.file; } return { ...S, im }; });
      if (spr.length || (cfg.parts && cfg.parts.length)) { pc = document.createElement('canvas'); pc.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block;pointer-events:none;opacity:0;transition:opacity .8s ease'; host.appendChild(pc); let sd = 7; parts = makeParts(cfg.parts, () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; }); }
      const pg = pc && pc.getContext('2d');
      const [fxx, fyy] = cfg.focus || [0.5, 0.5];
      let W = 0, H = 0, pxr = 1, slow = 0, frames = 0, acc = 0;
      size = function () {
        const q = qual(), dpr = Math.max(1, window.devicePixelRatio || 1);
        pxr = Math.min(q === 'ultra' ? Math.min(dpr, 2) : q === 'high' ? Math.min(dpr, 1.5) : 1, 1 / (1 + slow * 0.35));
        const bw = Math.max(1, host.clientWidth), bh = Math.max(1, host.clientHeight);
        W = Math.round(bw * pxr); H = Math.round(bh * pxr);
        if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
        if (pc) { const pw = Math.round(bw * Math.min(pxr, 1.5)), ph = Math.round(bh * Math.min(pxr, 1.5)); if (pc.width !== pw || pc.height !== ph) { pc.width = pw; pc.height = ph; } }
        // « cover » centré sur le point d'intérêt de la photo
        const s = Math.max(bw / iw, bh / ih), su = bw / (iw * s), sv = bh / (ih * s), ou = fxx * (1 - su), ov = fyy * (1 - sv);
        gl.viewport(0, 0, W, H); gl.uniform4f(uCov, su, sv, ou, ov);
        if (pc) view = { W: pc.width, H: pc.height, sx: pc.width / su, sy: pc.height / sv, ox: ou, oy: ov };
      };
      window.addEventListener('resize', size); size();
      let t = cfg.t0 == null ? Math.random() * 30 : cfg.t0, last = performance.now(), shown = false;
      const frame = (now) => {
        raf = requestAnimationFrame(frame);
        const dtr = Math.min(0.1, (now - last) / 1000); last = now;
        const thp = root && root.getAttribute('data-thp') === '1' && !host.closest('[data-thp-page]');
        const rate = window.__fhRate == null ? 1 : window.__fhRate;
        if (document.hidden || thp || (rate === 0 && shown)) return;
        const q = qual(); if (q === 'low') { if (shown) return; }
        // qualité moyenne : 30 images/s suffisent pour ces mouvements lents
        if (q === 'medium' && shown) { acc += dtr; if (acc < 1 / 31) return; }
        const dt = q === 'medium' && shown ? acc : dtr; acc = 0;
        t += dt * rate;
        if (host.clientWidth !== Math.round(W / pxr) || host.clientHeight !== Math.round(H / pxr)) size();
        gl.uniform1f(uT, t); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        if (pg && view) { pg.clearRect(0, 0, pc.width, pc.height); if (spr.length) drawSprites(pg, spr, t, view, cfg.px); drawParts(pg, parts, t, dt * rate, view); }
        if (!shown) { shown = true; cv.style.opacity = 1; if (pc) pc.style.opacity = 1; }
        // si l'ordinateur peine, on baisse la définition
        frames++; if (frames > 90 && dtr > 0.045 && slow < 3) { slow++; frames = 0; size(); }
      };
      raf = requestAnimationFrame(frame);
      // pour les tests : image à un instant donné, masque visible
      api.at = (tt, dbg) => { cancelAnimationFrame(raf); size(); gl.uniform1f(U('uDbg'), dbg ? 1 : 0); gl.uniform1f(uT, tt); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); cv.style.opacity = 1; if (pc) pc.style.opacity = 1; if (pg && view) { if (!api._pt) api._pt = 0; pg.clearRect(0, 0, pc.width, pc.height); if (spr.length) drawSprites(pg, spr, tt, view, cfg.px); drawParts(pg, parts, tt, Math.max(0, tt - api._pt), view); api._pt = tt; } };
      api.ready = true;
    };
    return api;
  }

  // composant React : photo fixe en CSS tout de suite, animation par-dessus dès qu'elle est prête
  function PhotoBG(props) {
    const R = window.React, ref = R.useRef(null), cfg = props.cfg;
    R.useEffect(() => { const api = mount(ref.current, cfg); return () => api.destroy(); }, [cfg]);
    const [fx, fy] = cfg.focus || [0.5, 0.5];
    return R.createElement('div', { ref, style: { position: 'absolute', inset: 0, overflow: 'hidden', background: `${cfg.base || '#111'} url("${DIR + (cfg.still || cfg.file)}") ${fx * 100}% ${fy * 100}% / cover no-repeat` } });
  }

  // vidéo en boucle (la fin se fond dans le début, préparée à l'avance) : image fixe en qualité basse ou mouvement réduit,
  // en pause quand l'onglet est caché, que la page Thèmes est ouverte ou que le décor est figé ; ralentie pendant l'écriture
  function VideoBG(props) {
    const R = window.React, ref = R.useRef(null), cfg = props.cfg;
    R.useEffect(() => {
      const host = ref.current, root = host.closest('[data-q]');
      const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (reduce || (root && root.getAttribute('data-q') === 'low')) return undefined;
      const v = document.createElement('video');
      v.muted = true; v.loop = true; v.playsInline = true; v.preload = 'auto'; v.setAttribute('muted', ''); v.setAttribute('playsinline', '');
      v.poster = DIR + cfg.poster; v.src = DIR + cfg.video;
      const [fx, fy] = cfg.focus || [0.5, 0.5];
      v.style.cssText = `position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:${fx * 100}% ${fy * 100}%;opacity:0;transition:opacity .8s ease`;
      v.addEventListener('playing', () => { v.style.opacity = 1; }, { once: true });
      host.appendChild(v);
      let alive = true;
      const tick = () => {
        if (!alive) return;
        const q = root && root.getAttribute('data-q'), thp = root && root.getAttribute('data-thp') === '1' && !host.closest('[data-thp-page]');
        const rate = window.__fhRate == null ? 1 : window.__fhRate, stop = document.hidden || thp || rate === 0 || q === 'low';
        if (stop) { if (!v.paused) v.pause(); }
        else { const pr = rate < 1 ? 0.5 : 1; if (v.playbackRate !== pr) v.playbackRate = pr; if (v.paused) { const p = v.play(); if (p && p.catch) p.catch(() => {}); } }
      };
      const iv = setInterval(tick, 400); tick();
      return () => { alive = false; clearInterval(iv); v.pause(); v.removeAttribute('src'); v.load(); v.remove(); };
    }, [cfg]);
    const [fx, fy] = cfg.focus || [0.5, 0.5];
    return R.createElement('div', { ref, style: { position: 'absolute', inset: 0, overflow: 'hidden', background: `${cfg.base || '#111'} url("${DIR + cfg.poster}") ${fx * 100}% ${fy * 100}% / cover no-repeat` } });
  }
  const addVideo = (id, cfg) => def(id, {
    photo: cfg,
    base: () => cfg.base || '#111',
    preview: () => `url("${DIR}${cfg.poster.replace('.webp', '-v.webp')}")`,
    render: (E) => E(VideoBG, { key: 'video-' + id, cfg }),
    layers: () => [],
  });
  addVideo('vd_feu', { video: 'feu.mp4', poster: 'feu.webp', focus: [0.5, 0.6], base: '#050302' });
  addVideo('vd_neige', { video: 'neige.mp4', poster: 'neige.webp', focus: [0.5, 0.4], base: '#05080c' });

  const add = (id, cfg) => def(id, {
    photo: cfg,
    base: () => cfg.base || '#111',
    preview: () => `url("${DIR}${cfg.file.replace('.webp', '-v.webp')}")`,
    render: (E) => E(PhotoBG, { key: 'photo-' + id, cfg }),
    layers: () => [],
  });

  // ---------- les photos ----------
  // zones en coordonnées 0-1 de l'image : p = polygone, e = ellipse [cx, cy, rx, ry], r = rectangle [x0, y0, x1, y1], sub = gomme
  // p (effet) — sway [ampl., échelle, vitesse, rafales] q [vent] · flow [dir x, dir y, vitesse, longueur] q [échelle, désordre, tourbillon, reflets]
  //   waves [ampl., densité, vitesse, reflets] q [horizon] · glow [x, y, rayon, force] q [vitesse, vacillement, part du vacillement]
  //   bend [pied, ampl., vitesse, déphasage] q [haut] · breathe [x, y, ampl., vitesse] q [part x, part y] · twinkle [densité, vitesse, force, rareté] · blink [ligne, période, durée, force] q [décalage]
  // key : n'agit que sur le clair (bright), le sombre (dark) ou le bleu (blue) de la photo
  const CLOUDS = (zones, dir, extra) => ({ t: 'flow', zones, inner: true, soft: 0.05, p: [dir[0], dir[1], 0.06, 0.06], q: [2.5, 0.8, 0.5, 0], ...extra });
  add('ph_arbre', { file: 'arbre.webp', focus: [0.5, 0.3], base: '#d9dbe0', fx: [
    { t: 'sway', soft: 0.03, zones: [{ r: [0, 0, 1, 1] }, { sub: true, p: [[0.6, 0.42], [0.66, 0.32], [0.8, 0.3], [0.86, 0.45], [0.9, 0.62], [0.97, 0.8], [1, 0.9], [1, 1], [0.64, 1], [0.64, 0.7]] }], p: [0.004, 5, 0.3, 0.55], q: [0.7] },
  ], parts: [{ k: 'bird', n: 3, area: [0, 0.05, 1, 0.45], size: 9, per: 46, c: '#141318' }, { k: 'leaf', n: 4, area: [0, 0, 1, 1], speed: 0.03, wind: 0.015, size: 6, cs: ['#5a3b22', '#7a5230', '#3f2a1a'] }] });
  add('ph_plage', { file: 'plage.webp', focus: [0.6, 0.5], base: '#77716b', fx: [
    { t: 'waves', soft: 0.01, zones: [{ grad: [0, 0.745, 0.6, 0, 0.775, 1], r: [0, 0.746, 1, 0.81] }, { r: [0, 0.81, 1, 0.86], v: 0.6 }], p: [0.06, 10, 1.1, 0.7], q: [0.745] },
    CLOUDS([{ grad: [0, 0.6, 1, 0, 0.74, 0], r: [0, 0, 1, 0.74] }, { sub: true, e: [0.737, 0.355, 0.04, 0.06] }], [1, 0]),
    { t: 'glow', soft: 0.04, zones: [{ e: [0.737, 0.355, 0.12, 0.18] }], p: [0.737, 0.355, 0.07, 0.22], q: [0.5, 2, 0.35] },
  ], parts: [{ k: 'bird', n: 3, area: [0, 0.3, 1, 0.6], size: 6, per: 52, c: '#2b2a30' }] });
  add('ph_citadelle', { file: 'citadelle.webp', focus: [0.45, 0.4], base: '#c9cfd6', fx: [
    CLOUDS([{ p: [[0, 0], [1, 0], [1, 0.6], [0.96, 0.61], [0.86, 0.64], [0.8, 0.635], [0.72, 0.615], [0.66, 0.585], [0.6, 0.585], [0.55, 0.61], [0.53, 0.52], [0.5, 0.49], [0.49, 0.4], [0.44, 0.4], [0.43, 0.33], [0.35, 0.29], [0.28, 0.29], [0.27, 0.31], [0.16, 0.31], [0.15, 0.45], [0.12, 0.48], [0.05, 0.44], [0, 0.41]] }], [1, 0]),
    { t: 'sway', soft: 0.015, zones: [{ e: [0.317, 0.358, 0.028, 0.055] }, { e: [0.84, 0.88, 0.15, 0.13] }, { e: [0.37, 0.88, 0.08, 0.07] }, { e: [0.24, 0.76, 0.05, 0.06] }, { e: [0.57, 0.72, 0.05, 0.07] }, { e: [0.05, 0.8, 0.06, 0.2] }, { e: [0.42, 0.66, 0.04, 0.05] }], p: [0.003, 9, 0.4, 0.6], q: [0.6] },
  ], parts: [{ k: 'bird', n: 4, area: [0.1, 0.08, 0.95, 0.45], size: 6, per: 38, c: '#2a2a33' }] });
  add('ph_riviere', { file: 'riviere.webp', focus: [0.5, 0.6], base: '#5c6b4a', fx: [
    { t: 'flow', soft: 0.012, key: ['bright', 0.6, 0.8], zones: [
      { p: [[0.39, 0.57], [0.46, 0.55], [0.47, 0.66], [0.44, 0.76], [0.38, 0.76], [0.4, 0.66]] },
      { p: [[0.73, 0.58], [0.8, 0.56], [0.88, 0.66], [0.92, 0.78], [0.8, 0.82], [0.74, 0.7]] },
      { p: [[0, 0.69], [0.36, 0.72], [0.47, 0.73], [0.47, 0.8], [0.3, 0.8], [0, 0.84]] },
      { p: [[0.47, 0.72], [0.7, 0.71], [0.85, 0.8], [0.92, 0.84], [0.84, 0.88], [0.75, 0.93], [0.64, 1], [0.5, 1], [0.47, 0.9]] },
      { p: [[0, 0.6], [0.07, 0.62], [0.1, 0.7], [0, 0.72]] }],
      p: [0.1, 1, 0.6, 0.03], q: [6, 1, 1.2, 0.25] },
    { t: 'sway', soft: 0.03, zones: [{ grad: [0, 0.3, 1, 0, 0.45, 0], r: [0, 0, 1, 0.45] }], p: [0.003, 8, 0.4, 0.6], q: [0.5] },
  ], parts: [{ k: 'mote', n: 22, area: [0.35, 0.5, 0.95, 0.85], c: '#ffffff', size: 1.4, op: 0.5, rise: 0.004 }] });
  add('ph_fleur', { file: 'fleur.webp', focus: [0.5, 0.45], base: '#3e4740', fx: [
    { t: 'bend', soft: 0.08, zones: [{ p: [[0, 0], [0.72, 0], [0.75, 0.55], [0.5, 1], [0.15, 1], [0, 0.6]] }], p: [1.05, 0.012, 0.7, 0.6], q: [0] },
  ], parts: [{ k: 'mote', n: 16, area: [0, 0, 1, 1], c: '#fff6dc', size: 1.6, op: 0.45 }] });
  add('ph_canal', { file: 'canal.webp', focus: [0.5, 0.45], base: '#4a5a6a', fx: [
    { t: 'sway', soft: 0.025, zones: [{ p: [[0.17, 0], [1, 0], [1, 0.5], [0.92, 0.48], [0.85, 0.45], [0.8, 0.6], [0.7, 0.62], [0.56, 0.55], [0.55, 0.42], [0.6, 0.33], [0.45, 0.33], [0.42, 0.25], [0.35, 0.2], [0.2, 0.08]] }, { e: [0.05, 0.55, 0.08, 0.18] }, { e: [0.2, 0.55, 0.06, 0.1] }, { e: [0.28, 0.56, 0.04, 0.08] }], p: [0.004, 7, 0.35, 0.6], q: [0.6] },
    CLOUDS([{ p: [[0, 0], [0.17, 0], [0.3, 0.15], [0.45, 0.28], [0.55, 0.32], [0.56, 0.45], [0.52, 0.5], [0.4, 0.52], [0.3, 0.5], [0.15, 0.32], [0, 0.3]] }], [1, 0.1]),
    { t: 'waves', soft: 0.015, zones: [{ p: [[0, 0.75], [0.25, 0.73], [0.38, 0.76], [0.3, 0.82], [0.1, 0.88], [0, 0.9]] }], p: [0.05, 10, 1, 0.5], q: [0.72] },
    { t: 'twinkle', soft: 0.02, key: ['bright', 0.55, 0.8], zones: [{ p: [[0.4, 0], [1, 0], [1, 0.5], [0.7, 0.62], [0.55, 0.5], [0.45, 0.3]] }], p: [110, 1.4, 0.45, 0.55] },
  ], parts: [{ k: 'leaf', n: 6, area: [0.3, -0.05, 1, 0.95], speed: 0.035, wind: 0.02, size: 6, cs: ['#7a8a2a', '#b0902a', '#5f6e24', '#c27a2a'] }] });
  add('ph_chat', { file: 'chat.webp', focus: [0.5, 0.55], base: '#0d0d0f', fx: [
    { t: 'breathe', soft: 0.05, zones: [{ e: [0.52, 0.58, 0.17, 0.22] }], p: [0.53, 0.72, 0.035, 1.5], q: [0.35, 1] },
    { t: 'blink', soft: 0.004, zones: [{ e: [0.561, 0.485, 0.03, 0.034] }, { e: [0.632, 0.477, 0.028, 0.032] }], p: [0.481, 6.5, 0.32, 0.038], q: [2] },
  ], parts: [{ k: 'mote', n: 14, area: [0.1, 0.3, 0.9, 0.8], c: '#ffe7b0', size: 1.4, op: 0.35 }] });
  add('ph_toit', { file: 'toit.webp', focus: [0.5, 0.45], base: '#3b6aa8', fx: [
    { t: 'glow', soft: 0.05, zones: [{ e: [0.77, 0.15, 0.25, 0.25] }], p: [0.767, 0.14, 0.16, 0.16], q: [0.5, 2, 0.4] },
    { t: 'sway', soft: 0.03, zones: [{ p: [[0.62, 0.18], [1, 0.12], [1, 0.75], [0.85, 0.68], [0.65, 0.6], [0.55, 0.45]] }], p: [0.003, 6, 0.35, 0.6], q: [0.5] },
    { t: 'twinkle', soft: 0.01, key: ['bright', 0.6, 0.85], zones: [{ p: [[0, 0.66], [0.45, 0.6], [0.62, 0.78], [0.58, 0.8], [0, 1]] }, { p: [[0.68, 0.85], [1, 0.82], [1, 1], [0.7, 1]] }], p: [160, 1.2, 0.9, 0.55] },
  ], parts: [{ k: 'mote', n: 18, area: [0.4, 0, 1, 0.7], c: '#ffffff', size: 1.4, op: 0.6 }] });
  add('ph_sommet', { file: 'sommet.webp', focus: [0.5, 0.5], base: '#1d4f8f', fx: [
    { t: 'sway', soft: 0.02, zones: [{ r: [0, 0.78, 1, 1] }, { e: [0.17, 0.75, 0.14, 0.15] }], p: [0.005, 10, 0.5, 0.8], q: [0.8] },
    { t: 'sway', soft: 0.01, zones: [{ p: [[0, 0.235], [1, 0.335], [1, 0.37], [0, 0.27]] }], p: [0.003, 2, 0.6, 0.5], q: [0] },
    { t: 'twinkle', soft: 0.01, key: ['bright', 0.6, 0.8], zones: [{ p: [[0, 0.5], [0.15, 0.45], [0.4, 0.4], [0.55, 0.42], [0.85, 0.58], [1, 0.6], [1, 0.75], [0, 0.72]] }, { r: [0, 0.86, 1, 1] }], p: [180, 1, 0.8, 0.6] },
  ], parts: [{ k: 'drift', n: 14, area: [0.42, 0.37, 0.75, 0.46], speed: 0.04, len: 26, op: 0.35 }] });
  add('ph_loupblanc', { file: 'loupblanc.webp', focus: [0.6, 0.55], base: '#1b1d24', fx: [
    { t: 'breathe', soft: 0.04, zones: [{ e: [0.64, 0.6, 0.13, 0.12] }], p: [0.64, 0.6, 0.03, 1.3], q: [0.5, 1] },
  ], parts: [{ k: 'snow', n: 70, area: [0, -0.05, 1, 1.05], size: 2, speed: 0.05, wind: 0.008, op: 0.7 }] });
  add('ph_loup', { file: 'loup.webp', focus: [0.5, 0.4], base: '#2c2a28', fx: [
    { t: 'breathe', soft: 0.05, zones: [{ e: [0.65, 0.75, 0.35, 0.25] }], p: [0.6, 0.72, 0.025, 1.2], q: [0.3, 1] },
    { t: 'blink', soft: 0.004, zones: [{ e: [0.394, 0.356, 0.036, 0.03] }, { e: [0.518, 0.367, 0.028, 0.028] }], p: [0.362, 8, 0.3, 0.03], q: [3] },
    { t: 'sway', soft: 0.05, zones: [{ e: [0.42, 0.42, 0.28, 0.32] }], p: [0.0015, 14, 0.3, 0.4], q: [0.2] },
  ], parts: [] });
  add('ph_plateau', { file: 'plateau.webp', focus: [0.5, 0.5], base: '#5a7fae', fx: [
    CLOUDS([{ p: [[0, 0], [1, 0], [1, 0.55], [0.9, 0.55], [0.6, 0.51], [0.45, 0.5], [0.3, 0.53], [0.12, 0.58], [0, 0.58]] }], [1, -0.05], { p: [1, -0.05, 0.06, 0.06] }),
    { t: 'twinkle', soft: 0.01, key: ['bright', 0.55, 0.8], zones: [{ r: [0, 0.62, 1, 1] }], p: [200, 1, 0.9, 0.55] },
  ], parts: [{ k: 'drift', n: 40, area: [0, 0.62, 1, 0.8], speed: 0.1, len: 40, op: 0.35 }] });
  add('ph_lavande', { file: 'lavande.webp', focus: [0.5, 0.4], base: '#9a9590', fx: [
    { t: 'bend', soft: 0.05, zones: [{ r: [0, 0, 1, 1] }], p: [1.15, 0.009, 0.8, 1.5], q: [0] },
  ], parts: [{ k: 'mote', n: 10, area: [0, 0, 1, 1], c: '#fffbe8', size: 1.5, op: 0.4 }] });
  add('ph_soir', { file: 'soir.webp', focus: [0.55, 0.55], base: '#5d6b7e', fx: [
    CLOUDS([{ r: [0, 0, 1, 0.72] }, { sub: true, e: [0.755, 0.6, 0.1, 0.12] }], [1, 0.05]),
    { t: 'glow', soft: 0.05, zones: [{ e: [0.755, 0.6, 0.25, 0.3] }], p: [0.755, 0.6, 0.15, 0.15], q: [0.5, 2.5, 0.3] },
    { t: 'sway', soft: 0.015, zones: [{ e: [0.5, 0.76, 0.12, 0.05] }, { e: [0.82, 0.76, 0.18, 0.05] }], p: [0.003, 9, 0.4, 0.6], q: [0.5] },
  ], parts: [{ k: 'bird', n: 3, area: [0, 0.3, 1, 0.6], size: 6, per: 44, c: '#1a1a22' }] });
  add('ph_cielfeu', { file: 'cielfeu.webp', focus: [0.5, 0.5], base: '#2a4a7a', fx: [
    CLOUDS([{ p: [[0, 0], [1, 0], [1, 0.54], [0.86, 0.53], [0.84, 0.6], [0.73, 0.69], [0.69, 0.73], [0.6, 0.76], [0, 0.75]] }], [1, -0.35], { p: [1, -0.35, 0.06, 0.06] }),
    { t: 'glow', soft: 0.05, zones: [{ e: [0.6, 0.68, 0.35, 0.15] }], p: [0.6, 0.69, 0.2, 0.12], q: [0.4, 1.5, 0.3] },
  ], parts: [{ k: 'bird', n: 4, area: [0, 0.3, 1, 0.6], size: 6, per: 40, c: '#151520' }] });
  add('ph_lune', { file: 'lune.webp', focus: [0.5, 0.5], base: '#06080c', fx: [
    CLOUDS([{ r: [0, 0, 1, 1] }, { sub: true, e: [0.48, 0.56, 0.04, 0.07] }], [-1, 0.05], { p: [-1, 0.05, 0.05, 0.06] }),
    { t: 'glow', soft: 0.05, zones: [{ e: [0.475, 0.56, 0.15, 0.2] }], p: [0.475, 0.56, 0.09, 0.25], q: [0.4, 1.5, 0.3] },
    { t: 'twinkle', soft: 0.02, key: ['dark', 0.04, 0.09], zones: [{ r: [0, 0, 1, 1] }, { sub: true, e: [0.48, 0.56, 0.12, 0.16] }], p: [90, 1.3, 0.7, 0.985] },
  ], parts: [] });
  // --- 2e série. Les photos avec « sprites » ont un fond nettoyé (file) et l'image d'origine (still) pour l'affichage immobile ---
  add('ph_requins', { file: 'requins.webp', still: 'requins-fixe.webp', px: [2000, 1125], focus: [0.5, 0.5], base: '#7fc0c6', fx: [
    { t: 'swirl', soft: 0.015, zones: [{ p: [[0, 0.47], [0.04, 0.36], [0.1, 0.27], [0.2, 0.17], [0.3, 0.16], [0.4, 0.2], [0.5, 0.14], [0.65, 0.08], [0.75, 0], [1, 0], [1, 0.71], [0.9, 0.73], [0.8, 0.79], [0.7, 0.87], [0.6, 0.9], [0.42, 0.92], [0.27, 0.91], [0.24, 0.85], [0.15, 0.85], [0.08, 0.78], [0.03, 0.72], [0, 0.7]] },
      { sub: true, p: [[0.05, 0.64], [0.12, 0.58], [0.2, 0.52], [0.26, 0.47], [0.31, 0.49], [0.35, 0.58], [0.33, 0.66], [0.36, 0.71], [0.44, 0.75], [0.48, 0.78], [0.45, 0.83], [0.35, 0.79], [0.31, 0.78], [0.28, 0.82], [0.15, 0.81], [0.09, 0.75]] },
      { sub: true, p: [[0.53, 0.4], [0.57, 0.35], [0.64, 0.35], [0.68, 0.42], [0.71, 0.54], [0.75, 0.62], [0.85, 0.58], [0.92, 0.57], [0.8, 0.65], [0.72, 0.73], [0.66, 0.74], [0.6, 0.69], [0.56, 0.6], [0.54, 0.5]] }],
      p: [0.215, 0.66, 0.16, 0.045], q: [0.62, 0.53] },
    { t: 'sway', soft: 0.04, zones: [{ r: [0, 0, 1, 1] }], p: [0.0025, 6, 0.5, 0.5], q: [0] },
  ], sprites: [
    { k: 'shark', file: 'requin1.webp', c: [385, 735], r: [165, 52], rot: -0.12, per: 34, dir: -1, ph: 3.4, sh: 1 },
    { k: 'shark', file: 'requin2.webp', c: [1235, 585], r: [62, 105], rot: -0.15, per: 27, dir: 1, ph: 4.4, sh: 1 },
    { k: 'shark', file: 'requin3.webp', c: [1610, 985], r: [230, 42], rot: -0.12, per: 42, dir: -1, ph: 5.6, sh: 1 },
  ] });
  add('ph_train', { file: 'train.webp', still: 'train-fixe.webp', px: [2000, 1334], t0: 0, focus: [0.5, 1], base: '#8fa3a8', fx: [
    CLOUDS([{ p: [[0, 0], [1, 0], [1, 0.1], [0.9, 0.08], [0.75, 0.12], [0.6, 0.15], [0.42, 0.2], [0.3, 0.23], [0, 0.26]] }], [1, 0.05]),
    { t: 'sway', soft: 0.02, zones: [{ p: [[0.86, 0.3], [0.9, 0.34], [0.96, 0.26], [1, 0.2], [1, 1], [0.76, 1], [0.75, 0.6]] }], p: [0.003, 6, 0.35, 0.6], q: [0.5] },
    { t: 'twinkle', soft: 0.02, key: ['bright', 0.6, 0.85], zones: [{ r: [0, 0.5, 1, 1] }], p: [170, 1, 0.7, 0.6] },
  ], sprites: [{ k: 'train', file: 'train-s.webp', x0: 744, y: 484, slope: 0.0045, from: 1490, to: -400, run: 30, per: 48, ph: 9, fade: [1385, 1488] }],
  parts: [{ k: 'snow', n: 110, area: [0, -0.05, 1, 1.05], size: 2, speed: 0.05, wind: 0.012, op: 0.75 }] });
  add('ph_opera', { file: 'opera.webp', focus: [0.5, 0.6], base: '#c9d8b8', fx: [
    { t: 'waves', soft: 0.008, zones: [{ grad: [0, 0.73, 0.5, 0, 0.78, 1], r: [0, 0.735, 1, 1] }], p: [0.06, 10, 1, 0.8], q: [0.69] },
    { t: 'glow', soft: 0.05, zones: [{ r: [0.4, 0.1, 1, 0.75] }], p: [0.855, 0.6, 0.2, 0.12], q: [0.5, 1.6, 0.3] },
    { t: 'twinkle', soft: 0.02, key: ['bright', 0.6, 0.8], zones: [{ p: [[0.64, 0.74], [0.9, 0.74], [1, 1], [0.6, 1]] }], p: [120, 1.8, 0.9, 0.5] },
  ], parts: [{ k: 'bird', n: 5, area: [0, 0.12, 1, 0.42], size: 8, per: 46, c: '#4a2f33' }] });
  add('ph_dunes', { file: 'dunes.webp', focus: [0.5, 0.55], base: '#e08a55', fx: [
    { t: 'glow', soft: 0.05, zones: [{ r: [0, 0.28, 1, 1] }], p: [0.4, 0.55, 0.55, 0.07], q: [0.35, 0.5, 0.4] },
    { t: 'sway', soft: 0.03, zones: [{ r: [0, 0.3, 1, 0.45] }], p: [0.0014, 12, 0.9, 0.5], q: [0] },
  ], parts: [
    { k: 'drift', n: 26, area: [0.5, 0.275, 0.78, 0.345], speed: 0.05, len: 34, c: '#ffd9a6', op: 0.6 },
    { k: 'drift', n: 60, area: [0, 0.72, 1, 0.99], speed: 0.09, len: 60, c: '#ffd2a0', op: 0.32 },
    { k: 'drift', n: 24, area: [0, 0.49, 0.6, 0.55], speed: 0.06, len: 40, c: '#ffe0b8', op: 0.35 },
    { k: 'mote', n: 26, area: [0, 0.2, 1, 1], c: '#ffe2b8', size: 1.3, op: 0.5, wind: 0.02 }] });
  add('ph_ecureuil', { file: 'ecureuil.webp', focus: [0.5, 0], base: '#0d0d0d', fx: [
    { t: 'breathe', soft: 0.04, zones: [{ e: [0.5, 0.7, 0.11, 0.1] }], p: [0.5, 0.78, 0.03, 1.9], q: [0.5, 1] },
    { t: 'blink', soft: 0.004, zones: [{ e: [0.4265, 0.564, 0.014, 0.03] }], p: [0.566, 5.5, 0.26, 0.026], q: [2] },
    { t: 'blink', soft: 0.004, zones: [{ e: [0.5155, 0.523, 0.015, 0.032] }], p: [0.526, 5.5, 0.26, 0.029], q: [2] },
    { t: 'sway', soft: 0.03, zones: [{ e: [0.54, 0.36, 0.1, 0.08] }, { e: [0.61, 0.48, 0.05, 0.12] }, { e: [0.385, 0.39, 0.025, 0.07] }, { e: [0.34, 0.6, 0.05, 0.07] }], p: [0.007, 6, 0.8, 1.1], q: [0.4] },
  ], parts: [{ k: 'mote', n: 16, area: [0.1, 0.2, 0.9, 0.85], c: '#ffcf8a', size: 1.5, op: 0.4 }] });
  add('ph_moulin', { file: 'moulin.webp', still: 'moulin-fixe.webp', px: [2000, 1121], focus: [0.7, 0.5], base: '#cfd6e0', fx: [
    { t: 'bend', soft: 0.02, zones: [{ p: [[0.53, 0.7], [0.55, 0.58], [0.62, 0.55], [0.74, 0.56], [0.8, 0.53], [0.95, 0.52], [1, 0.53], [1, 0.87], [0.87, 0.86], [0.85, 0.81], [0.64, 0.78], [0.55, 0.74]] }], p: [0.86, 0.007, 0.9, 2.2], q: [0.5] },
    CLOUDS([{ p: [[0, 0], [0.76, 0], [0.76, 0.5], [0.6, 0.5], [0.5, 0.5], [0.26, 0.45], [0.23, 0.4], [0.2, 0.45], [0, 0.48]] }], [1, -0.03], { p: [1, -0.03, 0.05, 0.05] }),
    { t: 'glow', soft: 0.06, zones: [{ r: [0, 0.2, 0.4, 0.8] }], p: [0, 0.48, 0.3, 0.1], q: [0.4, 1.2, 0.3] },
    { t: 'twinkle', soft: 0.01, key: ['bright', 0.6, 0.85], zones: [{ r: [0, 0.66, 1, 1] }], p: [190, 1, 0.8, 0.88] },
  ], sprites: [{ k: 'mill', c: [1630, 348], u: [58, -303], v: [104, -60], speed: 0.42, mist: [430, 612] }],
  parts: [{ k: 'bird', n: 3, area: [0, 0.12, 0.8, 0.4], size: 7, per: 50, c: '#5a5560', op: 0.6 }] });
  add('ph_muraille', { file: 'muraille.webp', focus: [0.5, 0.6], base: '#c5d3e6', fx: [
    { t: 'flow', soft: 0.03, inner: true, key: ['bright', 0.56, 0.72, 1], zones: [{ p: [[0, 0.1], [1, 0.12], [1, 0.76], [0.8, 0.72], [0.7, 0.68], [0.55, 0.62], [0.4, 0.62], [0.24, 0.52], [0.05, 0.44], [0.1, 0.36], [0, 0.34]] },
      { sub: true, e: [0.21, 0.24, 0.05, 0.05] }, { sub: true, e: [0.105, 0.35, 0.04, 0.08] }, { sub: true, e: [0.73, 0.25, 0.025, 0.05] }, { sub: true, e: [0.582, 0.34, 0.03, 0.04] }, { sub: true, e: [0.505, 0.61, 0.05, 0.07] }, { sub: true, e: [0.36, 0.67, 0.06, 0.05] }, { sub: true, p: [[0.17, 0.5], [0.24, 0.52], [0.34, 0.66], [0.2, 0.66]] }],
      p: [1, -0.08, 0.055, 0.075], q: [2.2, 0.9, 0.6, 0.12] },
    CLOUDS([{ r: [0, 0, 0.64, 0.09] }], [1, 0]),
    { t: 'sway', soft: 0.02, zones: [{ p: [[0, 0.75], [0.13, 0.62], [0.2, 0.7], [0.3, 0.78], [0.33, 0.86], [0.5, 0.88], [0.6, 0.93], [0.7, 0.9], [1, 0.97], [1, 1], [0, 1]] }, { p: [[0.38, 0.72], [0.43, 0.66], [0.55, 0.65], [0.7, 0.7], [0.78, 0.75], [0.7, 0.78], [0.4, 0.77]] }], p: [0.0025, 9, 0.35, 0.5], q: [0.4] },
  ], parts: [{ k: 'bird', n: 4, area: [0, 0.1, 1, 0.45], size: 6, per: 52, c: '#39424c', op: 0.7 }] });
  add('ph_chouette', { file: 'chouette.webp', focus: [0.6, 0], base: '#cfe2f3', fx: [
    { t: 'flap', soft: 0.03, zones: [{ p: [[0.39, 0.4], [0.42, 0.32], [0.5, 0.32], [0.55, 0.42], [0.6, 0.48], [0.68, 0.53], [0.76, 0.52], [0.83, 0.5], [0.86, 0.56], [0.82, 0.66], [0.68, 0.7], [0.66, 0.76], [0.57, 0.77], [0.48, 0.66], [0.44, 0.56], [0.4, 0.47]] }], p: [0.612, 0.03, 1.5, 0.21], q: [0.012, 0.006] },
    { t: 'twinkle', soft: 0.01, key: ['bright', 0.8, 0.92], zones: [{ r: [0, 0.8, 1, 1] }], p: [190, 1, 0.8, 0.6] },
  ], parts: [{ k: 'snow', n: 90, area: [0, -0.05, 1, 1.05], size: 2.4, speed: 0.045, wind: 0.02, op: 0.9 }, { k: 'drift', n: 20, area: [0, 0.8, 1, 0.92], speed: 0.09, len: 36, op: 0.5 }] });
  add('ph_rivage', { file: 'rivage.webp', focus: [0.5, 0.42], base: '#d99a63', fx: [
    { t: 'surge', soft: 0.03, zones: [{ p: [[0, 0.25], [0.2, 0.3], [0.45, 0.25], [0.6, 0.3], [0.8, 0.3], [1, 0.3], [1, 0.64], [0.88, 0.665], [0.75, 0.68], [0.66, 0.645], [0.6, 0.6], [0.5, 0.58], [0.44, 0.555], [0.33, 0.55], [0.28, 0.53], [0.14, 0.55], [0.08, 0.61], [0, 0.57]] }], p: [0.004, 0.02, 0.55, 0], q: [1.6, 3.5] },
    { t: 'sway', soft: 0.04, zones: [{ r: [0, 0, 1, 0.5] }], p: [0.006, 4, 0.5, 0.6], q: [0.2] },
    { t: 'twinkle', soft: 0.03, key: ['bright', 0.5, 0.75], zones: [{ p: [[0.45, 0], [1, 0], [1, 0.35], [0.75, 0.32], [0.55, 0.2]] }], p: [130, 2, 1, 0.4] },
    CLOUDS([{ r: [0, 0, 0.55, 0.24] }], [0.3, 1], { p: [0.3, 1, 0.08, 0.05] }),
  ], parts: [{ k: 'mote', n: 30, area: [0.45, 0, 1, 0.32], c: '#ffffff', size: 1.6, op: 0.9 }] });
  add('ph_jungle', { file: 'jungle.webp', focus: [0.5, 0.45], base: '#12302a', fx: [
    { t: 'flow', soft: 0.05, inner: true, key: ['bright', 0.3, 0.5, 1], zones: [{ p: [[0.4, 0.28], [0.6, 0.14], [1, 0.14], [1, 0.62], [0.8, 0.66], [0.55, 0.62], [0.47, 0.45]] }], p: [1, 0.25, 0.05, 0.06], q: [2.5, 0.9, 0.6, 0.15] },
    { t: 'glow', soft: 0.05, zones: [{ e: [0.336, 0.135, 0.22, 0.3] }], p: [0.336, 0.135, 0.15, 0.32], q: [0.5, 1.6, 0.4] },
    { t: 'sway', soft: 0.03, zones: [{ p: [[0, 0.1], [0.06, 0.1], [0.14, 0.4], [0.14, 0.7], [0.1, 0.95], [0, 0.95]] }, { p: [[0.2, 0], [1, 0], [1, 0.12], [0.8, 0.14], [0.6, 0.14], [0.42, 0.2], [0.34, 0.08], [0.22, 0.16]] }, { e: [0.47, 0.62, 0.06, 0.1] }], p: [0.005, 5, 0.35, 0.6], q: [0.5] },
    { t: 'bend', soft: 0.025, zones: [{ p: [[0.63, 0.6], [0.7, 0.56], [0.78, 0.63], [0.78, 0.78], [0.88, 0.9], [0.84, 0.96], [0.7, 0.93], [0.66, 0.8]] }], p: [0.95, 0.008, 0.8, 1], q: [0.55] },
  ], parts: [{ k: 'mote', n: 46, area: [0.2, 0.1, 0.95, 0.85], c: '#fff2a8', size: 1.8, op: 0.75, rise: 0.004 }] });
  window.FHPhotos = { add, mount, T, buildMask };
})();
