import { execFileSync } from 'node:child_process';
import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = fileURLToPath(new URL('..', import.meta.url));

function sourceFiles(directory: string): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name);
    return entry.isDirectory() ? sourceFiles(path)
      : /\.(?:css|[cm]?[jt]sx?)$/.test(entry.name) ? [path] : [];
  });
}

function literalViolations(source: string): string[] {
  source = source.replace(/@font-face\s*\{[^}]*\}/gi, (block) =>
    block.replace(/font-family\s*:[^;}]*(?:;|(?=\}))/gi, ''));
  const violations: string[] = [];
  if (/#[\da-f]{3,8}\b|\b(?:rgb|rgba|hsl|hsla)\s*\(/i.test(source)) violations.push('raw color');
  if (/(?:font-size|fontSize)\s*:\s*['"]?\s*\d+(?:\.\d+)?px/i.test(source)) violations.push('raw font size');
  for (const match of source.matchAll(/(?:font-family|fontFamily)\s*:\s*([^;\n}]+)/gi)) {
    if (!/^\s*['"`]?var\(--[\w-]+\)['"`]?\s*,?\s*$/.test(match[1])) violations.push('raw font family');
  }
  return violations;
}

describe('design source of truth', () => {
  it('keeps generated CSS, typed tokens and catalog fresh', () => {
    expect(() => execFileSync('bun', ['run', 'tokens:check'], {
      cwd: root, encoding: 'utf8', stdio: 'pipe',
    })).not.toThrow();
  }, 30_000);

  it('rejects visual literals throughout production source', () => {
    const findings = sourceFiles(join(root, 'src')).flatMap((path) =>
      literalViolations(readFileSync(path, 'utf8')).map((rule) => `${relative(root, path)}: ${rule}`));
    expect(findings).toEqual([]);
  });

  it('rejects deliberately planted color, size and family literals', () => {
    expect(literalViolations('.planted { color: #123456; font-size: 17px; font-family: Arial; }'))
      .toEqual(['raw color', 'raw font size', 'raw font family']);
    expect(literalViolations('const planted = { color: "rgb(1 2 3)", fontSize: "18px", fontFamily: "Arial" };'))
      .toEqual(['raw color', 'raw font size', 'raw font family']);
  });

  it('accepts token references', () => {
    expect(literalViolations('.valid { color: var(--color-text); font-size: var(--type-body-size); font-family: var(--type-body-family); }'))
      .toEqual([]);
  });

  it('allows font-face family descriptors without exempting regular declarations', () => {
    expect(literalViolations('@font-face { font-family: "Cataly"; src: url("./cataly.woff2"); }'))
      .toEqual([]);
    expect(literalViolations('@font-face { font-family: "Cataly"; } .text { font-family: "Cataly"; }'))
      .toEqual(['raw font family']);
  });
});
