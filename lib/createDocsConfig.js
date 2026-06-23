"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.createDocsConfig = createDocsConfig;
const path_1 = __importDefault(require("path"));
const remark_simple_plantuml_1 = __importDefault(require("@akebifiky/remark-simple-plantuml"));
const remark_math_1 = __importDefault(require("remark-math"));
const rehype_katex_1 = __importDefault(require("rehype-katex"));
const plugin_1 = __importDefault(require("./plugin"));
const packageRoot = path_1.default.resolve(__dirname, '..');
const baseCssPath = path_1.default.join(packageRoot, 'src', 'css', 'base.css');
/** Right-aligned "Ask AI" control that focuses the local search input. */
const askAiNavbarItem = {
    type: 'html',
    position: 'right',
    className: 'textoria-ask-ai-navbar-item',
    value: '<button type="button" class="textoria-ask-ai-button" aria-label="Ask AI через поиск по документации" title="Открыть поиск по документации" onclick="document.querySelector(\'.navbar__search-input\')?.focus()"><span aria-hidden="true">✦</span><span>Ask AI</span></button>',
};
function resolveTarget(options) {
    const target = options.target ?? process.env.BUILD_TARGET ?? 'public';
    const isInternal = target === 'internal' && Boolean(options.internal);
    const surface = isInternal ? options.internal : options.public;
    return { target, isInternal, surface };
}
function toCustomCssList(baseFirst, projectCss) {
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
function createDocsConfig(options) {
    const { target, isInternal, surface } = resolveTarget(options);
    const defaultLocale = options.defaultLocale ?? 'ru';
    const locales = options.locales ?? [defaultLocale];
    const searchLanguages = options.searchLanguages ?? ['ru', 'en'];
    const enableColorModeSwitch = options.enableColorModeSwitch ?? isInternal;
    const helpLinks = options.helpLinks ?? [];
    const rightNavbarItems = [askAiNavbarItem, ...(options.rightNavbarItems ?? [])];
    const navbarItems = [...surface.navbar, ...rightNavbarItems];
    const config = {
        title: surface.title,
        tagline: surface.tagline,
        favicon: options.favicon ?? 'img/favicon.svg',
        customFields: {
            docsFeedback: {
                endpoint: options.feedbackEndpoint || '/api/docs-feedback',
                queueStorageKey: options.feedbackQueueStorageKey || `${options.projectName}.docs.feedback.queue.v1`,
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
                            remark_math_1.default,
                            [remark_simple_plantuml_1.default, { baseUrl: 'https://www.plantuml.com/plantuml/svg' }],
                        ],
                        rehypePlugins: [rehype_katex_1.default],
                        ...(options.editUrl ? { editUrl: options.editUrl } : {}),
                    },
                    blog: false,
                    theme: {
                        customCss: toCustomCssList(baseCssPath, options.customCss),
                    },
                },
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
            plugin_1.default,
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
                items: navbarItems,
            },
            colorMode: {
                disableSwitch: !enableColorModeSwitch,
            },
        },
    };
    if (options.configOverrides) {
        return { ...config, ...options.configOverrides };
    }
    return config;
}
exports.default = createDocsConfig;
