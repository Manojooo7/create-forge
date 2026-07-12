/**
 * Renderer
 * Thin wrapper around EJS: render a template string with a context.
 * Kept separate from typeStrip - rendering produces valid TS/TSX;
 * typeStrip then optionally derives JS/JSX from that output.
 */
import ejs from 'ejs';

/**
 * Render an EJS template string with the given context.
 * @param {string} templateString
 * @param {object} context
 * @returns {string} rendered output (valid TS/TSX/JSON/etc.)
 */
export function renderTemplate(templateString, context = {}) {
  return ejs.render(templateString, context, { rmWhitespace: false });
}

/**
 * Render an EJS template file with the given context.
 * @param {string} templatePath - absolute path to a .ejs file
 * @param {object} context
 * @returns {Promise<string>} rendered output
 */
export function renderTemplateFile(templatePath, context = {}) {
  return ejs.renderFile(templatePath, context, { rmWhitespace: false });
}
