import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ScrollView, Text } from 'react-native';
import { api, ask, fieldError } from '@/api';
import { useApp } from '@/app-state';
import { Button, Field, FormPage, Notice, Problem } from '@/ui';
import { useUi } from '@/ui-theme';
import { useAction } from '@/use-action';

/** The link in the e-mail opens the website, where the new password is chosen. */
export default function Forgot() {
  const { email: typed } = useLocalSearchParams<{ email?: string }>();
  const { t } = useApp();
  const { styles } = useUi();
  const [email, setEmail] = useState(typed ?? '');
  const [sent, setSent] = useState(false);
  const { busy, error, run } = useAction();
  const send = () =>
    void run(async () => {
      await ask(api.POST('/v1/auth/password/forgot', { body: { email: email.trim() } }));
      setSent(true);
    });
  return (
    <FormPage>
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={styles.page}
        keyboardShouldPersistTaps="handled"
      >
        {sent ? (
          <>
            <Notice icon="done" text={t('auth.forgot.sent')} />
            <Button title={t('auth.backToLogin')} onPress={() => router.back()} />
          </>
        ) : (
          <>
            <Text style={styles.body}>{t('auth.forgot.text')}</Text>
            <Field
              label={t('auth.email')}
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="email"
              returnKeyType="send"
              onSubmitEditing={send}
              error={fieldError(t, error, 'email')}
            />
            <Problem error={error} />
            <Button
              title={t('auth.forgot.submit')}
              disabled={!email.trim()}
              busy={busy}
              onPress={send}
            />
          </>
        )}
      </ScrollView>
    </FormPage>
  );
}
