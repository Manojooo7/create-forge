// Test: PM Detection
import assert from 'node:assert/strict';
import { detectPM } from '../src/core/pmadapter.js';



// Mock npm_config_user_agent
process.env.npm_config_user_agent = 'npm/10.2.0 node/v20.0.0';
assert(detectPM() === 'npm', 'Should detect npm');

process.env.npm_config_user_agent = 'pnpm/8.0.0';
assert(detectPM() === 'pnpm', 'Should detect pnpm');

process.env.npm_config_user_agent = 'yarn/3.6.0';
assert(detectPM() === 'yarn', 'Should detect yarn');

console.log('✓ PM detection tests passed');