"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.docsPlatformPlugin = exports.createSidebars = exports.createDocsConfigDefault = exports.createDocsConfig = void 0;
var createDocsConfig_1 = require("./createDocsConfig");
Object.defineProperty(exports, "createDocsConfig", { enumerable: true, get: function () { return createDocsConfig_1.createDocsConfig; } });
Object.defineProperty(exports, "createDocsConfigDefault", { enumerable: true, get: function () { return __importDefault(createDocsConfig_1).default; } });
var createSidebars_1 = require("./createSidebars");
Object.defineProperty(exports, "createSidebars", { enumerable: true, get: function () { return createSidebars_1.createSidebars; } });
var plugin_1 = require("./plugin");
Object.defineProperty(exports, "docsPlatformPlugin", { enumerable: true, get: function () { return __importDefault(plugin_1).default; } });
