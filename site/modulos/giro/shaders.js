export const VERTICE = `#version 300 es
layout(location=0) in vec3 aP;
layout(location=1) in vec2 aUV;
layout(location=2) in vec3 aN;
layout(location=3) in float aLado;
layout(location=4) in vec4 aCor;
layout(location=5) in vec2 aMat;
uniform mat3 uR;
uniform vec4 uTela;
uniform float uD;
uniform float uEsc;
uniform vec2 uCorte;
uniform vec4 uFoto;
centroid out vec2 vUV;
centroid out vec3 vN;
out vec3 vP;
out vec4 vCor;
out vec2 vMat;
out float vLado;
out float vAlfa;
out vec3 vFoto;

void main() {
  vec3 p = uR * (aP / uEsc);
  float w = (uD - p.z) / uD;
  gl_Position = vec4(uTela.xy * w + p.xy * uTela.zw, -p.z / 1400. * w, w);
  vUV = aUV;
  vN = uR * aN;
  vP = p;
  vCor = aCor;
  vMat = aMat;
  vLado = aLado;
  vec3 deFrente = aP / uEsc;
  vFoto = vec3(deFrente.xy * uD / (uD - deFrente.z) * uFoto.xy + uFoto.zw, aLado < .5 ? aN.z : 0.);
  vAlfa = uCorte.y > 0. ? (uCorte.x - aP.y / uEsc) * uCorte.y : 1.;
}
`;

export const FRAGMENTO = `#version 300 es
precision highp float;
centroid in vec2 vUV;
centroid in vec3 vN;
in vec3 vP;
in vec4 vCor;
in vec2 vMat;
in float vLado;
in float vAlfa;
in vec3 vFoto;
uniform sampler2D uF, uV, uP;
uniform float uD, uRepouso, uTemFoto;
out vec4 cor;

float faixa(float x, float c, float l, float s) {
  return smoothstep(c - l - s, c - l, x) * (1. - smoothstep(c + l, c + l + s, x));
}

float estudio(vec3 r) {
  float e = mix(.03, .22, smoothstep(-.7, .8, r.y));
  e += .95 * faixa(r.x, -.70, .10, .10) * faixa(r.y, .05, .62, .25);
  e += .60 * faixa(r.x, .74, .05, .08) * faixa(r.y, .0, .7, .25);
  e += .55 * smoothstep(.72, .95, r.y);
  return e;
}

void main() {
  vec4 frente = texture(uF, vUV), foto = texture(uP, vFoto.xy);
  vec3 t = mix(frente.rgb, texture(uV, vUV).rgb, step(.5, vLado));
  t = mix(t, vCor.rgb, vCor.a);
  // de frente vale a foto; na lateral e onde ela tem o suporte ou a sombra da alavanca, a textura
  float alavanca = step(.3, vMat.x);
  float daFoto = uTemFoto * smoothstep(.25, .6, vFoto.z + alavanca) * smoothstep(.8, 1., foto.a) * max(smoothstep(.5, 1., frente.a), alavanca);
  t = mix(t, foto.rgb / max(foto.a, .01), daFoto);
  vec3 n = normalize(vN), v = normalize(vec3(0., 0., uD) - vP);
  if (dot(n, v) < 0.) n = -n;
  float nv = max(dot(n, v), 0.);
  vec3 r = reflect(-v, n);
  float luz = .5 + .5 * smoothstep(.0, .9, nv) + .22 * (dot(n, normalize(vec3(-.45, .6, .66))) - .66);
  float f = .035 + .965 * pow(1. - nv, 5.), e = estudio(r);
  vec3 laca = t * luz + e * (f * .55 + .11) * vMat.y * vec3(1., .985, .96);
  float c2 = e * .78 + .09 + .30 * smoothstep(-.15, .6, r.y) + .16 * smoothstep(.0, -.8, r.y);
  vec3 metal = mix(t * luz, vec3(.94, .97, 1.) * c2, .82);
  float a = clamp(vAlfa, 0., 1.);
  cor = vec4(clamp(mix(laca, metal, vMat.x * (1. - daFoto)), 0., 1.) * a, a);
  cor = mix(cor, foto, uRepouso);
}
`;
