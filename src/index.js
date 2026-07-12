
export { cli } from './cli.js';
export { getConfig } from './prompt.js';
export {
  detectPM,
  getPMConfig,
  getPMDefaults,
  getInstallCommand,
  getRunCommand,
  getLockfileName,
  allLockfileNames,
  isLockfile,
  isValidPM,
  getSupportedPMs,
} from './core/pmadapter.js';