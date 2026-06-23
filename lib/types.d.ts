import type { Config } from '@docusaurus/types';
export type BuildTarget = 'public' | 'internal';
/**
 * Permissive navbar item shape. Docusaurus's navbar config type is internally a
 * deep-partial union that does not expose a clean element type, so the platform
 * accepts plain navbar-item objects and the factory casts at the config boundary.
 */
export type DocsNavbarItem = Record<string, unknown>;
/**
 * A help link rendered in the doc footer. Icons are referenced by string key
 * (resolved inside the footer component) so the link can pass through Docusaurus
 * `customFields` without carrying a React component.
 */
export interface DocsHelpLink {
    label: string;
    action: string;
    href?: string;
    to?: string;
    icon?: 'LifeBuoy' | 'MessageSquareMore' | 'ScrollText' | 'BriefcaseBusiness' | 'BookOpen' | 'Sparkles';
}
/**
 * Per-target documentation surface: which content folder is built, where it is
 * mounted, the navbar shown for it, and its human title/tagline.
 */
export interface DocsTargetConfig {
    /** Content folder relative to the docs-site root, e.g. `docs` or `internal-handbook`. */
    path: string;
    /** Route the docs are mounted at, e.g. `/docs` or `/handbook`. */
    routeBasePath: string;
    /** Navbar title shown for this target. */
    title: string;
    /** Site tagline for this target. */
    tagline: string;
    /** Left-hand navbar entries for this target. */
    navbar: DocsNavbarItem[];
}
/**
 * Options consumed by {@link createDocsConfig}. Everything that varies per
 * project lives here; the engine, plugins, theme and search live in the platform.
 */
export interface CreateDocsConfigOptions {
    /** Active build target. Defaults to `process.env.BUILD_TARGET` or `public`. */
    target?: BuildTarget | string;
    /** Production URL of the site (used for canonical links and feedback payloads). */
    url: string;
    /** Base URL path. Defaults to `/`. */
    baseUrl?: string;
    /** GitHub org/owner, e.g. `promtechAdmin`. */
    organizationName: string;
    /** Repository name, e.g. `finfam`. */
    projectName: string;
    /** `editUrl` base for "edit this page" links. Optional. */
    editUrl?: string;
    /** Favicon path relative to `static/`. Defaults to `img/favicon.svg`. */
    favicon?: string;
    /** Sidebars module path passed to the docs preset. Defaults to `./sidebars.ts`. */
    sidebarPath?: string;
    /** Default locale. Defaults to `ru`. */
    defaultLocale?: string;
    /** Locales. Defaults to `[defaultLocale]`. */
    locales?: string[];
    /** Search index languages. Defaults to `['ru', 'en']`. */
    searchLanguages?: string[];
    /** Public-target surface. */
    public: DocsTargetConfig;
    /** Internal-target surface. Optional — omit for projects without a handbook. */
    internal?: DocsTargetConfig;
    /**
     * Right-hand navbar items appended after the platform "Ask AI" control. Use for
     * project-specific entries such as an API reference link or a help menu.
     */
    rightNavbarItems?: DocsNavbarItem[];
    /** Help links rendered in the doc footer. */
    helpLinks?: DocsHelpLink[];
    /** Feedback endpoint. Defaults to `/api/docs-feedback`. */
    feedbackEndpoint?: string;
    /** Local-queue storage key for feedback. Defaults to a project-derived key. */
    feedbackQueueStorageKey?: string;
    /** Project CSS layered on top of the platform base theme. Optional. */
    customCss?: string | string[];
    /**
     * Enable the light/dark color-mode switch. By default it is enabled for the
     * internal target and disabled for the public target (matching finfam).
     */
    enableColorModeSwitch?: boolean;
    /** Escape hatch: deep overrides merged into the generated Docusaurus config. */
    configOverrides?: Partial<Config>;
}
