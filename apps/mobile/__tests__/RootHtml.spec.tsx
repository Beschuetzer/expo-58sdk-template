import React from 'react';
import renderer, { act } from 'react-test-renderer';

import Root from '../app/+html';

jest.mock('expo-router/html', () => {
  const mockReact = jest.requireActual<typeof import('react')>('react');

  return {
    ScrollViewStyleReset: 'ScrollViewStyleResetHost',
    useServerDocumentContext: () => ({
      bodyAttributes: { 'data-router-body': 'server' },
      bodyNodes: mockReact.createElement('script', { id: 'router-body-node' }),
      headNodes: mockReact.createElement('meta', { id: 'router-head-node' }),
      htmlAttributes: { 'data-router-html': 'server' },
    }),
  };
});

describe('Root HTML document', () => {
  it('applies server document attributes and renders injected nodes', () => {
    let screen!: renderer.ReactTestRenderer;
    act(() => {
      screen = renderer.create(
        <Root>
          <main id="route-content">Route content</main>
        </Root>,
      );
    });

    const html = screen.root.findByType('html');
    expect(html.props).toMatchObject({
      'data-router-html': 'server',
      lang: 'en',
    });

    const head = screen.root.findByType('head');
    expect(head.findByProps({ id: 'router-head-node' }).type).toBe('meta');

    const body = screen.root.findByType('body');
    expect(body.props['data-router-body']).toBe('server');
    expect(
      body.children.map((child) =>
        typeof child === 'string' ? child : child.props.id,
      ),
    ).toEqual(['route-content', 'router-body-node']);

    act(() => screen.unmount());
  });
});
