/**
 * Package Manager Adapter
 * Detects and manages npm, pnpm, yarn
 * (bun explicitly excluded from 1.0 scope)
 */

const PM_CONFIG = {
    npm: {
        install: 'npm install',
        run: 'npm run',
        lockfile: 'package-lock.json',
        agent: 'npm',
    },
    pnpm: {
        install: 'pnpm install',
        run: 'pnpm',
        lockfile: 'pnpm-lock.yaml',
        agent: 'pnpm',
    },
    yarn: {
        install: 'yarn install',
        run: 'yarn',
        lockfile: 'yarn.lock',
        agent: 'yarn',
    },
}

/**
 * Detect package manager from npm_config_user_agent
 * e.g. "npm/10.2.0 node/v20.10.0 linux x64 workspaces/false"
 * @returns {string} 'npm' | 'pnpm' | 'yarn' | 'unknown'
 */

export function detectPM() {
    const userAgent = process.env.npm_config_user_agent || '';

    if (userAgent.startsWith('npm/')) return 'npm';
    if (userAgent.startsWith('pnpm/')) return 'pnpm';
    if (userAgent.startsWith('yarn/')) return 'yarn';

    return 'npm'; // safe default
}

/**
 * Get PM configuration (install/run commands, lockfile)
 * @param {string} pm - Package manager name
 * @returns {object} PM config
 */
export function getPMConfig(pm) {
  return PM_CONFIG[pm] || PM_CONFIG.npm;
}
 
/**
 * Get PM defaults for prompts
 * @param {string} pm - Package manager name
 * @returns {string} Default PM for select prompt
 */
export function getPMDefaults(pm) {
  return pm;
}
 
/**
 * Get install command for a PM
 * @param {string} pm - Package manager name
 * @returns {string} Install command
 */
export function getInstallCommand(pm) {
  return getPMConfig(pm).install;
}
 
/**
 * Get run command for a PM
 * @param {string} pm - Package manager name
 * @returns {string} Run command prefix
 */
export function getRunCommand(pm) {
  return getPMConfig(pm).run;
}
 
/**
 * Get lockfile name(s) for a PM
 * @param {string} pm - Package manager name
 * @returns {string} Lockfile name
 */
export function getLockfileName(pm) {
  return getPMConfig(pm).lockfile;
}
 
/**
 * Get all possible lockfile names
 * Used for template cleanup/gitignore
 * @returns {string[]} All lockfile names
 */
export function allLockfileNames() {
  return Object.values(PM_CONFIG).map(config => config.lockfile);
}
 
/**
 * Check if a file is a lockfile
 * @param {string} filename
 * @returns {boolean}
 */
export function isLockfile(filename) {
  return allLockfileNames().includes(filename);
}
 
/**
 * Validate PM choice
 * @param {string} pm - Package manager name
 * @returns {boolean} Is valid PM
 */
export function isValidPM(pm) {
  return Object.keys(PM_CONFIG).includes(pm);
}
 
/**
 * Get all supported PMs
 * @returns {string[]} Supported PM names
 */
export function getSupportedPMs() {
  return Object.keys(PM_CONFIG);
}