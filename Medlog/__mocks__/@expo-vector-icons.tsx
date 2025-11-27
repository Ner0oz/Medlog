/* eslint-env jest */
import React from 'react';
import { Text } from 'react-native';

const MockIcon = (props: any) => <Text>{props.name || 'icon'}</Text>;

// نرجّع نفس الكومبوننت لكل نوع آيكون
export const Ionicons = MockIcon as any;
export const MaterialCommunityIcons = MockIcon as any;
export const FontAwesome = MockIcon as any;

export default {
  Ionicons,
  MaterialCommunityIcons,
  FontAwesome,
};
