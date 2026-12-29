import { router } from 'expo-router';
import { Alert } from 'react-native';
import type { User } from '#lib/api/types.js';
import { type Locale, localeNames, locales } from '#lib/i18n/translate.js';
import { useApp } from '@/state/app-state';
import { type IconName, Row, Rows, Section, Select } from '@/ui';

export function Language() {
  const { t, locale, setLocale } = useApp();
  return (
    <Section>
      <Select<Locale>
        label={t('nav.language')}
        options={locales.map((value) => ({ value, label: localeNames[value] }))}
        value={locale}
        onChange={setLocale}
      />
    </Section>
  );
}

/** What everyone can do with their account, whatever they use the app for. */
export function AccountRows({
  user,
  profileNote,
  change,
}: {
  user: User;
  profileNote?: string;
  /** The way to the other side of the app. */
  change: { icon: IconName; title: string; note?: string; onPress?: () => void };
}) {
  const { t, app, signOut } = useApp();
  const confirmSignOut = () =>
    Alert.alert(t('nav.logout'), user.email, [
      { text: t('common.cancel'), style: 'cancel' },
      { text: t('nav.logout'), style: 'destructive', onPress: () => void signOut() },
    ]);
  return (
    <>
      <Rows>
        <Row
          icon="person"
          title={t('player.editProfile')}
          note={profileNote}
          onPress={() => router.push('/settings')}
        />
        <Row icon="lock" title={app.account} onPress={() => router.push('/account')} />
        <Row {...change} />
      </Rows>
      <Language />
      <Rows>
        <Row
          icon="signOut"
          danger
          title={t('nav.logout')}
          note={user.email}
          onPress={confirmSignOut}
        />
      </Rows>
    </>
  );
}
