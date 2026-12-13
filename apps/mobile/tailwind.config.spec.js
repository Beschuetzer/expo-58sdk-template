const resolveConfig = require('tailwindcss/resolveConfig');

const mobileTailwindConfig = require('./tailwind.config');

describe('mobile Tailwind configuration', () => {
  it('uses class-based dark mode for manually selected color schemes', () => {
    expect(resolveConfig(mobileTailwindConfig).darkMode).toBe('class');
  });
});
