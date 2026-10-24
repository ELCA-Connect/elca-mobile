import assert from 'node:assert/strict';

import { createPager } from '../src/utils/pager.ts';

const page = (number, content, last) => ({ number, content, last });

// Pages arrive in order and stop after `last`; a call while one is loading asks for nothing more.
{
  const asked = [];
  const pages = [page(0, ['a', 'b'], false), page(1, ['c'], true)];
  const pager = createPager(async (n) => {
    asked.push(n);
    return pages[n];
  });

  await Promise.all([pager.more(), pager.more()]);
  assert.deepEqual(asked, [0]);
  assert.deepEqual(pager.getState().items, ['a', 'b']);

  await pager.more();
  await pager.more();
  assert.deepEqual(asked, [0, 1]);
  assert.deepEqual(pager.getState(), { items: ['a', 'b', 'c'], loading: false, done: true, error: undefined });
}

// A failed page keeps what is loaded, and the next call asks for the same page again.
{
  const asked = [];
  let fail = true;
  const pager = createPager(async (n) => {
    asked.push(n);
    if (n === 1 && fail) throw new Error('offline');
    return page(n, [n], n === 1);
  });

  await pager.more();
  await pager.more();
  assert.equal(pager.getState().error.message, 'offline');
  assert.deepEqual(pager.getState().items, [0]);

  fail = false;
  await pager.more();
  assert.deepEqual(asked, [0, 1, 1]);
  assert.deepEqual(pager.getState().items, [0, 1]);
  assert.equal(pager.getState().error, undefined);
}

// Listeners hear each change and stop after unsubscribing.
{
  const pager = createPager(async () => page(0, [], true));
  let calls = 0;
  const unsubscribe = pager.subscribe(() => calls++);
  await pager.more();
  assert.equal(calls, 2);
  unsubscribe();
  assert.equal(pager.getState().done, true);
}

console.log('pager: ok');
