/**
 * typeStrip
 * Wraps `detype` to mechanically derive JS/JSX from rendered TS/TSX source.
 * One template authored in TS -> two possible outputs (see LOCKED-DECISIONS.md
 * "JS + TS Strategy"). Callers never hand-maintain a JS copy.
 */
import { transform } from 'detype';

/**
 * Strip TypeScript syntax from a rendered TS/TSX source string.
 * @param {string} source - rendered TS/TSX content (already EJS-rendered)
 * @param {string} tsFilename - a filename with .ts or .tsx extension, used
 *   by detype/babel to pick the right parser (jsx vs plain ts).
 * @returns {Promise<string>} clean JS/JSX source
 */
export async function stripTypes(source, tsFilename) {
  if (!tsFilename || !/\.tsx?$/.test(tsFilename)) {
    throw new Error(`stripTypes: tsFilename must end in .ts or .tsx (got "${tsFilename}")`);
  }
  return transform(source, tsFilename);
}

/**
 * Map a TS/TSX extension to its derived JS/JSX extension.
 * @param {string} tsExt - '.ts' or '.tsx' (dot included)
 * @returns {string} '.js' or '.jsx'
 */
export function jsExtensionFor(tsExt) {
  if (tsExt === '.tsx') return '.jsx';
  if (tsExt === '.ts') return '.js';
  throw new Error(`jsExtensionFor: unknown TS extension "${tsExt}"`);
}

/**
 * Render-and-derive: given TS/TSX source, return the source for the
 * requested target language, stripping types only when needed.
 * @param {object} opts
 * @param {string} opts.source - rendered TS/TSX content
 * @param {string} opts.tsFilename - filename with .ts/.tsx extension (for parsing)
 * @param {'typescript'|'javascript'} opts.language
 * @returns {Promise<{ source: string, filename: string }>}
 */
export async function deriveForLanguage({ source, tsFilename, language }) {
  if (language === 'typescript') {
    return { source, filename: tsFilename };
  }
  if (language === 'javascript') {
    const stripped = await stripTypes(source, tsFilename);
    const ext = tsFilename.slice(tsFilename.lastIndexOf('.'));
    const base = tsFilename.slice(0, tsFilename.lastIndexOf('.'));
    return { source: stripped, filename: `${base}${jsExtensionFor(ext)}` };
  }
  throw new Error(`deriveForLanguage: unknown language "${language}"`);
}
