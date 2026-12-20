/**
 * Checks the colour tokens in src/app/globals.css against WCAG 2.2 AA in both
 * themes: 4.5:1 for text, 3:1 for the boundaries of controls.
 * Usage: npm run check:contrast   (exits with code 1 on any failure)
 */
import { readFileSync } from "node:fs";

const css = readFileSync(
  new URL("../src/app/globals.css", import.meta.url),
  "utf8",
);

function tokens(selector) {
  const start = css.indexOf(`${selector} {`);
  const block = css.slice(start, css.indexOf("}", start));
  return Object.fromEntries(
    [...block.matchAll(/--([\w-]+):\s*(#[0-9a-f]{6})/gi)].map((m) => [
      m[1],
      m[2],
    ]),
  );
}

function luminance(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function ratio(a, b) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

const TEXT = 4.5;
const CONTROL = 3;
// [foreground, background, minimum, where it is used]
const pairs = [
  ["ink", "surface", TEXT, "body text on cards"],
  ["ink", "canvas", TEXT, "body text on the page"],
  ["muted", "surface", TEXT, "secondary text on cards"],
  ["muted", "canvas", TEXT, "secondary text on the page"],
  ["accent", "surface", TEXT, "links and focus ring on cards"],
  ["accent", "canvas", TEXT, "links on the page"],
  ["on-accent", "accent", TEXT, "primary buttons, active filter"],
  ["on-accent", "accent-strong", TEXT, "primary buttons, hovered"],
  ["danger", "surface", TEXT, "Delete buttons, field errors"],
  ["danger", "canvas", TEXT, "field errors on the page"],
  ["danger", "danger-soft", TEXT, "error banners"],
  ["on-danger", "danger", TEXT, "confirm-delete button"],
  ["on-danger", "danger-strong", TEXT, "confirm-delete button, hovered"],
  ["field", "surface", CONTROL, "input and checkbox borders"],
  ["accent", "surface", CONTROL, "checked checkbox"],
];

let failures = 0;
for (const [name, selector] of [
  ["light", ":root"],
  ["dark", ':root[data-theme="dark"]'],
]) {
  const t = tokens(selector);
  console.log(`\n${name} theme`);
  for (const [fg, bg, min, use] of pairs) {
    const r = ratio(t[fg], t[bg]);
    const ok = r >= min;
    if (!ok) failures++;
    console.log(
      `${ok ? "PASS" : "FAIL"}  ${r.toFixed(2).padStart(5)}:1 (min ${min})  ${fg} on ${bg}  - ${use}`,
    );
  }
}
console.log(
  failures ? `\n${failures} pairing(s) below AA.` : "\nAll pairings meet AA.",
);
process.exit(failures ? 1 : 0);
