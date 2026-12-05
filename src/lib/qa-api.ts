/**
 * Client for the questions-and-answers server (claude-flask-react-api). It logs in with a session
 * cookie: on Android, fetch keeps it in the system cookie store, so the login survives app restarts.
 */
export const QA_API_URL = 'https://claude-flask-react-api.onrender.com';

export type QaUser = { id: number; email: string; name: string };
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

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const response = await fetch(`${QA_API_URL}${path}`, {
    ...init,
    credentials: 'include',
    headers: init.body ? { 'Content-Type': 'application/json', ...init.headers } : init.headers,
  });
  const body = (await response.json().catch(() => ({}))) as T & { error?: string };
  if (response.status === 401) throw new NotLoggedInError();
  if (!response.ok) throw new Error(body.error ?? `The server returned HTTP ${response.status}`);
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

/** The server's shared demo account, for trying the app without an account */
export async function demoLogin(): Promise<QaUser> {
  return (await request<{ user: QaUser }>('/api/auth/demo-login', { method: 'POST' })).user;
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
