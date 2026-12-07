// Every skills/*/SKILL.md must have frontmatter that strict YAML parsers accept.
// The skills CLI parses it with the `yaml` package and silently skips a skill it
// cannot parse (an unquoted description containing ": " broke workspace-release).
//
// The checks below need no dependencies. CI also installs `yaml` (the parser the
// skills CLI uses); when it is importable, each frontmatter is parsed with it too.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SKILLS = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'skills');
const skills = fs.readdirSync(SKILLS, { withFileTypes: true })
  .filter((d) => d.isDirectory() && fs.existsSync(path.join(SKILLS, d.name, 'SKILL.md')))
  .map((d) => d.name);

let yaml = null;
try { yaml = await import('yaml'); } catch { /* optional: CI installs it */ }

/** The raw frontmatter block, or null. */
function block(text) {
  const m = text.match(/^---\r?\n([\s\S]*?)\r?\n---(\r?\n|$)/);
  return m ? m[1] : null;
}

/** Top-level `key: value` lines (indented lines belong to the key above). */
function topLevel(fm) {
  const out = [];
  for (const [i, line] of fm.split(/\r?\n/).entries()) {
    if (!line.trim() || /^\s/.test(line) || line.startsWith('#')) continue;
    const m = line.match(/^([A-Za-z0-9_-]+):(?:\s+(.*))?$/);
    out.push(m ? { line: i + 2, key: m[1], value: (m[2] ?? '').trim() } : { line: i + 2, bad: line });
  }
  return out;
}

/** Why a one-line YAML value is unsafe, or null when it is fine. */
function unsafeValue(v) {
  if (v === '' || /^[|>][-+]?$/.test(v)) return null; // nested mapping or block scalar
  if (v.startsWith('"')) return /^"(?:[^"\\]|\\.)*"$/.test(v) ? null : 'double-quoted value is not closed or has an unescaped "';
  if (v.startsWith("'")) return /^'(?:[^']|'')*'$/.test(v) ? null : "single-quoted value is not closed or has an unescaped '";
  if (/^[-?:,[\]{}#&*!|>%@`]/.test(v)) return `plain value starts with the YAML indicator "${v[0]}"`;
  if (/:(\s|$)/.test(v)) return 'plain value contains ": " (strict YAML reads it as a nested mapping); quote it or use >-';
  if (/\s#/.test(v)) return 'plain value contains " #" (YAML reads the rest as a comment); quote it';
  return null;
}

test('unsafeValue: catches what broke workspace-release, allows quoted and block values', () => {
  assert.match(unsafeValue('Release a repo. VERSION is the source of truth: the bump'), /nested mapping/);
  assert.match(unsafeValue('ends with a colon:'), /nested mapping/);
  assert.match(unsafeValue('has a # comment'), /comment/);
  assert.match(unsafeValue('"unclosed'), /not closed/);
  assert.match(unsafeValue('* starts with an alias'), /indicator/);
  assert.equal(unsafeValue('"Release: quoted is fine"'), null);
  assert.equal(unsafeValue("'it''s fine: really'"), null);
  assert.equal(unsafeValue('>-'), null);
  assert.equal(unsafeValue('plain, with "quotes" and C# and a:b'), null);
});

test('skills/ has SKILL.md files to check', () => {
  assert.ok(skills.length > 0);
});

for (const name of skills) {
  test(`${name}/SKILL.md frontmatter is valid strict YAML with name and description`, () => {
    const file = `skills/${name}/SKILL.md`;
    const fm = block(fs.readFileSync(path.join(SKILLS, name, 'SKILL.md'), 'utf8'));
    assert.ok(fm !== null, `${file}: no --- frontmatter block at the top`);

    const fields = {};
    for (const f of topLevel(fm)) {
      assert.ok(!f.bad, `${file}:${f.line}: not a "key: value" line: ${f.bad}`);
      assert.ok(!(f.key in fields), `${file}:${f.line}: duplicate key ${f.key}`);
      const why = unsafeValue(f.value);
      assert.equal(why, null, `${file}:${f.line}: ${f.key}: ${why}`);
      fields[f.key] = f.value;
    }
    assert.equal(fields.name, name, `${file}: name must be present and equal the folder name`);
    assert.ok(fields.description, `${file}: missing description`);

    if (yaml) {
      let data;
      assert.doesNotThrow(() => { data = yaml.parse(fm, { strict: true, uniqueKeys: true }); }, `${file}: yaml.parse failed`);
      assert.equal(typeof data.description, 'string', `${file}: description must be a string`);
      assert.ok(data.description.length <= 1024, `${file}: description is over 1024 characters`);
      assert.ok(!/[<>]/.test(data.description), `${file}: description must not contain angle brackets`);
    }
  });
}
