import { test } from 'node:test';
import assert from 'node:assert/strict';
import { zoneForPostcode } from '../postcode.ts';

test('Dhaka city postcodes are inside Dhaka, other real ones outside', () => {
  assert.equal(zoneForPostcode('1213'), 'dhaka');
  assert.equal(zoneForPostcode(' 1230 '), 'dhaka');
  assert.equal(zoneForPostcode('1340'), 'outside');
  assert.equal(zoneForPostcode('9100'), 'outside');
});

test('codes that do not exist are rejected', () => {
  for (const code of ['', 'abc', '0000', '999', '9999', '99999999', '12131']) {
    assert.equal(zoneForPostcode(code), null, code);
  }
});
