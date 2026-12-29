// Test: typeStrip (wraps detype)
import assert from 'node:assert/strict';
import { stripTypes, jsExtensionFor, deriveForLanguage } from '../src/core/typeStrip.js';

const tsxSample = `interface Props {
  name: string;
}

export function Hello({ name }: Props) {
  const count: number = 1;
  return name ?? 'anon';
}
`;

const stripped = await stripTypes(tsxSample, 'Hello.tsx');
assert(!/interface Props/.test(stripped), 'interface should be stripped');
assert(!/: Props/.test(stripped), 'type annotation on props should be stripped');
assert(/name \?\? ("anon"|'anon')/.test(stripped), 'runtime code (optional chaining/nullish) preserved');

assert(jsExtensionFor('.tsx') === '.jsx', '.tsx -> .jsx');
assert(jsExtensionFor('.ts') === '.js', '.ts -> .js');

const tsResult = await deriveForLanguage({ source: tsxSample, tsFilename: 'Hello.tsx', language: 'typescript' });
assert(tsResult.filename === 'Hello.tsx', 'typescript language keeps .tsx filename');
assert(tsResult.source === tsxSample, 'typescript language keeps source unchanged');

const jsResult = await deriveForLanguage({ source: tsxSample, tsFilename: 'Hello.tsx', language: 'javascript' });
assert(jsResult.filename === 'Hello.jsx', 'javascript language derives .jsx filename');
assert(!/interface Props/.test(jsResult.source), 'javascript language strips types');

console.log('✓ typeStrip tests passed');
