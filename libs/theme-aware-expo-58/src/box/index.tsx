import type { VariantProps } from '@gluestack-ui/utils/nativewind-utils';
import React from 'react';
import { StyleSheet, View, ViewProps } from 'react-native';

import { boxStyle } from './styles';

type IBoxProps = ViewProps &
  VariantProps<typeof boxStyle> & { className?: string };

const Box = React.forwardRef<React.ComponentRef<typeof View>, IBoxProps>(
  function Box({ className, style, ...props }, ref) {
    return (
      <View
        ref={ref}
        {...props}
        className={boxStyle({ class: className })}
        style={StyleSheet.flatten(style)}
      />
    );
  },
);

Box.displayName = 'Box';
export { Box };
