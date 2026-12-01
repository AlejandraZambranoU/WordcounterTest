import { test as base, expect } from '@playwright/test';
import { WordCounterPage } from '../pages/WordCounterPage';

/**
 * Hosts the page is allowed to load. Everything else (Google Ads, consent
 * banner, analytics, Facebook/Twitter widgets) is blocked: it does not take
 * part in counting words/characters/keywords, but it makes the page heavy and
 * the tests slow and flaky. Set BLOCK_ADS=false to load the page untouched.
 */
const ALLOWED_HOSTS = ['wordcounter.net', 'cdnjs.cloudflare.com'];
const blockAds = process.env.BLOCK_ADS !== 'false';

/**
 * Custom fixture: every test receives a `wordCounter` page object
 * with https://wordcounter.net/ already opened in its default settings.
 */
export const test = base.extend<{ wordCounter: WordCounterPage }>({
  page: async ({ page }, use) => {
    if (blockAds) {
      await page.route('**/*', (route) => {
        const host = new URL(route.request().url()).hostname;
        const allowed = ALLOWED_HOSTS.some((h) => host === h || host.endsWith(`.${h}`));
        return allowed ? route.continue() : route.abort();
      });
    }
    await use(page);
  },

  wordCounter: async ({ page }, use) => {
    const wordCounter = new WordCounterPage(page);
    await wordCounter.open();
    await use(wordCounter);
  },
});

export { expect };
