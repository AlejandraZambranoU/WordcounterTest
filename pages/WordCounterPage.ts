import { Locator, Page, expect } from '@playwright/test';

export interface Keyword {
  word: string;
  count: number;
}

/**
 * Page Object for https://wordcounter.net/
 * Centralises every locator and the parsing of the values shown on screen.
 */
export class WordCounterPage {
  readonly editor: Locator;

  // "Details" panel (right side)
  readonly detailsWordCount: Locator;
  readonly detailsCharacterCount: Locator;

  // Live counter shown above the editor: "N words M characters"
  readonly headerCounter: Locator;

  // "Keyword Density" panel
  readonly keywordDensityPanel: Locator;
  readonly keywordRows: Locator;
  readonly keywordEmptyMessage: Locator;
  readonly keywordModeX1: Locator;

  constructor(readonly page: Page) {
    this.editor = page.locator('#box');

    const details = page.locator('#details_panel');
    this.detailsWordCount = details.locator('#word_count');
    this.detailsCharacterCount = details.locator('#character_count');

    this.headerCounter = page.locator('span.counted').first();

    this.keywordDensityPanel = page.locator('#kwd-density');
    this.keywordRows = this.keywordDensityPanel.locator('#kwd-accordion-data a.list-group-item');
    this.keywordEmptyMessage = this.keywordDensityPanel.getByText(
      'Start typing your document to get a list of most used keywords',
    );
    this.keywordModeX1 = this.keywordDensityPanel.locator('#consecutive-1-link');
  }

  async open(): Promise<void> {
    // 'load' is fast because the fixture blocks third-party ads.
    await this.page.goto('/', { waitUntil: 'load' });
    await expect(this.editor).toBeVisible();
    // The site's `Editor` object binds the textarea listeners when created.
    await this.page.waitForFunction(() => typeof (window as any).editor === 'object');
  }

  /**
   * Replaces the whole text of the editor (like pasting a document).
   *
   * The site does NOT listen to the `input` event: it recalculates on
   * keydown/keyup/keypress/focus/mouseup. `fill()` only fires `input`, so the
   * change would be ignored whenever the editor already has focus. Pressing
   * "End" (moves the cursor, does not modify the text) fires keydown/keyup,
   * exactly what happens when a real user pastes with the keyboard.
   */
  async setText(text: string): Promise<void> {
    await expect(async () => {
      await this.editor.fill(text);
      await this.editor.press('End');
      await this.waitUntilProcessed(text, 2_000);
    }, 'the site did not process the new text').toPass({ timeout: 15_000 });
  }

  /** Types the text key by key, as a real user would. */
  async typeText(text: string): Promise<void> {
    await this.editor.pressSequentially(text);
    await this.waitUntilProcessed(await this.editor.inputValue(), 10_000);
  }

  /**
   * After recalculating the counters, the site's keyup handler stores the text
   * in localStorage ("Auto-Save"). Seeing our text there means the site has
   * processed it. The counters themselves are asserted by the tests.
   */
  private async waitUntilProcessed(text: string, timeout: number): Promise<void> {
    await expect
      .poll(() => this.page.evaluate(() => localStorage.getItem('text')), { timeout })
      .toBe(text);
  }

  async clear(): Promise<void> {
    await this.setText('');
  }

  /** The site formats big numbers with thousands separators ("2,999"). */
  private static toNumber(text: string): number {
    return Number(text.replace(/[^\d]/g, ''));
  }

  async getWordCount(): Promise<number> {
    return WordCounterPage.toNumber(await this.detailsWordCount.innerText());
  }

  async getCharacterCount(): Promise<number> {
    return WordCounterPage.toNumber(await this.detailsCharacterCount.innerText());
  }

  /** Parses the header text "N words M characters". */
  async getHeaderCounts(): Promise<{ words: number; characters: number }> {
    const text = await this.headerCounter.innerText();
    const match = text.match(/([\d,]+)\s+words?\s+([\d,]+)\s+characters?/i);
    if (!match) throw new Error(`Unexpected header counter text: "${text}"`);
    return {
      words: WordCounterPage.toNumber(match[1]),
      characters: WordCounterPage.toNumber(match[2]),
    };
  }

  /** Returns the keywords listed in the Keyword Density panel, in display order. */
  async getKeywords(): Promise<Keyword[]> {
    return this.keywordRows.evaluateAll((rows) =>
      rows.map((row) => {
        const word = row.querySelector('.word')?.textContent?.trim() ?? '';
        // badge looks like " 4 (44%)" -> repetitions are the first number
        const badge = row.querySelector('.badge')?.textContent ?? '';
        const count = Number(badge.trim().split(/\s+/)[0].replace(/[^\d]/g, ''));
        return { word, count };
      }),
    );
  }

  /** The N most repeated words (the panel is already sorted by repetitions). */
  async getTopKeywords(n = 3): Promise<Keyword[]> {
    return (await this.getKeywords()).slice(0, n);
  }

  /** Raw badge text of a given keyword, e.g. "4 (44%)". */
  keywordBadge(word: string): Locator {
    return this.keywordRows
      .filter({ has: this.page.locator('.word', { hasText: new RegExp(`^\\s*${word}\\s*$`) }) })
      .locator('.badge');
  }
}
