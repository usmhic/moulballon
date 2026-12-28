import { router } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';
import type { SkillLevel, User } from '#lib/api/types.js';
import { DEFAULT_CITY_ID } from '#lib/cities.js';
import { api, ask, fieldError, session } from '@/api';
import { haptics } from '@/device/haptics';
import { choosePhoto } from '@/device/photo';
import { Avatar } from '@/parts/cards';
import { useApp } from '@/state/app-state';
import { FEET, POSITIONS, useOptions } from '@/state/options';
import { useAction } from '@/state/use-action';
import {
  Button,
  Field,
  FormPage,
  Page,
  Problem,
  Section,
  Select,
  SignInFirst,
  Stepper,
  Touch,
  useUi,
} from '@/ui';

export default function Settings() {
  const { user } = useApp();
  return user ? <Profile user={user} /> : <SignInFirst />;
}

function Profile({ user }: { user: User }) {
  const { t } = useApp();
  const { colors, styles, brand } = useUi();
  const options = useOptions();
  const [name, setName] = useState(user.displayName);
  const [phone, setPhone] = useState(user.phone ?? '');
  const [bio, setBio] = useState(user.bio);
  const [cityId, setCityId] = useState(user.cityId ?? DEFAULT_CITY_ID);
  const [positions, setPositions] = useState(user.positions);
  const [level, setLevel] = useState<SkillLevel>(user.skillLevel);
  const [years, setYears] = useState(user.experienceYears);
  const [foot, setFoot] = useState<(typeof FEET)[number] | ''>(user.preferredFoot ?? '');
  const saving = useAction();
  const photo = useAction();

  const changePhoto = () =>
    void photo.run(async () => {
      const body = await choosePhoto();
      if (!body) return;
      const me = await ask(
        api.POST('/v1/me/avatar', {
          body: body as never,
          // Already a form: the phone adds the boundary to its content type.
          bodySerializer: (form: unknown) => form as BodyInit,
        }),
      );
      await session.setUser(me);
    });
  const save = () =>
    void saving.run(async () => {
      const me = await ask(
        api.PATCH('/v1/me', {
          body: {
            displayName: name.trim(),
            phone: phone.trim(),
            bio: bio.trim(),
            cityId,
            positions,
            skillLevel: level,
            experienceYears: years,
            preferredFoot: foot,
          },
        }),
      );
      await session.setUser(me);
      router.back();
    });

  return (
    <FormPage>
      <Page keyboardShouldPersistTaps="handled">
        <Section>
          <View style={[styles.row, { gap: 16 }]}>
            <Avatar name={user.displayName} url={user.avatarUrl} size={72} />
            <View style={{ flex: 1, gap: 6 }}>
              <Button
                variant="quiet"
                icon="camera"
                title={t('settings.choosePhoto')}
                busy={photo.busy}
                onPress={changePhoto}
              />
              <Text style={styles.muted}>{t('settings.photoHint')}</Text>
            </View>
          </View>
          <Problem error={photo.error} />
        </Section>
        <Section>
          <Field
            label={t('auth.displayName')}
            autoComplete="name"
            value={name}
            onChangeText={setName}
            maxLength={60}
            error={fieldError(t, saving.error, 'displayName')}
          />
          <Field
            label={t('common.phone')}
            optional
            autoComplete="tel"
            keyboardType="phone-pad"
            value={phone}
            onChangeText={setPhone}
            error={fieldError(t, saving.error, 'phone')}
          />
          <Select
            label={t('auth.city')}
            options={options.cities}
            value={cityId}
            onChange={setCityId}
          />
          <Field
            label={t('profile.bio')}
            optional
            multiline
            maxLength={500}
            placeholder={t('profile.bioPlaceholder')}
            value={bio}
            onChangeText={setBio}
            error={fieldError(t, saving.error, 'bio')}
          />
        </Section>
        <Section>
          <View>
            <Text style={styles.label}>{t('profile.positions')}</Text>
            <View style={styles.wrap}>
              {POSITIONS.map((position) => {
                const selected = positions.includes(position);
                return (
                  <Touch
                    key={position}
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: selected }}
                    onPress={() => {
                      haptics.select();
                      setPositions(
                        selected
                          ? positions.filter((p) => p !== position)
                          : [...positions, position],
                      );
                    }}
                    style={[
                      styles.chip,
                      { backgroundColor: selected ? colors.pitchFill : colors.soft },
                    ]}
                  >
                    <Text style={{ color: selected ? brand.white : colors.ink, fontSize: 15 }}>
                      {t(`position.${position}`)}
                    </Text>
                  </Touch>
                );
              })}
            </View>
          </View>
          <Select
            label={t('profile.skillLevel')}
            options={options.levels}
            value={level}
            onChange={setLevel}
          />
          <Select
            label={t('profile.foot')}
            options={[
              { value: '' as const, label: '–' },
              ...FEET.map((value) => ({ value, label: t(`foot.${value}`) })),
            ]}
            value={foot}
            onChange={setFoot}
          />
          <Stepper
            label={t('profile.experience')}
            value={years}
            min={0}
            max={60}
            onChange={setYears}
          />
        </Section>
        <Problem error={saving.error} />
        <Button title={t('common.save')} busy={saving.busy} onPress={save} />
      </Page>
    </FormPage>
  );
}
