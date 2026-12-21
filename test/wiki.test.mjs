import {test} from 'node:test';
import assert from 'node:assert/strict';
import {wikiTree} from '../src/wiki.mjs';

test('wiki delegates links and disables remote embeds',()=>{
  const content = JSON.stringify(wikiTree('# Test\n\n[Label](https://example.org)',()=>undefined));
  assert.match(content,/Label/);
  assert.doesNotMatch(content,/example.org/);
  assert.throws(()=>wikiTree('![pixel](https://example.org/a.png)',()=>undefined));
  assert.throws(()=>wikiTree('{% unknown /%}',()=>undefined));
});
