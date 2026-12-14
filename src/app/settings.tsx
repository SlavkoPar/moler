import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Linking, Platform, Pressable, ScrollView, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { LanguagePicker } from '@/components/language-picker';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { BottomTabInset, MaxContentWidth, Spacing } from '@/constants/theme';
import { useI18n } from '@/lib/i18n';
import { DEMO_EMAIL, DEMO_PASSWORD, getCurrentUser, type QaUser } from '@/lib/qa-api';

/** Website of the knowledge base, where a workspace owner manages its members */
const KNOWLEDGE_WEB_URL = 'https://claude-flask-react-1.onrender.com';
/** Google Play requires a way to ask for account deletion from inside the app */
const DELETE_ACCOUNT_URL = 'https://moler.expo.app/privacy#delete-account';
/** The same section in the Serbian half of the privacy page */
const DELETE_ACCOUNT_URL_SR = 'https://moler.expo.app/privacy#brisanje-naloga';

export default function SettingsScreen() {
  // undefined while loading; null when nobody is logged in (or the server can't be reached)
  const { t, lang } = useI18n();
  const [user, setUser] = useState<QaUser | null | undefined>(undefined);

  // Reloaded whenever the tab is opened, so it follows a login or logout on the Questions tab
  useFocusEffect(
    useCallback(() => {
      getCurrentUser()
        .then(setUser)
        .catch(() => setUser(null));
    }, [])
  );

  const workspace = user?.workspace;

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <ThemedText type="subtitle">{t('Settings')}</ThemedText>

          <ThemedText type="smallBold" style={styles.sectionTitle}>
            {t('Language')}
          </ThemedText>
          <LanguagePicker withAutomatic />
          <ThemedText type="small" themeColor="textSecondary">
            {t('Automatic follows the language of the phone.')}
          </ThemedText>

          <ThemedView type="backgroundElement" style={styles.card}>
            <ThemedText type="smallBold">{t('Online')}</ThemedText>
            <ThemedText type="small">
              {t(
                'The app works online: questions and answers are read from the knowledge base of your workspace, so the phone needs an internet connection. Every user has an account and is a member of a workspace.'
              )}
            </ThemedText>
          </ThemedView>

          <ThemedText type="smallBold" style={styles.sectionTitle}>
            {t('Account')}
          </ThemedText>
          <ThemedView type="backgroundElement" style={styles.card}>
            {user === undefined ? (
              <ThemedText type="small" themeColor="textSecondary">
                {t('Loading…')}
              </ThemedText>
            ) : user === null ? (
              <ThemedText type="small" themeColor="textSecondary">
                {t('Not logged in. Log in or sign up on the Questions tab.')}
              </ThemedText>
            ) : (
              <>
                <ThemedText type="small">
                  {user.name} ({user.email})
                </ThemedText>
                <ThemedText type="small">
                  {workspace
                    ? t('Workspace: {name} ({role})', {
                        name: workspace.name,
                        role: t(workspace.role === 'owner' ? 'owner' : 'member'),
                      })
                    : t('Not in a workspace yet. Create one on the Questions tab.')}
                </ThemedText>
              </>
            )}
          </ThemedView>

          <ThemedText type="smallBold" style={styles.sectionTitle}>
            {t('Demo account')}
          </ThemedText>
          <ThemedView type="backgroundElement" style={styles.card}>
            <ThemedText type="small" selectable>
              {t('E-mail')}: {DEMO_EMAIL}
            </ThemedText>
            <ThemedText type="small" selectable>
              {t('Password')}: {DEMO_PASSWORD}
            </ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              {t('A shared account for trying the app. On the Questions tab, "Continue as Demo User" logs in with it.')}
            </ThemedText>
          </ThemedView>

          <Pressable onPress={() => Linking.openURL(KNOWLEDGE_WEB_URL)} style={({ pressed }) => pressed && styles.pressed}>
            <ThemedView type="backgroundElement" style={styles.button}>
              <ThemedText type="smallBold">{t('Manage workspace members on the website')}</ThemedText>
            </ThemedView>
          </Pressable>
          <ThemedText type="small" themeColor="textSecondary">
            {t(
              'The owner of a workspace adds members by e-mail on the website. A member joins by signing up with that e-mail.'
            )}
          </ThemedText>

          <Pressable
            onPress={() => Linking.openURL(lang === 'sr' ? DELETE_ACCOUNT_URL_SR : DELETE_ACCOUNT_URL)}
            style={({ pressed }) => [styles.deleteLink, pressed && styles.pressed]}>
            <ThemedText type="link">{t('Delete my account')}</ThemedText>
          </Pressable>
        </ScrollView>
      </SafeAreaView>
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
  content: {
    padding: Spacing.four,
    // Leave room for the floating tab bar on web
    paddingTop: Platform.OS === 'web' ? Spacing.six + Spacing.four : Spacing.four,
    paddingBottom: BottomTabInset + Spacing.four,
    gap: Spacing.two,
  },
  sectionTitle: {
    marginTop: Spacing.three,
  },
  deleteLink: {
    alignSelf: 'flex-start',
    marginTop: Spacing.three,
  },
  card: {
    padding: Spacing.three,
    borderRadius: Spacing.three,
    gap: Spacing.one,
  },
  button: {
    alignItems: 'center',
    paddingVertical: Spacing.three,
    paddingHorizontal: Spacing.three,
    borderRadius: Spacing.three,
  },
  pressed: {
    opacity: 0.7,
  },
});
