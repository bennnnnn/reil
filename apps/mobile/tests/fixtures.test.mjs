import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';

const fixtures = [
  ['sample.png', 75705, '5acc3a923adceca076163b1b45236cdaff9ed711041a8d8537cc693d1aa5c48f'],
  ['sample.mp4', 32325, '032b835b7953e623fe131b277abff2620efd657da0556792bd39d056bd18c1d7'],
];
for (const [name, bytes, hash] of fixtures) {
  test(`original bytes and SHA-256 of ${name}`, async () => {
    const file = await readFile(new URL('../modules/veil-recovery/ios/Fixtures.bundle/' + name, import.meta.url));
    assert.equal(file.length, bytes);
    assert.equal(createHash('sha256').update(file).digest('hex'), hash);
  });
}
