import { Pressable, StyleSheet } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Spacing } from '@/constants/theme';
import { LANGUAGES, useI18n, type LanguageSetting } from '@/lib/i18n';

/**
 * Buttons to choose the language of the app. With `withAutomatic` (Settings) the first button follows
 * the phone; without it (login form) the language in use is the one marked.
 */
export function LanguagePicker({ withAutomatic = false }: { withAutomatic?: boolean }) {
  const { t, lang, deviceLang, setting, setSetting } = useI18n();
  const options: { value: LanguageSetting; label: string }[] = LANGUAGES.map((language) => ({
    value: language.code,
    label: language.label,
  }));
  if (withAutomatic) {
    options.unshift({
      value: 'auto',
      label: t('Automatic ({language})', {
        language: LANGUAGES.find((language) => language.code === deviceLang)?.label ?? 'English',
      }),
    });
  }
  const current = withAutomatic ? setting : lang;

  return (
    <ThemedView style={styles.row} role="radiogroup" aria-label={t('Language')}>
      {options.map((option) => {
        const selected = current === option.value;
        return (
          <Pressable
            key={option.value}
            onPress={() => setSetting(option.value)}
            role="radio"
            aria-checked={selected}
            style={({ pressed }) => pressed && styles.pressed}>
            <ThemedView type={selected ? 'backgroundSelected' : 'backgroundElement'} style={styles.option}>
              <ThemedText type="smallBold" themeColor={selected ? 'text' : 'textSecondary'}>
                {selected ? '◉' : '○'} {option.label}
              </ThemedText>
            </ThemedView>
          </Pressable>
        );
      })}
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
  },
  option: {
    paddingVertical: Spacing.two,
    paddingHorizontal: Spacing.three,
    borderRadius: Spacing.three,
  },
  pressed: {
    opacity: 0.7,
  },
});
