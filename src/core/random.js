// Mulberry32 with string hashing. Every stage owns an independent named stream.
export function rng(seed) {
  let a = 2166136261;
  for (const char of String(seed)) a = Math.imul(a ^ char.charCodeAt(0), 16777619);
  const random = () => {
    a |= 0; a = a + 0x6D2B79F5 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
  random.int = (min, max) => min + Math.floor(random() * (max - min + 1));
  random.pick = values => values[random.int(0, values.length - 1)];
  random.shuffle = values => {
    const copy = [...values];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = random.int(0, i); [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  };
  return random;
}
export const key = (x, y) => `${x},${y}`;
export const unkey = s => s.split(',').map(Number);
export const neighbors = (x, y) => [[x+1,y], [x,y+1], [x-1,y], [x,y-1]];
export const clone = value => structuredClone(value);
export const escapeHTML = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[c]));
