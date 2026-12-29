import { FRAGMENTO, VERTICE } from './shaders.js';

const BYTES_POR_VERTICE = 20;
const UNIFORMES = ['uR', 'uTela', 'uD', 'uEsc', 'uCorte', 'uF', 'uV', 'uP', 'uFoto', 'uTemFoto', 'uRepouso'];

function compilar(gl, tipo, texto) {
  const shader = gl.createShader(tipo);
  gl.shaderSource(shader, texto);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader));
  return shader;
}

function criarPrograma(gl) {
  const programa = gl.createProgram();
  gl.attachShader(programa, compilar(gl, gl.VERTEX_SHADER, VERTICE));
  gl.attachShader(programa, compilar(gl, gl.FRAGMENT_SHADER, FRAGMENTO));
  gl.linkProgram(programa);
  if (!gl.getProgramParameter(programa, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(programa));
  gl.useProgram(programa);
  return programa;
}

function carregarVertices(gl, { vertices, indices }) {
  const atributos = [
    [3, gl.SHORT, false, 0], // posição
    [2, gl.UNSIGNED_SHORT, true, 6], // lugar na foto
    [3, gl.BYTE, true, 10], // direção da superfície
    [1, gl.UNSIGNED_BYTE, true, 13], // frente ou verso
    [4, gl.UNSIGNED_BYTE, true, 14], // cor
    [2, gl.UNSIGNED_BYTE, true, 18], // metal e verniz
  ];
  gl.bindVertexArray(gl.createVertexArray());
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.STATIC_DRAW);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW);
  atributos.forEach(([valores, tipo, normalizado, inicio], i) => {
    gl.enableVertexAttribArray(i);
    gl.vertexAttribPointer(i, valores, tipo, normalizado, BYTES_POR_VERTICE, inicio);
  });
}

function carregarTextura(gl, imagem, unidade) {
  const nitidez = gl.getExtension('EXT_texture_filter_anisotropic');
  gl.activeTexture(gl.TEXTURE0 + unidade);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, imagem);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  if (nitidez) {
    const maxima = gl.getParameter(nitidez.MAX_TEXTURE_MAX_ANISOTROPY_EXT);
    gl.texParameterf(gl.TEXTURE_2D, nitidez.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(8, maxima));
  }
  imagem.close();
}

function matrizDeGiro(giro, inclinacao) {
  const [cg, sg, ci, si] = [Math.cos(giro), Math.sin(giro), Math.cos(inclinacao), Math.sin(inclinacao)];
  return [cg, si * sg, -ci * sg, 0, ci, si, sg, -si * cg, ci * cg];
}

export function criarCena(gl, malha, [frente, verso, foto], { bracoCortado }) {
  const programa = criarPrograma(gl);
  const uniforme = Object.fromEntries(UNIFORMES.map(nome => [nome, gl.getUniformLocation(programa, nome)]));
  carregarVertices(gl, malha);
  carregarTextura(gl, frente, 0);
  carregarTextura(gl, verso, 1);
  carregarTextura(gl, foto, 2);

  gl.uniform1i(uniforme.uF, 0);
  gl.uniform1i(uniforme.uV, 1);
  gl.uniform1i(uniforme.uP, 2);
  gl.uniform1f(uniforme.uTemFoto, malha.fotoEncaixa ? 1 : 0);
  gl.uniform4f(
    uniforme.uFoto,
    1 / malha.larguraDaFoto,
    -1 / malha.alturaDaFoto,
    .5 + malha.desvioX / malha.larguraDaFoto,
    .5 - malha.desvioY / malha.alturaDaFoto,
  );
  gl.uniform1f(uniforme.uD, malha.distancia);
  gl.uniform1f(uniforme.uEsc, malha.escala);
  if (bracoCortado) {
    // a ponta do braço dissolve no fundo, como na foto parada
    gl.uniform2f(uniforme.uCorte, malha.alturaDaFoto / 2 - malha.desvioY, 1 / (.24 * malha.alturaDaFoto));
  }
  gl.enable(gl.DEPTH_TEST);
  gl.clearColor(0, 0, 0, 0);

  return {
    redimensionar(largura, altura) {
      const { canvas } = gl;
      if (canvas.width !== largura || canvas.height !== altura) Object.assign(canvas, { width: largura, height: altura });
      gl.viewport(0, 0, largura, altura);
    },
    desenhar({ quadro, x, y, zoom, giro, inclinacao, repouso }) {
      const escala = quadro.escala * zoom;
      gl.uniform4f(
        uniforme.uTela,
        (quadro.cx + x) / quadro.largura * 2 - 1,
        1 - (quadro.cy + y) / quadro.altura * 2,
        escala * 2 / quadro.largura,
        escala * 2 / quadro.altura,
      );
      gl.uniform1f(uniforme.uRepouso, repouso);
      gl.uniformMatrix3fv(uniforme.uR, false, matrizDeGiro(giro, inclinacao));
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.drawElements(gl.TRIANGLES, malha.totalDeIndices, gl.UNSIGNED_SHORT, 0);
    },
  };
}
