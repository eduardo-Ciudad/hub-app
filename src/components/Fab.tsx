import React from 'react';
import { StyleSheet } from 'react-native';
import { Button } from './Button';
export function Fab({ label, onPress, icon = 'plus' }: { label: string; onPress: () => void; icon?: 'plus' | 'play' }) { return <Button label={label} icon={icon} onPress={onPress} />; }
const styles = StyleSheet.create({ fab: { minHeight: 56, borderRadius: 28, alignSelf: 'flex-end' } });
