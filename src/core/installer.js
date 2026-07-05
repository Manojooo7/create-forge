/**
 * installer
 * Runs the PM-correct install command inside the freshly generated project,
 * with a spinner. Failures are surfaced to the caller rather than swallowed -
 * the scaffolded project is still valid, so the caller can fall back to a
 * "run this manually" hint instead of treating it as a hard failure.
 */
import { execa } from 'execa';
import ora from 'ora';

import { getInstallCommand } from './pmadapter.js';

/**
 * @param {string} projectRoot - absolute path to the generated project
 * @param {string} pm - 'npm' | 'pnpm' | 'yarn'
 */
export async function installDependencies(projectRoot, pm) {
  const [command, ...args] = getInstallCommand(pm).split(' ');
  const spinner = ora(`Installing dependencies with ${pm}...`).start();

  try {
    await execa(command, args, { cwd: projectRoot });
    spinner.succeed('Dependencies installed.');
  } catch (error) {
    spinner.fail('Dependency install failed.');
    throw error;
  }
}
