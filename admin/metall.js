'use strict';
// Das Metallband der Übersicht: ein in sich gedrehter Ring, gemalt mit WebGL. Zu sehen ist die untere Hälfte.
// Mit „oben“ zeigt es die obere Hälfte. So kann das Band auf einem zweiten Monitor darüber weiterlaufen.
// Der helle Teil füllt sich von links nach rechts (voll, 0 bis 1). Ein Licht läuft einmal pro Minute herum (sek).
// Die Bewegung hängt nur an der Uhrzeit. Alle Maße gelten für eine Fläche von 1680 × 1050.
function metall(flaeche, { oben = false } = {}) {
  const gl = flaeche.getContext('webgl2', { antialias: false, alpha: true, powerPreference: 'low-power' });
  if (!gl) return metallEinfach(flaeche, oben);
  flaeche.addEventListener('webglcontextlost', () => setTimeout(() => location.reload(), 4000));
  const FS = `#version 300 es
precision highp float;
uniform vec2 gr,mitte;uniform vec3 ton;uniform float t,sek,voll,da;uniform int fein;out vec4 aus;
const float PI=3.14159265,R=492.,A=68.,B=6.;
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
float tw(float w){return w*2.5+t*.16+.55*sin(w*2.-t*.21)+.3*sin(w*3.+t*.17);}
vec2 lok(vec3 p,out float w){w=atan(p.y,p.x);return rot(tw(w))*vec2(length(p.xy)-R,p.z);}
float dist(vec3 p){float w;vec2 k=abs(lok(p,w))-vec2(A-B,.5);return (length(max(k,0.))+min(max(k.x,k.y),0.)-B)*.62;}
float licht(vec3 r,vec3 n,vec3 u,vec3 v,vec2 g,float e){float k=dot(r,n);if(k<=0.)return 0.;vec2 q=abs(vec2(dot(r,u),dot(r,v))/k)-g;return smoothstep(e,-e,max(q.x,q.y));}
// Studio: ein großes Licht oben, drei schmale, sonst Dunkel
float raum(vec3 r){return 1.15*licht(r,normalize(vec3(-.25,.95,.35)),normalize(vec3(1,.26,0)),vec3(0,-.35,.94),vec2(1.5,.55),.28)
 +.95*licht(r,normalize(vec3(.9,.15,.45)),vec3(0,1,0),normalize(vec3(-.45,0,.9)),vec2(1.8,.3),.16)
 +.6*licht(r,normalize(vec3(-.85,-.25,.5)),vec3(0,1,0),normalize(vec3(.5,0,.85)),vec2(1.4,.24),.14)
 +.5*licht(r,normalize(vec3(.2,-.9,.4)),vec3(1,0,0),normalize(vec3(0,.4,.9)),vec2(1.2,.3),.2)
 +.13+.22*smoothstep(-.5,1.,r.y)+.1*smoothstep(.4,1.,r.z);}
vec4 ring(vec2 c){if(abs(length(c)-R)>A+22.)return vec4(0);
 vec3 ro=vec3(c,130.),rd=normalize(vec3(-c*.00022,-1.));float z=0.;bool da=false;
 for(int i=0;i<170;i++){float e=dist(ro+rd*z);if(e<.3){da=true;break;}z+=e;if(z>280.)break;}
 if(!da)return vec4(0);
 vec3 p=ro+rd*z;vec2 h=vec2(.6,0);vec3 n=normalize(vec3(dist(p+h.xyy)-dist(p-h.xyy),dist(p+h.yxy)-dist(p-h.yxy),dist(p+h.yyx)-dist(p-h.yyx)));
 float w;vec2 q=lok(p,w);float fl=smoothstep(A-B-1.,A-B-5.,abs(q.x)),ph=q.x*PI/4.6,a=tw(w);
 n=normalize(n+(vec3(cos(w),sin(w),0)*cos(a)+vec3(0,0,sin(a)))*cos(ph)*.05*fl);
 float k=raum(reflect(rd,n))*(.62+.38*pow(1.-max(dot(n,-rd),0.),4.))*(1.-.5*fl*smoothstep(.35,.95,cos(ph)));
 // Anteil: füllt sich von links nach rechts
 k=mix(k*.22+.008,k*1.35+.05,smoothstep(.0025,-.0025,1.-abs(w)/PI-voll));
 // Das Sekundenlicht wandert im Uhrzeigersinn um beide Monitore
 float dw=mod(w-PI*.5+sek/30.*PI+PI,2.*PI)-PI;
 k+=(exp(-dw*dw*900.)+.42*exp(-max(dw,0.)*7.)*step(0.,dw)*step(dw,1.2))*(.35+1.5*pow(max(n.z,0.),2.));
 return vec4(vec3(pow(min(k/(1.+k*.18),1.),.84))*ton,1);}
void main(){float m=1680./gr.x;vec4 k=vec4(0);
 for(int i=0;i<fein*fein;i++){vec2 o=(vec2(float(i%fein),float(i/fein))+.5)/float(fein)-.5,p=(gl_FragCoord.xy+o)*m;k+=ring(p-mitte);}
 aus=k/float(fein*fein)*da;}`;
  const pr = gl.createProgram();
  for (const [art, text] of [[gl.VERTEX_SHADER, '#version 300 es\nin vec2 a;void main(){gl_Position=vec4(a,0,1);}'], [gl.FRAGMENT_SHADER, FS]]) { const s = gl.createShader(art); gl.shaderSource(s, text); gl.compileShader(s); gl.attachShader(pr, s); }
  gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { if (!gl.isContextLost()) console.warn('Metall', gl.getProgramInfoLog(pr), ...gl.getAttachedShaders(pr).map((s) => gl.getShaderInfoLog(s))); const neu = flaeche.cloneNode(); flaeche.replaceWith(neu); return metallEinfach(neu, oben); }
  gl.useProgram(pr); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const ort = gl.getAttribLocation(pr, 'a'); gl.enableVertexAttribArray(ort); gl.vertexAttribPointer(ort, 2, gl.FLOAT, false, 0, 0);
  const U = Object.fromEntries(['gr', 'mitte', 'ton', 't', 'sek', 'voll', 'da', 'fein'].map((n) => [n, gl.getUniformLocation(pr, n)]));
  let fein = 2, stufe = 0, langsam = 0, vorher = 0;
  // Zu langsamer Rechner: erst weniger Bilder pro Sekunde, dann einfachere Kanten, zuletzt ein kleineres Bild
  const schonen = (jetzt) => {
    const d = jetzt - vorher; vorher = jetzt;
    if (d > (stufe ? 85 : 60) && d < 1000) langsam++; else if (langsam) langsam -= .5;
    if (langsam > 25 && stufe < 3) { langsam = 0; stufe++; if (stufe === 2) fein = 1; if (stufe === 3) { flaeche.width /= 2; flaeche.height /= 2; } }
    return stufe;
  };
  return {
    echt: true, schonen, set fein(n) { fein = n; }, frisch() { fein = 2; stufe = langsam = 0; },
    malen({ t, sek, voll, da = 1, ton = [1, 1, 1] }) {
      gl.viewport(0, 0, flaeche.width, flaeche.height); gl.uniform2f(U.gr, flaeche.width, flaeche.height); gl.uniform2f(U.mitte, 1076, oben ? -30 : 1080);
      gl.uniform3f(U.ton, ...ton); gl.uniform1f(U.t, t); gl.uniform1f(U.sek, sek); gl.uniform1f(U.voll, voll); gl.uniform1f(U.da, da); gl.uniform1i(U.fein, fein);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
  };
}
// Ohne WebGL: ein schlichter Ring, damit nichts fehlt
function metallEinfach(flaeche, oben) {
  const g = flaeche.getContext('2d'), y = oben ? 1080 : -30, r = 492;
  return { echt: false, schonen: () => 0, frisch() {}, malen({ voll, sek, da = 1, ton = [1, 1, 1] }) {
    if (!g) return;
    const s = flaeche.width / 1680, licht = `rgb(${ton.map((x) => Math.round(x * 235))})`, bogen = (a, b, f, w) => { g.strokeStyle = f; g.lineWidth = w; g.beginPath(); g.arc(1076, y, r, a, b, !oben); g.stroke(); };
    g.setTransform(s, 0, 0, s, 0, 0); g.clearRect(0, 0, 1680, 1050); g.globalAlpha = da;
    bogen(Math.PI, oben ? 2 * Math.PI : 0, '#2a2a2d', 40); bogen(Math.PI, Math.PI + (oben ? 1 : -1) * Math.PI * voll, licht, 40);
    const w = sek / 30 * Math.PI - Math.PI / 2; g.fillStyle = '#fff'; g.beginPath(); g.arc(1076 + Math.cos(w) * r, y + Math.sin(w) * r, 26, 0, 7); g.fill();
  } };
}
