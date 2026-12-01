import { test, expect } from '../fixtures/test';
import type { Keyword } from '../pages/WordCounterPage';

/**
 * Validates the 3 most repeated words and their number of repetitions
 * in the "Keyword Density" section, using the default settings (x1 mode,
 * common English "stop words" filtered out).
 */
const top3Scenarios: { name: string; text: string; expected: Keyword[] }[] = [
  {
    name: 'clear ranking of three words',
    text: 'apple banana apple cherry banana apple cherry banana apple',
    expected: [
      { word: 'apple', count: 4 },
      { word: 'banana', count: 3 },
      { word: 'cherry', count: 2 },
    ],
  },
  {
    name: 'only the top 3 are taken from a longer list of keywords',
    text: 'red green blue red green red yellow purple orange red green blue pink',
    expected: [
      { word: 'red', count: 4 },
      { word: 'green', count: 3 },
      { word: 'blue', count: 2 },
    ],
  },
  {
    name: 'words are grouped case-insensitively',
    text: 'Testing testing TESTING code Code bug',
    expected: [
      { word: 'testing', count: 3 },
      { word: 'code', count: 2 },
      { word: 'bug', count: 1 },
    ],
  },
  {
    name: 'punctuation attached to words is ignored',
    text: 'Hello, world! hello. World? HELLO; test',
    expected: [
      { word: 'hello', count: 3 },
      { word: 'world', count: 2 },
      { word: 'test', count: 1 },
    ],
  },
  {
    name: 'repetitions across several lines are added up',
    text: 'line one\nline two\n\nline three two',
    expected: [
      { word: 'line', count: 3 },
      { word: 'two', count: 2 },
      { word: 'one', count: 1 },
    ],
  },
  {
    name: 'common stop words (the, a, is...) are excluded from the ranking',
    // "the" (x5), "a" (x3) and "is" (x2) are the most repeated, but they are stop words
    text: 'The cat is on the mat. The cat and a dog. A dog is the friend of a cat and the bird.',
    expected: [
      { word: 'cat', count: 3 },
      { word: 'dog', count: 2 },
      { word: 'mat', count: 1 },
    ],
  },
  {
    name: 'accented words are counted correctly',
    text: 'café niño café mañana café niño',
    expected: [
      { word: 'café', count: 3 },
      { word: 'niño', count: 2 },
      { word: 'mañana', count: 1 },
    ],
  },
];

test.describe('Keyword Density - top 3 most repeated words', () => {
  test('uses default settings (x1) and shows no keywords when the page loads', async ({ wordCounter }) => {
    await expect(wordCounter.keywordDensityPanel).toBeVisible();
    await expect(wordCounter.keywordModeX1).toHaveClass(/active_consecutive/);
    await expect(wordCounter.keywordEmptyMessage).toBeVisible();
    await expect(wordCounter.keywordRows).toHaveCount(0);
  });

  for (const { name, text, expected } of top3Scenarios) {
    test(name, async ({ wordCounter }) => {
      await wordCounter.setText(text);
      await expect.poll(() => wordCounter.getTopKeywords(3), { message: 'Top 3 keywords' }).toEqual(expected);
      await expect(wordCounter.keywordRows.first()).toBeVisible();
    });
  }

  test('shows the number of repetitions with its density percentage', async ({ wordCounter }) => {
    await wordCounter.setText('apple banana apple cherry banana apple cherry banana apple');
    // 9 keywords in total: 4/9 = 44%, 3/9 = 33%, 2/9 = 22%
    await expect(wordCounter.keywordBadge('apple')).toHaveText('4 (44%)');
    await expect(wordCounter.keywordBadge('banana')).toHaveText('3 (33%)');
    await expect(wordCounter.keywordBadge('cherry')).toHaveText('2 (22%)');
  });

  test('words tied in repetitions are both shown with the same count', async ({ wordCounter }) => {
    // zeta and alpha are tied (2 each): their relative order is not asserted
    await wordCounter.setText('zeta alpha zeta alpha beta');
    await expect.poll(async () => (await wordCounter.getTopKeywords(2)).sort((a, b) => a.word.localeCompare(b.word)))
      .toEqual([
        { word: 'alpha', count: 2 },
        { word: 'zeta', count: 2 },
      ]);
    await expect.poll(async () => (await wordCounter.getTopKeywords(3))[2]).toEqual({ word: 'beta', count: 1 });
  });

  test('fewer than 3 distinct keywords shows only those keywords', async ({ wordCounter }) => {
    await wordCounter.setText('solo solo duo');
    await expect.poll(() => wordCounter.getKeywords()).toEqual([
      { word: 'solo', count: 2 },
      { word: 'duo', count: 1 },
    ]);
  });

  test('numbers are not listed as keywords', async ({ wordCounter }) => {
    await wordCounter.setText('123 123 123 test test');
    await expect.poll(() => wordCounter.getKeywords()).toEqual([{ word: 'test', count: 2 }]);
  });

  test('a single word repeated many times shows the full count', async ({ wordCounter }) => {
    await wordCounter.setText(Array(500).fill('lorem').join(' '));
    await expect.poll(() => wordCounter.getTopKeywords(3)).toEqual([{ word: 'lorem', count: 500 }]);
  });

  test('ranking updates when the text is replaced', async ({ wordCounter }) => {
    await wordCounter.setText('apple apple pear');
    await expect.poll(() => wordCounter.getTopKeywords(3)).toEqual([
      { word: 'apple', count: 2 },
      { word: 'pear', count: 1 },
    ]);

    await wordCounter.setText('kiwi kiwi kiwi');
    await expect.poll(() => wordCounter.getTopKeywords(3)).toEqual([{ word: 'kiwi', count: 3 }]);
  });

  test('ranking updates while the user types key by key', async ({ wordCounter }) => {
    await wordCounter.typeText('mango lime mango');
    await expect.poll(() => wordCounter.getTopKeywords(3)).toEqual([
      { word: 'mango', count: 2 },
      { word: 'lime', count: 1 },
    ]);
  });

  test('keyword list is emptied when the text is cleared', async ({ wordCounter }) => {
    await wordCounter.setText('apple apple pear');
    await expect(wordCounter.keywordRows).toHaveCount(2);

    await wordCounter.clear();
    await expect(wordCounter.keywordRows).toHaveCount(0);
    await expect(wordCounter.keywordEmptyMessage).toBeVisible();
  });
});
