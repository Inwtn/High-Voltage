import fs from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { longo } from './arquivos.mjs';

const MEDIDA_PADRAO = [3, 4];

export function medidaWebp(arquivo) {
  try {
    const bytes = fs.readFileSync(longo(arquivo));
    const formato = bytes.toString('latin1', 12, 16);
    if (formato === 'VP8X') return [1 + bytes.readUIntLE(24, 3), 1 + bytes.readUIntLE(27, 3)];
    if (formato === 'VP8L') {
      const medidas = bytes.readUInt32LE(21);
      return [1 + (medidas & 16383), 1 + ((medidas >> 14) & 16383)];
    }
    return [bytes.readUInt16LE(26) & 16383, bytes.readUInt16LE(28) & 16383];
  } catch {
    return MEDIDA_PADRAO;
  }
}

export const ehWebp = bytes =>
  bytes.subarray(0, 4).toString() === 'RIFF' && bytes.subarray(8, 12).toString() === 'WEBP';

/** O volume 3D guarda no cabeçalho se a guitarra não tem foto de trás. */
export function volumeSemVerso(arquivo) {
  try {
    const bytes = gunzipSync(fs.readFileSync(longo(arquivo)));
    return bytes.toString('latin1', 0, 4) === 'HV3E' && (bytes.readUInt32LE(36) & 1) === 1;
  } catch {
    return false;
  }
}
