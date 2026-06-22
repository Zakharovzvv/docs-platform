export type FeedbackVote = 'positive' | 'negative';

export type FeedbackReason = {
  id: string;
  label: string;
  description: string;
};

export type DocumentationFeedbackPayload = {
  source: string;
  vote: FeedbackVote;
  reasonId: string;
  reasonLabel: string;
  comment: string | null;
  submittedAt: string;
  page: {
    title: string;
    url: string;
    pathname: string;
    docId?: string;
  };
  context: {
    locale: string;
    referrer: string | null;
    userAgent: string | null;
    buildTarget: string | null;
  };
};

export type DocumentationFeedbackConfig = {
  endpoint: string;
  queueStorageKey: string;
  source: string;
  buildTarget: string | null;
};

type FeedbackConfigInput = {
  endpoint?: unknown;
  queueStorageKey?: unknown;
  source?: unknown;
  buildTarget?: unknown;
};

type DocumentationFeedbackOptions = {
  title: string;
  reasons: FeedbackReason[];
};

type CreateDocumentationFeedbackPayloadOptions = {
  vote: FeedbackVote;
  reason: FeedbackReason;
  comment?: string;
  pageTitle: string;
  pageUrl: string;
  pathname: string;
  locale?: string;
  docId?: string;
  config: DocumentationFeedbackConfig;
};

type SubmitDocumentationFeedbackResult = {
  status: 'submitted' | 'queued' | 'failed';
  transport: 'network' | 'local-queue' | 'none';
};

const defaultFeedbackConfig: DocumentationFeedbackConfig = {
  endpoint: '/api/docs-feedback',
  queueStorageKey: 'docs.feedback.queue.v1',
  source: 'docs-site',
  buildTarget: null,
};

export const documentationFeedbackOptions: Record<FeedbackVote, DocumentationFeedbackOptions> = {
  positive: {
    title: 'Что на странице сделано хорошо?',
    reasons: [
      {
        id: 'accurate',
        label: 'Точно описывает сценарий',
        description: 'Страница соответствует реальному поведению продукта.',
      },
      {
        id: 'solved-problem',
        label: 'Помогла решить задачу',
        description: 'Удалось быстро дойти до результата без лишних шагов.',
      },
      {
        id: 'easy-to-understand',
        label: 'Легко понять',
        description: 'Формулировки и структура не мешали чтению.',
      },
      {
        id: 'good-orientation',
        label: 'Хорошо сориентировала',
        description: 'Страница помогла понять, куда идти дальше по документации.',
      },
      {
        id: 'other-positive',
        label: 'Другая причина',
        description: 'Позитивный сигнал без уточняющего свободного комментария.',
      },
    ],
  },
  negative: {
    title: 'Что на странице нужно улучшить?',
    reasons: [
      {
        id: 'inaccurate',
        label: 'Неточно описывает сценарий',
        description: 'Тексты расходятся с текущим поведением системы.',
      },
      {
        id: 'missing-information',
        label: 'Не нашёл нужную информацию',
        description: 'На странице не хватает ключевого шага или контекста.',
      },
      {
        id: 'hard-to-understand',
        label: 'Сложно понять',
        description: 'Нужно упростить структуру или сами формулировки.',
      },
      {
        id: 'outdated-or-broken',
        label: 'Есть устаревшие или сломанные детали',
        description: 'Данные, ссылки или примеры требуют обновления.',
      },
      {
        id: 'other-negative',
        label: 'Другая причина',
        description: 'Негативный сигнал без уточняющего свободного комментария.',
      },
    ],
  },
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isDocumentationFeedbackPayload(value: unknown): value is DocumentationFeedbackPayload {
  if (!isRecord(value) || !isRecord(value.page) || !isRecord(value.context)) {
    return false;
  }

  return (
    typeof value.source === 'string' &&
    (value.vote === 'positive' || value.vote === 'negative') &&
    typeof value.reasonId === 'string' &&
    typeof value.reasonLabel === 'string' &&
    (typeof value.comment === 'string' || value.comment === null) &&
    typeof value.submittedAt === 'string' &&
    typeof value.page.title === 'string' &&
    typeof value.page.url === 'string' &&
    typeof value.page.pathname === 'string' &&
    (typeof value.page.docId === 'string' || typeof value.page.docId === 'undefined') &&
    typeof value.context.locale === 'string' &&
    (typeof value.context.referrer === 'string' || value.context.referrer === null) &&
    (typeof value.context.userAgent === 'string' || value.context.userAgent === null) &&
    (typeof value.context.buildTarget === 'string' || value.context.buildTarget === null)
  );
}

function readStorageQueue(storageKey: string): DocumentationFeedbackPayload[] {
  if (typeof localStorage === 'undefined') {
    return [];
  }

  try {
    const stored = localStorage.getItem(storageKey);
    if (!stored) {
      return [];
    }

    const parsed = JSON.parse(stored);
    return Array.isArray(parsed) ? parsed.filter(isDocumentationFeedbackPayload) : [];
  } catch {
    return [];
  }
}

function writeStorageQueue(storageKey: string, items: DocumentationFeedbackPayload[]): boolean {
  if (typeof localStorage === 'undefined') {
    return false;
  }

  try {
    if (items.length === 0) {
      localStorage.removeItem(storageKey);
      return true;
    }

    localStorage.setItem(storageKey, JSON.stringify(items));
    return true;
  } catch {
    return false;
  }
}

async function postDocumentationFeedback(
  payload: DocumentationFeedbackPayload,
  config: DocumentationFeedbackConfig
): Promise<void> {
  const response = await globalThis.fetch(config.endpoint, {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
      'X-Docs-Feedback': 'docs-site-v1',
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    throw new Error(`Feedback endpoint returned ${response.status}`);
  }
}

function queueDocumentationFeedback(
  payload: DocumentationFeedbackPayload,
  config: DocumentationFeedbackConfig
): SubmitDocumentationFeedbackResult {
  const queued = [...readStorageQueue(config.queueStorageKey), payload];
  const stored = writeStorageQueue(config.queueStorageKey, queued);

  return stored
    ? { status: 'queued', transport: 'local-queue' }
    : { status: 'failed', transport: 'none' };
}

export function resolveDocumentationFeedbackConfig(
  customFields: unknown
): DocumentationFeedbackConfig {
  if (!isRecord(customFields) || !isRecord(customFields.docsFeedback)) {
    return defaultFeedbackConfig;
  }

  const docsFeedback = customFields.docsFeedback as FeedbackConfigInput;

  return {
    endpoint:
      typeof docsFeedback.endpoint === 'string' && docsFeedback.endpoint.trim()
        ? docsFeedback.endpoint
        : defaultFeedbackConfig.endpoint,
    queueStorageKey:
      typeof docsFeedback.queueStorageKey === 'string' && docsFeedback.queueStorageKey.trim()
        ? docsFeedback.queueStorageKey
        : defaultFeedbackConfig.queueStorageKey,
    source:
      typeof docsFeedback.source === 'string' && docsFeedback.source.trim()
        ? docsFeedback.source
        : defaultFeedbackConfig.source,
    buildTarget:
      typeof docsFeedback.buildTarget === 'string' && docsFeedback.buildTarget.trim()
        ? docsFeedback.buildTarget
        : defaultFeedbackConfig.buildTarget,
  };
}

export function createDocumentationFeedbackPayload({
  vote,
  reason,
  comment,
  pageTitle,
  pageUrl,
  pathname,
  locale = 'ru',
  docId,
  config,
}: CreateDocumentationFeedbackPayloadOptions): DocumentationFeedbackPayload {
  const normalizedTitle = pageTitle.trim() || 'Страница документации';
  const normalizedComment = comment?.trim() ? comment.trim() : null;

  return {
    source: config.source,
    vote,
    reasonId: reason.id,
    reasonLabel: reason.label,
    comment: normalizedComment,
    submittedAt: new Date().toISOString(),
    page: {
      title: normalizedTitle,
      url: pageUrl,
      pathname,
      docId,
    },
    context: {
      locale,
      referrer: typeof document === 'undefined' ? null : document.referrer || null,
      userAgent: typeof navigator === 'undefined' ? null : navigator.userAgent,
      buildTarget: config.buildTarget,
    },
  };
}

export async function submitDocumentationFeedback(
  payload: DocumentationFeedbackPayload,
  config: DocumentationFeedbackConfig
): Promise<SubmitDocumentationFeedbackResult> {
  try {
    await postDocumentationFeedback(payload, config);
    return { status: 'submitted', transport: 'network' };
  } catch {
    return queueDocumentationFeedback(payload, config);
  }
}

export async function flushQueuedDocumentationFeedback(
  config: DocumentationFeedbackConfig
): Promise<void> {
  const queued = readStorageQueue(config.queueStorageKey);

  if (queued.length === 0) {
    return;
  }

  const results = await Promise.allSettled(
    queued.map((item) => postDocumentationFeedback(item, config))
  );

  const pending = queued.filter((_, index) => results[index]?.status === 'rejected');

  writeStorageQueue(config.queueStorageKey, pending);
}
