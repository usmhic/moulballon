import { type ReactNode, useState } from 'react';
import { ScrollView, Text } from 'react-native';
import { DEFAULT_CITY_ID } from '#lib/cities.js';
import { fieldError } from './api';
import { useApp } from './app-state';
import { Select } from './menu';
import { useOptions } from './options';
import { Button, Field, FormPage, Problem, Section } from './ui';
import { useUi } from './ui-theme';
import { useAction } from './use-action';

export interface GroupDraft {
  name: string;
  description: string;
  cityId: string;
}

export function GroupForm({
  start,
  action,
  submit,
  children,
}: {
  start?: Partial<GroupDraft>;
  /** The name of the button. */
  action: string;
  submit: (group: GroupDraft) => Promise<void>;
  children?: ReactNode;
}) {
  const { t, user } = useApp();
  const { styles } = useUi();
  const { cities } = useOptions();
  const [name, setName] = useState(start?.name ?? '');
  const [description, setDescription] = useState(start?.description ?? '');
  const [cityId, setCityId] = useState(start?.cityId ?? user?.cityId ?? DEFAULT_CITY_ID);
  const { busy, error, run } = useAction();
  return (
    <FormPage>
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={styles.page}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
      >
        {start ? null : <Text style={styles.body}>{t('groups.createHint')}</Text>}
        <Section>
          <Field
            label={t('groups.name')}
            value={name}
            onChangeText={setName}
            maxLength={60}
            error={fieldError(t, error, 'name')}
          />
          <Field
            label={t('groups.description')}
            optional
            multiline
            maxLength={500}
            value={description}
            onChangeText={setDescription}
            error={fieldError(t, error, 'description')}
          />
          <Select label={t('auth.city')} options={cities} value={cityId} onChange={setCityId} />
        </Section>
        <Problem error={error} />
        <Button
          title={action}
          busy={busy}
          disabled={!name.trim()}
          onPress={() =>
            void run(() => submit({ name: name.trim(), description: description.trim(), cityId }))
          }
        />
        {children}
      </ScrollView>
    </FormPage>
  );
}
