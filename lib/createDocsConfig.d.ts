import type { Config } from '@docusaurus/types';
import type { CreateDocsConfigOptions } from './types';
/**
 * Build a complete Docusaurus configuration for a documentation project from a
 * small per-project options object. The engine, plugins, theme overrides,
 * search wiring and base styling are supplied by the platform; the project
 * supplies content, branding, navbars and landing pages.
 */
export declare function createDocsConfig(options: CreateDocsConfigOptions): Config;
export default createDocsConfig;
