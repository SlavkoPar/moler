import { getCurrentLang, tr } from '@/lib/i18n';

/**
 * Client for the questions-and-answers server (claude-flask-react-api). It logs in with a session
 * cookie: on Android, fetch keeps it in the system cookie store, so the login survives app restarts.
 */
export const QA_API_URL = 'https://claude-flask-react-api.onrender.com';

/** The workspace a user belongs to, as its owner or as a member the owner added */
export type QaWorkspace = { id: number; name: string; role: 'owner' | 'member' };
export type QaUser = { id: number; email: string; name: string; workspace?: QaWorkspace | null };
export type QuestionSuggestion = { id: number; text: string };
/** An answer assigned to a question */
export type QaAnswer = { id: number; short_desc: string; description?: string | null; link?: string | null };

/** The server rejected the request because nobody is logged in (or the session expired) */
export class NotLoggedInError extends Error {
  constructor() {
    super(tr('Please log in again'));
    this.name = 'NotLoggedInError';
  }
}

/** The account exists, but its e-mail address has not been confirmed yet */
export class VerificationRequiredError extends Error {
  constructor(message?: string) {
    super(message ? tr(message) : tr('Confirm your e-mail address first'));
    this.name = 'VerificationRequiredError';
  }
}

/**
 * Every request tells the server the language of the app ("en", "sr" or "es"), so it can answer in it:
 * as the `lang` query parameter of a GET, and as the "lang" field of the JSON body of a POST.
 */
async function request<T>(
  path: string,
  options: { method?: 'GET' | 'POST'; query?: Record<string, string>; json?: Record<string, unknown> } = {}
): Promise<T> {
  const lang = getCurrentLang();
  const isPost = options.method === 'POST';
  const params = new URLSearchParams(isPost ? options.query : { ...options.query, lang });
  const queryString = params.toString();
  const response = await fetch(`${QA_API_URL}${path}${queryString ? `?${queryString}` : ''}`, {
    method: options.method ?? 'GET',
    credentials: 'include',
    ...(isPost
      ? { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...options.json, lang }) }
      : {}),
  });
  const body = (await response.json().catch(() => ({}))) as T & {
    error?: string;
    detail?: string;
    verification_required?: boolean;
  };
  if (!response.ok && body.verification_required) throw new VerificationRequiredError(body.error);
  if (response.status === 401 && path !== '/api/auth/register') throw new NotLoggedInError();
  if (!response.ok) {
    // The server answers in English; its known messages are translated like on its website
    const message = body.error ? tr(body.error) : tr('The server returned HTTP {status}', { status: response.status });
    throw new Error(body.detail ? `${message}: ${body.detail}` : message);
  }
  return body;
}

/** The logged-in user, or null when nobody is logged in */
export async function getCurrentUser(): Promise<QaUser | null> {
  try {
    return (await request<{ user: QaUser | null }>('/api/auth/me')).user;
  } catch (error) {
    if (error instanceof NotLoggedInError) return null;
    throw error;
  }
}

export async function login(email: string, password: string): Promise<QaUser> {
  return (
    await request<{ user: QaUser }>('/api/auth/login', {
      method: 'POST',
      json: { email, password },
    })
  ).user;
}

/** The server's shared demo account, for trying the app without signing in */
export const DEMO_EMAIL = 'demo@my.com';
/** Public on purpose: the demo account is shared, and Settings shows it */
export const DEMO_PASSWORD = 'demo123';

export function isDemoUser(user: QaUser) {
  return user.email === DEMO_EMAIL;
}

/** Logs in as the demo user; the server needs no password for it */
export async function demoLogin(): Promise<QaUser> {
  return (await request<{ user: QaUser }>('/api/auth/demo-login', { method: 'POST' })).user;
}

/**
 * Creates an account. With a workspace name the user also becomes the owner of that new workspace;
 * without one, the server puts the user in the workspace whose owner added this e-mail as a member.
 * Returns null when the server first wants the e-mail confirmed (it sent a link), else the logged-in user.
 */
export async function register(
  name: string,
  email: string,
  password: string,
  workspaceName?: string
): Promise<QaUser | null> {
  const result = await request<{ user?: QaUser; verification_required?: boolean }>('/api/auth/register', {
    method: 'POST',
    json: {
      name,
      email,
      password,
      ...(workspaceName ? { workspace_name: workspaceName, members: [] } : {}),
    },
  });
  return result.verification_required ? null : (result.user ?? null);
}

export async function resendVerification(email: string) {
  await request('/api/auth/resend-verification', { method: 'POST', json: { email } });
}

/** Creates a workspace owned by the logged-in user, who must not be in one yet */
export async function createWorkspace(name: string): Promise<QaWorkspace> {
  const { workspace } = await request<{ workspace: QaWorkspace }>('/api/workspace', {
    method: 'POST',
    json: { name, members: [] },
  });
  return { id: workspace.id, name: workspace.name, role: workspace.role };
}

export async function logout() {
  await request('/api/auth/logout', { method: 'POST' });
}

export async function searchQuestions(query: string): Promise<QuestionSuggestion[]> {
  return request<QuestionSuggestion[]>('/api/questions/search', { query: { q: query } });
}

export async function getQuestionAnswers(questionId: number): Promise<QaAnswer[]> {
  return request<QaAnswer[]>(`/api/questions/${questionId}/answers`);
}
