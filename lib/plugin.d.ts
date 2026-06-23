import type { LoadContext, Plugin } from '@docusaurus/types';
/**
 * The platform Docusaurus plugin. It wires the shared theme overrides
 * (feedback footer, navbar logo, disabled paginator), the search-focus client
 * module, and the webpack aliases that point the local search UI at the
 * platform's proxied-generated shims.
 */
export default function docsPlatformPlugin(_context: LoadContext): Plugin;
