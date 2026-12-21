let allTests = [];

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function renderStats(data) {
  for (const key of ['total', 'passed', 'failed', 'skipped', 'flaky']) {
    document.getElementById(key).textContent = data[key] ?? 0;
  }

  const date = new Date(data.generatedAt);

  document.getElementById('updatedAt').textContent =
    Number.isNaN(date.getTime()) ? 'Unknown' : date.toLocaleString();
}

function renderTests(filter = 'all') {
  const tbody = document.getElementById('testResults');
  tbody.replaceChildren();

  const filtered = allTests.filter(
    (test) => filter === 'all' || test.status === filter
  );

  if (!filtered.length) {
    const row = element('tr');
    const cell = element('td', '', 'No test results available.');
    cell.colSpan = 4;
    row.append(cell);
    tbody.append(row);
    return;
  }

  for (const test of filtered) {
    const row = element('tr');

    const story = element('td', '', test.story);
    const title = element('td', '', test.title);

    const statusCell = element('td');
    const status = element(
      'span',
      `status status-${test.status}`,
      test.status
    );
    statusCell.append(status);

    const duration = element(
      'td',
      '',
      `${(test.duration / 1000).toFixed(2)}s`
    );

    row.append(story, title, statusCell, duration);
    tbody.append(row);
  }
}

async function loadDashboard() {
  try {
    const response = await fetch('./results.json', {
      cache: 'no-store',
    });

    if (!response.ok) {
      throw new Error('Could not load dashboard results.');
    }

    const data = await response.json();

    allTests = Array.isArray(data.tests) ? data.tests : [];

    renderStats(data);
    renderTests();
  } catch {
    document.getElementById('testResults').textContent =
      'Unable to load test results. Please try again later.';
  }
}

document.getElementById('filter').addEventListener('change', (event) => {
  renderTests(event.target.value);
});

loadDashboard();