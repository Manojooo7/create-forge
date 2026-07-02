// Test: typeStrip (wraps detype)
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
console.assert(!/interface Props/.test(stripped), 'interface should be stripped');
console.assert(!/: Props/.test(stripped), 'type annotation on props should be stripped');
console.assert(/name \?\? ("anon"|'anon')/.test(stripped), 'runtime code (optional chaining/nullish) preserved');

console.assert(jsExtensionFor('.tsx') === '.jsx', '.tsx -> .jsx');
console.assert(jsExtensionFor('.ts') === '.js', '.ts -> .js');

const tsResult = await deriveForLanguage({ source: tsxSample, tsFilename: 'Hello.tsx', language: 'typescript' });
console.assert(tsResult.filename === 'Hello.tsx', 'typescript language keeps .tsx filename');
console.assert(tsResult.source === tsxSample, 'typescript language keeps source unchanged');

const jsResult = await deriveForLanguage({ source: tsxSample, tsFilename: 'Hello.tsx', language: 'javascript' });
console.assert(jsResult.filename === 'Hello.jsx', 'javascript language derives .jsx filename');
console.assert(!/interface Props/.test(jsResult.source), 'javascript language strips types');

console.log('✓ typeStrip tests passed');
