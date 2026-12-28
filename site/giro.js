/* Guitarra que gira e aproxima. Arraste para girar; roda do mouse, dois dedos, clique duplo ou os botões + e − para o zoom.
   Com zoom, arrastar de lado gira e arrastar para cima ou para baixo desliza pela guitarra; com Shift, move para qualquer lado.
   Só carrega nas peças que têm a pasta giro/<codigo>/ (malha.bin, frente.webp, verso.webp).
   Sem WebGL, ou se algum arquivo faltar, a foto parada continua no lugar. */
(() => {
  const casa = document.querySelector('.palco__img[data-giro]'); if (!casa) return;
  const foto = casa.querySelector('img'), pasta = casa.dataset.giro, calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const VS = `#version 300 es
  layout(location=0) in vec3 aP; layout(location=1) in vec2 aUV; layout(location=2) in vec3 aN; layout(location=3) in float aLado; layout(location=4) in vec4 aCor; layout(location=5) in vec2 aMat;
  uniform mat3 uR; uniform vec3 uPivo; uniform vec4 uTela; uniform float uD; uniform float uEsc; uniform vec2 uCorte;
  centroid out vec2 vUV; centroid out vec3 vN; out vec3 vP; out vec4 vCor; out vec2 vMat; out float vLado; out float vAlfa;
  void main(){ vec3 p = uR * (aP / uEsc - uPivo); float w = (uD - p.z) / uD; gl_Position = vec4(uTela.xy * w + p.xy * uTela.zw, -p.z / 1400. * w, w); vUV = aUV; vN = uR * aN; vP = p; vCor = aCor; vMat = aMat; vLado = aLado; vAlfa = uCorte.y > 0. ? (uCorte.x - aP.y / uEsc) * uCorte.y : 1.; }`;
  const FS = `#version 300 es
  precision highp float; centroid in vec2 vUV; centroid in vec3 vN; in vec3 vP; in vec4 vCor; in vec2 vMat; in float vLado; in float vAlfa; uniform sampler2D uF, uV; uniform float uD; out vec4 cor;
  float faixa(float x, float c, float l, float s){ return smoothstep(c - l - s, c - l, x) * (1. - smoothstep(c + l, c + l + s, x)); }
  float estudio(vec3 r){ float e = mix(.03, .22, smoothstep(-.7, .8, r.y)); e += .95 * faixa(r.x, -.70, .10, .10) * faixa(r.y, .05, .62, .25); e += .60 * faixa(r.x, .74, .05, .08) * faixa(r.y, .0, .7, .25); e += .55 * smoothstep(.72, .95, r.y); return e; }
  void main(){
    vec3 t = mix(texture(uF, vUV).rgb, texture(uV, vUV).rgb, step(.5, vLado)); t = mix(t, vCor.rgb, vCor.a);
    vec3 n = normalize(vN), v = normalize(vec3(0., 0., uD) - vP); if (dot(n, v) < 0.) n = -n; float nv = max(dot(n, v), 0.); vec3 r = reflect(-v, n);
    float luz = .5 + .5 * smoothstep(.0, .9, nv) + .22 * (dot(n, normalize(vec3(-.45, .6, .66))) - .66);
    float f = .035 + .965 * pow(1. - nv, 5.), e = estudio(r); vec3 laca = t * luz + e * (f * .55 + .11) * vMat.y * vec3(1., .985, .96);
    float c2 = e * .78 + .09 + .30 * smoothstep(-.15, .6, r.y) + .16 * smoothstep(.0, -.8, r.y); vec3 metal = mix(t * luz, vec3(.94, .97, 1.) * c2, .82);
    float a = clamp(vAlfa, 0., 1.); cor = vec4(clamp(mix(laca, metal, vMat.x), 0., 1.) * a, a);
  }`;
  let PIVO = [-.5, -400, 0], FOTO = 1073.6, D = 3600, DX = 0, DY = 0, SEMV = false; // valores da primeira guitarra; as outras trazem os seus no arquivo
  let gl, tela, prog, U, nIdx, esc, yaw = 0, pit = 0, vy = 0, vp = 0, alvo = null, pega = null, pronto = false, vivo = 0, antes = 0, intro = 0, visivel = true, usou = false, dica, bt, mais, menos;
  const ZMAX = 4, lim = (v, a, b) => Math.max(a, Math.min(b, v)); let Z = 1, ZA = 1, PX = 0, PY = 0, anc = null, B = { cx: 0, cy: 0, s: 1, w: 1, h: 1 };
  const sombra = (tipo, txt) => { const s = gl.createShader(tipo); gl.shaderSource(s, txt); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
  const pegaArq = async (n, tipo) => { const r = await fetch(pasta + n); if (!r.ok) throw new Error(n); return r[tipo](); };
  const malha = async () => { const r = await fetch(pasta + 'malha.bin'); if (!r.ok) throw new Error('malha'); return new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(); };
  // arquivo compacto: colunas separadas, cada valor guardado como diferença do anterior
  const abreMalha = (bin, nV, nI) => { const a = new Uint8Array(bin, 44), o = new Uint8Array(44 + nV * 20 + nI * 2), v = new DataView(o.buffer, 44); let p = 0;
    for (let f = 0; f < 5; f++, p += nV * 2) for (let i = 0, s = 0; i < nV; i++) { const z = a[p + i] | a[p + nV + i] << 8; s = (s + ((z >> 1) ^ -(z & 1))) & 65535; v.setUint16(i * 20 + f * 2, s, true); }
    for (let f = 10; f < 20; f++, p += nV) for (let i = 0, s = 0; i < nV; i++) { s = (s + a[p + i]) & 255; o[44 + i * 20 + f] = s; }
    for (let i = 0, m = 0; i < nI; i++) { const q = m - (a[p + i] | a[p + nI + i] << 8); v.setUint16(nV * 20 + i * 2, q, true); if (q === m) m++; } return o.buffer; };
  const imagem = async n => createImageBitmap(await pegaArq(n, 'blob'), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' });

  const monta = async () => {
    tela = document.createElement('canvas'); tela.className = 'giro'; gl = tela.getContext('webgl2', { antialias: true, alpha: true, premultipliedAlpha: true, powerPreference: 'low-power' }); if (!gl) return;
    let [bin, fr, ve] = await Promise.all([malha(), imagem('frente.webp'), imagem('verso.webp')]);
    const cab = new DataView(bin), nV = cab.getUint32(4, true); let ini = 16; nIdx = cab.getUint32(8, true); esc = cab.getUint32(12, true);
    if (cab.getUint8(3) === 69) { ini = 44; PIVO = [0, 0, 0]; DX = cab.getFloat32(16, true); DY = cab.getFloat32(20, true); FOTO = cab.getFloat32(24, true); D = cab.getFloat32(28, true); const m = cab.getUint32(36, true); SEMV = !!(m & 1); if (m & 2) bin = abreMalha(bin, nV, nIdx); }
    prog = gl.createProgram(); gl.attachShader(prog, sombra(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, sombra(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(prog); if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog)); gl.useProgram(prog);
    U = Object.fromEntries(['uR', 'uPivo', 'uTela', 'uD', 'uEsc', 'uCorte', 'uF', 'uV'].map(k => [k, gl.getUniformLocation(prog, k)]));
    gl.bindVertexArray(gl.createVertexArray()); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Uint8Array(bin, ini, nV * 20), gl.STATIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint8Array(bin, ini + nV * 20, nIdx * 2), gl.STATIC_DRAW);
    [[3, gl.SHORT, false, 0], [2, gl.UNSIGNED_SHORT, true, 6], [3, gl.BYTE, true, 10], [1, gl.UNSIGNED_BYTE, true, 13], [4, gl.UNSIGNED_BYTE, true, 14], [2, gl.UNSIGNED_BYTE, true, 18]].forEach(([q, t, n, o], i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, q, t, n, 20, o); });
    const an = gl.getExtension('EXT_texture_filter_anisotropic'); [fr, ve].forEach((im, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); if (an) gl.texParameterf(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(8, gl.getParameter(an.MAX_TEXTURE_MAX_ANISOTROPY_EXT))); im.close(); });
    gl.uniform1i(U.uF, 0); gl.uniform1i(U.uV, 1); gl.uniform3fv(U.uPivo, PIVO); gl.uniform1f(U.uD, D); gl.uniform1f(U.uEsc, esc); if (casa.closest('.alta')) gl.uniform2f(U.uCorte, FOTO / 2 - DY, 1 / (.24 * FOTO)); // foto com o braço cortado: a ponta dissolve no fundo, como na foto parada
    gl.enable(gl.DEPTH_TEST); gl.clearColor(0, 0, 0, 0);
    tela.tabIndex = 0; tela.setAttribute('role', 'img'); tela.setAttribute('aria-label', `${foto.alt}, em 3D. Use as setas do teclado para girar e as teclas mais e menos para aproximar.`); casa.append(tela);
    const cx = document.createElement('div'); cx.className = 'giro__txt'; cx.innerHTML = `<p>Arraste para girar, ${matchMedia('(pointer: coarse)').matches ? 'abra dois dedos' : 'role'} para aproximar</p>${SEMV ? '' : '<button type="button">Ver o verso</button>'}`; casa.append(cx); dica = cx.firstChild; bt = cx.querySelector('button');
    const zm = document.createElement('div'); zm.className = 'giro__zum'; zm.innerHTML = '<button type="button" aria-label="Aproximar">+</button><button type="button" aria-label="Afastar" disabled>−</button>'; casa.append(zm); [mais, menos] = zm.children; liga(); pronto = true; mede(); desenha();
    casa.classList.add('girando'); if (!calmo && !usou) { intro = performance.now() + 350; acorda(); }
  };
  // a tela 3D cai exatamente em cima da foto parada
  const mede = () => { const k = Math.min(2, devicePixelRatio || 1), w = casa.clientWidth, h = casa.clientHeight; if (!w || !h) return; const W = Math.round(w * k), H = Math.round(h * k); if (tela.width !== W || tela.height !== H) { tela.width = W; tela.height = H; } const a = casa.getBoundingClientRect(), b = foto.getBoundingClientRect(), nw = foto.naturalWidth || +foto.getAttribute('width'), nh = foto.naturalHeight || +foto.getAttribute('height'), s = Math.min(b.width / nw, b.height / nh) * nh / FOTO, cx = b.left - a.left + b.width / 2 + DX * s, cy = b.top - a.top + b.height / 2 - DY * s; gl.viewport(0, 0, W, H); B = { cx, cy, s, w, h }; limita(); };
  // com zoom, a vista anda só até as pontas da guitarra
  const limita = () => { const x = .24 * FOTO * B.s * (Z - 1), y = .53 * FOTO * B.s * (Z - 1); PX = lim(PX, -x, x); PY = lim(PY, -y, y); };
  const zoom = (z, x = B.cx, y = B.h * .62) => { ZA = lim(z, 1, ZMAX); if (ZA < 1.03) ZA = 1; anc = { x, y, rx: (x - B.cx - PX) / Z, ry: (y - B.cy - PY) / Z }; if (calmo) { Z = ZA; segura(); } estado(); acorda(); };
  const segura = () => { if (anc) { PX = anc.x - B.cx - anc.rx * Z; PY = anc.y - B.cy - anc.ry * Z; } limita(); };
  const estado = () => { casa.classList.toggle('zum', ZA > 1); mais.disabled = ZA >= ZMAX - .01; menos.disabled = ZA <= 1; if (ZA > 1) { usou = true; intro = 0; dica.classList.add('ja'); } };
  const gira = v => { yaw = SEMV ? lim(v, -1.2, 1.2) : v; };
  const desenha = () => { const s = B.s * Z; gl.uniform4f(U.uTela, (B.cx + PX) / B.w * 2 - 1, 1 - (B.cy + PY) / B.h * 2, s * 2 / B.w, s * 2 / B.h); const a = Math.cos(yaw), b = Math.sin(yaw), c = Math.cos(pit), d = Math.sin(pit); gl.uniformMatrix3fv(U.uR, false, [a, d * b, -c * b, 0, c, d, b, -d * a, c * a]); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.drawElements(gl.TRIANGLES, nIdx, gl.UNSIGNED_SHORT, 0); if (bt) { const v = Math.cos(alvo ?? yaw) < 0 ? 'Ver a frente' : 'Ver o verso'; if (bt.textContent !== v) bt.textContent = v; } };
  const quadro = t => { vivo = 0; const dt = Math.min(.05, (t - antes) / 1000 || .016); antes = t; let segue = false;
    if (Z !== ZA) { const f = Math.log(ZA / Z); if (Math.abs(f) < .002) Z = ZA; else { Z *= Math.exp(f * (1 - Math.exp(-dt * 13))); segue = true; } segura(); if (Z === ZA) anc = null; }
    if (intro) { const q = (t - intro) / 2600; if (q >= 1) { intro = 0; yaw = 0; } else { if (q > 0) yaw = Math.sin(q * Math.PI * 2) * .62 * Math.sin(q * Math.PI) ** .6; segue = true; } }
    else if (alvo !== null) { const f = alvo - yaw; yaw += f * (1 - Math.exp(-dt * 7)); pit *= Math.exp(-dt * 7); if (Math.abs(f) < .002 && Math.abs(pit) < .002) { yaw = alvo; pit = 0; alvo = null; } else segue = true; }
    else if (!pega && (Math.abs(vy) > .02 || Math.abs(vp) > .02)) { gira(yaw + vy * dt); pit = Math.max(-1.2, Math.min(1.2, pit + vp * dt)); const m = Math.exp(-dt * 2.6); vy *= m; vp *= m * m; segue = true; }
    desenha(); if (segue) acorda(); };
  const acorda = () => { if (!vivo && visivel) vivo = requestAnimationFrame(quadro); };
  const mexeu = () => { usou = true; intro = 0; alvo = null; dica.classList.add('ja'); };
  const liga = () => {
    let ux, uy, ut, pinca = null, toque = null, desce = null, rolou = -1e4, passou = -1e4, deuZoom = -1e4; const dedos = new Map(), ponto = e => { const a = tela.getBoundingClientRect(); return [e.clientX - a.left, e.clientY - a.top]; };
    const meio = () => { const [a, b] = [...dedos.values()]; return { x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2, d: Math.max(20, Math.hypot(a[0] - b[0], a[1] - b[1])) }; };
    // roda do mouse: aproxima quando a página já está no topo; sem zoom, rolar para baixo segue rolando a página
    addEventListener('scroll', () => { rolou = performance.now(); }, { passive: true });
    tela.addEventListener('wheel', e => { const t = performance.now(), d = e.deltaY * [1, 32, 400][e.deltaMode]; if (!e.ctrlKey && ZA <= 1) { if (d > 0 && t - deuZoom < 350) { deuZoom = t; e.preventDefault(); return; } if (d >= 0 || scrollY > 2 || t - rolou < 260 || t - passou < 260) { passou = t; return; } } e.preventDefault(); if (!d) return; deuZoom = t; zoom(ZA * Math.exp(-lim(d, -240, 240) * (e.ctrlKey ? .01 : .0021)), ...ponto(e)); }, { passive: false });
    for (const n of ['touchstart', 'touchmove']) tela.addEventListener(n, e => { if (e.touches.length > 1 && e.cancelable) e.preventDefault(); }, { passive: false });
    mais.addEventListener('click', () => zoom(ZA * 1.6)); menos.addEventListener('click', () => zoom(ZA / 1.6, B.w / 2, B.h / 2));
    tela.addEventListener('pointerdown', e => { if (e.button) return; dedos.set(e.pointerId, ponto(e)); tela.setPointerCapture(e.pointerId); if (dedos.size === 2) { pinca = meio(); pega = desce = null; vy = vp = 0; intro = 0; alvo = null; return; } if (dedos.size > 2) return; desce = { x: e.clientX, y: e.clientY, t: e.timeStamp }; pega = e.pointerId; intro = 0; alvo = null; vy = vp = 0; ux = e.clientX; uy = e.clientY; ut = e.timeStamp; tela.classList.add('pega'); });
    tela.addEventListener('pointermove', e => { if (dedos.has(e.pointerId)) dedos.set(e.pointerId, ponto(e)); if (pinca && dedos.size > 1) { const m = meio(), rx = (pinca.x - B.cx - PX) / Z, ry = (pinca.y - B.cy - PY) / Z; Z = ZA = lim(Z * m.d / pinca.d, 1, ZMAX); PX = m.x - B.cx - rx * Z; PY = m.y - B.cy - ry * Z; anc = null; limita(); pinca = m; estado(); acorda(); return; } if (e.pointerId !== pega) return; const dx = e.clientX - ux, dy = e.clientY - uy, dt = Math.max(.004, (e.timeStamp - ut) / 1000), g = 2.6 / Math.max(240, Math.min(440, casa.clientWidth)); if (!dx && !dy) return; ux = e.clientX; uy = e.clientY; ut = e.timeStamp; if (ZA > 1) { anc = null; PY += dy; if (e.shiftKey) PX += dx; limita(); if (e.shiftKey) { vy = 0; acorda(); return; } } const p0 = pit, gz = g / Math.sqrt(Z); gira(yaw + dx * gz); if (ZA <= 1) pit = Math.max(-1.2, Math.min(1.2, pit + dy * g * .7)); vy = vy * .6 + dx * gz / dt * .4; vp = vp * .6 + (pit - p0) / dt * .4; if (!usou || !dica.classList.contains('ja')) mexeu(); acorda(); });
    const solta = e => { dedos.delete(e.pointerId); if (pinca) { if (dedos.size < 2) { pinca = null; if (Z < 1.06) zoom(1); const r = [...dedos.keys()][0]; if (r !== undefined) { const a = tela.getBoundingClientRect(), p = dedos.get(r); pega = r; ux = p[0] + a.left; uy = p[1] + a.top; ut = e.timeStamp; } } return; } if (e.pointerId !== pega) return; if (e.type === 'pointerup' && desce && e.timeStamp - desce.t < 300 && Math.hypot(e.clientX - desce.x, e.clientY - desce.y) < 9) { if (toque && e.timeStamp - toque.t < 420 && Math.hypot(e.clientX - toque.x, e.clientY - toque.y) < 30) { toque = null; mexeu(); zoom(ZA > 1 ? 1 : 2.5, ...ponto(e)); } else toque = { x: e.clientX, y: e.clientY, t: e.timeStamp }; } pega = null; tela.classList.remove('pega'); if (e.timeStamp - ut > 90 || calmo) vy = vp = 0; vy = Math.max(-9, Math.min(9, vy)); vp = Math.max(-4, Math.min(4, vp)); acorda(); };
    tela.addEventListener('pointerup', solta); tela.addEventListener('pointercancel', solta); tela.addEventListener('dragstart', e => e.preventDefault());
    tela.addEventListener('keydown', e => { if (e.ctrlKey || e.metaKey || e.altKey) return; const z = { '+': ZA * 1.5, '=': ZA * 1.5, '-': ZA / 1.5, 0: 1, Escape: ZA > 1 ? 1 : 0 }[e.key]; if (z) { e.preventDefault(); mexeu(); zoom(z); return; } if (ZA > 1 && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) { e.preventDefault(); anc = null; PY += e.key === 'ArrowUp' ? 70 : -70; limita(); acorda(); return; } const p = { ArrowLeft: [-.26, 0], ArrowRight: [.26, 0], ArrowUp: [0, -.16], ArrowDown: [0, .16] }[e.key]; if (!p) return; e.preventDefault(); mexeu(); gira(yaw + p[0]); pit = Math.max(-1.2, Math.min(1.2, pit + p[1])); acorda(); });
    if (bt) bt.addEventListener('click', () => { const atras = Math.cos(alvo ?? yaw) < 0; mexeu(); vy = vp = 0; const v = Math.round((yaw - (atras ? 0 : Math.PI)) / (2 * Math.PI)) * 2 * Math.PI + (atras ? 0 : Math.PI); if (calmo) { yaw = v; pit = 0; } else alvo = v; acorda(); });
    new ResizeObserver(() => { if (pronto) { mede(); acorda(); } }).observe(casa); new IntersectionObserver(l => { visivel = l[l.length - 1].isIntersecting; if (visivel) acorda(); }).observe(casa);
    tela.addEventListener('webglcontextlost', e => { e.preventDefault(); desliga(); });
  };
  const desliga = () => { casa.classList.remove('girando'); pronto = false; if (tela) tela.remove(); casa.classList.remove('zum'); for (const t of casa.querySelectorAll('.giro__txt,.giro__zum')) t.remove(); };
  // na troca de página quem viaja é a foto, então ela volta a aparecer
  addEventListener('pageswap', () => casa.classList.remove('girando', 'zum')); addEventListener('pageshow', e => { if (e.persisted && pronto) { casa.classList.add('girando'); zoom(1); } });
  const comeca = () => { monta().catch(() => desliga()); };
  const espera = () => ('requestIdleCallback' in window ? requestIdleCallback(comeca, { timeout: 1500 }) : setTimeout(comeca, 300)); document.readyState === 'complete' ? espera() : addEventListener('load', espera, { once: true });
  window.__giro = { poe: (a, b = 0) => { intro = 0; alvo = null; vy = vp = 0; usou = true; yaw = a; pit = b; desenha(); }, pronto: () => pronto, zoom: (z, x = 0, y = 0) => { Z = ZA = z; anc = null; PX = x; PY = y; limita(); estado(); desenha(); }, estado: () => ({ yaw, pit, Z, ZA, PX, PY, cx: B.cx, cy: B.cy }) };
})();
