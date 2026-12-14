import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { LanguagePicker } from '@/components/language-picker';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { BottomTabInset, MaxContentWidth, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useI18n } from '@/lib/i18n';
import {
  createWorkspace,
  getCurrentUser,
  getQuestionAnswers,
  DEMO_EMAIL,
  DEMO_PASSWORD,
  demoLogin,
  isDemoUser,
  login,
  logout,
  NotLoggedInError,
  register,
  resendVerification,
  searchQuestions,
  VerificationRequiredError,
  type QaAnswer,
  type QaUser,
  type QaWorkspace,
  type QuestionSuggestion,
} from '@/lib/qa-api';

/** Wait this long after the last keystroke before searching, so typing doesn't send a request per letter */
const SEARCH_DELAY_MS = 300;
/** The server refuses shorter passwords */
const MIN_PASSWORD_LENGTH = 8;

const WORKSPACE_CHOICES = [
  {
    choice: 'create',
    title: 'Create a new workspace',
    description: 'You become its owner and can add members on the website.',
  },
  {
    choice: 'invited',
    title: 'I was added to a workspace',
    description: 'Sign up with the e-mail the workspace owner entered for you.',
  },
] as const;

function errorText(error: unknown) {
  return error instanceof Error ? error.message : String(error);
}

export default function QuestionsScreen() {
  // undefined while checking whether a session already exists
  const { t } = useI18n();
  const [user, setUser] = useState<QaUser | null | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getCurrentUser()
      .then(setUser)
      .catch((caught) => {
        setUser(null);
        setError(errorText(caught));
      });
  }, []);

  const handleLogout = async () => {
    await logout().catch(() => {});
    setUser(null);
  };

  // Any request that finds the session gone sends the user back to the login form
  const handleError = (caught: unknown) => {
    if (caught instanceof NotLoggedInError) setUser(null);
    setError(errorText(caught));
  };

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
        <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
            <ThemedText type="subtitle">{t('Questions')}</ThemedText>
            {user === undefined ? (
              <ActivityIndicator style={styles.loading} />
            ) : user === null ? (
              <LoginForm
                onLoggedIn={(loggedIn) => {
                  setError(null);
                  setUser(loggedIn);
                }}
                error={error}
                onError={setError}
              />
            ) : (
              <>
                <ThemedView style={styles.userRow}>
                  <ThemedText type="small" themeColor="textSecondary" style={styles.flex}>
                    {t('Logged in as {name}', { name: user.name || user.email })}
                    {user.workspace ? ` · ${user.workspace.name}` : ''}
                  </ThemedText>
                  <Pressable onPress={handleLogout} style={({ pressed }) => pressed && styles.pressed}>
                    <ThemedText type="link">{t('Log out')}</ThemedText>
                  </Pressable>
                </ThemedView>
                {user.workspace || isDemoUser(user) ? (
                  <>
                    <QuestionForm onError={handleError} />
                    {error && (
                      <ThemedText type="small" style={styles.errorText}>
                        {error}
                      </ThemedText>
                    )}
                  </>
                ) : (
                  <WorkspaceForm onCreated={(workspace) => setUser({ ...user, workspace })} />
                )}
              </>
            )}
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </ThemedView>
  );
}

type AuthMode = 'login' | 'signup';
/** How a new user gets into a workspace: by creating one, or because its owner already added their e-mail */
type WorkspaceChoice = 'create' | 'invited';

function LoginForm({
  onLoggedIn,
  error,
  onError,
}: {
  onLoggedIn: (user: QaUser) => void;
  error: string | null;
  onError: (message: string | null) => void;
}) {
  const theme = useTheme();
  const { t } = useI18n();
  const [mode, setMode] = useState<AuthMode>('login');
  const [name, setName] = useState('');
  // The login form starts with the demo account filled in, so one tap on Log in is enough
  const [email, setEmail] = useState(DEMO_EMAIL);
  const [password, setPassword] = useState(DEMO_PASSWORD);
  const [workspaceChoice, setWorkspaceChoice] = useState<WorkspaceChoice>('create');
  const [workspaceName, setWorkspaceName] = useState('');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  // The server refused because the e-mail isn't confirmed: offer to send the link again
  const [canResend, setCanResend] = useState(false);
  const inputStyle = [styles.input, { color: theme.text, backgroundColor: theme.backgroundElement }];
  const signingUp = mode === 'signup';

  const run = async (action: () => Promise<void>) => {
    setBusy(true);
    onError(null);
    setNotice(null);
    setCanResend(false);
    try {
      await action();
    } catch (caught) {
      if (caught instanceof VerificationRequiredError) setCanResend(true);
      onError(caught instanceof NotLoggedInError ? t('Wrong e-mail or password') : errorText(caught));
    } finally {
      setBusy(false);
    }
  };

  const switchMode = (next: AuthMode) => {
    setMode(next);
    // Signing up as the demo account makes no sense: don't carry its details into that form
    if (next === 'signup' && email === DEMO_EMAIL) {
      setEmail('');
      setPassword('');
    }
    onError(null);
    setNotice(null);
    setCanResend(false);
  };

  const confirmationSent = () => setNotice(t('We sent a confirmation link to {email}. Open it, then log in here.', { email: email.trim() }));

  const handleSubmit = () => {
    if (!email.trim() || !password) {
      onError(t('Enter your e-mail and password'));
      return;
    }
    if (!signingUp) {
      run(async () => onLoggedIn(await login(email.trim(), password)));
      return;
    }
    if (!name.trim()) {
      onError(t('Enter your name'));
      return;
    }
    if (password.length < MIN_PASSWORD_LENGTH) {
      onError(t('The password must have at least {n} characters', { n: MIN_PASSWORD_LENGTH }));
      return;
    }
    const creating = workspaceChoice === 'create';
    if (creating && !workspaceName.trim()) {
      onError(t('Enter a name for your workspace'));
      return;
    }
    run(async () => {
      const created = await register(name.trim(), email.trim(), password, creating ? workspaceName.trim() : undefined);
      if (created) {
        onLoggedIn(created);
      } else {
        setMode('login');
        setPassword('');
        confirmationSent();
      }
    });
  };

  const handleResend = () =>
    run(async () => {
      await resendVerification(email.trim());
      confirmationSent();
    });

  return (
    <ThemedView style={styles.form}>
      <LanguagePicker />
      {signingUp && (
        <>
          <ThemedText type="smallBold">{t('Name')}</ThemedText>
          <TextInput
            style={inputStyle}
            value={name}
            onChangeText={setName}
            placeholder={t('Your name')}
            placeholderTextColor={theme.textSecondary}
            autoComplete="name"
          />
        </>
      )}
      <ThemedText type="smallBold">{t('E-mail')}</ThemedText>
      <TextInput
        style={inputStyle}
        value={email}
        onChangeText={setEmail}
        placeholder="you@example.com"
        placeholderTextColor={theme.textSecondary}
        autoCapitalize="none"
        autoCorrect={false}
        keyboardType="email-address"
        autoComplete="email"
      />
      <ThemedText type="smallBold">{t('Password')}</ThemedText>
      <TextInput
        style={inputStyle}
        value={password}
        onChangeText={setPassword}
        placeholder={signingUp ? t('At least {n} characters', { n: MIN_PASSWORD_LENGTH }) : t('Password')}
        placeholderTextColor={theme.textSecondary}
        secureTextEntry
        autoComplete={signingUp ? 'new-password' : 'password'}
        onSubmitEditing={signingUp ? undefined : handleSubmit}
      />
      {signingUp && (
        <>
          <ThemedText type="smallBold" style={styles.answerLabel}>
            {t('Workspace')}
          </ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            {t('Every account belongs to a workspace.')}
          </ThemedText>
          {WORKSPACE_CHOICES.map((option) => {
            const selected = workspaceChoice === option.choice;
            return (
              <Pressable
                key={option.choice}
                onPress={() => setWorkspaceChoice(option.choice)}
                role="radio"
                aria-checked={selected}
                style={({ pressed }) => pressed && styles.pressed}>
                <ThemedView type={selected ? 'backgroundSelected' : 'backgroundElement'} style={styles.choice}>
                  <ThemedText type="smallBold">
                    {selected ? '◉' : '○'} {t(option.title)}
                  </ThemedText>
                  <ThemedText type="small" themeColor={selected ? 'text' : 'textSecondary'}>
                    {t(option.description)}
                  </ThemedText>
                </ThemedView>
              </Pressable>
            );
          })}
          {workspaceChoice === 'create' && (
            <TextInput
              style={inputStyle}
              value={workspaceName}
              onChangeText={setWorkspaceName}
              placeholder={t('Workspace name')}
              placeholderTextColor={theme.textSecondary}
              autoCorrect={false}
            />
          )}
        </>
      )}
      <Pressable onPress={handleSubmit} disabled={busy} style={({ pressed }) => pressed && styles.pressed}>
        <ThemedView type="backgroundSelected" style={styles.button}>
          <ThemedText type="smallBold">
            {t(signingUp ? (busy ? 'Creating account…' : 'Create account') : busy ? 'Logging in…' : 'Log in')}
          </ThemedText>
        </ThemedView>
      </Pressable>
      {notice && <ThemedText type="small">{notice}</ThemedText>}
      {error && (
        <ThemedText type="small" style={styles.errorText}>
          {error}
        </ThemedText>
      )}
      {canResend && (
        <Pressable onPress={handleResend} disabled={busy} style={({ pressed }) => pressed && styles.pressed}>
          <ThemedText type="link">{t('Send the confirmation link again')}</ThemedText>
        </Pressable>
      )}
      <Pressable
        onPress={() => switchMode(signingUp ? 'login' : 'signup')}
        style={({ pressed }) => [styles.switchMode, pressed && styles.pressed]}>
        <ThemedText type="link">{t(signingUp ? 'I already have an account' : 'First time here? Sign up')}</ThemedText>
      </Pressable>
      <Pressable
        onPress={() => run(async () => onLoggedIn(await demoLogin()))}
        disabled={busy}
        style={({ pressed }) => pressed && styles.pressed}>
        <ThemedText type="link">{t('Continue as Demo User')}</ThemedText>
      </Pressable>
    </ThemedView>
  );
}

/** Shown to a logged-in user who is in no workspace: they have to create one before using the app */
function WorkspaceForm({ onCreated }: { onCreated: (workspace: QaWorkspace) => void }) {
  const theme = useTheme();
  const { t } = useI18n();
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleCreate = async () => {
    if (!name.trim()) {
      setError(t('Enter a name for your workspace'));
      return;
    }
    setBusy(true);
    setError(null);
    try {
      onCreated(await createWorkspace(name.trim()));
    } catch (caught) {
      setError(errorText(caught));
    } finally {
      setBusy(false);
    }
  };

  return (
    <ThemedView style={styles.form}>
      <ThemedText>
        {t(
          'You are not in a workspace yet. Create one here, or ask the owner of a workspace to add your e-mail as a member and then log in again.'
        )}
      </ThemedText>
      <ThemedText type="smallBold">{t('Workspace name')}</ThemedText>
      <TextInput
        style={[styles.input, { color: theme.text, backgroundColor: theme.backgroundElement }]}
        value={name}
        onChangeText={setName}
        placeholder={t('Workspace name')}
        placeholderTextColor={theme.textSecondary}
        autoCorrect={false}
        onSubmitEditing={handleCreate}
      />
      <Pressable onPress={handleCreate} disabled={busy} style={({ pressed }) => pressed && styles.pressed}>
        <ThemedView type="backgroundSelected" style={styles.button}>
          <ThemedText type="smallBold">{t(busy ? 'Creating…' : 'Create a workspace')}</ThemedText>
        </ThemedView>
      </Pressable>
      {error && (
        <ThemedText type="small" style={styles.errorText}>
          {error}
        </ThemedText>
      )}
    </ThemedView>
  );
}

function QuestionForm({ onError }: { onError: (error: unknown) => void }) {
  const theme = useTheme();
  const { t } = useI18n();
  const [query, setQuery] = useState('');
  const [suggestions, setSuggestions] = useState<QuestionSuggestion[]>([]);
  const [searching, setSearching] = useState(false);
  // The text the current suggestions were found for
  const [searchedFor, setSearchedFor] = useState('');
  const [selected, setSelected] = useState<QuestionSuggestion | null>(null);
  const [answers, setAnswers] = useState<QaAnswer[] | null>(null);
  const [loadingAnswers, setLoadingAnswers] = useState(false);
  // Only the newest search may update the list, even if an older one answers later
  const searchId = useRef(0);
  // The parent passes a new callback on every render; reading it through a ref keeps it out of the
  // search effect's dependencies, so an error (which re-renders the parent) can't start a new search
  const onErrorRef = useRef(onError);
  useEffect(() => {
    onErrorRef.current = onError;
  });

  // Searches a moment after typing stops; suggestions are hidden while a question is chosen
  useEffect(() => {
    const text = query.trim();
    if (!text || selected) return;
    const id = ++searchId.current;
    const timer = setTimeout(() => {
      setSearching(true);
      searchQuestions(text)
        .then((found) => {
          if (id !== searchId.current) return;
          setSuggestions(found);
          setSearchedFor(text);
        })
        .catch((caught) => {
          if (id === searchId.current) onErrorRef.current(caught);
        })
        .finally(() => {
          if (id === searchId.current) setSearching(false);
        });
    }, SEARCH_DELAY_MS);
    return () => clearTimeout(timer);
  }, [query, selected]);

  const handleQueryChange = (text: string) => {
    setQuery(text);
    if (!text.trim()) setSuggestions([]);
    if (selected && text !== selected.text) {
      setSelected(null);
      setAnswers(null);
    }
  };

  const choose = async (question: QuestionSuggestion) => {
    setSelected(question);
    setQuery(question.text);
    setSuggestions([]);
    setAnswers(null);
    setLoadingAnswers(true);
    try {
      setAnswers(await getQuestionAnswers(question.id));
    } catch (caught) {
      onError(caught);
    } finally {
      setLoadingAnswers(false);
    }
  };

  const visibleSuggestions = selected || !query.trim() ? [] : suggestions;
  // Only once a search for exactly this text has come back empty, not while still typing
  const showNoMatches = !searching && !selected && searchedFor === query.trim() && query.trim() !== '' && suggestions.length === 0;

  return (
    <ThemedView style={styles.form}>
      <ThemedText type="smallBold">{t('Question')}</ThemedText>
      <TextInput
        style={[styles.input, { color: theme.text, backgroundColor: theme.backgroundElement }]}
        value={query}
        onChangeText={handleQueryChange}
        placeholder="Prskanje jabuka"
        placeholderTextColor={theme.textSecondary}
        autoCorrect={false}
      />
      {searching && <ActivityIndicator style={styles.inline} />}
      {visibleSuggestions.length > 0 && (
        <ThemedView type="backgroundElement" style={styles.suggestions}>
          {visibleSuggestions.map((question) => (
            <Pressable
              key={question.id}
              onPress={() => choose(question)}
              style={({ pressed }) => [styles.suggestion, pressed && styles.pressed]}>
              <ThemedText>{question.text}</ThemedText>
            </Pressable>
          ))}
        </ThemedView>
      )}
      {showNoMatches && (
        <ThemedText type="small" themeColor="textSecondary">
          {t('No matching questions.')}
        </ThemedText>
      )}

      <ThemedText type="smallBold" style={styles.answerLabel}>
        {t('Answer')}
      </ThemedText>
      <ThemedView type="backgroundElement" style={styles.answerBox}>
        {loadingAnswers ? (
          <ActivityIndicator />
        ) : !selected ? (
          <ThemedText themeColor="textSecondary">{t('Choose a question to see its answer.')}</ThemedText>
        ) : answers && answers.length > 0 ? (
          answers.map((answer) => (
            <ThemedView key={answer.id} type="backgroundElement" style={styles.answer}>
              <ThemedText type="smallBold">{answer.short_desc}</ThemedText>
              {answer.description ? <ThemedText selectable>{answer.description}</ThemedText> : null}
              {answer.link ? (
                <Pressable onPress={() => Linking.openURL(answer.link!)}>
                  <ThemedText type="link">{answer.link}</ThemedText>
                </Pressable>
              ) : null}
            </ThemedView>
          ))
        ) : (
          <ThemedText themeColor="textSecondary">{t('This question has no answer yet.')}</ThemedText>
        )}
      </ThemedView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'center',
  },
  safeArea: {
    flex: 1,
    maxWidth: MaxContentWidth,
  },
  flex: {
    flex: 1,
  },
  content: {
    padding: Spacing.four,
    // Leave room for the floating tab bar on web
    paddingTop: Platform.OS === 'web' ? Spacing.six + Spacing.four : Spacing.four,
    paddingBottom: BottomTabInset + Spacing.four,
    gap: Spacing.two,
  },
  loading: {
    marginTop: Spacing.four,
  },
  userRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  form: {
    gap: Spacing.two,
    marginTop: Spacing.two,
  },
  input: {
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    borderRadius: Spacing.three,
    fontSize: 16,
    minHeight: 44,
  },
  inline: {
    alignSelf: 'flex-start',
  },
  suggestions: {
    borderRadius: Spacing.three,
    overflow: 'hidden',
  },
  suggestion: {
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two + 2,
  },
  answerLabel: {
    marginTop: Spacing.two,
  },
  answerBox: {
    minHeight: 120,
    padding: Spacing.three,
    borderRadius: Spacing.three,
    gap: Spacing.three,
  },
  answer: {
    gap: Spacing.one,
  },
  choice: {
    padding: Spacing.three,
    borderRadius: Spacing.three,
    gap: Spacing.one,
  },
  switchMode: {
    alignSelf: 'center',
    paddingVertical: Spacing.two,
  },
  button: {
    alignItems: 'center',
    paddingVertical: Spacing.three,
    borderRadius: Spacing.three,
  },
  errorText: {
    color: '#E5484D',
  },
  pressed: {
    opacity: 0.7,
  },
});
