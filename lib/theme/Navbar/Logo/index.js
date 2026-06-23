"use strict";

Object.defineProperty(exports, "__esModule", {
  value: true
});
exports.default = NavbarLogo;
var _react = _interopRequireDefault(require("react"));
var _Link = _interopRequireDefault(require("@docusaurus/Link"));
var _useBaseUrl = _interopRequireDefault(require("@docusaurus/useBaseUrl"));
var _themeCommon = require("@docusaurus/theme-common");
var _jsxRuntime = require("react/jsx-runtime");
function _interopRequireDefault(e) { return e && e.__esModule ? e : { default: e }; }
function splitNavbarTitle(title) {
  const lastSpaceIndex = title.lastIndexOf(' ');
  if (lastSpaceIndex === -1) {
    return {
      main: title,
      accent: null
    };
  }
  return {
    main: title.slice(0, lastSpaceIndex),
    accent: title.slice(lastSpaceIndex + 1)
  };
}
function NavbarLogo() {
  const {
    navbar: {
      title: navbarTitle
    }
  } = (0, _themeCommon.useThemeConfig)();
  const logoLink = (0, _useBaseUrl.default)('/');
  const title = typeof navbarTitle === 'string' ? navbarTitle : 'Alvori Docs';
  const {
    main,
    accent
  } = splitNavbarTitle(title);
  return /*#__PURE__*/(0, _jsxRuntime.jsx)(_Link.default, {
    to: logoLink,
    className: "navbar__brand",
    "aria-label": title,
    children: /*#__PURE__*/(0, _jsxRuntime.jsxs)("b", {
      className: "navbar__title text--truncate",
      children: [/*#__PURE__*/(0, _jsxRuntime.jsx)("span", {
        className: "textoria-navbar-title-main",
        children: main
      }), accent && /*#__PURE__*/(0, _jsxRuntime.jsxs)("span", {
        className: "textoria-navbar-title-accent",
        children: [" ", accent]
      })]
    })
  });
}