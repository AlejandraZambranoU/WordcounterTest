import { test, expect } from '../fixtures/test';

/**
 * Validates the "# of characters" shown by wordcounter.net.
 * With default settings the site counts letters, digits, punctuation,
 * spaces and tabs, but NOT line breaks.
 */
const scenarios: { name: string; text: string; expected: number }[] = [
  { name: 'single word', text: 'Hello', expected: 5 },
  { name: 'spaces are counted as characters', text: 'Hello World', expected: 11 },
  { name: 'only whitespace', text: '   ', expected: 3 },
  { name: 'punctuation is counted', text: 'Hello, world! How are you? Fine.', expected: 32 },
  { name: 'digits are counted', text: '123 456', expected: 7 },
  { name: 'accented characters count as one character each', text: 'café niño café', expected: 14 },
  { name: 'a tab counts as one character', text: 'Tab\there', expected: 8 },
  { name: 'line breaks are not counted', text: 'ab\ncd', expected: 4 },
  { name: 'long text (1,000 characters) with thousands formatting', text: 'x'.repeat(1000), expected: 1000 },
];

test.describe('Number of characters', () => {
  test('shows 0 characters when the page loads', async ({ wordCounter }) => {
    await expect(wordCounter.detailsCharacterCount).toBeVisible();
    await expect(wordCounter.detailsCharacterCount).toHaveText('0');
    await expect.poll(async () => (await wordCounter.getHeaderCounts()).characters).toBe(0);
  });

  for (const { name, text, expected } of scenarios) {
    test(`${name} -> ${expected} characters`, async ({ wordCounter }) => {
      await wordCounter.setText(text);

      await expect
        .poll(() => wordCounter.getCharacterCount(), { message: 'Details panel character count' })
        .toBe(expected);
      await expect
        .poll(async () => (await wordCounter.getHeaderCounts()).characters, { message: 'Header character count' })
        .toBe(expected);
    });
  }

  test('counter updates while the user types key by key', async ({ wordCounter }) => {
    await wordCounter.typeText('typed by keyboard typed');
    await expect.poll(() => wordCounter.getCharacterCount()).toBe(23);
  });

  test('counter updates when text is edited and when it is cleared', async ({ wordCounter }) => {
    await wordCounter.setText('abc');
    await expect.poll(() => wordCounter.getCharacterCount()).toBe(3);

    await wordCounter.setText('abc def');
    await expect.poll(() => wordCounter.getCharacterCount()).toBe(7);

    await wordCounter.clear();
    await expect.poll(() => wordCounter.getCharacterCount()).toBe(0);
  });
});
