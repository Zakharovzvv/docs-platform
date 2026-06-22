import path from 'path';
import type { LoadContext, Plugin } from '@docusaurus/types';

/**
 * Root of the installed platform package (the folder that ships `src/`).
 * After the TypeScript build this file lives in `lib/`, so the package root is
 * one level up.
 */
const packageRoot = path.resolve(__dirname, '..');
// Theme + client modules are pre-compiled to CommonJS in `lib/` (see babel build),
// matching how Docusaurus theme packages ship. `src/` keeps the TypeScript source
// for swizzle ejection and type-checking via `getTypeScriptThemePath`.
const themePath = path.join(packageRoot, 'lib', 'theme');
const typescriptThemePath = path.join(packageRoot, 'src', 'theme');
const searchDir = path.join(packageRoot, 'lib', 'search');

/**
 * The platform Docusaurus plugin. It wires the shared theme overrides
 * (feedback footer, navbar logo, disabled paginator), the search-focus client
 * module, and the webpack aliases that point the local search UI at the
 * platform's proxied-generated shims.
 */
export default function docsPlatformPlugin(_context: LoadContext): Plugin {
  return {
    name: 'docs-platform-plugin',

    getThemePath() {
      return themePath;
    },

    getTypeScriptThemePath() {
      return typescriptThemePath;
    },

    getClientModules() {
      return [path.join(searchDir, 'focusDocsSearch.js')];
    },

    configureWebpack() {
      // eslint-disable-next-line @typescript-eslint/no-var-requires
      const webpack = require('webpack');
      const proxiedGenerated = path.join(searchDir, 'proxiedGenerated.js');
      const proxiedGeneratedConstants = path.join(searchDir, 'proxiedGeneratedConstants.js');

      return {
        ignoreWarnings: [
          {
            module: /node_modules\/vscode-languageserver-types\/lib\/umd\/main\.js$/,
            message:
              /require function is used in a way in which dependencies cannot be statically extracted/,
          },
        ],
        resolve: {
          alias: {
            '../../utils/proxiedGenerated$': proxiedGenerated,
            './proxiedGenerated$': proxiedGenerated,
            '../../utils/proxiedGeneratedConstants$': proxiedGeneratedConstants,
            './proxiedGeneratedConstants$': proxiedGeneratedConstants,
          },
          fallback: {
            stream: false,
            buffer: require.resolve('buffer/'),
          },
        },
        plugins: [new webpack.ProvidePlugin({ Buffer: ['buffer', 'Buffer'] })],
      };
    },
  };
}
