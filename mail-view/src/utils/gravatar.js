export const DEFAULT_GRAVATAR_SOURCE = 'official';

export const GRAVATAR_SOURCES = Object.freeze({
  official: { prefix: 'https://gravatar.com/avatar', labelKey: 'gravatarSourceOfficial' },
  cravatar: { prefix: 'https://cravatar.cn/avatar', labelKey: 'gravatarSourceCravatar' },
  lolinet: { prefix: 'https://gravatar.loli.net/avatar', labelKey: 'gravatarSourceLoliNet' },
  v2ex: { prefix: 'https://cdn.v2ex.com/gravatar', labelKey: 'gravatarSourceV2ex' },
  ohtoai: { prefix: 'https://avatar.ohtoai.top/avatar', labelKey: 'gravatarSourceOhtoai' },
});

export function normalizeGravatarSource(source) {
  return typeof source === 'string' && Object.prototype.hasOwnProperty.call(GRAVATAR_SOURCES, source)
    ? source : DEFAULT_GRAVATAR_SOURCE;
}

const MD5_S = [
  7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22,
  5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20,
  4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23,
  6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21,
];
const MD5_K = Array.from({ length: 64 }, (_, index) =>
  Math.floor(Math.abs(Math.sin(index + 1)) * 0x100000000) >>> 0);

// Gravatar expects the lowercase email MD5; Web Crypto has no MD5, so keep a
// small synchronous implementation here to work with every mirror.
export function md5(text) {
  const input = new TextEncoder().encode(String(text));
  const bitLength = input.length * 8;
  const paddedLength = Math.ceil((input.length + 9) / 64) * 64;
  const bytes = new Uint8Array(paddedLength);
  bytes.set(input);
  bytes[input.length] = 0x80;
  const view = new DataView(bytes.buffer);
  view.setUint32(paddedLength - 8, bitLength >>> 0, true);
  view.setUint32(paddedLength - 4, Math.floor(bitLength / 0x100000000) >>> 0, true);

  let a0 = 0x67452301;
  let b0 = 0xefcdab89;
  let c0 = 0x98badcfe;
  let d0 = 0x10325476;

  for (let offset = 0; offset < paddedLength; offset += 64) {
    const words = new Uint32Array(16);
    for (let index = 0; index < 16; index += 1) {
      words[index] = view.getUint32(offset + index * 4, true);
    }
    let a = a0;
    let b = b0;
    let c = c0;
    let d = d0;
    for (let index = 0; index < 64; index += 1) {
      let f;
      let g;
      if (index < 16) {
        f = (b & c) | (~b & d);
        g = index;
      } else if (index < 32) {
        f = (d & b) | (~d & c);
        g = (5 * index + 1) % 16;
      } else if (index < 48) {
        f = b ^ c ^ d;
        g = (3 * index + 5) % 16;
      } else {
        f = c ^ (b | ~d);
        g = (7 * index) % 16;
      }
      f = (f + a + MD5_K[index] + words[g]) >>> 0;
      a = d;
      d = c;
      c = b;
      b = (b + ((f << MD5_S[index]) | (f >>> (32 - MD5_S[index])))) >>> 0;
    }
    a0 = (a0 + a) >>> 0;
    b0 = (b0 + b) >>> 0;
    c0 = (c0 + c) >>> 0;
    d0 = (d0 + d) >>> 0;
  }

  const out = new Uint8Array(16);
  const outView = new DataView(out.buffer);
  outView.setUint32(0, a0, true);
  outView.setUint32(4, b0, true);
  outView.setUint32(8, c0, true);
  outView.setUint32(12, d0, true);
  return Array.from(out, byte => byte.toString(16).padStart(2, '0')).join('');
}

export function gravatarUrl(email, size = 64, source = DEFAULT_GRAVATAR_SOURCE) {
  const normalized = String(email || '').trim().toLowerCase();
  if (!normalized) return '';
  const config = GRAVATAR_SOURCES[normalizeGravatarSource(source)];
  const pixels = Math.min(512, Math.max(32, Math.round(Number(size) || 64) * 2));
  return `${config.prefix}/${md5(normalized)}?s=${pixels}&d=404&r=g`;
}
