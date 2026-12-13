import type { VariantProps } from '@gluestack-ui/utils/nativewind-utils';
import React from 'react';
import { StyleSheet, View } from 'react-native';
import type { ViewProps } from 'react-native';

import { hstackStyle } from './styles';

type IHStackProps = ViewProps & VariantProps<typeof hstackStyle>;

const HStack = React.forwardRef<React.ComponentRef<typeof View>, IHStackProps>(
  function HStack({ className, space, reversed, style, ...props }, ref) {
    return (
      <View
        className={hstackStyle({
          space,
          reversed: reversed as boolean,
          class: className,
        })}
        {...props}
        style={StyleSheet.flatten(style)}
        ref={ref}
      />
    );
  },
);

HStack.displayName = 'HStack';

export { HStack };
