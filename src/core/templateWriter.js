/**
 * templateWriter
 * Shared render -> (derive) -> write helpers used by every bundler-specific
 * file generator (viteFiles, nextFiles, ...), so each one only needs to list
 * *which* templates go *where*.
 */
import { renderTemplateFile } from './renderer.js';
import { deriveForLanguage } from './typeStrip.js';
import { writeProjectFile } from './fsWriter.js';

/**
 * Render a TS/TSX EJS template, derive JS/JSX when the project language is
 * JavaScript, and write the result relative to the project root.
 * @param {string} projectRoot - absolute path
 * @param {string} templatePath - absolute path to the .ejs template
 * @param {string} tsRelativePath - TS/TSX output path, e.g. 'src/main.tsx'
 * @param {object} context - EJS render context (must include `language`)
 */
export async function writeRenderedFile(projectRoot, templatePath, tsRelativePath, context) {
  const rendered = await renderTemplateFile(templatePath, context);
  const { source, filename } = await deriveForLanguage({
    source: rendered,
    tsFilename: tsRelativePath,
    language: context.language,
  });
  await writeProjectFile(projectRoot, filename, source);
}

/**
 * Render a plain-text (non TS/TSX) EJS template - HTML, CSS, .d.ts - and
 * write it as-is, with no type derivation.
 * @param {string} projectRoot - absolute path
 * @param {string} templatePath - absolute path to the .ejs template
 * @param {string} relativePath - output path relative to projectRoot
 * @param {object} context - EJS render context
 */
export async function writePlainFile(projectRoot, templatePath, relativePath, context) {
  const rendered = await renderTemplateFile(templatePath, context);
  await writeProjectFile(projectRoot, relativePath, rendered);
}
