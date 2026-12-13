import { describe, expect, it, jest } from '@jest/globals';
import { act, create } from 'react-test-renderer';

import { VStack } from '../../../libs/theme-aware-expo-58/src/vstack/index.web';

jest.mock('../../../libs/theme-aware-expo-58/src/vstack/styles', () => ({
  vstackStyle: () => 'flex-col',
}));

describe('web VStack', () => {
  it('flattens nested style arrays before rendering a div', async () => {
    let tree: ReturnType<typeof create> | undefined;

    try {
      await act(async () => {
        tree = create(
          <VStack style={[{ padding: 8 }, [{ marginTop: 4 }, null]]} />,
        );
      });

      expect(tree?.root.findByType('div').props.style).toEqual({
        marginTop: 4,
        padding: 8,
      });
    } finally {
      if (tree) {
        await act(async () => tree?.unmount());
      }
    }
  });
});
