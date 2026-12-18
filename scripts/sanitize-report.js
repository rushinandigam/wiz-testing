const fs = require('node:fs');
const path = require('node:path');

const inputFile = 'test-results/results.json';
const outputFile = 'dashboard/results.json';

const storyMap = {
  'registrations.spec.js': 'WIZ-14',
  'login.spec.js': 'WIZ-15',
  'change-password.spec.js': 'WIZ-16',
  'forgot-password.spec.js': 'WIZ-17',
  'logout.spec.js': 'WIZ-19',
};

function getStory(file) {
  const filename = path.basename(file || '');

  return storyMap[filename] || 'Other';
}

function collectTests(suites, results = []) {
  for (const suite of suites || []) {
    const file = suite.file || '';

    for (const spec of suite.specs || []) {
      for (const test of spec.tests || []) {
        const attempts = test.results || [];
        const lastAttempt = attempts.at(-1);

        let status = lastAttempt?.status || 'skipped';

        if (
          status === 'passed' &&
          attempts.some((attempt) => attempt.status === 'failed')
        ) {
          status = 'flaky';
        }

        if (status === 'timedOut') status = 'failed';
        if (status === 'interrupted') status = 'failed';

        const allowedStatuses = [
          'passed',
          'failed',
          'skipped',
          'flaky',
        ];

        if (!allowedStatuses.includes(status)) {
          status = 'failed';
        }

        results.push({
          story: getStory(file),
          file: path.basename(file || 'unknown'),
          title: String(spec.title || 'Untitled test').slice(0, 150),
          status,
          duration: attempts.reduce(
            (total, attempt) => total + (attempt.duration || 0),
            0
          ),
          retries: Math.max(0, attempts.length - 1),
        });
      }
    }

    collectTests(suite.suites, results);
  }

  return results;
}

let report = null;

if (fs.existsSync(inputFile)) {
  report = JSON.parse(fs.readFileSync(inputFile, 'utf8'));
}

const tests = collectTests(report?.suites || []);

const summary = {
  project: 'Wiz API Testing',
  generatedAt: new Date().toISOString(),
  total: tests.length,
  passed: tests.filter((t) => t.status === 'passed').length,
  failed: tests.filter((t) => t.status === 'failed').length,
  skipped: tests.filter((t) => t.status === 'skipped').length,
  flaky: tests.filter((t) => t.status === 'flaky').length,
  tests,
};

fs.mkdirSync(path.dirname(outputFile), { recursive: true });

fs.writeFileSync(
  outputFile,
  JSON.stringify(summary, null, 2),
  'utf8'
);

console.log('Sanitized public dashboard data generated.');
console.log(`Total: ${summary.total}`);
console.log(`Passed: ${summary.passed}`);
console.log(`Failed: ${summary.failed}`);
console.log(`Skipped: ${summary.skipped}`);