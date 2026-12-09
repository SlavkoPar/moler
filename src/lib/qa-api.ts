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
    super('Please log in again');
    this.name = 'NotLoggedInError';
  }
}

/** The account exists, but its e-mail address has not been confirmed yet */
export class VerificationRequiredError extends Error {
  constructor(message?: string) {
    super(message ?? 'Confirm your e-mail address first');
    this.name = 'VerificationRequiredError';
  }
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const response = await fetch(`${QA_API_URL}${path}`, {
    ...init,
    credentials: 'include',
    headers: init.body ? { 'Content-Type': 'application/json', ...init.headers } : init.headers,
  });
  const body = (await response.json().catch(() => ({}))) as T & {
    error?: string;
    detail?: string;
    verification_required?: boolean;
  };
  if (!response.ok && body.verification_required) throw new VerificationRequiredError(body.error);
  if (response.status === 401 && path !== '/api/auth/register') throw new NotLoggedInError();
  if (!response.ok) {
    const message = body.error ?? `The server returned HTTP ${response.status}`;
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
      body: JSON.stringify({ email, password }),
    })
  ).user;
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
    body: JSON.stringify({
      name,
      email,
      password,
      lang: 'en',
      ...(workspaceName ? { workspace_name: workspaceName, members: [] } : {}),
    }),
  });
  return result.verification_required ? null : (result.user ?? null);
}

export async function resendVerification(email: string) {
  await request('/api/auth/resend-verification', { method: 'POST', body: JSON.stringify({ email, lang: 'en' }) });
}

/** Creates a workspace owned by the logged-in user, who must not be in one yet */
export async function createWorkspace(name: string): Promise<QaWorkspace> {
  const { workspace } = await request<{ workspace: QaWorkspace }>('/api/workspace', {
    method: 'POST',
    body: JSON.stringify({ lang: 'en', name, members: [] }),
  });
  return { id: workspace.id, name: workspace.name, role: workspace.role };
}

export async function logout() {
  await request('/api/auth/logout', { method: 'POST' });
}

export async function searchQuestions(query: string): Promise<QuestionSuggestion[]> {
  const params = new URLSearchParams({ q: query });
  return request<QuestionSuggestion[]>(`/api/questions/search?${params.toString()}`);
}

export async function getQuestionAnswers(questionId: number): Promise<QaAnswer[]> {
  return request<QaAnswer[]>(`/api/questions/${questionId}/answers`);
}
