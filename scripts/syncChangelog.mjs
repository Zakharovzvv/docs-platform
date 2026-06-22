import { execFileSync } from 'child_process';
import { promises as fs } from 'fs';
import path from 'path';

function escapeHtml(value) {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll('{', '&#123;')
    .replaceAll('}', '&#125;');
}

function formatInline(value) {
  return escapeHtml(value).replace(/`([^`]+)`/g, (_match, code) => {
    const safeCode = String(code).replaceAll('*', '&#42;');
    return `<code>${safeCode}</code>`;
  });
}

function parseChangelog(source) {
  const releases = [];
  let currentRelease;
  let currentGroup;
  let currentItem;

  function flushItem() {
    if (!currentGroup || !currentItem) return;
    currentGroup.items.push(currentItem.trim());
    currentItem = undefined;
  }

  function ensureGroup(title) {
    if (!currentRelease) return undefined;
    const groupTitle = title ?? currentGroup?.title ?? 'Изменения';
    let group = currentRelease.groups.find((candidate) => candidate.title === groupTitle);
    if (!group) {
      group = { title: groupTitle, items: [] };
      currentRelease.groups.push(group);
    }
    currentGroup = group;
    return group;
  }

  for (const rawLine of source.split('\n')) {
    const line = rawLine.trimEnd();
    const releaseMatch = line.match(/^##\s+(.+)$/);
    const groupMatch = line.match(/^###\s+(.+)$/);
    const itemMatch = line.match(/^[-*]\s+(.+)$/);
    const continuationMatch = line.match(/^\s{2,}(.+)$/);

    if (releaseMatch) {
      flushItem();
      currentRelease = { title: releaseMatch[1].trim(), groups: [] };
      releases.push(currentRelease);
      currentGroup = undefined;
      continue;
    }

    if (!currentRelease) continue;

    if (groupMatch) {
      flushItem();
      ensureGroup(groupMatch[1].trim());
      continue;
    }

    if (itemMatch) {
      flushItem();
      ensureGroup();
      currentItem = itemMatch[1].trim();
      continue;
    }

    if (continuationMatch && currentItem) {
      currentItem = `${currentItem} ${continuationMatch[1].trim()}`;
    }
  }

  flushItem();
  return releases.filter((release) => release.groups.some((group) => group.items.length > 0));
}

function renderChangelog(releases) {
  const generatedDate = new Date().toISOString().slice(0, 10);
  const renderedReleases = releases
    .map((release, releaseIndex) => {
      const groups = release.groups
        .filter((group) => group.items.length > 0)
        .map((group) => {
          const items = group.items.map((item) => `<li>${formatInline(item)}</li>`).join('\n');
          return `<div className="finfam-changelog-group">
  <h3>${escapeHtml(group.title)}</h3>
  <ul>
${items}
  </ul>
</div>`;
        })
        .join('\n');

      const badge = releaseIndex === 0 ? 'Текущий набор изменений' : 'Релиз';
      return `<section className="finfam-release-card">
  <div className="finfam-release-card__header">
    <span className="finfam-card-kicker">${badge}</span>
    <h2>${escapeHtml(release.title)}</h2>
  </div>
${groups}
</section>`;
    })
    .join('\n');

  return `---
title: Журнал изменений
status: Draft
audience: internal
owner: Product / Engineering
last_updated: ${generatedDate}
---

# Журнал изменений

<div className="finfam-overview-lead">
  <p>
    Эта страница собирается из корневого CHANGELOG.md проекта и показывает только
    зафиксированные записи. Релизные заметки больше не ведутся отдельным шаблоном:
    источником правды остаётся changelog репозитория.
  </p>
</div>

<div className="finfam-changelog-shell">
${renderedReleases}
</div>
`;
}

/**
 * Generate the internal-handbook changelog page from a repository CHANGELOG.md.
 *
 * @param {object} options
 * @param {string} options.sourcePath   Absolute path to the source CHANGELOG.md.
 * @param {string} options.targetPath   Absolute path to the generated .mdx page.
 * @param {string} [options.repositoryRoot] Used to locate the prettier binary for
 *   best-effort formatting. Defaults to the source file's directory.
 * @param {string} [options.legacyTargetPath] Optional stale path to remove.
 */
export async function syncChangelog({
  sourcePath,
  targetPath,
  repositoryRoot,
  legacyTargetPath,
}) {
  if (!sourcePath || !targetPath) {
    throw new Error('syncChangelog requires sourcePath and targetPath');
  }

  const source = await fs.readFile(sourcePath, 'utf8');
  const releases = parseChangelog(source);
  await fs.mkdir(path.dirname(targetPath), { recursive: true });
  await fs.writeFile(targetPath, renderChangelog(releases), 'utf8');

  if (legacyTargetPath) {
    await fs.rm(legacyTargetPath, { force: true });
  }

  const root = repositoryRoot ?? path.dirname(sourcePath);
  const prettierBin = path.join(root, 'node_modules/.bin/prettier');
  try {
    execFileSync(prettierBin, ['--write', targetPath], { cwd: root, stdio: 'ignore' });
  } catch {
    // Formatting is best-effort here; CI still runs the regular format check.
  }

  console.log(`Synced changelog from ${sourcePath} to ${targetPath}`);
}

export default syncChangelog;
