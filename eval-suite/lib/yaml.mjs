/**
 * yaml.mjs -- a tolerant, ZERO-DEPENDENCY YAML reader scoped to the DoD schema's subset of YAML.
 *
 * The eval-suite is pure Node (no node_modules), and `dod.yaml` is a constrained, well-controlled
 * shape (the .claude/epic-dod.template.yaml schema). This reader understands exactly the constructs
 * that schema uses -- block mappings, block sequences, compact sequences-of-maps, `>`/`|` block
 * scalars, quoted/plain scalars, inline comments -- and returns plain JS objects/arrays/strings.
 * It is NOT a general YAML parser. Single source for dod-lint.mjs + epic-packet.mjs.
 */

export function stripInlineComment(s) {
  // Remove a ` #...` comment that is NOT inside quotes. A YAML inline comment must be preceded by
  // whitespace (so a `#` not preceded by a space -- e.g. in a fragment -- is preserved).
  let q = null;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (q) {
      if (c === q) q = null;
    } else if (c === '"' || c === "'") {
      q = c;
    } else if (c === "#" && (i === 0 || /\s/.test(s[i - 1]))) {
      return s.slice(0, i);
    }
  }
  return s;
}

export function unquote(v) {
  v = v.trim();
  if (v.length >= 2 && ((v[0] === '"' && v.endsWith('"')) || (v[0] === "'" && v.endsWith("'")))) {
    return v.slice(1, -1);
  }
  return v;
}

const indentOf = (s) => (s.match(/^(\s*)/)[1] || "").length;
const isBlank = (s) => /^\s*$/.test(s);
const isFullComment = (s) => /^\s*#/.test(s);

export function parseYaml(src) {
  const lines = src.split(/\r?\n/);
  let i = 0;

  const skipIgnorable = () => {
    while (i < lines.length && (isBlank(lines[i]) || isFullComment(lines[i]))) i++;
  };

  function parseBlockScalar(keyIndent, style) {
    const buf = [];
    while (i < lines.length) {
      const ln = lines[i];
      if (isBlank(ln)) { buf.push(""); i++; continue; }
      if (indentOf(ln) <= keyIndent) break;
      buf.push(ln.trim());
      i++;
    }
    while (buf.length && buf[buf.length - 1] === "") buf.pop();
    return style === "|" ? buf.join("\n") : buf.join(" ").replace(/\s+/g, " ").trim();
  }

  function parseValue(rest, keyIndent) {
    rest = stripInlineComment(rest).trim();
    if (/^[>|][+-]?$/.test(rest)) return parseBlockScalar(keyIndent, rest[0]);
    if (rest !== "") return unquote(rest);
    const save = i;
    skipIgnorable();
    if (i >= lines.length) { i = save; return ""; }
    const childIndent = indentOf(lines[i]);
    if (childIndent <= keyIndent) { i = save; return ""; }
    const childContent = lines[i].slice(childIndent);
    if (childContent === "-" || childContent.startsWith("- ")) return parseSequence(childIndent);
    return parseMapping(childIndent);
  }

  function consumeKeyVal(content, keyIndent) {
    const m = content.match(/^([^:]+):(.*)$/);
    if (!m) { i++; return [content.trim(), ""]; }
    const key = m[1].trim();
    i++;
    const value = parseValue(m[2], keyIndent);
    return [key, value];
  }

  function parseMapping(indent) {
    const obj = {};
    while (true) {
      skipIgnorable();
      if (i >= lines.length) break;
      const ln = lines[i];
      const ind = indentOf(ln);
      if (ind !== indent) break;
      const content = ln.slice(ind);
      if (content.startsWith("- ") || content === "-") break;
      const [k, v] = consumeKeyVal(content, indent);
      obj[k] = v;
    }
    return obj;
  }

  function parseSequence(indent) {
    const arr = [];
    while (true) {
      skipIgnorable();
      if (i >= lines.length) break;
      const ln = lines[i];
      const ind = indentOf(ln);
      if (ind !== indent) break;
      const content = ln.slice(ind);
      if (!(content === "-" || content.startsWith("- "))) break;
      const afterDash = content.slice(1);
      const lead = (afterDash.match(/^(\s*)/)[1] || "").length;
      const firstCol = indent + 1 + lead;
      const firstContent = afterDash.slice(lead);
      if (firstContent === "") { i++; arr.push(parseValue("", indent)); continue; }
      if (/^[^:\s][^:]*:(\s|$)/.test(stripInlineComment(firstContent))) {
        const obj = {};
        const [k, v] = consumeKeyVal(firstContent, firstCol);
        obj[k] = v;
        while (true) {
          skipIgnorable();
          if (i >= lines.length) break;
          const ln2 = lines[i];
          const ind2 = indentOf(ln2);
          if (ind2 !== firstCol) break;
          const c2 = ln2.slice(ind2);
          if (c2.startsWith("- ") || c2 === "-") break;
          const [k2, v2] = consumeKeyVal(c2, firstCol);
          obj[k2] = v2;
        }
        arr.push(obj);
      } else {
        i++;
        arr.push(unquote(stripInlineComment(firstContent)));
      }
    }
    return arr;
  }

  skipIgnorable();
  if (i >= lines.length) return {};
  return parseMapping(indentOf(lines[i]));
}
