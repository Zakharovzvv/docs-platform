"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = docsPlatformPlugin;
const path_1 = __importDefault(require("path"));
/**
 * Root of the installed platform package (the folder that ships `src/`).
 * After the TypeScript build this file lives in `lib/`, so the package root is
 * one level up.
 */
const packageRoot = path_1.default.resolve(__dirname, '..');
// Theme + client modules are pre-compiled to CommonJS in `lib/` (see babel build),
// matching how Docusaurus theme packages ship. `src/` keeps the TypeScript source
// for swizzle ejection and type-checking via `getTypeScriptThemePath`.
const themePath = path_1.default.join(packageRoot, 'lib', 'theme');
const typescriptThemePath = path_1.default.join(packageRoot, 'src', 'theme');
const searchDir = path_1.default.join(packageRoot, 'lib', 'search');
/**
 * The platform Docusaurus plugin. It wires the shared theme overrides
 * (feedback footer, navbar logo, disabled paginator), the search-focus client
 * module, and the webpack aliases that point the local search UI at the
 * platform's proxied-generated shims.
 */
function docsPlatformPlugin(_context) {
    return {
        name: 'docs-platform-plugin',
        getThemePath() {
            return themePath;
        },
        getTypeScriptThemePath() {
            return typescriptThemePath;
        },
        getClientModules() {
            return [path_1.default.join(searchDir, 'focusDocsSearch.js')];
        },
        configureWebpack() {
            // eslint-disable-next-line @typescript-eslint/no-var-requires
            const webpack = require('webpack');
            const proxiedGenerated = path_1.default.join(searchDir, 'proxiedGenerated.js');
            const proxiedGeneratedConstants = path_1.default.join(searchDir, 'proxiedGeneratedConstants.js');
            return {
                ignoreWarnings: [
                    {
                        module: /node_modules\/vscode-languageserver-types\/lib\/umd\/main\.js$/,
                        message: /require function is used in a way in which dependencies cannot be statically extracted/,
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
