import test from 'node:test';
import assert from 'node:assert/strict';

import { parseFrontmatter } from '../scripts/validate-skills.mjs';

test('skill frontmatter accepts Windows CRLF checkouts', () => {
  const parsed = parseFrontmatter('---\r\nname: omd\r\ndescription: Compare intent.\r\nlicense: MIT\r\n---\r\nBody.\r\n');

  assert.equal(parsed.name, 'omd');
  assert.equal(parsed.description, 'Compare intent.');
  assert.equal(parsed.license, 'MIT');
  assert.equal(parsed.body, 'Body.\n');
});
