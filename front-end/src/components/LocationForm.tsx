import { useState } from 'react';
import { KeyboardAvoidingView, Platform, StyleSheet, View } from 'react-native';

import { createLocationInputSchema } from '@/src/domain/schemas';
import { inputIssueMessage } from '@/src/services/input';
import { spacing } from '@/src/theme';

import { AppButton } from './AppButton';
import { AppInput } from './AppInput';
import { AppText } from './AppText';
import { FormField } from './FormField';

type LocationFormProps = {
  initialName: string;
  submitLabel: string;
  saving: boolean;
  formError?: string | null;
  onSubmit: (name: string) => void;
};

export function LocationForm({ initialName, submitLabel, saving, formError, onSubmit }: LocationFormProps) {
  const [name, setName] = useState(initialName);
  const [error, setError] = useState<string | undefined>();

  function submit() {
    if (saving) {
      return;
    }
    const parsed = createLocationInputSchema.safeParse({ name });
    if (!parsed.success) {
      setError(inputIssueMessage('name', parsed.error.issues[0]?.message));
      return;
    }
    setError(undefined);
    onSubmit(parsed.data.name);
  }

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.flex}>
      <View style={styles.form}>
        <FormField error={error} label="Name">
          <AppInput accessibilityLabel="Location name" autoCapitalize="sentences" onChangeText={setName} value={name} />
        </FormField>
        {formError ? (
          <AppText accessibilityRole="alert" color="danger" variant="body">
            {formError}
          </AppText>
        ) : null}
      </View>
      <AppButton disabled={saving} label={saving ? 'Saving...' : submitLabel} onPress={submit} />
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  form: {
    gap: spacing.lg,
    paddingBottom: spacing.lg,
  },
});
