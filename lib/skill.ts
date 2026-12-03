export type Skill = {
  file: string;
  name: string;
  description: string;
  body: string;
  raw: string;
  approxTokens: number;
};

// Minimal frontmatter reader: handles `key: value`, quoted values, and `>` / `|` block scalars.
export function parseSkill(file: string, raw: string): Skill {
  const fm: Record<string, string> = {};
  let body = raw;
  const match = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?/);
  if (match) {
    body = raw.slice(match[0].length);
    const lines = match[1].split(/\r?\n/);
    for (let i = 0; i < lines.length; i++) {
      const m = lines[i].match(/^([A-Za-z0-9_-]+):\s*(.*)$/);
      if (!m) continue;
      let value = m[2].trim();
      if (value === ">" || value === "|" || value === ">-" || value === "|-") {
        const block: string[] = [];
        while (i + 1 < lines.length && /^\s+/.test(lines[i + 1])) block.push(lines[++i].trim());
        value = block.join(value.startsWith(">") ? " " : "\n");
      }
      fm[m[1]] = value.replace(/^["']|["']$/g, "");
    }
  }
  return {
    file,
    name: fm.name || file.replace(/\.md$/, ""),
    description: fm.description || "(no description in frontmatter)",
    body: body.trim(),
    raw,
    approxTokens: Math.round(raw.length / 4),
  };
}
