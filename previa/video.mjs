// Junta os quadros num MP4 (H.264, 30 por segundo) com o codificador do próprio Chrome, sem instalar ffmpeg.
import fs from 'node:fs';
const FPS = 30;
const u32 = n => { const b = Buffer.alloc(4); b.writeUInt32BE(n >>> 0); return b; }, u16 = n => { const b = Buffer.alloc(2); b.writeUInt16BE(n); return b; }, z = n => Buffer.alloc(n);
const cx = (tipo, ...p) => { const c = Buffer.concat(p); return Buffer.concat([u32(c.length + 8), Buffer.from(tipo, 'latin1'), c]); };
const MAT = Buffer.concat([0x10000, 0, 0, 0, 0x10000, 0, 0, 0, 0x40000000].map(u32));

function mp4(L, A, avcC, am) { // am: [{ d: Buffer, chave }]
  const n = am.length, ftyp = cx('ftyp', Buffer.from('isom'), u32(512), Buffer.from('isomiso2avc1mp41')), chaves = am.flatMap((a, i) => a.chave ? [i + 1] : []);
  const tabela = ini => cx('stbl',
    cx('stsd', u32(0), u32(1), cx('avc1', z(6), u16(1), z(16), u16(L), u16(A), u32(0x480000), u32(0x480000), z(4), u16(1), z(32), u16(24), u16(0xffff), cx('avcC', avcC))),
    cx('stts', u32(0), u32(1), u32(n), u32(1)), cx('stss', u32(0), u32(chaves.length), ...chaves.map(u32)), cx('stsc', u32(0), u32(1), u32(1), u32(n), u32(1)),
    cx('stsz', u32(0), u32(0), u32(n), ...am.map(a => u32(a.d.length))), cx('stco', u32(0), u32(1), u32(ini)));
  const moov = ini => cx('moov', cx('mvhd', u32(0), z(8), u32(FPS), u32(n), u32(0x10000), u16(0x100), z(10), MAT, z(24), u32(2)),
    cx('trak', cx('tkhd', u32(3), z(8), u32(1), z(4), u32(n), z(8), z(8), MAT, u32(L << 16), u32(A << 16)),
      cx('mdia', cx('mdhd', u32(0), z(8), u32(FPS), u32(n), u16(0x55c4), z(2)), cx('hdlr', z(8), Buffer.from('vide'), z(12), Buffer.from('Video\0')),
        cx('minf', cx('vmhd', u32(1), z(8)), cx('dinf', cx('dref', u32(0), u32(1), cx('url ', u32(1)))), tabela(ini)))));
  return Buffer.concat([ftyp, moov(ftyp.length + moov(0).length + 8), cx('mdat', ...am.map(a => a.d))]);
}

export async function emVideo(pg, quadros, saida, bits = 2.4e6) {
  const am = []; let avcC;
  await pg.route('**/__quadro/*', r => r.fulfill({ contentType: 'image/jpeg', body: fs.readFileSync(quadros[+r.request().url().split('/').pop()].arq) }));
  await pg.route('**/__video', r => r.fulfill({ contentType: 'text/html', body: '<title>v</title>' })); await pg.goto('http://localhost:4173/__video');
  await pg.exposeFunction('chega', (b64, chave, desc) => { if (desc) avcC = Buffer.from(desc, 'base64'); am.push({ d: Buffer.from(b64, 'base64'), chave }); });
  // a cada 1/30 s vale o último quadro desenhado
  const t0 = quadros[0].t, total = Math.floor((quadros.at(-1).t - t0) * FPS), mapa = [];
  for (let i = 0, k = 0; i < total; i++) { while (k + 1 < quadros.length && quadros[k + 1].t - t0 <= i / FPS) k++; mapa.push(k); }
  const [L, A] = await pg.evaluate(async ({ mapa, bits, FPS }) => {
    const b64 = u => { let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(s); };
    const pega = async k => createImageBitmap(await (await fetch('/__quadro/' + k)).blob());
    let bm = await pega(mapa[0]), atual = mapa[0], fila = Promise.resolve(), falha, antes = -1;
    const L = bm.width & ~1, A = bm.height & ~1, g = new OffscreenCanvas(L, A).getContext('2d', { alpha: false });
    const enc = new VideoEncoder({ error: e => { falha = e; }, output: (c, m) => {
      if (c.timestamp <= antes) falha = new Error('quadros fora de ordem'); antes = c.timestamp;
      const u = new Uint8Array(c.byteLength), d = m?.decoderConfig?.description, desc = d ? b64(ArrayBuffer.isView(d) ? new Uint8Array(d.buffer, d.byteOffset, d.byteLength) : new Uint8Array(d)) : ''; c.copyTo(u);
      fila = fila.then(() => window.chega(b64(u), c.type === 'key', desc));
    } });
    enc.configure({ codec: 'avc1.640028', width: L, height: A, bitrate: bits, framerate: FPS, latencyMode: 'quality', avc: { format: 'avc' } });
    for (let i = 0; i < mapa.length; i++) {
      if (falha) throw falha; if (mapa[i] !== atual) { bm.close(); bm = await pega(atual = mapa[i]); }
      g.drawImage(bm, 0, 0, L, A); const q = new VideoFrame(g.canvas, { timestamp: Math.round(i * 1e6 / FPS), duration: Math.round(1e6 / FPS) }); enc.encode(q, { keyFrame: i % (FPS * 3) === 0 }); q.close();
      while (enc.encodeQueueSize > 8) await new Promise(r => setTimeout(r, 2));
    }
    await enc.flush(); await fila; if (falha) throw falha; return [L, A];
  }, { mapa, bits, FPS });
  const b = mp4(L, A, avcC, am); fs.writeFileSync(saida, b); return b.length / 1048576;
}
