// The tightest content policy the packed page runs under. It names the page's own scripts and styles by what is in them, so it belongs to one build and no other.
//   node tools/policy.mjs [dist/index.html]
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';

const print = (text) => `'sha256-${createHash('sha256').update(text).digest('base64')}'`;

/** The value of a `Content-Security-Policy` header for this page. With `inside` it is what the page can say about itself: who may frame it only counts in a header. */
export function policy(page, { inside = false } = {}) {
  const all = (tag) => [...page.matchAll(tag)].map(([, inside]) => print(inside)).join(' ');
  return [
    "default-src 'none'",
    // `data:` is the sound, which runs beside the speaker and has to come from an address. The page never makes one out of anything but itself.
    `script-src ${all(/<script type="module"(?: async)?>([^]*?)<\/script>/g)} 'wasm-unsafe-eval' data:`,
    `style-src ${all(/<style>([^]*?)<\/style>/g)}`,
    'img-src data:',
    // Nothing that is only text ever becomes a script while the page runs.
    "require-trusted-types-for 'script'", "base-uri 'none'", "form-action 'none'", ...(inside ? [] : ["frame-ancestors 'none'"]),
  ].join('; ');
}

if (import.meta.main) console.log(policy(readFileSync(process.argv[2] ?? new URL('../dist/index.html', import.meta.url), 'utf8')));
