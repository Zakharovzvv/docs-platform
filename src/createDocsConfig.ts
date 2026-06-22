import path from 'path';
import type { Config } from '@docusaurus/types';
import type * as Preset from '@docusaurus/preset-classic';
import simplePlantUML from '@akebifiky/remark-simple-plantuml';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';

import docsPlatformPlugin from './plugin';
import type {
  CreateDocsConfigOptions,
  DocsHelpLink,
  DocsNavbarItem,
  DocsTargetConfig,
} from './types';

const packageRoot = path.resolve(__dirname, '..');
const baseCssPath = path.join(packageRoot, 'src', 'css', 'base.css');

/** Right-aligned "Ask AI" control that focuses the local search input. */
const askAiNavbarItem: DocsNavbarItem = {
  type: 'html',
  position: 'right',
  className: 'textoria-ask-ai-navbar-item',
  value:
    '<button type="button" class="textoria-ask-ai-button" aria-label="Ask AI через поиск по документации" title="Открыть поиск по документации" onclick="document.querySelector(\'.navbar__search-input\')?.focus()"><span aria-hidden="true">✦</span><span>Ask AI</span></button>',
};

function resolveTarget(options: CreateDocsConfigOptions): {
  target: string;
  isInternal: boolean;
  surface: DocsTargetConfig;
} {
  const target = options.target ?? process.env.BUILD_TARGET ?? 'public';
  const isInternal = target === 'internal' && Boolean(options.internal);
  const surface = isInternal ? (options.internal as DocsTargetConfig) : options.public;
  return { target, isInternal, surface };
}

function toCustomCssList(baseFirst: string, projectCss?: string | string[]): string[] {
  if (!projectCss) {
    return [baseFirst];
  }
  return [baseFirst, ...(Array.isArray(projectCss) ? projectCss : [projectCss])];
}

/**
 * Build a complete Docusaurus configuration for a documentation project from a
 * small per-project options object. The engine, plugins, theme overrides,
 * search wiring and base styling are supplied by the platform; the project
 * supplies content, branding, navbars and landing pages.
 */
export function createDocsConfig(options: CreateDocsConfigOptions): Config {
  const { target, isInternal, surface } = resolveTarget(options);

  const defaultLocale = options.defaultLocale ?? 'ru';
  const locales = options.locales ?? [defaultLocale];
  const searchLanguages = options.searchLanguages ?? ['ru', 'en'];

  const enableColorModeSwitch = options.enableColorModeSwitch ?? isInternal;

  const helpLinks: DocsHelpLink[] = options.helpLinks ?? [];

  const rightNavbarItems: DocsNavbarItem[] = [askAiNavbarItem, ...(options.rightNavbarItems ?? [])];

  const navbarItems: DocsNavbarItem[] = [...surface.navbar, ...rightNavbarItems];

  const config: Config = {
    title: surface.title,
    tagline: surface.tagline,
    favicon: options.favicon ?? 'img/favicon.svg',
    customFields: {
      docsFeedback: {
        endpoint: options.feedbackEndpoint || '/api/docs-feedback',
        queueStorageKey:
          options.feedbackQueueStorageKey || `${options.projectName}.docs.feedback.queue.v1`,
        source: isInternal ? 'docs-site-internal' : 'docs-site',
        buildTarget: target,
      },
      docsHelpLinks: helpLinks,
    },
    url: options.url,
    baseUrl: options.baseUrl ?? '/',
    organizationName: options.organizationName,
    projectName: options.projectName,
    onBrokenLinks: 'throw',
    future: {
      v4: {
        mdx1CompatDisabledByDefault: true,
      },
    },
    markdown: {
      format: 'mdx',
      hooks: {
        onBrokenMarkdownLinks: 'throw',
      },
    },
    i18n: {
      defaultLocale,
      locales,
    },
    presets: [
      [
        'classic',
        {
          docs: {
            path: surface.path,
            sidebarPath: options.sidebarPath ?? './sidebars.ts',
            routeBasePath: surface.routeBasePath,
            numberPrefixParser: false,
            remarkPlugins: [
              remarkMath,
              [simplePlantUML, { baseUrl: 'https://www.plantuml.com/plantuml/svg' }],
            ],
            rehypePlugins: [rehypeKatex],
            ...(options.editUrl ? { editUrl: options.editUrl } : {}),
          },
          blog: false,
          theme: {
            customCss: toCustomCssList(baseCssPath, options.customCss),
          },
        } satisfies Preset.Options,
      ],
    ],
    plugins: [
      [
        require.resolve('@easyops-cn/docusaurus-search-local'),
        {
          hashed: true,
          indexBlog: false,
          language: searchLanguages,
          highlightSearchTermsOnTargetPage: true,
          explicitSearchResultPath: true,
        },
      ],
      docsPlatformPlugin,
    ],
    stylesheets: [
      {
        href: 'https://cdn.jsdelivr.net/npm/katex@0.13.24/dist/katex.min.css',
        type: 'text/css',
        crossorigin: 'anonymous',
      },
    ],
    themeConfig: {
      docs: {
        sidebar: {
          hideable: true,
        },
      },
      navbar: {
        title: surface.title,
        items: navbarItems as unknown as NonNullable<Preset.ThemeConfig['navbar']>['items'],
      },
      colorMode: {
        disableSwitch: !enableColorModeSwitch,
      },
    } satisfies Preset.ThemeConfig,
  };

  if (options.configOverrides) {
    return { ...config, ...options.configOverrides };
  }

  return config;
}

export default createDocsConfig;
