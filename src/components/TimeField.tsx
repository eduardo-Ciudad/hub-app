import React, { useState } from 'react';
import { Pressable, View } from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import type { LocalTime } from '../api/types';
import { Button } from './Button';
import { Icon } from './Icon';
import { Text } from './Text';
import { TextField } from './TextField';

export function TimeField({
  label = 'Horário',
  value,
  onChange,
  error,
}: {
  label?: string;
  value: LocalTime | null;
  onChange: (value: LocalTime | null) => void;
  error?: string;
}) {
  const [open, setOpen] = useState(false);
  const date = value ? new Date(`2020-01-01T${value}:00`) : new Date(2020, 0, 1, 8, 0);
  return (
    <View>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Text variant="label" tone="secondary">
          {label}
        </Text>
        {value && <Button label="Limpar" variant="text" onPress={() => onChange(null)} />}
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        onPress={() => setOpen(true)}
      >
        <View pointerEvents="none">
          <TextField
            label=""
            value={value ?? ''}
            placeholder="Sem horário"
            editable={false}
            error={error}
            rightSlot={<Icon name="clock" />}
          />
        </View>
      </Pressable>
      {open && (
        <DateTimePicker
          value={date}
          mode="time"
          is24Hour
          onValueChange={(_, selected) => {
            setOpen(false);
            onChange(
              `${String(selected.getHours()).padStart(2, '0')}:${String(selected.getMinutes()).padStart(2, '0')}`,
            );
          }}
          onDismiss={() => setOpen(false)}
        />
      )}
    </View>
  );
}
