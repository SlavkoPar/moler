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

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { BottomTabInset, MaxContentWidth, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import {
  demoLogin,
  getCurrentUser,
  getQuestionAnswers,
  login,
  logout,
  NotLoggedInError,
  searchQuestions,
  type QaAnswer,
  type QaUser,
  type QuestionSuggestion,
} from '@/lib/qa-api';

/** Wait this long after the last keystroke before searching, so typing doesn't send a request per letter */
const SEARCH_DELAY_MS = 300;

function errorText(error: unknown) {
  return error instanceof Error ? error.message : String(error);
}

export default function QuestionsScreen() {
  // undefined while checking whether a session already exists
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
            <ThemedText type="subtitle">Questions</ThemedText>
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
                    Logged in as {user.name || user.email}
                  </ThemedText>
                  <Pressable onPress={handleLogout} style={({ pressed }) => pressed && styles.pressed}>
                    <ThemedText type="link">Log out</ThemedText>
                  </Pressable>
                </ThemedView>
                <QuestionForm onError={handleError} />
                {error && (
                  <ThemedText type="small" style={styles.errorText}>
                    {error}
                  </ThemedText>
                )}
              </>
            )}
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </ThemedView>
  );
}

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
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const inputStyle = [styles.input, { color: theme.text, backgroundColor: theme.backgroundElement }];

  const run = async (action: () => Promise<QaUser>) => {
    setBusy(true);
    onError(null);
    try {
      onLoggedIn(await action());
    } catch (caught) {
      onError(caught instanceof NotLoggedInError ? 'Wrong e-mail or password' : errorText(caught));
    } finally {
      setBusy(false);
    }
  };

  const handleLogin = () => {
    if (!email.trim() || !password) {
      onError('Enter your e-mail and password');
      return;
    }
    run(() => login(email.trim(), password));
  };

  return (
    <ThemedView style={styles.form}>
      <ThemedText type="smallBold">E-mail</ThemedText>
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
      <ThemedText type="smallBold">Password</ThemedText>
      <TextInput
        style={inputStyle}
        value={password}
        onChangeText={setPassword}
        placeholder="Password"
        placeholderTextColor={theme.textSecondary}
        secureTextEntry
        autoComplete="password"
        onSubmitEditing={handleLogin}
      />
      <Pressable onPress={handleLogin} disabled={busy} style={({ pressed }) => pressed && styles.pressed}>
        <ThemedView type="backgroundSelected" style={styles.button}>
          <ThemedText type="smallBold">{busy ? 'Logging in…' : 'Log in'}</ThemedText>
        </ThemedView>
      </Pressable>
      <Pressable onPress={() => run(demoLogin)} disabled={busy} style={({ pressed }) => pressed && styles.pressed}>
        <ThemedView type="backgroundElement" style={styles.button}>
          <ThemedText type="smallBold">Try the demo account</ThemedText>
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
      <ThemedText type="smallBold">Question</ThemedText>
      <TextInput
        style={[styles.input, { color: theme.text, backgroundColor: theme.backgroundElement }]}
        value={query}
        onChangeText={handleQueryChange}
        placeholder="Start typing a question"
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
          No matching questions.
        </ThemedText>
      )}

      <ThemedText type="smallBold" style={styles.answerLabel}>
        Answer
      </ThemedText>
      <ThemedView type="backgroundElement" style={styles.answerBox}>
        {loadingAnswers ? (
          <ActivityIndicator />
        ) : !selected ? (
          <ThemedText themeColor="textSecondary">Choose a question to see its answer.</ThemedText>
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
          <ThemedText themeColor="textSecondary">This question has no answer yet.</ThemedText>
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
