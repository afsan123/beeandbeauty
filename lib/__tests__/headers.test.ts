import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { buildCsp } from '../security/headers.ts';

describe('Content-Security-Policy', () => {
  it('allows a loopback Supabase so local builds can reach it', () => {
    const csp = buildCsp('http://127.0.0.1:54321');
    assert.match(csp, /connect-src [^;]*http:\/\/127\.0\.0\.1:54321 ws:\/\/127\.0\.0\.1:54321/);
    assert.match(csp, /img-src [^;]*http:\/\/127\.0\.0\.1:54321/);
    assert.doesNotMatch(csp, /upgrade-insecure-requests/);
  });

  it('adds nothing for a hosted project or a missing URL', () => {
    for (const url of ['https://abc.supabase.co', 'http://evil.example', 'not a url', undefined]) {
      const csp = buildCsp(url);
      assert.doesNotMatch(csp, /127\.0\.0\.1|localhost|evil\.example/);
      assert.match(csp, /upgrade-insecure-requests/);
    }
  });
});

describe('script policy', () => {
  it('does not allow eval outside local development', () => {
    assert.doesNotMatch(buildCsp('https://abc.supabase.co'), /unsafe-eval/);
    assert.match(buildCsp('https://abc.supabase.co', true), /unsafe-eval/);
  });
});
