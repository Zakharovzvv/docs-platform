"use strict";

Object.defineProperty(exports, "__esModule", {
  value: true
});
exports.default = DocItemFooter;
var _react = require("react");
var _Link = _interopRequireDefault(require("@docusaurus/Link"));
var _client = require("@docusaurus/plugin-content-docs/client");
var _useDocusaurusContext = _interopRequireDefault(require("@docusaurus/useDocusaurusContext"));
var _lucideReact = require("lucide-react");
var _stylesModule = _interopRequireDefault(require("./styles.module.css"));
var _feedback = require("./feedback");
var _jsxRuntime = require("react/jsx-runtime");
function _interopRequireDefault(e) { return e && e.__esModule ? e : { default: e }; }
// Help links are provided per-project through `customFields.docsHelpLinks`.
// Icons cannot cross the config boundary as React components, so each link
// names an icon by string key and the component resolves it here.
const iconRegistry = {
  LifeBuoy: _lucideReact.LifeBuoy,
  MessageSquareMore: _lucideReact.MessageSquareMore,
  ScrollText: _lucideReact.ScrollText,
  BriefcaseBusiness: _lucideReact.BriefcaseBusiness,
  BookOpen: _lucideReact.BookOpen,
  Sparkles: _lucideReact.Sparkles
};
function resolveHelpLinks(customFields) {
  const source = customFields && typeof customFields === 'object' ? customFields.docsHelpLinks : undefined;
  if (!Array.isArray(source)) {
    return [];
  }
  return source.flatMap(entry => {
    const raw = entry;
    const label = typeof raw.label === 'string' ? raw.label : null;
    const action = typeof raw.action === 'string' ? raw.action : null;
    const href = typeof raw.href === 'string' ? raw.href : null;
    const to = typeof raw.to === 'string' ? raw.to : null;
    const icon = typeof raw.icon === 'string' && iconRegistry[raw.icon] || _lucideReact.LifeBuoy;
    if (!label || !action || !href && !to) {
      return [];
    }
    if (href) {
      return [{
        label,
        action,
        icon,
        href
      }];
    }
    return [{
      label,
      action,
      icon,
      to: to
    }];
  });
}
function FooterLinks({
  links
}) {
  if (links.length === 0) {
    return null;
  }
  return /*#__PURE__*/(0, _jsxRuntime.jsx)("div", {
    className: _stylesModule.default.helpLinks,
    "aria-label": "\u041F\u043E\u043B\u0435\u0437\u043D\u044B\u0435 \u0441\u0441\u044B\u043B\u043A\u0438",
    children: links.map(item => {
      const Icon = item.icon;
      return /*#__PURE__*/(0, _jsxRuntime.jsxs)("div", {
        className: _stylesModule.default.helpLinkRow,
        children: [/*#__PURE__*/(0, _jsxRuntime.jsx)(Icon, {
          className: _stylesModule.default.helpLinkIcon,
          size: 16,
          strokeWidth: 1.8,
          "aria-hidden": "true"
        }), /*#__PURE__*/(0, _jsxRuntime.jsx)("span", {
          className: _stylesModule.default.helpLinkLabel,
          children: item.label
        }), item.href ? /*#__PURE__*/(0, _jsxRuntime.jsx)(_Link.default, {
          className: _stylesModule.default.helpLinkAction,
          href: item.href,
          children: item.action
        }) : /*#__PURE__*/(0, _jsxRuntime.jsx)(_Link.default, {
          className: _stylesModule.default.helpLinkAction,
          to: item.to,
          children: item.action
        })]
      }, `${item.label}-${item.action}`);
    })
  });
}
function DocItemFooter() {
  const {
    metadata
  } = (0, _client.useDoc)();
  const {
    siteConfig,
    i18n
  } = (0, _useDocusaurusContext.default)();
  const [vote, setVote] = (0, _react.useState)(null);
  const [reasonId, setReasonId] = (0, _react.useState)(null);
  const [comment, setComment] = (0, _react.useState)('');
  const [submissionState, setSubmissionState] = (0, _react.useState)('idle');
  const feedbackConfig = (0, _feedback.resolveDocumentationFeedbackConfig)(siteConfig.customFields);
  const helpLinks = resolveHelpLinks(siteConfig.customFields);
  const pageTitle = metadata.title || 'Страница документации';
  const pageUrl = new URL(metadata.permalink, siteConfig.url).toString();
  const survey = vote ? _feedback.documentationFeedbackOptions[vote] : null;
  const selectedReason = survey?.reasons.find(reason => reason.id === reasonId) ?? null;
  (0, _react.useEffect)(() => {
    void (0, _feedback.flushQueuedDocumentationFeedback)(feedbackConfig);
  }, [feedbackConfig.endpoint, feedbackConfig.queueStorageKey, feedbackConfig.source, feedbackConfig.buildTarget]);
  (0, _react.useEffect)(() => {
    if (submissionState !== 'submitted' && submissionState !== 'queued') {
      return;
    }
    const resetTimer = window.setTimeout(() => {
      setVote(null);
      setReasonId(null);
      setComment('');
      setSubmissionState('idle');
    }, 2500);
    return () => {
      window.clearTimeout(resetTimer);
    };
  }, [submissionState]);
  const handleVoteSelect = nextVote => {
    setVote(nextVote);
    setReasonId(null);
    setComment('');
    setSubmissionState('idle');
  };
  const handleSubmit = async event => {
    event.preventDefault();
    if (!vote || !selectedReason || submissionState === 'submitting') {
      return;
    }
    setSubmissionState('submitting');
    const payload = (0, _feedback.createDocumentationFeedbackPayload)({
      vote,
      reason: selectedReason,
      comment,
      pageTitle,
      pageUrl,
      pathname: metadata.permalink,
      locale: i18n.currentLocale,
      docId: metadata.id,
      config: feedbackConfig
    });
    const result = await (0, _feedback.submitDocumentationFeedback)(payload, feedbackConfig);
    setSubmissionState(result.status);
  };
  const isVoteSelected = currentVote => vote === currentVote;
  if (submissionState === 'submitted' || submissionState === 'queued') {
    return /*#__PURE__*/(0, _jsxRuntime.jsxs)("footer", {
      className: _stylesModule.default.footer,
      "aria-labelledby": "doc-feedback-title",
      children: [/*#__PURE__*/(0, _jsxRuntime.jsxs)("div", {
        className: _stylesModule.default.result,
        role: "status",
        children: [/*#__PURE__*/(0, _jsxRuntime.jsx)("p", {
          id: "doc-feedback-title",
          className: _stylesModule.default.resultTitle,
          children: "\u0421\u043F\u0430\u0441\u0438\u0431\u043E, \u043E\u0442\u0432\u0435\u0442 \u043E\u0442\u043F\u0440\u0430\u0432\u043B\u0435\u043D."
        }), /*#__PURE__*/(0, _jsxRuntime.jsx)("p", {
          className: _stylesModule.default.resultDescription,
          children: submissionState === 'submitted' ? 'Спасибо, что помогаете улучшать документацию.' : 'Спасибо, что помогаете улучшать документацию. Ответ сохранён и будет отправлен автоматически, когда приёмник станет доступен.'
        })]
      }), /*#__PURE__*/(0, _jsxRuntime.jsx)(FooterLinks, {
        links: helpLinks
      })]
    });
  }
  return /*#__PURE__*/(0, _jsxRuntime.jsxs)("footer", {
    className: _stylesModule.default.footer,
    "aria-labelledby": "doc-feedback-title",
    children: [!survey ? /*#__PURE__*/(0, _jsxRuntime.jsxs)("div", {
      className: _stylesModule.default.questionRow,
      children: [/*#__PURE__*/(0, _jsxRuntime.jsx)("p", {
        id: "doc-feedback-title",
        className: _stylesModule.default.questionTitle,
        children: "\u0411\u044B\u043B\u0430 \u043B\u0438 \u043F\u043E\u043B\u0435\u0437\u043D\u0430 \u044D\u0442\u0430 \u0441\u0442\u0440\u0430\u043D\u0438\u0446\u0430?"
      }), /*#__PURE__*/(0, _jsxRuntime.jsxs)("div", {
        className: _stylesModule.default.actionGroup,
        children: [/*#__PURE__*/(0, _jsxRuntime.jsxs)("button", {
          type: "button",
          className: `${_stylesModule.default.voteButton} ${isVoteSelected('positive') ? _stylesModule.default.voteButtonActive : ''}`,
          "aria-pressed": isVoteSelected('positive'),
          onClick: () => handleVoteSelect('positive'),
          children: [/*#__PURE__*/(0, _jsxRuntime.jsx)(_lucideReact.ThumbsUp, {
            size: 16,
            strokeWidth: 1.9,
            "aria-hidden": "true"
          }), "\u0414\u0430"]
        }), /*#__PURE__*/(0, _jsxRuntime.jsxs)("button", {
          type: "button",
          className: `${_stylesModule.default.voteButton} ${isVoteSelected('negative') ? _stylesModule.default.voteButtonActive : ''}`,
          "aria-pressed": isVoteSelected('negative'),
          onClick: () => handleVoteSelect('negative'),
          children: [/*#__PURE__*/(0, _jsxRuntime.jsx)(_lucideReact.ThumbsDown, {
            size: 16,
            strokeWidth: 1.9,
            "aria-hidden": "true"
          }), "\u041D\u0435\u0442"]
        })]
      })]
    }) : /*#__PURE__*/(0, _jsxRuntime.jsxs)("div", {
      className: _stylesModule.default.survey,
      children: [/*#__PURE__*/(0, _jsxRuntime.jsx)("p", {
        id: "doc-feedback-title",
        className: _stylesModule.default.surveyTitle,
        children: survey.title
      }), /*#__PURE__*/(0, _jsxRuntime.jsxs)("form", {
        className: _stylesModule.default.form,
        onSubmit: handleSubmit,
        children: [/*#__PURE__*/(0, _jsxRuntime.jsxs)("fieldset", {
          className: _stylesModule.default.reasonGroup,
          children: [/*#__PURE__*/(0, _jsxRuntime.jsx)("legend", {
            className: _stylesModule.default.srOnly,
            children: survey.title
          }), survey.reasons.map(reason => {
            const checked = reason.id === reasonId;
            return /*#__PURE__*/(0, _jsxRuntime.jsxs)("div", {
              className: _stylesModule.default.reasonItem,
              children: [/*#__PURE__*/(0, _jsxRuntime.jsxs)("label", {
                className: `${_stylesModule.default.reasonOption} ${checked ? _stylesModule.default.reasonOptionSelected : ''}`,
                children: [/*#__PURE__*/(0, _jsxRuntime.jsx)("input", {
                  className: _stylesModule.default.reasonInput,
                  type: "radio",
                  name: "documentation-feedback",
                  value: reason.id,
                  checked: checked,
                  onChange: () => setReasonId(reason.id)
                }), /*#__PURE__*/(0, _jsxRuntime.jsxs)("span", {
                  className: _stylesModule.default.reasonCopy,
                  children: [/*#__PURE__*/(0, _jsxRuntime.jsx)("span", {
                    className: _stylesModule.default.reasonLabel,
                    children: reason.label
                  }), /*#__PURE__*/(0, _jsxRuntime.jsx)("span", {
                    className: _stylesModule.default.reasonDescription,
                    children: reason.description
                  })]
                })]
              }), checked ? /*#__PURE__*/(0, _jsxRuntime.jsxs)("label", {
                className: _stylesModule.default.commentField,
                children: [/*#__PURE__*/(0, _jsxRuntime.jsx)("span", {
                  className: _stylesModule.default.srOnly,
                  children: "\u041A\u043E\u043C\u043C\u0435\u043D\u0442\u0430\u0440\u0438\u0439 \u043A \u043E\u0442\u0437\u044B\u0432\u0443"
                }), /*#__PURE__*/(0, _jsxRuntime.jsx)("textarea", {
                  className: _stylesModule.default.commentInput,
                  rows: 3,
                  value: comment,
                  onChange: event => setComment(event.target.value),
                  placeholder: "(\u041D\u0435\u043E\u0431\u044F\u0437\u0430\u0442\u0435\u043B\u044C\u043D\u043E) \u0420\u0430\u0441\u0441\u043A\u0430\u0436\u0438\u0442\u0435 \u0447\u0443\u0442\u044C \u043F\u043E\u0434\u0440\u043E\u0431\u043D\u0435\u0435, \u0447\u0442\u043E \u0438\u043C\u0435\u043D\u043D\u043E \u0441\u0440\u0430\u0431\u043E\u0442\u0430\u043B\u043E \u0445\u043E\u0440\u043E\u0448\u043E \u0438\u043B\u0438 \u043F\u043B\u043E\u0445\u043E."
                })]
              }) : null]
            }, reason.id);
          })]
        }), /*#__PURE__*/(0, _jsxRuntime.jsx)("button", {
          type: "submit",
          className: _stylesModule.default.submitButton,
          disabled: !selectedReason || submissionState === 'submitting',
          children: submissionState === 'submitting' ? 'Отправляем…' : 'Отправить'
        }), submissionState === 'failed' ? /*#__PURE__*/(0, _jsxRuntime.jsx)("p", {
          className: _stylesModule.default.errorText,
          role: "alert",
          children: "\u041E\u0442\u043F\u0440\u0430\u0432\u0438\u0442\u044C \u043E\u0442\u0437\u044B\u0432 \u043D\u0435 \u0443\u0434\u0430\u043B\u043E\u0441\u044C \u0438 \u043B\u043E\u043A\u0430\u043B\u044C\u043D\u043E \u0441\u043E\u0445\u0440\u0430\u043D\u0438\u0442\u044C \u0435\u0433\u043E \u0442\u043E\u0436\u0435 \u043D\u0435 \u043F\u043E\u043B\u0443\u0447\u0438\u043B\u043E\u0441\u044C."
        }) : null]
      })]
    }), /*#__PURE__*/(0, _jsxRuntime.jsx)(FooterLinks, {
      links: helpLinks
    })]
  });
}