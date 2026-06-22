import { useEffect, useState } from 'react';
import type { FormEvent, JSX } from 'react';

import Link from '@docusaurus/Link';
import { useDoc } from '@docusaurus/plugin-content-docs/client';
import useDocusaurusContext from '@docusaurus/useDocusaurusContext';
import {
  BriefcaseBusiness,
  BookOpen,
  LifeBuoy,
  type LucideIcon,
  MessageSquareMore,
  ScrollText,
  Sparkles,
  ThumbsDown,
  ThumbsUp,
} from 'lucide-react';

import styles from './styles.module.css';
import {
  createDocumentationFeedbackPayload,
  documentationFeedbackOptions,
  type FeedbackVote,
  flushQueuedDocumentationFeedback,
  resolveDocumentationFeedbackConfig,
  submitDocumentationFeedback,
} from './feedback';

// Help links are provided per-project through `customFields.docsHelpLinks`.
// Icons cannot cross the config boundary as React components, so each link
// names an icon by string key and the component resolves it here.
const iconRegistry: Record<string, LucideIcon> = {
  LifeBuoy,
  MessageSquareMore,
  ScrollText,
  BriefcaseBusiness,
  BookOpen,
  Sparkles,
};

type RawHelpLink = {
  label?: unknown;
  action?: unknown;
  href?: unknown;
  to?: unknown;
  icon?: unknown;
};

type FooterLinkItem = {
  label: string;
  action: string;
  icon: LucideIcon;
} & ({ href: string; to?: undefined } | { to: string; href?: undefined });

function resolveHelpLinks(customFields: unknown): FooterLinkItem[] {
  const source =
    customFields && typeof customFields === 'object'
      ? (customFields as Record<string, unknown>).docsHelpLinks
      : undefined;

  if (!Array.isArray(source)) {
    return [];
  }

  return source.flatMap((entry): FooterLinkItem[] => {
    const raw = entry as RawHelpLink;
    const label = typeof raw.label === 'string' ? raw.label : null;
    const action = typeof raw.action === 'string' ? raw.action : null;
    const href = typeof raw.href === 'string' ? raw.href : null;
    const to = typeof raw.to === 'string' ? raw.to : null;
    const icon = (typeof raw.icon === 'string' && iconRegistry[raw.icon]) || LifeBuoy;

    if (!label || !action || (!href && !to)) {
      return [];
    }

    if (href) {
      return [{ label, action, icon, href }];
    }

    return [{ label, action, icon, to: to as string }];
  });
}

function FooterLinks({ links }: { links: FooterLinkItem[] }): JSX.Element | null {
  if (links.length === 0) {
    return null;
  }

  return (
    <div className={styles.helpLinks} aria-label="Полезные ссылки">
      {links.map((item) => {
        const Icon = item.icon;

        return (
          <div key={`${item.label}-${item.action}`} className={styles.helpLinkRow}>
            <Icon className={styles.helpLinkIcon} size={16} strokeWidth={1.8} aria-hidden="true" />
            <span className={styles.helpLinkLabel}>{item.label}</span>
            {item.href ? (
              <Link className={styles.helpLinkAction} href={item.href}>
                {item.action}
              </Link>
            ) : (
              <Link className={styles.helpLinkAction} to={item.to}>
                {item.action}
              </Link>
            )}
          </div>
        );
      })}
    </div>
  );
}

export default function DocItemFooter(): JSX.Element {
  const { metadata } = useDoc();
  const { siteConfig, i18n } = useDocusaurusContext();
  const [vote, setVote] = useState<FeedbackVote | null>(null);
  const [reasonId, setReasonId] = useState<string | null>(null);
  const [comment, setComment] = useState('');
  const [submissionState, setSubmissionState] = useState<
    'idle' | 'submitting' | 'submitted' | 'queued' | 'failed'
  >('idle');

  const feedbackConfig = resolveDocumentationFeedbackConfig(siteConfig.customFields);
  const helpLinks = resolveHelpLinks(siteConfig.customFields);
  const pageTitle = metadata.title || 'Страница документации';
  const pageUrl = new URL(metadata.permalink, siteConfig.url).toString();
  const survey = vote ? documentationFeedbackOptions[vote] : null;
  const selectedReason = survey?.reasons.find((reason) => reason.id === reasonId) ?? null;

  useEffect(() => {
    void flushQueuedDocumentationFeedback(feedbackConfig);
  }, [
    feedbackConfig.endpoint,
    feedbackConfig.queueStorageKey,
    feedbackConfig.source,
    feedbackConfig.buildTarget,
  ]);

  useEffect(() => {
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

  const handleVoteSelect = (nextVote: FeedbackVote) => {
    setVote(nextVote);
    setReasonId(null);
    setComment('');
    setSubmissionState('idle');
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();

    if (!vote || !selectedReason || submissionState === 'submitting') {
      return;
    }

    setSubmissionState('submitting');

    const payload = createDocumentationFeedbackPayload({
      vote,
      reason: selectedReason,
      comment,
      pageTitle,
      pageUrl,
      pathname: metadata.permalink,
      locale: i18n.currentLocale,
      docId: metadata.id,
      config: feedbackConfig,
    });
    const result = await submitDocumentationFeedback(payload, feedbackConfig);

    setSubmissionState(result.status);
  };

  const isVoteSelected = (currentVote: FeedbackVote) => vote === currentVote;

  if (submissionState === 'submitted' || submissionState === 'queued') {
    return (
      <footer className={styles.footer} aria-labelledby="doc-feedback-title">
        <div className={styles.result} role="status">
          <p id="doc-feedback-title" className={styles.resultTitle}>
            Спасибо, ответ отправлен.
          </p>
          <p className={styles.resultDescription}>
            {submissionState === 'submitted'
              ? 'Спасибо, что помогаете улучшать документацию.'
              : 'Спасибо, что помогаете улучшать документацию. Ответ сохранён и будет отправлен автоматически, когда приёмник станет доступен.'}
          </p>
        </div>
        <FooterLinks links={helpLinks} />
      </footer>
    );
  }

  return (
    <footer className={styles.footer} aria-labelledby="doc-feedback-title">
      {!survey ? (
        <div className={styles.questionRow}>
          <p id="doc-feedback-title" className={styles.questionTitle}>
            Была ли полезна эта страница?
          </p>
          <div className={styles.actionGroup}>
            <button
              type="button"
              className={`${styles.voteButton} ${isVoteSelected('positive') ? styles.voteButtonActive : ''}`}
              aria-pressed={isVoteSelected('positive')}
              onClick={() => handleVoteSelect('positive')}
            >
              <ThumbsUp size={16} strokeWidth={1.9} aria-hidden="true" />
              Да
            </button>
            <button
              type="button"
              className={`${styles.voteButton} ${isVoteSelected('negative') ? styles.voteButtonActive : ''}`}
              aria-pressed={isVoteSelected('negative')}
              onClick={() => handleVoteSelect('negative')}
            >
              <ThumbsDown size={16} strokeWidth={1.9} aria-hidden="true" />
              Нет
            </button>
          </div>
        </div>
      ) : (
        <div className={styles.survey}>
          <p id="doc-feedback-title" className={styles.surveyTitle}>
            {survey.title}
          </p>
          <form className={styles.form} onSubmit={handleSubmit}>
            <fieldset className={styles.reasonGroup}>
              <legend className={styles.srOnly}>{survey.title}</legend>
              {survey.reasons.map((reason) => {
                const checked = reason.id === reasonId;

                return (
                  <div key={reason.id} className={styles.reasonItem}>
                    <label
                      className={`${styles.reasonOption} ${checked ? styles.reasonOptionSelected : ''}`}
                    >
                      <input
                        className={styles.reasonInput}
                        type="radio"
                        name="documentation-feedback"
                        value={reason.id}
                        checked={checked}
                        onChange={() => setReasonId(reason.id)}
                      />
                      <span className={styles.reasonCopy}>
                        <span className={styles.reasonLabel}>{reason.label}</span>
                        <span className={styles.reasonDescription}>{reason.description}</span>
                      </span>
                    </label>

                    {checked ? (
                      <label className={styles.commentField}>
                        <span className={styles.srOnly}>Комментарий к отзыву</span>
                        <textarea
                          className={styles.commentInput}
                          rows={3}
                          value={comment}
                          onChange={(event) => setComment(event.target.value)}
                          placeholder="(Необязательно) Расскажите чуть подробнее, что именно сработало хорошо или плохо."
                        />
                      </label>
                    ) : null}
                  </div>
                );
              })}
            </fieldset>

            <button
              type="submit"
              className={styles.submitButton}
              disabled={!selectedReason || submissionState === 'submitting'}
            >
              {submissionState === 'submitting' ? 'Отправляем…' : 'Отправить'}
            </button>

            {submissionState === 'failed' ? (
              <p className={styles.errorText} role="alert">
                Отправить отзыв не удалось и локально сохранить его тоже не получилось.
              </p>
            ) : null}
          </form>
        </div>
      )}

      <FooterLinks links={helpLinks} />
    </footer>
  );
}
