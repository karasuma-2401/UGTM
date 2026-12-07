import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import { runInNewContext } from 'node:vm';
import test from 'node:test';
import ts from 'typescript';

const source = ts.transpileModule(
  readFileSync(new URL('../src/features/landing/campusVisitor.ts', import.meta.url), 'utf8'),
  { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } },
).outputText;

function tab(document, locks) {
  const exports = {};
  runInNewContext(source, {
    exports, document, navigator: { locks }, crypto: { randomUUID },
    localStorage: { removeItem() {} }, location: { protocol: 'https:' },
  });
  return exports.getCampusVisitorId;
}

test('independent tabs share one session cookie without a persistent expiry', async () => {
  const cookieJar = { cookie: '' };
  let pending = Promise.resolve();
  const locks = { request: (_name, action) => (pending = pending.then(action)) };
  const [first, second] = await Promise.all([tab(cookieJar, locks)(), tab(cookieJar, locks)()]);
  assert.equal(first, second);
  assert.match(cookieJar.cookie, /; Secure/);
  assert.doesNotMatch(cookieJar.cookie, /expires|max-age/i);
  assert.notEqual(await tab({ cookie: '' }, locks)(), first);
});

test('visitors can still connect when cookie access throws', async () => {
  const blockedCookies = { get cookie() { throw new Error('blocked'); } };
  assert.match(await tab(blockedCookies)(), /^[\da-f-]{36}$/i);
});
