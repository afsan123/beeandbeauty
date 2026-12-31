import { test } from 'node:test';
import assert from 'node:assert/strict';
import { stockToSave } from '../stockEdit.ts';

test('an untouched stock count is not saved over sales made while the form was open', () => {
  assert.equal(stockToSave(5, 5), undefined);
});

test('a changed or newly entered stock count is saved', () => {
  assert.equal(stockToSave(5, 8), 8);
  assert.equal(stockToSave(5, 0), 0);
  assert.equal(stockToSave(undefined, 3), 3);
  assert.equal(stockToSave(5, ''), undefined);
});
