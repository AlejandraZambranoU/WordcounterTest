import { test, expect } from '../fixtures/test';

/**
 * Validates the "# of words" shown by wordcounter.net.
 * Every scenario checks BOTH places where the site shows the word count:
 * the "Details" panel and the live counter above the editor.
 */
const scenarios: { name: string; text: string; expected: number }[] = [
  { name: 'single word', text: 'Hello', expected: 1 },
  { name: 'two words separated by one space', text: 'Hello World', expected: 2 },
  { name: 'multiple consecutive spaces between words', text: 'one  two   three', expected: 3 },
  { name: 'words separated by line breaks and blank lines', text: 'line one\nline two\n\nline three', expected: 6 },
  { name: 'words separated by a tab', text: 'Tab\there', expected: 2 },
  { name: 'punctuation is not counted as a word', text: 'Hello, world! How are you? Fine.', expected: 6 },
  { name: 'contractions and hyphenated words count as one word', text: "don't stop well-known e-mail", expected: 4 },
  { name: 'numbers are counted as words', text: '123 456 test 123', expected: 4 },
  { name: 'words with accents / non-ASCII letters', text: 'café niño café', expected: 3 },
  { name: 'leading and trailing spaces are ignored', text: '   padded text   ', expected: 2 },
  { name: 'only whitespace counts as zero words', text: '   ', expected: 0 },
  { name: 'long text (500 words) with thousands formatting', text: Array(500).fill('lorem').join(' '), expected: 500 },
];

test.describe('Number of words', () => {
  test('shows 0 words when the page loads', async ({ wordCounter }) => {
    await expect(wordCounter.detailsWordCount).toBeVisible();
    await expect(wordCounter.headerCounter).toBeVisible();
    await expect(wordCounter.detailsWordCount).toHaveText('0');
    await expect.poll(async () => (await wordCounter.getHeaderCounts()).words).toBe(0);
  });

  for (const { name, text, expected } of scenarios) {
    test(`${name} -> ${expected} words`, async ({ wordCounter }) => {
      await wordCounter.setText(text);

      await expect.poll(() => wordCounter.getWordCount(), { message: 'Details panel word count' }).toBe(expected);
      await expect
        .poll(async () => (await wordCounter.getHeaderCounts()).words, { message: 'Header word count' })
        .toBe(expected);
    });
  }

  test('counter updates while the user types key by key', async ({ wordCounter }) => {
    await wordCounter.typeText('typed by keyboard typed');
    await expect.poll(() => wordCounter.getWordCount()).toBe(4);
  });

  test('counter updates when text is edited and when it is cleared', async ({ wordCounter }) => {
    await wordCounter.setText('one two three');
    await expect.poll(() => wordCounter.getWordCount()).toBe(3);

    await wordCounter.setText('one two three four five');
    await expect.poll(() => wordCounter.getWordCount()).toBe(5);

    await wordCounter.clear();
    await expect.poll(() => wordCounter.getWordCount()).toBe(0);
  });
});
