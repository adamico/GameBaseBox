import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

// Tailwind v4 trap: `outline-none` sets the outline style to none, and
// `focus-visible:outline-*` only sets width or colour, so the focus ring never
// draws. Any class list that combines them must also set `outline-solid`
// (ADR 0001: the focus ring shows after keyboard or controller input).

const sourceRoot = join(__dirname);

function sourceFiles(directory: string): string[] {
  return readdirSync(directory).flatMap((name) => {
    const path = join(directory, name);
    if (statSync(path).isDirectory()) return sourceFiles(path);
    return /\.(tsx|ts|css)$/.test(name) && !/\.test\./.test(name) ? [path] : [];
  });
}

function findSwallowedFocusRings(source: string): string[] {
  const classLists = source.match(/(["'`])(?:(?!\1)[\s\S])*?\1/g) ?? [];
  return classLists.filter((classList) => {
    const classes = classList.split(/[\s"'`{}$]+/);
    const clearsOutline = classes.some((name) => name === 'outline-none' || name === 'focus:outline-none');
    const drawsFocusOutline = classes.some((name) => name.startsWith('focus-visible:outline') && name !== 'focus-visible:outline-none');
    const restoresStyle = classes.some((name) => /(^|:)outline-(solid|dashed|dotted|double)$/.test(name));
    return clearsOutline && drawsFocusOutline && !restoresStyle;
  });
}

describe('focus ring classes', () => {
  it('flags a class list that clears the outline and only sets a focus-visible width', () => {
    expect(findSwallowedFocusRings('className="outline-none focus-visible:outline-2"')).toHaveLength(1);
    expect(findSwallowedFocusRings('className="outline-none focus-visible:outline-2 focus-visible:outline-solid"')).toHaveLength(0);
    expect(findSwallowedFocusRings('className="focus-visible:outline-2 focus-visible:outline-[var(--theme-primary)]"')).toHaveLength(0);
  });

  it('finds no swallowed focus ring anywhere in the app', () => {
    const offenders = sourceFiles(sourceRoot).flatMap((path) =>
      findSwallowedFocusRings(readFileSync(path, 'utf8')).map((classList) => `${path}: ${classList.slice(0, 120)}`),
    );
    expect(offenders).toEqual([]);
  });
});
