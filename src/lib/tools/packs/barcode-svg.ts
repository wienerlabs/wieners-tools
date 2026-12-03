const escapeXml = (value: string) =>
  value.replace(/[<>&"']/g, (char) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", '"': "&quot;", "'": "&apos;" })[char] ?? char);

export function barcodeSvg(bars: Array<{ data: string; text: string }>, showText = true) {
  const unit = 2;
  const height = 80;
  const fontSize = 16;
  const margin = 12;
  const total = bars.reduce((sum, bar) => sum + bar.data.length, 0);
  const width = total * unit + margin * 2;
  const fullHeight = height + margin * 2 + (showText ? fontSize + 6 : 0);
  const rects: string[] = [];
  const labels: string[] = [];
  let x = margin;
  for (const bar of bars) {
    const start = x;
    for (const run of bar.data.matchAll(/1+/g)) {
      rects.push(`<rect x="${start + (run.index ?? 0) * unit}" y="${margin}" width="${run[0].length * unit}" height="${height}"/>`);
    }
    x += bar.data.length * unit;
    if (showText && bar.text) {
      labels.push(`<text x="${(start + x) / 2}" y="${margin + height + fontSize + 2}" text-anchor="middle">${escapeXml(bar.text)}</text>`);
    }
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${fullHeight}" width="${width}" height="${fullHeight}"><rect width="100%" height="100%" fill="#ffffff"/><g fill="#101828">${rects.join("")}</g><g fill="#101828" font-family="ui-monospace, Menlo, monospace" font-size="${fontSize}">${labels.join("")}</g></svg>`;
}
