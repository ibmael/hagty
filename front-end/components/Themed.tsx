import { Text as DefaultText, View as DefaultView } from 'react-native';
import type { TextProps as DefaultTextProps, ViewProps as DefaultViewProps } from 'react-native';

import { colors } from '@/src/theme/colors';

export type TextProps = DefaultTextProps;
export type ViewProps = DefaultViewProps;

export function Text({ style, ...otherProps }: TextProps) {
  return <DefaultText style={[{ color: colors.text }, style]} {...otherProps} />;
}

export function View({ style, ...otherProps }: ViewProps) {
  return <DefaultView style={[{ backgroundColor: colors.background }, style]} {...otherProps} />;
}
