import reducer, {
  errorSelector,
  setErrors,
  setTileGradientCustomization,
  setTileGradientsEnabled,
} from './generalSlice';

describe('generalSlice', () => {
  it('normalizes nested error metadata and keeps fallback errors', () => {
    const nextState = reducer(
      { errors: [] },
      setErrors([
        {
          message: 'Root message',
          statusCode: 418,
          stack: 'stack',
          name: 'RootError',
          code: 'ERR_ROOT',
          error: {
            message: 'Nested message',
            stack: 'nested-stack',
            name: 'NestedError',
            code: 123,
          },
        },
        null,
        { message: '   ' },
      ] as any),
    );

    expect(nextState.errors).toEqual([
      {
        message: 'Root message',
        statusCode: 418,
        stack: 'stack',
        name: 'RootError',
        code: 'ERR_ROOT',
        error: {
          message: 'Nested message',
          stack: 'nested-stack',
          name: 'NestedError',
          code: 123,
        },
      },
      {
        message: 'Unknown error',
        statusCode: undefined,
        stack: undefined,
        name: undefined,
        code: undefined,
        error: undefined,
      },
    ]);
  });

  it('resets only when every setErrors value is a non-object or empty value', () => {
    const nextState = reducer(
      {
        errors: [{ message: 'Old error' }],
      },
      setErrors([null, undefined, 0] as any),
    );

    expect(nextState.errors).toEqual([]);
  });

  it('uses safe defaults when setErrors receives no payload or prior list', () => {
    const nextState = reducer(
      { errors: undefined } as any,
      setErrors(undefined as any),
    );

    expect(nextState.errors).toEqual([]);
  });

  it('preserves prior errors when appending new valid ones', () => {
    const nextState = reducer(
      {
        errors: [{ message: 'Existing error' }],
      },
      setErrors([{ message: 'Appended error' }]),
    );

    expect(nextState.errors).toEqual([
      { message: 'Existing error' },
      { message: 'Appended error' },
    ]);
  });

  it('selects the error list from the general slice', () => {
    const state = {
      general: { errors: [{ message: 'Selected error' }] },
    } as any;

    expect(errorSelector(state)).toEqual([{ message: 'Selected error' }]);
  });

  it('stores the gradient customization and enabled state', () => {
    const customizedState = reducer(
      undefined,
      setTileGradientCustomization({
        angle: 90,
        colors: ['#123456', null, '#ABCDEF'],
        locations: [0, 42, 100],
        opacity: 75,
      }),
    );
    const disabledState = reducer(
      customizedState,
      setTileGradientsEnabled(false),
    );

    expect(disabledState.tileGradientSettings).toEqual({
      enabled: false,
      angle: 90,
      colors: ['#123456', null, '#ABCDEF'],
      locations: [0, 42, 100],
      opacity: 75,
    });
  });

  it('keeps prior errors and appends the normalized fallback when invalid entries are provided', () => {
    const nextState = reducer(
      {
        errors: [{ message: 'Existing error' }],
      },
      setErrors([{} as any, '', null, undefined] as any),
    );

    expect(nextState.errors).toEqual([
      { message: 'Existing error' },
      {
        message: 'Unknown error',
        statusCode: undefined,
        stack: undefined,
        name: undefined,
        code: undefined,
        error: undefined,
      },
    ]);
  });

  it('normalizes nested error objects even when their metadata is invalid', () => {
    const nextState = reducer(
      { errors: [] },
      setErrors([
        {
          message: 'Outer message',
          statusCode: 500,
          name: 'OuterError',
          code: 'OUTER',
          error: {
            message: 123,
            stack: false,
            name: null,
            code: true,
          },
        },
      ] as any),
    );

    expect(nextState.errors).toEqual([
      {
        message: 'Outer message',
        statusCode: 500,
        stack: undefined,
        name: 'OuterError',
        code: 'OUTER',
        error: {
          message: undefined,
          stack: undefined,
          name: undefined,
          code: undefined,
        },
      },
    ]);
  });
});
