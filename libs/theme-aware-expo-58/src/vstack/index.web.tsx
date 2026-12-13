import type { VariantProps } from '@gluestack-ui/utils/nativewind-utils';
import React from 'react';

import { vstackStyle } from './styles';

type WebStyle =
  | React.ComponentProps<'div'>['style']
  | (WebStyle | false | null | undefined)[];

type IVStackProps = Omit<React.ComponentProps<'div'>, 'style'> & {
  style?: WebStyle;
} & VariantProps<typeof vstackStyle>;

const VStack = React.forwardRef<React.ComponentRef<'div'>, IVStackProps>(
  function VStack({ className, space, reversed, style, ...props }, ref) {
    const flattenedStyle = flattenWebStyle(style);

    return (
      <div
        className={vstackStyle({
          space,
          reversed: reversed as boolean,
          class: className,
        })}
        {...props}
        style={flattenedStyle}
        ref={ref}
      />
    );
  },
);

VStack.displayName = 'VStack';

export { VStack };

function flattenWebStyle(
  style: WebStyle | false | null | undefined,
): React.ComponentProps<'div'>['style'] | undefined {
  if (!Array.isArray(style)) {
    return style || undefined;
  }

  return style.reduce<React.ComponentProps<'div'>['style']>(
    (flattenedStyle, currentStyle) => ({
      ...flattenedStyle,
      ...flattenWebStyle(currentStyle),
    }),
    {},
  );
}
