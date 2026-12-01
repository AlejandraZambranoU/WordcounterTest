test.describe('Word Counter - Basic Tests', () => {

  // ==========================

  test('characters - page loads with 0', async ({ wordCounter }) => {
    await expect(wordCounter.detailsCharacterCount).toBeVisible();
    await expect(wordCounter.detailsCharacterCount).toHaveText('0');

    await expect.poll(async () => {
      return (await wordCounter.getHeaderCounts()).characters;
    }).toBe(0);
  });

  test('characters - single word', async ({ wordCounter }) => {
    await wordCounter.setText('Hello');

    await expect.poll(async () => {
      return await wordCounter.getCharacterCount();
    }).toBe(5);

    await expect.poll(async () => {
      return (await wordCounter.getHeaderCounts()).characters;
    }).toBe(5);
  });

  test('characters - spaces counted', async ({ wordCounter }) => {
    await wordCounter.setText('Hello World');

    await expect.poll(async () => {
      return await wordCounter.getCharacterCount();
    }).toBe(11);

    await expect.poll(async () => {
      return (await wordCounter.getHeaderCounts()).characters;
    }).toBe(11);
  });

  test('characters - only spaces', async ({ wordCounter }) => {
    await wordCounter.setText('   ');

    await expect.poll(async () => {
      return await wordCounter.getCharacterCount();
    }).toBe(3);
  });

  test('characters - punctuation', async ({ wordCounter }) => {
    await wordCounter.setText('Hello, world! How are you? Fine.');

    await expect.poll(async () => {
      return await wordCounter.getCharacterCount();
    }).toBe(32);
  });

  test('characters - numbers', async ({ wordCounter }) => {
    await wordCounter.setText('123 456');

    await expect.poll(async () => {
      return await wordCounter.getCharacterCount();
    }).toBe(7);
  });

  test('characters - accents', async ({ wordCounter }) => {
    await wordCounter.setText('café niño café');

    await expect.poll(async () => {
      return await wordCounter.getCharacterCount();
    }).toBe(14);
  });

  test('characters - tab', async ({ wordCounter }) => {
    await wordCounter.setText('Tab\there');

    await expect.poll(async () => {
      return await wordCounter.getCharacterCount();
    }).toBe(8);
  });

  test('characters - line break', async ({ wordCounter }) => {
    await wordCounter.setText('ab\ncd');

    await expect.poll(async () => {
      return await wordCounter.getCharacterCount();
    }).toBe(4);
  });

  test('characters - typing text', async ({ wordCounter }) => {
    await wordCounter.typeText('typed by keyboard typed');

    await expect.poll(async () => {
      return await wordCounter.getCharacterCount();
    }).toBe(23);
  });

  test('characters - edit and clear', async ({ wordCounter }) => {
    await wordCounter.setText('abc');

    await expect.poll(async () => {
      return await wordCounter.getCharacterCount();
    }).toBe(3);

    await wordCounter.setText('abc def');

    await expect.poll(async () => {
      return await wordCounter.getCharacterCount();
    }).toBe(7);

    await wordCounter.clear();

    await expect.poll(async () => {
      return await wordCounter.getCharacterCount();
    }).toBe(0);
  });

    // ==========================

  test('words - page loads with 0', async ({ wordCounter }) => {
    await expect(wordCounter.detailsWordCount).toBeVisible();
    await expect(wordCounter.detailsWordCount).toHaveText('0');

    await expect.poll(async () => {
      return (await wordCounter.getHeaderCounts()).words;
    }).toBe(0);
  });

  test('words - single word', async ({ wordCounter }) => {
    await wordCounter.setText('Hello');

    await expect.poll(async () => {
      return await wordCounter.getWordCount();
    }).toBe(1);
  });

  test('words - two words', async ({ wordCounter }) => {
    await wordCounter.setText('Hello World');

    await expect.poll(async () => {
      return await wordCounter.getWordCount();
    }).toBe(2);
  });

  test('words - multiple spaces', async ({ wordCounter }) => {
    await wordCounter.setText('one  two   three');

    await expect.poll(async () => {
      return await wordCounter.getWordCount();
    }).toBe(3);
  });

  test('words - line breaks', async ({ wordCounter }) => {
    await wordCounter.setText('line one\nline two\n\nline three');

    await expect.poll(async () => {
      return await wordCounter.getWordCount();
    }).toBe(6);
  });

  test('words - tab separator', async ({ wordCounter }) => {
    await wordCounter.setText('Tab\there');

    await expect.poll(async () => {
      return await wordCounter.getWordCount();
    }).toBe(2);
  });

  test('words - punctuation', async ({ wordCounter }) => {
    await wordCounter.setText('Hello, world! How are you? Fine.');

    await expect.poll(async () => {
      return await wordCounter.getWordCount();
    }).toBe(6);
  });

  test('words - contractions', async ({ wordCounter }) => {
    await wordCounter.setText("don't stop well-known e-mail");

    await expect.poll(async () => {
      return await wordCounter.getWordCount();
    }).toBe(4);
  });

  test('words - numbers', async ({ wordCounter }) => {
    await wordCounter.setText('123 456 test 123');

    await expect.poll(async () => {
      return await wordCounter.getWordCount();
    }).toBe(4);
  });

  test('words - accented words', async ({ wordCounter }) => {
    await wordCounter.setText('café niño café');

    await expect.poll(async () => {
      return await wordCounter.getWordCount();
    }).toBe(3);
  });

  test('words - spaces at beginning and end', async ({ wordCounter }) => {
    await wordCounter.setText('   padded text   ');

    await expect.poll(async () => {
      return await wordCounter.getWordCount();
    }).toBe(2);
  });

  test('words - only spaces', async ({ wordCounter }) => {
    await wordCounter.setText('   ');

    await expect.poll(async () => {
      return await wordCounter.getWordCount();
    }).toBe(0);
  });

  test('words - typing text', async ({ wordCounter }) => {
    await wordCounter.typeText('typed by keyboard typed');

    await expect.poll(async () => {
      return await wordCounter.getWordCount();
    }).toBe(4);
  });

  test('words - edit and clear', async ({ wordCounter }) => {
    await wordCounter.setText('one two three');

    await expect.poll(async () => {
      return await wordCounter.getWordCount();
    }).toBe(3);

    await wordCounter.setText('one two three four five');

    await expect.poll(async () => {
      return await wordCounter.getWordCount();
    }).toBe(5);

    await wordCounter.clear();

    await expect.poll(async () => {
      return await wordCounter.getWordCount();
    }).toBe(0);
  });

  // ==========================

  test('keywords - page loads empty', async ({ wordCounter }) => {
    await expect(wordCounter.keywordDensityPanel).toBeVisible();
    await expect(wordCounter.keywordEmptyMessage).toBeVisible();
    await expect(wordCounter.keywordRows).toHaveCount(0);
  });

  test('keywords - apple banana cherry ranking', async ({ wordCounter }) => {
    await wordCounter.setText(
      'apple banana apple cherry banana apple cherry banana apple'
    );

    await expect.poll(async () => {
      return await wordCounter.getTopKeywords(3);
    }).toEqual([
      { word: 'apple', count: 4 },
      { word: 'banana', count: 3 },
      { word: 'cherry', count: 2 }
    ]);
  });

  test('keywords - case insensitive', async ({ wordCounter }) => {
    await wordCounter.setText(
      'Testing testing TESTING code Code bug'
    );

    await expect.poll(async () => {
      return await wordCounter.getTopKeywords(3);
    }).toEqual([
      { word: 'testing', count: 3 },
      { word: 'code', count: 2 },
      { word: 'bug', count: 1 }
    ]);
  });

  test('keywords - punctuation ignored', async ({ wordCounter }) => {
    await wordCounter.setText(
      'Hello, world! hello. World? HELLO; test'
    );

    await expect.poll(async () => {
      return await wordCounter.getTopKeywords(3);
    }).toEqual([
      { word: 'hello', count: 3 },
      { word: 'world', count: 2 },
      { word: 'test', count: 1 }
    ]);
  });

  test('keywords - percentages', async ({ wordCounter }) => {
    await wordCounter.setText(
      'apple banana apple cherry banana apple cherry banana apple'
    );

    await expect(wordCounter.keywordBadge('apple'))
      .toHaveText('4 (44%)');

    await expect(wordCounter.keywordBadge('banana'))
      .toHaveText('3 (33%)');

    await expect(wordCounter.keywordBadge('cherry'))
      .toHaveText('2 (22%)');
  });

  test('keywords - numbers not included', async ({ wordCounter }) => {
    await wordCounter.setText(
      '123 123 123 test test'
    );

    await expect.poll(async () => {
      return await wordCounter.getKeywords();
    }).toEqual([
      { word: 'test', count: 2 }
    ]);
  });

  test('keywords - update after replace text', async ({ wordCounter }) => {
    await wordCounter.setText('apple apple pear');

    await expect.poll(async () => {
      return await wordCounter.getTopKeywords(3);
    }).toEqual([
      { word: 'apple', count: 2 },
      { word: 'pear', count: 1 }
    ]);

    await wordCounter.setText('kiwi kiwi kiwi');

    await expect.poll(async () => {
      return await wordCounter.getTopKeywords(3);
    }).toEqual([
      { word: 'kiwi', count: 3 }
    ]);
  });

  test('keywords - clear text', async ({ wordCounter }) => {
    await wordCounter.setText('apple apple pear');

    await expect(wordCounter.keywordRows).toHaveCount(2);

    await wordCounter.clear();

    await expect(wordCounter.keywordRows).toHaveCount(0);
    await expect(wordCounter.keywordEmptyMessage).toBeVisible();
  });

});