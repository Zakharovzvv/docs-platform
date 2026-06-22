import { promises as fs } from 'fs';
import path from 'path';
import { syncChangelog } from './syncChangelog.mjs';

/**
 * Pre-build/pre-dev preparation for a documentation site:
 *  1. regenerate the changelog page (when changelog paths are provided);
 *  2. clear the Docusaurus cache so config/content changes are picked up.
 *
 * Each consumer passes its own paths because repo layouts differ (root-level
 * `docs-site/` vs `packages/apps/docs-site`).
 *
 * @param {object} options
 * @param {string} options.docsSiteRoot        Absolute path to the docs-site package root.
 * @param {string} [options.repositoryRoot]    Absolute path to the repository root.
 * @param {string} [options.sourcePath]        Source CHANGELOG.md (enables changelog sync).
 * @param {string} [options.targetPath]        Generated changelog .mdx path.
 * @param {string} [options.legacyTargetPath]  Optional stale changelog path to remove.
 * @param {string} [options.cacheDir]          Docusaurus cache dir. Defaults to `<docsSiteRoot>/.docusaurus`.
 */
export async function prepareDev({
  docsSiteRoot,
  repositoryRoot,
  sourcePath,
  targetPath,
  legacyTargetPath,
  cacheDir,
}) {
  if (!docsSiteRoot) {
    throw new Error('prepareDev requires docsSiteRoot');
  }

  if (sourcePath && targetPath) {
    await syncChangelog({ sourcePath, targetPath, repositoryRoot, legacyTargetPath });
  }

  const resolvedCacheDir = cacheDir ?? path.join(docsSiteRoot, '.docusaurus');
  await fs.rm(resolvedCacheDir, { recursive: true, force: true });
  console.log(`Cleared docs cache: ${resolvedCacheDir}`);
}

export default prepareDev;
