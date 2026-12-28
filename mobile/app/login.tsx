import { router, useLocalSearchParams } from 'expo-router';
import { type ComponentRef, useRef, useState } from 'react';
import { Text, type TextInput, View } from 'react-native';
import { DEFAULT_CITY_ID } from '#lib/cities.js';
import { ApiFailure, api, ask, fieldError } from '@/api';
import { useApp } from '@/state/app-state';
import { useOptions } from '@/state/options';
import { useAction } from '@/state/use-action';
import { Button, Field, FormPage, Logo, Page, Problem, Segments, Select, useUi } from '@/ui';

type Mode = 'login' | 'register';
const ROLES = ['player', 'owner'] as const;

export default function Login() {
  const { mode: first } = useLocalSearchParams<{ mode?: string }>();
  const { t, locale, signIn } = useApp();
  const { styles } = useUi();
  const { cities } = useOptions();
  const [mode, setMode] = useState<Mode>(first === 'register' ? 'register' : 'login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [cityId, setCityId] = useState(DEFAULT_CITY_ID);
  const [role, setRole] = useState<(typeof ROLES)[number]>('player');
  const emailField = useRef<ComponentRef<typeof TextInput>>(null);
  const passwordField = useRef<ComponentRef<typeof TextInput>>(null);
  const { busy, error, run } = useAction();
  const joining = mode === 'register';
  const complete = Boolean(email.trim() && password && (!joining || name.trim()));
  // Next to its field when the server says which one; above the button otherwise.
  const general = error instanceof ApiFailure && Object.keys(error.fields).length ? null : error;

  const submit = () => {
    if (!complete) return;
    void run(async () => {
      const who = { email: email.trim(), password };
      const tokens = await ask(
        joining
          ? api.POST('/v1/auth/register', {
              body: { ...who, displayName: name.trim(), cityId, role, locale },
            })
          : api.POST('/v1/auth/login', { body: who }),
      );
      await signIn(tokens);
      router.back();
    });
  };

  return (
    <FormPage>
      <Page keyboardShouldPersistTaps="handled">
        <Logo height={44} />
        <View>
          <Text accessibilityRole="header" style={styles.h1}>
            {t(`auth.${mode}.title`)}
          </Text>
          <Text style={styles.muted}>{t(`auth.${mode}.subtitle`)}</Text>
        </View>
        <Segments
          options={[
            { value: 'login', label: t('nav.login') },
            { value: 'register', label: t('nav.register') },
          ]}
          value={mode}
          onChange={setMode}
        />
        {joining ? (
          <Field
            label={t('auth.displayName')}
            value={name}
            onChangeText={setName}
            maxLength={60}
            autoComplete="name"
            textContentType="name"
            returnKeyType="next"
            submitBehavior="submit"
            onSubmitEditing={() => emailField.current?.focus()}
            error={fieldError(t, error, 'displayName')}
          />
        ) : null}
        <Field
          ref={emailField}
          label={t('auth.email')}
          value={email}
          onChangeText={setEmail}
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="email"
          textContentType="username"
          returnKeyType="next"
          submitBehavior="submit"
          onSubmitEditing={() => passwordField.current?.focus()}
          error={fieldError(t, error, 'email')}
        />
        <Field
          ref={passwordField}
          label={t('auth.password')}
          hint={joining ? t('auth.passwordHint') : undefined}
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          autoComplete={joining ? 'new-password' : 'current-password'}
          textContentType={joining ? 'newPassword' : 'password'}
          returnKeyType="go"
          onSubmitEditing={submit}
          error={fieldError(t, error, 'password')}
        />
        {joining ? (
          <>
            <Select
              label={t('auth.city')}
              options={cities}
              value={cityId}
              onChange={setCityId}
              error={fieldError(t, error, 'cityId')}
            />
            <View>
              <Text style={styles.label}>{t('auth.iWantTo')}</Text>
              <Segments
                options={ROLES.map((value) => ({ value, label: t(`auth.role.${value}`) }))}
                value={role}
                onChange={setRole}
              />
              <Text style={[styles.muted, { marginTop: 6 }]}>{t(`auth.role.${role}.hint`)}</Text>
            </View>
          </>
        ) : null}
        <Problem error={general} />
        <Button
          title={t(`auth.${mode}.submit`)}
          disabled={!complete}
          busy={busy}
          onPress={submit}
        />
        {joining ? null : (
          <Button
            variant="quiet"
            title={t('auth.forgot.link')}
            onPress={() => router.push({ pathname: '/forgot', params: { email: email.trim() } })}
          />
        )}
      </Page>
    </FormPage>
  );
}
