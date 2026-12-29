import fs from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { longo } from './arquivos.mjs';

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
