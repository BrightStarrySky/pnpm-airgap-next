import { defineConfig } from 'tsup';
import { readFileSync } from 'node:fs';

const pkg = JSON.parse(readFileSync('./package.json', 'utf-8'));

export default defineConfig([
  // Library build (for npm package consumers)
  {
    entry: ['src/index.ts'],
    format: ['esm'],
    dts: true,
    clean: true,
    sourcemap: false,
    target: 'node24',
    splitting: false,
    platform: 'node', // ✅ 新增：Node库，处理 __dirname 等node语义
  },
  // Standalone CLI build (all dependencies bundled, CJS for compatibility)
  {
    entry: ['src/cli.ts'],
    format: ['cjs'],
    outExtension: () => ({ js: '.cjs' }),
    clean: false,
    sourcemap: false,
    target: 'node24',
    splitting: false,
    platform: 'node',      // ✅ 新增：按Node环境转译，修复 __dirname / import.meta.url
    cjsInterop: true,      // ✅ 新增：ESM依赖打进CJS包，抹平default导出（inquirer v9必备）
    noExternal: [/.*/], // Bundle ALL dependencies
    define: {
      'process.env.npm_package_version': JSON.stringify(pkg.version),
    },
    banner: {
      js: '#!/usr/bin/env node',
    },
  },
]);
