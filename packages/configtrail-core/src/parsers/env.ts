export interface EnvParseResult {
  values: Record<string, string>;
  errors: string[];
}

/** Parse a .env file: comments, blank lines, `export ` prefix, single/double quotes,
 *  multiline double-quoted values, inline comments for unquoted values. */
export function parseEnv(content: string): EnvParseResult {
  const values: Record<string, string> = {};
  const errors: string[] = [];
  const lines = content.split(/\r?\n/);
  let i = 0;
  while (i < lines.length) {
    let line = lines[i];
    // strip trailing comment for unquoted simple lines
    const trimmed = line.trim();
    if (trimmed === '' || trimmed.startsWith('#')) { i++; continue; }
    if (trimmed.startsWith('export ')) line = line.trim().slice(7);
    const eq = line.indexOf('=');
    if (eq === -1) { errors.push(`line ${i + 1}: missing '='`); i++; continue; }
    const key = line.slice(0, eq).trim().replace(/^export\s+/, '');
    if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(key)) { errors.push(`line ${i + 1}: invalid key '${key}'`); i++; continue; }
    let rest = line.slice(eq + 1).trim();
    let value: string;
    if (rest.startsWith('"')) {
      // multiline double-quoted
      let buf = '';
      let j = i;
      let closed = false;
      while (j < lines.length) {
        let seg = j === i ? rest.slice(1) : lines[j];
        // find closing quote
        let k = 0;
        let closedHere = false;
        while (k < seg.length) {
          const c = seg[k];
          if (c === '\\' && k + 1 < seg.length) { buf += seg[k + 1]; k += 2; continue; }
          if (c === '"') { closedHere = true; k++; break; }
          buf += c; k++;
        }
        if (closedHere) { closed = true; j++; break; }
        buf += '\n';
        j++;
      }
      if (!closed) errors.push(`line ${i + 1}: unterminated double-quoted value`);
      value = buf;
      i = j;
      values[key] = value;
      continue;
    } else if (rest.startsWith("'")) {
      const end = rest.indexOf("'", 1);
      if (end === -1) { errors.push(`line ${i + 1}: unterminated single-quoted value`); value = rest.slice(1); }
      else value = rest.slice(1, end);
      i++;
      values[key] = value;
      continue;
    } else {
      // unquoted: strip inline comment
      const hash = rest.indexOf(' #');
      if (hash !== -1) rest = rest.slice(0, hash).trim();
      value = rest;
      i++;
      values[key] = value;
      continue;
    }
  }
  return { values, errors };
}
