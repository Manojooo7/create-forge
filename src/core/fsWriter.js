/**
 * fsWriter
 * Minimal filesystem primitives for scaffolding: refuse to clobber an
 * existing non-empty directory, and write files while ensuring parent
 * directories exist.
 */
import fs from 'fs-extra';
import path from 'node:path';

/**
 * Ensure `projectRoot` is safe to scaffold into: either it doesn't exist yet,
 * or it exists and is empty. Throws otherwise so we never silently clobber
 * a user's existing directory/work.
 * @param {string} projectRoot - absolute path
 */
export async function ensureEmptyDir(projectRoot) {
  const exists = await fs.pathExists(projectRoot);
  if (exists) {
    const contents = await fs.readdir(projectRoot);
    if (contents.length > 0) {
      throw new Error(
        `Directory "${path.basename(projectRoot)}" already exists and is not empty. ` +
          'Choose a different project name or remove the existing directory.'
      );
    }
  }
  await fs.ensureDir(projectRoot);
}

/**
 * Write a file's contents relative to the project root, creating parent
 * directories as needed.
 * @param {string} projectRoot - absolute path
 * @param {string} relativePath - path relative to projectRoot, e.g. 'src/lib/utils.ts'
 * @param {string} content
 */
export async function writeProjectFile(projectRoot, relativePath, content) {
  const absolutePath = path.join(projectRoot, relativePath);
  await fs.ensureDir(path.dirname(absolutePath));
  await fs.writeFile(absolutePath, content, 'utf-8');
}
