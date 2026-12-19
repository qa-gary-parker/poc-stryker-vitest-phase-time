export function wrapText(text: string, width: number): string[] {
  if (!(width >= 1)) throw new RangeError(`width must be at least 1, got ${width}`);
  width = Math.floor(width);
  const lines: string[] = [];
  let line = '';
  for (const word of text.split(/\s+/).filter(Boolean)) {
    let rest = word;
    if (rest.length > width) {
      if (line) lines.push(line);
      while (rest.length > width) {
        lines.push(rest.slice(0, width));
        rest = rest.slice(width);
      }
      line = rest;
    } else if (!line) {
      line = rest;
    } else if (line.length + 1 + rest.length <= width) {
      line += ' ' + rest;
    } else {
      lines.push(line);
      line = rest;
    }
  }
  if (line) lines.push(line);
  return lines;
}
