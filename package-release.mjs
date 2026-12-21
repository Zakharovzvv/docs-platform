import { chmodSync, copyFileSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';

const manifest = JSON.parse(readFileSync('package.json', 'utf8'));
delete manifest.devDependencies;
delete manifest.scripts;
delete manifest.files;
delete manifest.packageManager;
delete manifest.repository;
rmSync('dist', { recursive: true, force: true });
const compile = (files, args) => execFileSync('pnpm', [
  'exec', 'esbuild', ...files, '--minify', '--format=esm', '--legal-comments=inline',
  '--outdir=dist', '--outbase=.', ...args,
], { stdio: 'inherit' });
compile(['bin/docs-platform.mjs', 'src/build.mjs', 'src/product.mjs', 'src/wiki.mjs'],
  ['--bundle', '--platform=node', '--target=node20', '--packages=external', '--out-extension:.js=.mjs']);
compile(['client/app.js', 'client/site.css', 'client/fonts.css'], ['--target=es2022']);
compile(['client/search.mjs', 'client/labels.mjs'], ['--target=es2022', '--out-extension:.js=.mjs']);
chmodSync('dist/bin/docs-platform.mjs', 0o755);
copyFileSync('nginx.conf', 'dist/nginx.conf');
writeFileSync('dist/package.json', JSON.stringify(manifest, null, 2) + '\n');
