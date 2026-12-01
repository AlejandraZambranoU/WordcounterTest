# wordcounter.net – Automated Test Suite

> **Interactive walkthrough:** [alejandrazambranou.github.io/WordcounterTest](https://alejandrazambranou.github.io/WordcounterTest/)
> explains the four parts of the SDET test, with a live demo of the word frequency algorithm.
> The source is in [`docs/index.html`](docs/index.html).

Automated end-to-end test suite, written with **Playwright + TypeScript**, that checks that
[https://wordcounter.net/](https://wordcounter.net/) correctly displays:

1. **The number of words**
2. **The number of characters**
3. **The 3 most repeated words and their number of repetitions** (Keyword Density section)

At the end of every run it writes a **summary report** with the number of scenarios executed,
passed and failed, and the error description of each failure.

---

## 1. Requirements

| Tool | Version |
|---|---|
| [Node.js](https://nodejs.org/) | 18 or newer (tested with 22) |
| npm | included with Node.js |
| Internet access | the tests run against the live site |

## 2. Installation

```bash
git clone https://github.com/AlejandraZambranoU/WordcounterTest.git
cd WordcounterTest
npm ci                          # install dependencies
npx playwright install chromium # download the browser used by the tests
```

> On Linux you may need `npx playwright install --with-deps chromium` to install system libraries.

## 3. Running the tests

| Command | What it does |
|---|---|
| `npm test` | Runs the whole suite (Chromium, headless, one test at a time) |
| `npm run test:headed` | Same, with the browser window visible |
| `npm run test:words` | Only the "number of words" scenarios |
| `npm run test:characters` | Only the "number of characters" scenarios |
| `npm run test:keywords` | Only the "Keyword Density / top 3" scenarios |
| `npm run report` | Opens Playwright's detailed HTML report of the last run |
| `npm run typecheck` | TypeScript type check |

Tests run in **Chromium, headless, with a single worker** (one test at a time) so the suite does
not overload modest machines. To run one file at a time, use the `test:words`,
`test:characters` or `test:keywords` scripts.

Optional environment variables:

| Variable | Example | Effect |
|---|---|---|
| `SLOWMO` | `SLOWMO=500` | Waits N ms between actions (useful with `test:headed`) |
| `VIDEO` | `VIDEO=on` | Records a video of failed tests |
| `BLOCK_ADS` | `BLOCK_ADS=false` | Loads the page with all its third-party ads/trackers (see assumptions) |

PowerShell syntax: `$env:SLOWMO=500; npm run test:headed`

## 4. Summary report (mandatory deliverable)

Every run creates the folder `summary-report/` with the same summary in three formats:

| File | Use |
|---|---|
| `summary-report/summary.html` | Open in a browser: totals plus a table of every scenario with its status and error description |
| `summary-report/summary.md` | Same content in Markdown |
| `summary-report/summary.json` | Machine-readable (CI, dashboards) |

It is also printed to the console at the end of the run:

```
======================================================================
  TEST SUMMARY - wordcounter.net
======================================================================
  Scenarios executed : 43
  Passed             : 42
  Failed             : 1
  Duration           : 61.2s
======================================================================
  FAILURES

  1) [Number of words] two words separated by one space -> 2 words
     at tests/words.spec.ts:30
     Error: Details panel word count
     expect(received).toBe(expected)
     Expected: 2
     Received: 3
======================================================================
```

*(The failure shown above is only an example of the format. The current suite passes 100%.)*

A test that fails and then passes on a retry is reported as **Flaky** rather than hidden. The
full Playwright HTML report (`playwright-report/`, with traces and screenshots of failures) is
generated as well.

A GitHub Actions workflow (`.github/workflows/tests.yml`) runs the suite in Chromium on
every push. It shows the summary on the run page and attaches the reports as artifacts. The same
workflow runs the unit tests of the word frequency counter (section 9).

## 5. Project structure

```
├── tests/
│   ├── words.spec.ts            # number of words
│   ├── characters.spec.ts       # number of characters
│   └── keyword-density.spec.ts  # top 3 keywords + repetitions
├── pages/WordCounterPage.ts     # Page Object: locators and parsing of on-screen values
├── fixtures/test.ts             # opens the site for every test, blocks third-party ads
├── reporters/summary-reporter.ts# custom reporter -> summary-report/
├── playwright.config.ts
├── .github/workflows/tests.yml  # CI
├── word-frequency/
│   ├── word_frequency.py        # word / character / frequency counter (Python, see section 9)
│   ├── test_word_frequency.py   # 22 unit tests (standard library unittest)
│   └── samples/lumu.txt         # the example text from the test
├── initial-version/             # first versions, written without AI (see section 12)
│   ├── initial.spec.ts          # first Playwright tests for Part 1 (not executed)
│   └── word_frequency_initial.py# first word frequency script for Part 4 (not executed)
├── docs/
│   ├── index.html               # interactive walkthrough (GitHub Pages)
│   └── reports/*.pdf            # PDF copies of the two reports, readable in the browser
├── FailureReport_WordCounter.docx  # manual testing findings (see section 10)
└── UXReport_WordCounter.docx       # UX issues report (see section 10)
```

## 6. Test scenarios (43)

Every word and character scenario checks **both** places where the site shows the count: the
*Details* panel and the live counter above the editor (`N words M characters`).

### Number of words (15)
- 0 words when the page loads
- 1 word; 2 words; several consecutive spaces; line breaks and blank lines; tab
- punctuation is not a word (`Hello, world! How are you? Fine.` → 6)
- contractions and hyphenated words count as one (`don't stop well-known e-mail` → 4)
- numbers count as words; accented words (`café niño café` → 3)
- leading/trailing spaces ignored; whitespace only → 0
- long text: 500 words (the value shown has a thousands separator)
- updates while typing key by key; updates when edited and when cleared

### Number of characters (12)
- 0 characters when the page loads
- letters; spaces count; whitespace only; punctuation; digits; accented characters; tab counts as 1
- line breaks are **not** counted (`ab⏎cd` → 4)
- 1,000 characters (thousands separator)
- updates while typing key by key; updates when edited and when cleared

### Keyword Density – top 3 (16)
- default settings: `x1` mode active, empty list and "Start typing…" message when the page loads
- clear ranking (`apple ×4, banana ×3, cherry ×2`)
- only the top 3 are taken from a longer list
- grouping is case-insensitive (`Testing / testing / TESTING`)
- punctuation attached to words is ignored
- repetitions across several lines are added up
- stop words (`the`, `a`, `is`, `and`…) are excluded from the ranking
- accented words
- the repetitions are shown together with the density percentage (`4 (44%)`)
- tied words (same count, order not asserted)
- fewer than 3 distinct keywords → only those are shown
- numbers are not listed as keywords
- 500 repetitions of one word
- ranking updates when the text is replaced, while typing, and when cleared

## 7. Assumptions

1. **Default settings only.** No option in the site's settings is changed. The suite checks that the Keyword Density panel is in its default `x1` (single-word) mode.
2. **The site's default rules are the expected behavior.** The expected values were set by analysing the site with default settings. Where a rule was not obvious, the observed behavior is treated as correct:
   - Characters: spaces and tabs count, **line breaks do not**.
   - Words: hyphenated words (`well-known`) and contractions (`don't`) count as one word. Numbers count as words.
   - Keyword Density: case-insensitive. English stop words (`the`, `a`, `is`, `and`, `don't`…), numbers and single letters are **excluded**. The percentage is calculated over the keywords only, not over all the words.
3. **"Top 3 most repeated words"** means the first 3 entries of the Keyword Density list, which the site sorts by number of repetitions. When two words are tied, their relative order is **not** asserted because the requirement does not define one. The suite only checks that both appear with the right count.
4. **Third-party content is blocked during tests.** Ads, the consent banner, analytics and social widgets do not take part in the counting, but they made the tests slow (up to 1–2 min per test) and flaky. The fixture only lets requests to `wordcounter.net` and `cdnjs.cloudflare.com` through. Run with `BLOCK_ADS=false` to test the page untouched.
5. **English text** is used as the main language, since the stop-word list is English. One scenario per section uses accented (Spanish) words.
6. **How text is entered.** Real typing is simulated with `pressSequentially`. Pasting a whole document is simulated with `fill` followed by pressing `End`. The site does **not** listen to the `input` event. It only recalculates on keyboard, focus and mouse events, so a bare `fill` would be ignored whenever the editor already has focus. Pressing `End` does not change the text and fires `keydown`/`keyup`, as a real user does. Before checking the counters, the test waits until the site has processed the new text (the site's Auto-Save writes it to `localStorage`).
7. **Fresh browser = default view.** Each test starts with a clean browser profile, where the site opens in its *Advanced* view with the Details and Keyword Density panels visible. The suite asserts that these panels are visible, not only present in the page. A browser that has used the site before may remember the *Basic* view, which hides both panels.
8. The tests use the live production site. If the site's content or rules change, the expected values have to be reviewed.

## 8. Observations / open questions

- **Possible inconsistency:** for `word.word word,word` the counter shows **3 words**, but Keyword Density lists `word` with **4** repetitions. The two features split words differently when there is punctuation with no space after it. Because the expected behavior is not defined, this is reported here as a question and not as a failing test.
- Should line breaks count as characters? Most tools (e.g. MS Word) count them as whitespace characters. The site does not.
- Is the stop-word filter part of the "default settings" that the Keyword Density requirement refers to? The suite assumes it is.

## 9. Word frequency counter (`word-frequency/`)

A stand-alone Python script with no external dependencies (**Python 3.8+**). It reads a text file,
counts the total words and characters, builds a histogram (word → frequency) and prints the words
from most to least frequent.

```bash
python word-frequency/word_frequency.py word-frequency/samples/lumu.txt           # the example from the test
python word-frequency/word_frequency.py <file.txt> --bars                         # also draws an ASCII histogram
python word-frequency/word_frequency.py <file.txt> --top 3                        # only the 3 most frequent words
cat <file.txt> | python word-frequency/word_frequency.py -                        # read from standard input
python -m unittest discover -s word-frequency -v                                  # run the 22 unit tests
```

Output for the example of the test:

```
16 words
116 characters

lumu:        6
illuminates: 3
attacks:     2
and:         2
adversaries: 2
all:         1
```

> **Note on the expected output of the test:** it lists `and: 1`, but the word "and" appears
> **twice** in the given text ("attacks and adversaries" is in both lines). The script returns
> `and: 2`; a unit test documents this. Words, characters and every other count match the example.

### Rules

- A word is a run of letters or digits, in any language (`café`, `niño`, `2026`).
- An apostrophe or hyphen **between** letters/digits is part of the word, so `don't`, `it’s` and
  `well-known` are one word (same rule as wordcounter.net). Other punctuation is ignored.
- Words are compared in lowercase. Typographic apostrophes (`’`) are treated as `'`.
- Characters are every character except line breaks (same rule as wordcounter.net), which gives
  the 116 characters of the example.
- Words with the same frequency are listed in the order in which they first appear, so the output
  is always the same for the same input.
- Clear error messages (exit code 1) for a missing file, a folder, or a file that is not UTF-8.

### Computational complexity

N = characters in the text, W = words, U = unique words (U ≤ W ≤ N).

| Step | Time |
|---|---|
| Read the file and count characters (one pass) | O(N) |
| Split into words: one pass that remembers where each word starts and cuts it with a slice | O(N) |
| Build the histogram in a dictionary (O(1) average per word) | O(W) |
| Sort the U unique words by frequency (ties by first appearance) | O(U log U) |
| Print the result | O(U) |

**Total time: O(N + U log U).** In the worst case, when every word is different, this is
O(N log N). In real texts U is much smaller than N, so the cost is close to linear (a unit test
processes 1,000,000 words in about one second). **Extra space: O(U)** for the histogram, plus
the text held in memory.

## 10. Manual testing reports (Word documents)

| File | Content |
|---|---|
| `FailureReport_WordCounter.docx` | Findings and improvement opportunities from manual exploratory/usability testing (spelling & grammar checker, writing assistant proposal, writing report and sentence highlighting). |
| `UXReport_WordCounter.docx` | UX issues in the main editor (features hidden in the Basic view, Thesaurus button disabled with no explanation, misleading status label), with steps to reproduce, evidence and design suggestions. |

PDF copies that open directly in the browser: [Failure report](docs/reports/FailureReport_WordCounter.pdf) · [UX report](docs/reports/UXReport_WordCounter.pdf).

## 11. Interactive walkthrough (GitHub Pages)

`docs/index.html` is a single, self-contained page with eight sheets: overview, requirement
checklist, how the suite works, a searchable list of the 43 scenarios, the summary report, the
manual/UX findings, a live demo of the word frequency algorithm, and how to run everything.

To publish it: **Settings → Pages → Build and deployment → Source: Deploy from a branch →
Branch: `main`, folder: `/docs` → Save.** It is then available at
`https://alejandrazambranou.github.io/WordcounterTest/`. You can also open the file directly in
any browser.

## 12. Development history: initial versions written without AI

The folder [`initial-version/`](initial-version/) keeps my **first versions of Part 1 and Part 4,
written by me without AI assistance**, as I wrote them. The only edit is in
`word_frequency_initial.py`: one line of the sort that got merged when the file was copied was
split back into its two original lines (`if ranking[j][1] > ranking[i][1]:` / `temporal = ranking[i]`). They are kept to show the
starting point and how the solution evolved. The final versions in `tests/`, `pages/`,
`fixtures/`, `reporters/` and `word-frequency/` were refined from these with the help of an AI
assistant (Claude, by Anthropic), which I reviewed and validated.

These files are **not executed**: Playwright only runs `tests/`, the folder is excluded from
`tsconfig.json`, and CI does not run the initial script.

### Part 1 – `initial.spec.ts` → `tests/*.spec.ts`

| | Initial version | Final version |
|---|---|---|
| Structure | One file, one test per case | Three spec files (words, characters, keywords) with data-driven scenarios |
| Scenarios | 33 (11 characters, 14 words, 8 keywords) | 43 (12 characters, 15 words, 16 keywords) |
| Page Object | Same API (`setText`, `typeText`, `clear`, `getWordCount`, `getTopKeywords`...) | Same API, kept |
| New coverage | – | Stop words, ties, accented keywords, fewer than 3 keywords, 500-word / 1,000-character texts with thousands formatting, typing key by key in the keyword ranking |
| Checks | Details panel; header counter in some tests | Details panel **and** live header counter in every count test |
| Reporting and CI | Playwright default output | Custom summary reporter (HTML, Markdown, JSON) and GitHub Actions |

### Part 4 – `word_frequency_initial.py` → `word-frequency/word_frequency.py`

| | Initial version | Final version |
|---|---|---|
| Counting characters and words | One pass; words built char by char (`palabra + letra`) | One pass; words cut with slices |
| Sorting | Exchange sort, O(U²) | `sorted()` with explicit tie-break, O(U log U) |
| Total complexity | O(N + U²) | O(N + U log U) |
| Words | Letters, digits and `'` | Also hyphens and `’` inside words (`well-known`, `it’s`) |
| Ties | Order not guaranteed | First-appearance order |
| Output | Spanish labels (`Palabras:`, `Caracteres:`) | Exact format of the example, aligned |
| Errors | Generic message for any error | Specific messages and exit code 1 |
| Tests | – | 22 unit tests, run in CI |

