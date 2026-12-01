import * as fs from 'fs';
import * as path from 'path';
import type {
  FullConfig,
  FullResult,
  Reporter,
  Suite,
  TestCase,
} from '@playwright/test/reporter';

/**
 * Custom Playwright reporter that produces the mandatory summary:
 * how many scenarios were executed, how many passed, how many failed
 * and the error description of every failure.
 *
 * Output:
 *   - console summary at the end of the run
 *   - summary-report/summary.html  (human readable)
 *   - summary-report/summary.md    (easy to paste in a PR / mail)
 *   - summary-report/summary.json  (machine readable, e.g. for CI)
 */

type Status = 'passed' | 'failed' | 'flaky' | 'skipped';

interface ScenarioResult {
  feature: string;
  scenario: string;
  project: string;
  status: Status;
  durationMs: number;
  retries: number;
  error?: string;
  location: string;
}

interface Summary {
  generatedAt: string;
  overallStatus: FullResult['status'];
  durationSeconds: number;
  executed: number;
  passed: number;
  failed: number;
  flaky: number;
  skipped: number;
  scenarios: ScenarioResult[];
}

const stripAnsi = (s: string) => s.replace(/\u001b\[[0-9;]*m/g, '');

const escapeHtml = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

class SummaryReporter implements Reporter {
  private rootSuite!: Suite;
  private startTime = Date.now();
  private outputDir: string;

  constructor(options: { outputDir?: string } = {}) {
    this.outputDir = options.outputDir ?? 'summary-report';
  }

  onBegin(_config: FullConfig, suite: Suite): void {
    this.rootSuite = suite;
    this.startTime = Date.now();
  }

  private toResult(test: TestCase): ScenarioResult {
    const outcome = test.outcome(); // final outcome after retries
    const status: Status =
      outcome === 'expected' ? 'passed' : outcome === 'flaky' ? 'flaky' : outcome === 'skipped' ? 'skipped' : 'failed';

    const last = test.results[test.results.length - 1];
    const errors = (last?.errors ?? []).map((e) => stripAnsi(e.message ?? e.value ?? 'Unknown error').trim());

    // titlePath: ['', project, file, describe, test]
    const [, project = '', , ...rest] = test.titlePath();
    const scenario = rest.pop() ?? test.title;

    return {
      feature: rest.join(' > ') || path.basename(test.location.file),
      scenario,
      project,
      status,
      durationMs: test.results.reduce((sum, r) => sum + r.duration, 0),
      retries: Math.max(0, test.results.length - 1),
      error: status === 'failed' ? errors.join('\n\n') || 'Test failed without an error message' : undefined,
      location: `${path.relative(process.cwd(), test.location.file).split(path.sep).join("/")}:${test.location.line}`,
    };
  }

  async onEnd(result: FullResult): Promise<void> {
    const results = this.rootSuite.allTests().map((t) => this.toResult(t));
    const count = (s: Status) => results.filter((r) => r.status === s).length;

    const summary: Summary = {
      generatedAt: new Date().toISOString(),
      overallStatus: result.status,
      durationSeconds: Math.round((Date.now() - this.startTime) / 100) / 10,
      executed: results.filter((r) => r.status !== 'skipped').length,
      passed: count('passed'),
      failed: count('failed'),
      flaky: count('flaky'),
      skipped: count('skipped'),
      scenarios: results,
    };

    fs.mkdirSync(this.outputDir, { recursive: true });
    fs.writeFileSync(path.join(this.outputDir, 'summary.json'), JSON.stringify(summary, null, 2));
    fs.writeFileSync(path.join(this.outputDir, 'summary.md'), this.toMarkdown(summary));
    fs.writeFileSync(path.join(this.outputDir, 'summary.html'), this.toHtml(summary));

    // On GitHub Actions, also show the summary on the workflow run page
    if (process.env.GITHUB_STEP_SUMMARY) {
      fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, this.toMarkdown(summary));
    }

    this.printConsole(summary);
  }

  private printConsole(s: Summary): void {
    const line = '='.repeat(70);
    const out: string[] = [
      '',
      line,
      '  TEST SUMMARY - wordcounter.net',
      line,
      `  Scenarios executed : ${s.executed}`,
      `  Passed             : ${s.passed}`,
      `  Failed             : ${s.failed}`,
      ...(s.flaky ? [`  Flaky (passed on retry): ${s.flaky}`] : []),
      ...(s.skipped ? [`  Skipped            : ${s.skipped}`] : []),
      `  Duration           : ${s.durationSeconds}s`,
    ];
    const failures = s.scenarios.filter((r) => r.status === 'failed');
    if (failures.length) {
      out.push(line, '  FAILURES');
      failures.forEach((f, i) => {
        out.push('', `  ${i + 1}) [${f.feature}] ${f.scenario}`, `     at ${f.location}`);
        out.push(...(f.error ?? '').split('\n').slice(0, 12).map((l) => `     ${l}`));
      });
    }
    out.push(line, `  Reports: ${this.outputDir}/summary.html | summary.md | summary.json`, line, '');
    console.log(out.join('\n'));
  }

  private toMarkdown(s: Summary): string {
    const md: string[] = [
      '# Test Summary - wordcounter.net',
      '',
      `Generated: ${s.generatedAt} · Duration: ${s.durationSeconds}s`,
      '',
      '| Executed | Passed | Failed | Flaky | Skipped |',
      '|---:|---:|---:|---:|---:|',
      `| ${s.executed} | ${s.passed} | ${s.failed} | ${s.flaky} | ${s.skipped} |`,
      '',
      '## Scenarios',
      '',
      '| # | Feature | Scenario | Status | Duration |',
      '|---:|---|---|---|---:|',
      ...s.scenarios.map(
        (r, i) =>
          `| ${i + 1} | ${r.feature} | ${r.scenario.replace(/\|/g, '\\|')} | ${r.status.toUpperCase()} | ${(r.durationMs / 1000).toFixed(1)}s |`,
      ),
    ];
    const failures = s.scenarios.filter((r) => r.status === 'failed');
    if (failures.length) {
      md.push('', '## Failures', '');
      failures.forEach((f, i) => {
        md.push(`### ${i + 1}. [${f.feature}] ${f.scenario}`, '', `Location: \`${f.location}\``, '', '```', f.error ?? '', '```', '');
      });
    }
    return md.join('\n') + '\n';
  }

  private toHtml(s: Summary): string {
    const color: Record<Status, string> = { passed: '#1a7f37', failed: '#cf222e', flaky: '#9a6700', skipped: '#6e7781' };
    const rows = s.scenarios
      .map(
        (r, i) => `<tr>
  <td>${i + 1}</td><td>${escapeHtml(r.feature)}</td><td>${escapeHtml(r.scenario)}</td>
  <td><span class="badge" style="background:${color[r.status]}">${r.status.toUpperCase()}</span></td>
  <td class="num">${(r.durationMs / 1000).toFixed(1)}s</td>
  <td>${r.error ? `<pre>${escapeHtml(r.error)}</pre>` : ''}</td>
</tr>`,
      )
      .join('\n');

    return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Test Summary - wordcounter.net</title>
<style>
  body{font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;margin:32px;color:#1f2328;background:#fff}
  h1{margin:0 0 4px} .meta{color:#656d76;margin-bottom:24px}
  .cards{display:flex;gap:16px;margin-bottom:28px;flex-wrap:wrap}
  .card{border:1px solid #d0d7de;border-radius:8px;padding:16px 24px;min-width:120px}
  .card .n{font-size:32px;font-weight:700} .card .l{color:#656d76}
  table{border-collapse:collapse;width:100%} th,td{border-bottom:1px solid #d0d7de;padding:8px;text-align:left;vertical-align:top}
  th{background:#f6f8fa} .num{text-align:right;white-space:nowrap}
  .badge{color:#fff;border-radius:12px;padding:2px 10px;font-size:12px;font-weight:600}
  pre{white-space:pre-wrap;margin:0;font-size:12px;background:#fff8f8;border:1px solid #ffcecb;padding:8px;border-radius:6px;max-width:640px}
</style></head><body>
<h1>Test Summary - wordcounter.net</h1>
<div class="meta">Generated ${escapeHtml(s.generatedAt)} · Duration ${s.durationSeconds}s · Overall: ${s.overallStatus.toUpperCase()}</div>
<div class="cards">
  <div class="card"><div class="n">${s.executed}</div><div class="l">Executed</div></div>
  <div class="card"><div class="n" style="color:${color.passed}">${s.passed}</div><div class="l">Passed</div></div>
  <div class="card"><div class="n" style="color:${color.failed}">${s.failed}</div><div class="l">Failed</div></div>
  ${s.flaky ? `<div class="card"><div class="n" style="color:${color.flaky}">${s.flaky}</div><div class="l">Flaky</div></div>` : ''}
  ${s.skipped ? `<div class="card"><div class="n" style="color:${color.skipped}">${s.skipped}</div><div class="l">Skipped</div></div>` : ''}
</div>
<table><thead><tr><th>#</th><th>Feature</th><th>Scenario</th><th>Status</th><th class="num">Duration</th><th>Error description</th></tr></thead>
<tbody>
${rows}
</tbody></table>
</body></html>
`;
  }
}

export default SummaryReporter;
