function hashString(str) {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = (hash << 5) - hash + str.charCodeAt(i);
    hash |= 0;
  }
  return Math.abs(hash);
}

export default function Identicon({ seed, size = 36 }) {
  const h = hashString(seed || '?');
  const palette = ['#6C63FF', '#2DD4BF', '#FF6B9D', '#FFB86C', '#8B8A99'];
  const color = palette[h % palette.length];
  const grid = 5;
  const half = Math.ceil(grid / 2);
  let bits = h;
  const cells = [];
  for (let x = 0; x < half; x++) {
    for (let y = 0; y < grid; y++) {
      bits = (bits * 1103515245 + 12345) & 0x7fffffff;
      if (bits % 2 === 0) {
        cells.push([x, y]);
        cells.push([grid - 1 - x, y]);
      }
    }
  }
  const cell = size / grid;
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} style={{ borderRadius: 6, background: 'var(--surface-alt)', flexShrink: 0 }}>
      {cells.map(([x, y], i) => (
        <rect key={i} x={x * cell} y={y * cell} width={cell} height={cell} fill={color} />
      ))}
    </svg>
  );
}
