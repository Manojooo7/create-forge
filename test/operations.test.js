// Test: à la carte operations (PLAN.md §7m) - flag parsing, and that the
// choice reaches every generated layer.
import assert from 'node:assert/strict';
import fs from 'fs-extra';
import path from 'node:path';
import os from 'node:os';

import { singularize } from '../src/core/crudPrompts.js';
import { generateProject } from '../src/core/generate.js';
import { OP_KEYS, entityOps, parseOps } from '../src/core/operations.js';

// --ops parsing
assert.deepEqual(parseOps('list,get'), ['list', 'get']);
assert.deepEqual(parseOps(' Delete, list ,list'), ['list', 'delete'], 'trims, lowercases, dedupes, orders');
assert.throws(() => parseOps('list,remove'), /Unknown operation\(s\): remove.*list, get, create, update, delete/);
assert.throws(() => parseOps(''), /at least one operation/);
assert.throws(() => parseOps(' , '), /at least one operation/);

// Manifests written before operations were selectable
assert.deepEqual(entityOps({ name: 'product' }), OP_KEYS);

for (const [plural, singular] of [
  ['reports', 'report'],
  ['categories', 'category'],
  ['movies', 'movy'], // wrong on purpose: only a prompt default
  ['boxes', 'box'],
  ['branches', 'branch'],
  ['statuses', 'status'],
  ['houses', 'house'],
  ['databases', 'database'],
  ['blogPosts', 'blogPost'],
  ['product', 'product'],
  ['address', 'address'],
  ['status', 'status'],
  ['auth', 'auth'],
]) {
  assert.equal(singularize(plural), singular);
}

const tmpParent = await fs.mkdtemp(path.join(os.tmpdir(), 'create-forge-ops-test-'));

// Every trace an operation leaves, and nothing else may leave it.
const TRACES = {
  list: [/\blist: \(params/, /useReportList\b/, /ReportListPage/, /reportMockData/, /ReportListParams/],
  get: [/\bget: \(id/, /useReport\(/, /ReportDetailPage/],
  create: [/\bcreate: \(data/, /useCreateReport/, /ReportCreateDialog/, /apiClient\.post/],
  update: [/\bupdate: \(id/, /useUpdateReport/, /ReportEditDialog/, /apiClient\.patch/],
  delete: [/\bremove: \(id/, /useRemoveReport/, /AlertDialog/, /apiClient\.delete/],
};
const FORM_TRACES = [/reportSchema/, /ReportForm\b/, /ReportFormValues/, /from 'zod'/];

async function readResource(root) {
  const sources = [];
  for (const dir of ['src/features/report', 'src/routes', 'src/store']) {
    const abs = path.join(root, dir);
    if (!(await fs.pathExists(abs))) continue;
    for (const entry of await fs.readdir(abs, { recursive: true, withFileTypes: true })) {
      if (entry.isFile()) sources.push(await fs.readFile(path.join(entry.parentPath, entry.name), 'utf-8'));
    }
  }
  return sources.join('\n');
}

try {
  // All 31 non-empty combinations.
  const combinations = Array.from({ length: 31 }, (_, i) => OP_KEYS.filter((_op, bit) => (i + 1) & (1 << bit)));

  await Promise.all(
    combinations.map(async (ops) => {
      const label = ops.join('-');
      const root = await generateProject({
        projectName: path.join(tmpParent, label),
        bundler: 'vite',
        pm: 'npm',
        language: 'typescript',
        folderStructure: 'modular',
        stateManagement: 'zustand',
        apiClient: true,
        tanstackQuery: true,
        forms: true,
        tailwind: true,
        shadcn: true,
        crudEntities: [{ name: 'report', plural: 'reports', ops, fields: [{ name: 'title', type: 'string' }] }],
      });
      const source = await readResource(root);
      const app = await fs.readFile(path.join(root, 'src/App.tsx'), 'utf-8');
      const { dependencies } = await fs.readJson(path.join(root, 'package.json'));

      for (const op of OP_KEYS) {
        for (const trace of TRACES[op]) {
          assert.equal(trace.test(source), ops.includes(op), `[${label}] ${trace} present only with "${op}"`);
        }
      }

      const hasForm = ops.includes('create') || ops.includes('update');
      for (const trace of FORM_TRACES) {
        assert.equal(trace.test(source), hasForm, `[${label}] ${trace} present only with create/update`);
      }
      assert.equal(/useMutation/.test(source), hasForm || ops.includes('delete'), `[${label}] mutations only with writes`);

      assert.equal(/path="\/reports"/.test(app), ops.includes('list'), `[${label}] list route`);
      assert.equal(/path="\/reports\/:id"/.test(app), ops.includes('get'), `[${label}] detail route`);
      assert.equal('@tanstack/react-table' in dependencies, ops.includes('list'), `[${label}] react-table dependency`);
      assert.equal(
        'react-router-dom' in dependencies,
        ops.includes('list') || ops.includes('get'),
        `[${label}] react-router-dom dependency`
      );
    })
  );

  console.log('✓ operations tests passed');
} finally {
  await fs.remove(tmpParent);
}
