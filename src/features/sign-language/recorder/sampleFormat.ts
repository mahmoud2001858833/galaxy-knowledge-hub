/**
 * Binary file for one recorded take ("SGN1"), gzip-compressed in storage.
 * Read by ml/sign/sign_ml/sample_format.py. Little-endian:
 *   0  'SGN1'            4 bytes
 *   4  specVersion       uint16
 *   6  frameDim          uint16
 *   8  frameCount        uint32
 *   12 aspect            float32 (already applied to x/z by packFrame; kept for reference)
 *   16 timestamps        float32 × frameCount (ms from the first frame)
 *   …  frames            float32 × frameCount × frameDim (packFrame output, NaN = missing)
 */
export const SAMPLE_MAGIC = 'SGN1';
const HEADER = 16;

export interface Sample {
  specVersion: number;
  frameDim: number;
  aspect: number;
  timestamps: Float32Array;
  frames: Float32Array[];
}

export function encodeSample(s: Sample): Uint8Array {
  const n = s.frames.length;
  const buf = new ArrayBuffer(HEADER + 4 * n * (1 + s.frameDim));
  const v = new DataView(buf);
  for (let i = 0; i < 4; i++) v.setUint8(i, SAMPLE_MAGIC.charCodeAt(i));
  v.setUint16(4, s.specVersion, true);
  v.setUint16(6, s.frameDim, true);
  v.setUint32(8, n, true);
  v.setFloat32(12, s.aspect, true);
  let o = HEADER;
  for (let i = 0; i < n; i++, o += 4) v.setFloat32(o, s.timestamps[i], true);
  for (const f of s.frames) {
    if (f.length !== s.frameDim) throw new Error(`frame has ${f.length} values, expected ${s.frameDim}`);
    for (let i = 0; i < f.length; i++, o += 4) v.setFloat32(o, f[i], true);
  }
  return new Uint8Array(buf);
}

export function decodeSample(bytes: Uint8Array): Sample {
  const v = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const magic = String.fromCharCode(...bytes.subarray(0, 4));
  if (magic !== SAMPLE_MAGIC) throw new Error(`not a sign sample (magic ${JSON.stringify(magic)})`);
  const specVersion = v.getUint16(4, true), frameDim = v.getUint16(6, true), n = v.getUint32(8, true);
  if (bytes.byteLength !== HEADER + 4 * n * (1 + frameDim)) throw new Error('truncated sign sample');
  const aspect = v.getFloat32(12, true);
  let o = HEADER;
  const timestamps = new Float32Array(n);
  for (let i = 0; i < n; i++, o += 4) timestamps[i] = v.getFloat32(o, true);
  const frames: Float32Array[] = [];
  for (let f = 0; f < n; f++) {
    const fr = new Float32Array(frameDim);
    for (let i = 0; i < frameDim; i++, o += 4) fr[i] = v.getFloat32(o, true);
    frames.push(fr);
  }
  return { specVersion, frameDim, aspect, timestamps, frames };
}

async function pipe(bytes: Uint8Array, stream: CompressionStream | DecompressionStream): Promise<Uint8Array> {
  const out = new Response(new Blob([new Uint8Array(bytes).buffer]).stream().pipeThrough(stream));
  return new Uint8Array(await out.arrayBuffer());
}

export const gzip = (bytes: Uint8Array) => pipe(bytes, new CompressionStream('gzip'));
export const gunzip = (bytes: Uint8Array) => pipe(bytes, new DecompressionStream('gzip'));
