import { router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, Text } from 'react-native';
import { api, ask, fieldError } from '@/api';
import { useApp } from '@/app-state';
import { Button, Field, FormPage, Notice, Problem, Section, SignInFirst } from '@/ui';
import { useUi } from '@/ui-theme';
import { useAction } from '@/use-action';

/** The password, and leaving for good: the stores want both to be possible from the app. */
export default function AccountPage() {
  return useApp().user ? <Account /> : <SignInFirst />;
}

function Account() {
  const { t, signOut } = useApp();
  const { styles } = useUi();
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [changed, setChanged] = useState(false);
  const [password, setPassword] = useState('');
  const change = useAction();
  const removal = useAction();

  return (
    <FormPage>
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={styles.page}
        keyboardShouldPersistTaps="handled"
      >
        <Section title={t('settings.password')}>
          <Field
            label={t('settings.currentPassword')}
            secureTextEntry
            autoComplete="current-password"
            textContentType="password"
            value={current}
            onChangeText={setCurrent}
          />
          <Field
            label={t('settings.newPassword')}
            secureTextEntry
            autoComplete="new-password"
            textContentType="newPassword"
            hint={t('auth.passwordHint')}
            value={next}
            onChangeText={setNext}
            error={fieldError(t, change.error, 'newPassword')}
          />
          <Problem error={change.error} />
          {changed ? <Notice icon="done" text={t('settings.passwordChanged')} /> : null}
          <Button
            title={t('settings.changePassword')}
            disabled={!current || next.length < 8}
            busy={change.busy}
            onPress={() =>
              void change.run(async () => {
                setChanged(false);
                await ask(
                  api.POST('/v1/me/password', {
                    body: { currentPassword: current, newPassword: next },
                  }),
                );
                setCurrent('');
                setNext('');
                setChanged(true);
              })
            }
          />
        </Section>
        <Section title={t('settings.deleteAccount')}>
          <Text style={styles.body}>{t('settings.deleteHint')}</Text>
          <Field
            label={t('settings.confirmWithPassword')}
            secureTextEntry
            autoComplete="current-password"
            textContentType="password"
            value={password}
            onChangeText={setPassword}
          />
          <Problem error={removal.error} />
          <Button
            variant="danger"
            title={t('settings.deleteForever')}
            disabled={!password}
            busy={removal.busy}
            onPress={() =>
              void removal.run(async () => {
                await ask(api.DELETE('/v1/me', { body: { password } }));
                await signOut();
                router.dismissAll();
              })
            }
          />
        </Section>
      </ScrollView>
    </FormPage>
  );
}
