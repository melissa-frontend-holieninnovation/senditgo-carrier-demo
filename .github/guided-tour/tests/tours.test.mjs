import assert from 'node:assert/strict';
import { test } from 'node:test';

import { describeAnchor, toSelector } from '../src/anchors.js';
import { localeFrom, localeOf, pick, richText, routeOf, setPageLanguage, TEXT, TEXT_ZH } from '../src/engine.js';
import { tours } from '../src/tours/index.js';
import {
  blockingResults,
  checkAnchor,
  checkAnchors,
  testidsInCss,
  collectAnchors,
  dynamicPrefixes,
  ENGINE_ANCHORS,
  validateTours,
} from '../tools/lib/tour-rules.mjs';

const clone = (value) => JSON.parse(JSON.stringify(value));

test('the shipped tours meet every rule', () => {
  assert.deepEqual(validateTours(tours), []);
});

test('targets resolve to selectors', () => {
  assert.equal(toSelector('rail-left-open'), '[data-testid="rail-left-open"]');
  assert.equal(
    toSelector({ testid: 'pending-order-add-', match: 'prefix' }),
    '[data-testid^="pending-order-add-"]'
  );
  assert.equal(
    toSelector('css:[role="dialog"] button'),
    '[role="dialog"] button'
  );
  assert.deepEqual(describeAnchor({ testid: 'om-map' }), {
    kind: 'exact',
    value: 'om-map',
  });
  assert.throws(() => describeAnchor('has space'));
  assert.throws(() => describeAnchor('a"]injection'));
  assert.throws(() => describeAnchor({ testid: 'x', match: 'suffix' }));
  assert.throws(() => describeAnchor('css:'));
  assert.throws(() => describeAnchor(null));
});

test('rules reject a broken tour (negative controls)', () => {
  const base = clone(tours[0]);
  const broken = (change) => {
    const tour = clone(base);
    change(tour);
    return validateTours([tour]);
  };
  const expectProblem = (change, pattern) => {
    const problems = broken(change);
    assert.ok(
      problems.some((problem) => pattern.test(problem)),
      `expected ${pattern} in ${JSON.stringify(problems)}`
    );
  };

  expectProblem((tour) => {
    tour.steps[0].prompts = [];
  }, /one to three prompts/);
  expectProblem((tour) => {
    tour.steps[0].prompts = [1, 2, 3, 4].map(() =>
      clone(base.steps[0].prompts[0])
    );
  }, /one to three prompts/);
  expectProblem((tour) => {
    tour.steps[0].prompts[0].text = 'One. Two. Three.';
  }, /more than two sentences/);
  expectProblem((tour) => {
    tour.steps[0].prompts[0].text = 'x'.repeat(161);
  }, /longer than 160/);
  expectProblem((tour) => {
    tour.steps[0].prompts[0].text = 'This is a CANDIDATE control.';
  }, /reviewer label/);
  expectProblem((tour) => {
    tour.steps[0].prompts[0].text = 'Needs the drv_sched_item_edt permission.';
  }, /permission-code-like/);
  expectProblem((tour) => {
    tour.steps[0].prompts[0].text = 'See ticket #2781.';
  }, /ticket number/);
  expectProblem((tour) => {
    tour.steps[0].prompts[0].target = 'not a testid';
  }, /Not a valid data-testid/);
  expectProblem((tour) => {
    delete tour.steps[0].prompts[0].label;
  }, /label/);
  expectProblem((tour) => {
    tour.steps[0].route = 'run-management';
  }, /route must start/);
  expectProblem((tour) => {
    tour.steps[0].route = '/run-management/';
  }, /no trailing/);
  expectProblem((tour) => {
    tour.steps[0].advanceOn = 'hover';
  }, /advanceOn/);
  expectProblem((tour) => {
    tour.steps[1].prompts[0].kind = 'callout';
  }, /must be a hotspot/);
  expectProblem((tour) => {
    tour.id = 'Dispatcher Day';
  }, /id must be/);
  expectProblem((tour) => {
    delete tour.end;
  }, /end page/);
  expectProblem((tour) => {
    tour.minWidth = '1200px';
  }, /minWidth/);
  expectProblem((tour) => {
    tour.minWidth = 0;
  }, /minWidth/);
  assert.deepEqual(
    broken((tour) => {
      delete tour.minWidth;
    }),
    [],
    'minWidth is optional'
  );
  assert.ok(
    validateTours([clone(base), clone(base)]).some((problem) =>
      /used twice/.test(problem)
    )
  );
  assert.deepEqual(validateTours([]), ['No tours are defined.']);
});

test('the anchor check passes for ids a build contains and fails for ids it lacks', () => {
  const bundle = [
    '"data-testid":"home-stats","data-layout":h',
    'testId:we?"rail-left-close":"rail-left-open",disabled:!!Be',
    // eslint-disable-next-line no-template-curly-in-string -- the build's own template literal, quoted as text
    '"data-testid":`pending-order-add-${Me.id}`,onClick:()=>{}',
    'testIdPrefix:"os-stage-",disabledReason:"x"',
    // eslint-disable-next-line no-template-curly-in-string -- the build's own template literal, quoted as text
    '"data-testid":`nav-${a.key}`',
  ].join(';');
  const prefixes = dynamicPrefixes(bundle);
  assert.deepEqual([...prefixes].sort(), [
    'nav-',
    'os-stage-',
    'pending-order-add-',
  ]);

  assert.deepEqual(
    checkAnchor(bundle, { kind: 'exact', value: 'home-stats' }),
    { ok: true, how: 'exact' }
  );
  assert.deepEqual(
    checkAnchor(bundle, { kind: 'exact', value: 'rail-left-open' }),
    { ok: true, how: 'exact' }
  );
  assert.equal(
    checkAnchor(bundle, { kind: 'exact', value: 'os-stage-transit' }).how,
    'dynamic (os-stage-…)'
  );
  assert.equal(
    checkAnchor(bundle, { kind: 'exact', value: 'nav-run-management' }).how,
    'dynamic (nav-…)'
  );
  assert.equal(
    checkAnchor(bundle, { kind: 'prefix', value: 'pending-order-add-' }).ok,
    true
  );
  assert.equal(checkAnchor(bundle, { kind: 'css', value: 'button' }).ok, true);

  // Negative controls: the id is gone, renamed, or only a longer id remains.
  assert.equal(
    checkAnchor(bundle, { kind: 'exact', value: 'home-totals' }).ok,
    false
  );
  assert.equal(
    checkAnchor(bundle.replace('"home-stats"', '"home-numbers"'), {
      kind: 'exact',
      value: 'home-stats',
    }).ok,
    false
  );
  assert.equal(
    checkAnchor('"data-testid":"home-stats-extra"', {
      kind: 'exact',
      value: 'home-stats',
    }).ok,
    false
  );
  assert.equal(
    checkAnchor(bundle, { kind: 'prefix', value: 'pending-order-remove-' }).ok,
    false
  );
  assert.equal(
    checkAnchor(bundle, { kind: 'prefix', value: 'pending-order-' }).ok,
    false,
    'a shorter prefix is a different control'
  );
});

test('every prompt and every skipWhen of the shipped tours is collected', () => {
  const anchors = collectAnchors(tours);
  const expected = tours.reduce(
    (sum, tour) =>
      sum +
      tour.steps.reduce(
        (count, step) =>
          count +
          step.prompts.length +
          (step.skipWhen ? 1 : 0) +
          (step.unavailable ? 1 : 0) +
          // a css: target also contributes the data-testid names inside it
          [...step.prompts.map((p) => p.target), step.skipWhen, step.unavailable?.when]
            .filter((t) => typeof t === 'string' && t.startsWith('css:'))
            .reduce((n, t) => n + testidsInCss(t.slice(4)).length, 0),
        0
      ),
    0
  );
  assert.equal(anchors.length, expected);
  const results = checkAnchors(
    [...anchors, ...ENGINE_ANCHORS]
      .map((anchor) => `"${anchor.value}"`)
      .join(','),
    tours
  );
  assert.ok(
    results
      .filter((result) => result.kind === 'exact')
      .every((result) => result.ok)
  );
});

test('the engine relies on no demo control of its own (it never presses the theme switch)', () => {
  assert.deepEqual(ENGINE_ANCHORS, []);
  const engine = (bundle) =>
    checkAnchors(bundle, tours).filter((result) => result.tour === 'engine');
  // Negative control: a build without the header switch still passes, because tours follow the visitor's theme.
  assert.deepEqual(engine('"data-testid":"theme-switch"'), []);
});

test('a data-testid inside a css: target is checked statically too', () => {
  const tour = { id: 't', steps: [{ prompts: [{ target: 'css:[data-testid="a-b"] [data-testid^="c-"]:not(:checked)' }] }] };
  const results = checkAnchors('"a-b",`c-${x}`', [tour]);
  assert.deepEqual(results.filter((r) => r.kind !== 'css').map((r) => [r.value, r.ok]), [['a-b', true], ['c-', true]]);
  // Negative control: the id renamed in the build turns the css target's id red.
  const renamed = checkAnchors('"a-z",`c-${x}`', [tour]);
  assert.deepEqual(blockingResults(renamed).map((r) => r.value), ['a-b']);
});

test('tour text is escaped, with ** as the only formatting', () => {
  assert.equal(
    richText('Open **Run Sheets** now'),
    'Open <strong>Run Sheets</strong> now'
  );
  assert.equal(
    richText('<img src=x onerror=alert(1)> & "quotes"'),
    '&lt;img src=x onerror=alert(1)&gt; &amp; &quot;quotes&quot;'
  );
  assert.equal(richText('**<b>**'), '<strong>&lt;b&gt;</strong>');
});

test('routes are compared without the site base and without a trailing slash', () => {
  const base = '/senditgo-carrier-demo/';
  assert.equal(routeOf('/senditgo-carrier-demo/', base), '/');
  assert.equal(
    routeOf('/senditgo-carrier-demo', base),
    '/senditgo-carrier-demo',
    'a path outside the base is left as is'
  );
  assert.equal(
    routeOf('/senditgo-carrier-demo/run-management/run-sheets/', base),
    '/run-management/run-sheets'
  );
  assert.equal(
    routeOf('/senditgo-carrier-demo/run-management/run-sheets', base),
    '/run-management/run-sheets'
  );
  assert.equal(
    routeOf('/run-management/run-sheets/', '/'),
    '/run-management/run-sheets'
  );
  assert.equal(routeOf('/', '/'), '/');
});

test('an optional note may be missing from a build; a main control may not (negative controls)', () => {
  const tour = clone(tours[0]);
  tour.steps[0].prompts[1].optional = true;
  assert.deepEqual(
    validateTours([tour]),
    [],
    'optional on a secondary prompt is fine'
  );

  const onMain = clone(tours[0]);
  onMain.steps[0].prompts[0].optional = true;
  assert.ok(
    validateTours([onMain]).some((problem) =>
      /main control and cannot be optional/.test(problem)
    ),
    'the main prompt cannot be optional'
  );
  const notTrue = clone(tours[0]);
  notTrue.steps[0].prompts[1].optional = 'yes';
  assert.ok(
    validateTours([notTrue]).some((problem) =>
      /optional can only be true/.test(problem)
    )
  );

  // A build that has the main control of step 1 but neither of its notes.
  // How a build writes an id: a fixed string, or a template for ids made at run time.
  const asBuild = (anchor) =>
    anchor.kind === 'prefix'
      ? `"data-testid":\`${anchor.value}\${x}\``
      : `"${anchor.value}"`;
  const kept = collectAnchors([tour])
    .filter((anchor) => anchor.step !== 1 || anchor.use === 'prompt 1')
    .map(asBuild);
  const bundle = [...new Set([...kept, '"theme-toggle"'])].join(',');
  const results = checkAnchors(bundle, [tour]);
  const step1 = results.filter(
    (result) => result.tour === tour.id && result.step === 1
  );
  assert.deepEqual(
    step1.map((result) => [result.use, result.ok, result.optional]),
    [
      ['prompt 1', true, false],
      ['prompt 2', false, true],
    ]
  );
  assert.deepEqual(
    blockingResults(results),
    [],
    'the absent optional note does not block'
  );
  // The same build checked against the tour without the flag: now it blocks.
  const strict = checkAnchors(bundle, [tours[0]]);
  assert.deepEqual(
    blockingResults(strict).map((result) => `${result.step} ${result.use}`),
    ['1 prompt 2']
  );
});

// A target written one way only: its kind and its whole value, css selectors included.
const normalised = (target) => {
  const anchor = describeAnchor(target);
  return `${anchor.kind}:${anchor.value}`;
};
// Everything a page tour may ask the visitor to click: navigation, panels or views it
// opens, and the Roster editor's draft selections, which Cancel and its discard throw away
// (11 Dec 2026). Any other click target fails, however it is written, so a click that saves,
// submits, assigns or applies something cannot slip in.
const PAGE_TOUR_CLICKS = new Set([
  'exact:rail-left-open',
  // Route Planning (16 Dec 2026, design v3): Edit region opens the edit view, Cancel leaves it with nothing saved.
  'exact:rp-edit-region',
  'exact:rp-cancel',
  'exact:rail-right-open',
  'css:[data-testid="om-view-toggle"] button[data-value="list"]',
  'prefix:om-overview-',
  'prefix:pending-select-',
  'css:[data-testid^="roster-chip-"] button',
  'exact:roster-driver-leave',
  'exact:roster-panel-assign-shifts',
  'exact:roster-shifts-select-all',
  // Assign All (11 Dec 2026): All Days on a whole shift, then one selected weekday unticked.
  'css:[data-testid^="roster-shift-all-"]:has(input[aria-checked="true"])',
  'css:[data-testid^="roster-shift-block-"]:has([data-testid^="roster-shift-all-"] input[aria-checked="true"]):has([role="group"] > :nth-child(2)) [data-testid^="roster-shift-chip-"][aria-checked="true"]:not(:disabled)',
  'exact:roster-shifts-cancel',
  'exact:unsaved-discard',
  // By driver Auto-Assign (16 Dec 2026, design v4): tick two drivers, Auto-Assign (a draft, a sample answer), Discard
  // Changes and Clear selection. Confirm is never clicked.
  'css:[data-testid^="roster-select-"][data-testid$="-drv-03"]',
  'css:[data-testid^="roster-select-"][data-testid$="-drv-05"]',
  'exact:roster-auto-driver-run',
  'exact:roster-auto-driver-discard',
  'css:[data-testid="roster-selection-bar"] [data-testid$="-clear"]',
  // Insight (11 Dec 2026): open Hours Worked, Operational Exceptions and two tabs; nothing is saved, exported or filtered.
  'exact:insight-card-hoursWorked',
  'exact:insight-card-distanceDriven',
  'exact:insight-card-operationalExceptions',
  'exact:insight-tab-routing',
  'exact:insight-tab-cost',
  // Order Management (11 Dec 2026, evening: map-first): Run Sheet 48214's card, the Map, Reorder Stops (a draft, nothing
  // saved), Stop 5, the target Stop 2, Move Before and Simulate (it only works out a route). Use This Route and the final
  // confirmation are only pointed at, never clicked.
  'exact:om-overview-plan-48214',
  'css:[data-testid="om-view-toggle"] button[data-value="map"]',
  'exact:om-map-reorder',
  'css:[data-testid="reorder-pin"][data-stop-id="48214-s5"]',
  'css:[data-testid="reorder-pin"][data-stop-id="48214-s2"]',
  'exact:reorder-move-before',
  'exact:reorder-simulate',
  'exact:route-change-back',
  'exact:reorder-discard',
  // Order Status (11 Dec 2026): stage chips and order rows only filter and open; Edit Order opens fields in place and
  // its Cancel throws them away. Nothing is saved, delayed, reported or dated.
  'exact:os-stage-pickup',
  'exact:os-stage-delivered',
  'exact:os-stage-schedule',
  'exact:os-clear-all',
  'exact:os-row-S0170024',
  'exact:os-row-S0170017',
  'exact:os-row-S0170101',
  'exact:os-edit-order',
  'exact:os-edit-cancel',
  // Report Exception (11 Dec 2026, the original Fleet form): opening it, picking a SKU (which only opens the editor;
  // nothing is staged) and Close. Add to List, Confirm Submit and the confirm itself are never clicked.
  'exact:os-quick-report',
  'prefix:re-sku-',
  'exact:re-close',
  'exact:os-stage-exception',
  'exact:os-row-S0170044',
  // Run Sheets (11 Dec 2026, view first): open a stop and an order, back to Stops, Reorder Stops and Discard Stop Order;
  // then Run Sheet 48213, its stop 2, its proof, an order and the link to that order in Order Status. Nothing is saved.
  'exact:rs-stop-1',
  'prefix:rs-order-items-',
  'exact:rs-stop-back',
  'exact:rs-reorder',
  'exact:rs-reorder-cancel',
  'exact:rs-tr-drv-03',
  'exact:rs-stop-2',
  'css:a[data-testid="stat-pending"]',
  'exact:rp-regions-toggle',
  'exact:rp-region-reg-west',
  'exact:rp-shift-new',
  'css:[data-testid="rp-shift-editor"][data-shift="new"] [data-testid="rp-day-5"]',
  'exact:rp-shift-cancel',
  'exact:rs-order-items-S0170044',
  'exact:rs-open-order-S0170044',
]);
const clickTargets = (tour) =>
  tour.steps
    .filter((step) => step.advanceOn === 'click')
    .map((step) => step.prompts[0].target);

test('the three page tours start on their own page and only explain', () => {
  const byId = Object.fromEntries(tours.map((tour) => [tour.id, tour]));
  assert.equal(byId.roster.steps[0].route, '/roster');
  assert.equal(
    byId['order-management'].steps[0].route,
    '/run-management/order-management'
  );
  assert.equal(
    byId['route-planning'].steps[0].route,
    '/run-management/route-planning'
  );
  assert.equal(byId.insight.steps[0].route, '/insight');
  assert.equal(byId['order-status'].steps[0].route, '/run-management/order-status');
  assert.equal(byId['run-sheets'].steps[0].route, '/run-management/run-sheets/48214');
  for (const id of ['roster', 'order-management', 'order-status', 'run-sheets', 'route-planning', 'insight'])
    for (const target of clickTargets(byId[id]))
      assert.ok(
        PAGE_TOUR_CLICKS.has(normalised(target)),
        `${id} asks for a click on ${normalised(target)}`
      );
  // Negative controls: committing controls, written plainly, by prefix, or hidden in a
  // selector list next to an allowed control.
  for (const target of [
    'rp-submit',
    'roster-shifts-save',
    'roster-auto-driver-confirm',
    'css:[data-testid="rp-submit"]',
    { testid: 'pending-order-add-', match: 'prefix' },
    `css:[data-testid="om-view-toggle"] button[data-value="list"], [data-testid='rp-submit']`,
  ])
    assert.ok(
      !PAGE_TOUR_CLICKS.has(normalised(target)),
      `${JSON.stringify(target)} would be caught`
    );
});

test('a missing main control, skipWhen target or engine control always blocks', () => {
  const tour = clone(tours.find((item) => item.id === 'order-management'));
  const asBuild = (anchor) =>
    anchor.kind === 'prefix'
      ? `"data-testid":\`${anchor.value}\${x}\``
      : `"${anchor.value}"`;
  const everything = [...collectAnchors([tour]), ...ENGINE_ANCHORS].filter(
    (anchor) => anchor.kind !== 'css'
  );
  const without = (value) =>
    everything
      .filter((anchor) => anchor.value !== value)
      .map(asBuild)
      .join(',');
  assert.deepEqual(blockingResults(checkAnchors(without(''), [tour])), []);
  for (const [value, use] of [
    ['pending-section-toggle', 'prompt 1'],
    ['changes-rail', 'skipWhen'],
    ['om-map-col', 'unavailable.when (in css)'],
  ]) {
    const blocking = blockingResults(checkAnchors(without(value), [tour]));
    assert.ok(
      blocking.some((result) => result.value === value && result.use === use),
      `${value} (${use}) missing from the build blocks`
    );
    assert.ok(
      blocking.every((result) => result.value === value),
      'nothing else blocks'
    );
  }
});

test('OM uses an inspection control and keeps assignment optional in the dispatcher overview', () => {
  const byId = Object.fromEntries(tours.map((tour) => [tour.id, tour]));
  const om = byId['order-management'];
  const inspection = om.steps.findIndex(
    (step) => normalised(step.prompts[0].target) === 'prefix:pending-select-'
  );
  assert.ok(inspection > 0);
  assert.equal(om.steps[inspection].advanceOn, 'click');
  assert.equal(
    om.steps[inspection + 1].prompts[0].target,
    om.steps[inspection].skipWhen
  );
  assert.match(om.steps[inspection + 1].prompts[0].target, /om-order-summary-/);
  for (const step of om.steps.slice(inspection, inspection + 2)) {
    assert.equal(step.unavailable.nextStep, 'map-tools');
    assert.ok(
      om.steps
        .slice(inspection + 2)
        .some((later) => later.id === step.unavailable.nextStep)
    );
  }
  const dispatcher = byId['dispatcher-day'];
  const assign = dispatcher.steps.find((step) =>
    step.prompts.some(
      (prompt) => normalised(prompt.target) === 'prefix:pending-order-add-'
    )
  );
  assert.equal(assign.prompts[0].target, 'pending-section-toggle');
  assert.equal(assign.advanceOn, 'next');
});

test('only the non-submitting Changes step offers the stale-selection practice', () => {
  const practice = tours.flatMap((tour) =>
    tour.steps
      .filter((step) => step.practice)
      .map((step) => ({
        tour: tour.id,
        advance: step.advanceOn,
        target: step.prompts[0].target,
        practice: step.practice,
      }))
  );
  assert.deepEqual(practice, [
    {
      tour: 'order-management',
      advance: 'next',
      target: 'changes-rail',
      practice: 'stale-selection',
    },
  ]);
});

// calibration: deleting the `twin(spot, prompt, 'text', …)` call in tools/lib/tour-rules.mjs turned this red (a
// missing textZh passed); restored byte-identical (cmp).
test('a bilingual tour needs a Chinese twin of every text, in Taiwan wording (negative controls)', () => {
  const insight = tours.find((tour) => tour.id === 'insight');
  assert.deepEqual(insight.locales, ['en', 'zh-TW']);
  const broken = (change) => {
    const tour = clone(insight);
    change(tour);
    return validateTours([tour]).join(' ');
  };
  assert.match(broken((t) => delete t.steps[0].prompts[0].textZh), /textZh \(Traditional Chinese\) is missing/);
  assert.match(broken((t) => delete t.steps[0].prompts[0].labelZh), /labelZh/);
  assert.match(broken((t) => delete t.steps[0].pageZh), /pageZh/);
  assert.match(broken((t) => delete t.end.textZh), /textZh/);
  assert.match(broken((t) => (t.end.textZh = '歡迎您自由瀏覽。')), /honorific/);
  assert.match(broken((t) => (t.steps[0].prompts[0].textZh = '三個頁籤。')), /different number of labels/);
  assert.match(broken((t) => (t.steps[0].prompts[0].textZh = '一。二。三。')), /more than two sentences/);
  assert.match(broken((t) => (t.locales = ['zh-TW'])), /locales must be/);
  // A one-language tour needs no twin.
  assert.deepEqual(validateTours([tours.find((tour) => tour.id === 'dispatcher-day')]), []);
});

// calibration: making localeOf in src/engine.js always answer 'en' turned this red; restored byte-identical (cmp).
test('the engine reads the page language and has every word in both languages', () => {
  assert.equal(localeOf('zh-Hant-TW'), 'zh-TW');
  assert.equal(localeOf('zh-TW'), 'zh-TW');
  assert.equal(localeOf('en'), 'en');
  assert.equal(localeOf(''), 'en');
  assert.equal(localeOf(null), 'en');
  const prompt = { text: 'Open **Routing Plan**.', textZh: '開啟**路線規劃**。' };
  assert.equal(pick(prompt, 'text', 'zh-TW'), '開啟**路線規劃**。');
  assert.equal(pick(prompt, 'text', 'en'), 'Open **Routing Plan**.');
  assert.equal(pick({ text: 'English only' }, 'text', 'zh-TW'), 'English only');
  assert.deepEqual(Object.keys(TEXT_ZH).sort(), Object.keys(TEXT).sort());
  for (const [key, value] of Object.entries(TEXT_ZH))
    assert.doesNotMatch(typeof value === 'function' ? value('甲', 2) : value, /您/, key);
});

// Roster By driver, Assign All and guided selection (11 Dec 2026).
// calibration: deleting `skipWhen: EDITOR,` from the This week step in src/tours/roster.js turned this red; restored
// byte-identical (cmp). Renaming the Assign All step's label back to 'Select All' turned it red too; restored (cmp).
test('the Roster guide is bilingual, names Assign All, and its This week step ends once the shift editor opens', () => {
  const roster = tours.find((tour) => tour.id === 'roster');
  assert.deepEqual(roster.locales, ['en', 'zh-TW']);
  assert.deepEqual(validateTours([roster]), []);
  const main = (target) => roster.steps.find((step) => normalised(step.prompts[0].target) === normalised(target));
  // The stale stop: a visitor who opens Assign Shifts on the This week step and works in the editor moved nowhere.
  assert.equal(main('roster-panel-week').skipWhen, 'roster-shifts-bulk');
  assert.equal(main('roster-panel-assign-shifts').skipWhen, 'roster-shifts-bulk');
  // A role without Assign Shifts is told so and continues; it is not left on "can't find".
  const assign = main('roster-panel-assign-shifts').unavailable;
  assert.equal(assign.action, 'continue');
  assert.equal(roster.steps.find((step) => step.id === assign.nextStep).prompts[0].target, 'roster-driver-leave');
  assert.match(assign.messageZh, /指派班別/);
  const labels = roster.steps.flatMap((step) => step.prompts.map((prompt) => prompt.label));
  assert.ok(labels.includes('Assign All') && labels.includes('Clear All') && labels.includes('All Days'));
  const words = JSON.stringify(roster);
  assert.doesNotMatch(words, /Select All|Clear Selection/);
  // By driver and By shift are both named, in both languages.
  const views = main('roster-view').prompts[0];
  assert.match(views.text, /\*\*By driver\*\*.*\*\*By shift\*\*/);
  assert.match(views.textZh, /\*\*依司機\*\*.*\*\*依班別\*\*/);
});

// calibration: making localeFrom in src/engine.js read only the page's lang (ignore `search`) turned this red; restored
// byte-identical (cmp).
test('a ?lang=zh-TW link keeps a bilingual tour in Chinese on a page that stays in English', () => {
  assert.equal(localeFrom('en', '?tour=route-planning&lang=zh-TW'), 'zh-TW');
  assert.equal(localeFrom('zh-Hant-TW', ''), 'zh-TW');
  assert.equal(localeFrom('en', '?tour=route-planning'), 'en');
  // The address wins, as in the tour's own links.
  assert.equal(localeFrom('zh-Hant-TW', '?lang=en'), 'en');
  assert.equal(localeFrom(null, null), 'en');
});

test('changing guide language updates the current route in place and notifies the router once', () => {
  const state = { idx: 4, key: 'insight', usr: { selected: 'Dale' } };
  const events = [];
  const win = {
    location: { href: 'https://example.test/insight/?tour=insight&step=6&dq=Dale&metric=hoursWorked#drivers' },
    history: {
      state,
      replaceState(next, _, href) {
        assert.equal(next, state);
        win.location.href = href;
      },
    },
    PopStateEvent: class {
      constructor(type, init) {
        this.type = type;
        this.state = init.state;
      }
    },
    dispatchEvent(event) {
      assert.equal(event.type, 'popstate');
      assert.equal(event.state, state);
      events.push(win.location.href);
    },
  };
  setPageLanguage(win, 'zh-TW');
  setPageLanguage(win, 'zh-TW');
  setPageLanguage(win, 'en');
  assert.deepEqual(events, ['zh-TW', 'en'].map(lang =>
    `https://example.test/insight/?tour=insight&step=6&dq=Dale&metric=hoursWorked&lang=${lang}#drivers`
  ));
});

// calibration: dropping `locales: ['en', 'zh-TW']` from src/tours/route-planning.js turned this red; restored byte-identical (cmp).
test('Route Planning teaches Delivery shifts, the timeline, Shift rules, map colour and saving, in both languages', () => {
  const tour = tours.find((item) => item.id === 'route-planning');
  assert.deepEqual(tour.locales, ['en', 'zh-TW']);
  const targets = tour.steps.flatMap((step) => step.prompts.map((prompt) => prompt.target));
  for (const target of ['rp-edit-region','rp-area-box','rp-map-colour','rp-shift-new','rp-shift-name','css:[data-testid="rp-shift-editor"][data-shift="new"] [data-testid="rp-day-5"]','css:[data-testid="rp-shift-editor"][data-shift="new"] [data-testid="rp-times"]','rp-shift-staged-note','rp-shift-cancel','rp-footer','rp-cancel'])
    assert.ok(targets.includes(target), target);
  // The retired anchors of Days and times and Create Shift are gone.
  assert.ok(!targets.includes('create-shift-save'));
  assert.deepEqual(validateTours([tour]), []);
  assert.deepEqual(tour.steps.filter(step => step.advanceOn === 'click').map(step => step.prompts[0].target), ['rp-edit-region','rp-shift-new','css:[data-testid="rp-shift-editor"][data-shift="new"] [data-testid="rp-day-5"]','rp-shift-cancel','rp-cancel']);
});

// OM, Order Status and Run Sheets (11 Dec 2026): bilingual, the order-action words of the Demo, and never a retired one.
// calibration: putting 'Reassign' back in the OM stop-actions text and deleting order-status's `locales` each turned this
// red; both restored byte-identical (cmp).
test('the OM, Order Status and Run Sheets guides are bilingual and keep Delay Delivery as the only delay action', () => {
  const byId = Object.fromEntries(tours.map((tour) => [tour.id, tour]));
  for (const id of ['order-management', 'order-status', 'run-sheets']) {
    assert.deepEqual(byId[id].locales, ['en', 'zh-TW'], id);
    assert.deepEqual(validateTours([byId[id]]), [], id);
  }
  const words = JSON.stringify([byId['order-management'], byId['order-status'], byId['run-sheets']]);
  for (const word of ['Replan Orders', 'Delay Delivery', 'Remove Order', 'Set Delivery Date', 'Reorder Stops', 'Edit Order', 'Report Exception', 'Open in Order Status'])
    assert.ok(words.includes(word), word);
  assert.doesNotMatch(words, /Return to Unallocated|Reassign|Reschedul|Cancel Order|Reorder Stops On Map|Pending Orders/i);
  // Reorder Stops on the OM Map is map-first (11 Dec 2026, evening): enter, select the stop, select the target, Move
  // Before, why the markers keep their numbers, Undo or Cancel, Simulate with Original / Proposed / Compare, and the final
  // review pointed at, never clicked. Run Sheets teaches Reorder Stops → drag → Simulate.
  // calibration: deleting the Move Before step, and dropping "keep their numbers" from the proposed-order text, each
  // turned this red; both restored byte-identical (cmp).
  const omTour = byId['order-management'];
  const om = omTour.steps.map((step) => normalised(step.prompts[0].target));
  for (const target of ['exact:om-map-reorder', 'css:[data-testid="reorder-pin"][data-stop-id="48214-s5"]', 'css:[data-testid="reorder-pin"][data-stop-id="48214-s2"]', 'exact:reorder-move-before', 'exact:reorder-sequence-line', 'exact:reorder-simulate', 'exact:route-change-card', 'exact:route-change-apply'])
    assert.ok(om.includes(target), target);
  assert.ok(om.indexOf('exact:om-map-reorder') < om.indexOf('exact:reorder-move-before') && om.indexOf('exact:reorder-move-before') < om.indexOf('exact:reorder-simulate'));
  const numbers = omTour.steps[om.indexOf('exact:reorder-sequence-line')].prompts[0];
  assert.match(numbers.text, /keep their numbers/);
  assert.match(numbers.textZh, /保留原本的編號/);
  const all = omTour.steps.flatMap((step) => step.prompts.map((prompt) => normalised(prompt.target)));
  for (const target of ['exact:reorder-undo', 'exact:route-change-views']) assert.ok(all.includes(target), target);
  assert.equal(omTour.steps[om.indexOf('exact:route-change-apply')].advanceOn, 'next', 'the final review is only pointed at');
  // It leaves through Back and Cancel, so a restart finds the board as it was.
  assert.deepEqual(om.slice(-2), ['exact:route-change-back', 'exact:reorder-discard']);
  assert.equal(byId['run-sheets'].steps.some((step) => step.prompts[0].target === 'rs-reorder'), false);
  // Order Status uses one fixture per lifecycle: awaiting pickup, delivered, unallocated.
  const routes = byId['order-status'].steps.map((step) => step.route);
  for (const id of ['S0170024', 'S0170017', 'S0170101']) assert.ok(routes.includes(`/run-management/order-status/${id}`), id);
});

// Insight (11 Dec 2026): one step on the existing exports and one on the Operational Exceptions breakdown, reached by
// selecting that card the same way as Hours Worked; every earlier and later step kept as it was.
// calibration: deleting the Select Operational Exceptions step from src/tours/insight.js (so the breakdown followed the
// exports directly) turned this red; deleting `skipWhen` from that step turned it red too; both restored
// byte-identical (cmp).
test('the Insight guide teaches the exports and the Operational Exceptions breakdown without ranking it', () => {
  const insight = tours.find((tour) => tour.id === 'insight');
  assert.deepEqual(validateTours([insight]), []);
  const main = insight.steps.map((step) => normalised(step.prompts[0].target));
  assert.deepEqual(main, [
    'exact:insight-tabs', 'exact:delivery-topics', 'exact:insight-card-hoursWorked', 'exact:insight-card-hoursWorked',
    'exact:insight-card-search', 'exact:insight-driver-search', 'exact:insight-card-distanceDriven', 'exact:insight-weekly-view',
    'exact:insight-exports', 'exact:insight-card-operationalExceptions', 'exact:insight-composition',
    'exact:insight-tab-routing', 'exact:insight-card-row', 'exact:insight-tab-cost', 'exact:insight-card-row', 'exact:insight-reading',
  ]);
  const at = (target) => insight.steps[main.indexOf(`exact:${target}`)];
  // The exports are only explained, never pressed.
  assert.equal(at('insight-exports').advanceOn, 'next');
  assert.match(at('insight-exports').prompts[0].text, /\*\*Export Table\*\*.+\*\*Export Chart\*\*/);
  assert.match(at('insight-exports').prompts[0].textZh, /\*\*匯出表格\*\*.+\*\*匯出圖表\*\*/);
  // The card is selected like Hours Worked: a click that is over as soon as the card is pressed.
  const select = at('insight-card-operationalExceptions');
  assert.equal(select.advanceOn, 'click');
  assert.equal(select.skipWhen, 'css:[data-testid="insight-card-operationalExceptions"][aria-pressed="true"]');
  // The breakdown is explained as categories, never as a severity order, in both languages.
  const breakdown = at('insight-composition').prompts[0];
  assert.equal(at('insight-composition').advanceOn, 'next');
  assert.match(breakdown.text, /not a severity ranking/);
  assert.match(breakdown.textZh, /並不代表嚴重程度排序/);
  assert.doesNotMatch(JSON.stringify(insight), /Delivery delayed after arrival|darkest|most severe|您/);
});

// Order Status owns order-level work; Run Sheets is view first (11 Dec 2026, current direction).
// calibration: putting the old `prefix:rs-edit-items-` click back in the Run Sheets guide and adding `re-confirm` as an
// Order Status click each turned this red; both restored byte-identical (cmp).
test('Run Sheets only views and links to Order Status; Order Status teaches Report Exception without submitting', () => {
  const byId = Object.fromEntries(tours.map((tour) => [tour.id, tour]));
  const all = (tour) => tour.steps.flatMap((step) => step.prompts.map((prompt) => normalised(prompt.target)));
  const rs = byId['run-sheets'];
  assert.ok(!all(rs).some((target) => /rs-edit|os-delivery-edit|rs-report-|order-edit-/.test(target)), 'no edit or report control on a Run Sheet');
  assert.ok(clickTargets(rs).map(normalised).includes('exact:rs-open-order-S0170044'), 'the order link to Order Status');
  assert.ok(!all(rs).some(target => /rs-proof/.test(target)), 'proof only in Order Status');
  assert.equal(rs.steps.at(-1).route, '/run-management/order-status/S0170044');
  // The original Reorder Stops workflow: Reorder Stops, drag in the draft, Simulate (explained), then Cancel to leave.
  // calibration: deleting the rs-reorder-simulate step turned this red; restored byte-identical (cmp).
  const reorder = rs.steps.map((step) => normalised(step.prompts[0].target)).filter((t) => /rs-reorder|^exact:rs-stops$/.test(t));
  // Run Sheets are for following a run (design v3): no change controls in its tour.
  assert.deepEqual(reorder, []);
  assert.equal(rs.steps[3].prompts.length, 1);
  assert.ok(!JSON.stringify(rs).includes('rs-reorder'));
  assert.ok(rs.steps.some(step => step.prompts[0].target === 'rs-open-order-S0170044'));
  const os = byId['order-status'];
  const clicks = clickTargets(os).map(normalised);
  for (const target of ['exact:os-quick-report', 'prefix:re-sku-', 'exact:re-close']) assert.ok(clicks.includes(target), target);
  for (const target of ['exact:re-add', 'exact:re-submit', 'exact:re-confirm'])
    assert.ok(!PAGE_TOUR_CLICKS.has(target) && !clicks.includes(target), `${target} is never clicked`);
  // The recorded outcome on its own fixture, and the delivered Order keeps Report Exception.
  assert.ok(os.steps.some((step) => step.route === '/run-management/order-status/S0170044' && normalised(step.prompts[0].target) === 'exact:os-exceptions'));
  assert.ok(os.steps.some((step) => step.route === '/run-management/order-status/S0170017' && step.prompts.some((prompt) => normalised(prompt.target) === 'exact:os-quick-report')));
});

// Design v4 (16 Dec 2026): on Order Management, moving ticked Orders to another driver is Replan Orders. Change Driver
// stays the Run Sheets word for swapping a whole run's driver, so the check is scoped to the Order Management page.
// calibration: putting "**Change Driver**" back in the OM stop-actions step turned this red; restored byte-identical (cmp).
test('no Order Management step calls moving Orders Change Driver', () => {
  const OM = '/run-management/order-management';
  for (const tour of tours)
    tour.steps.forEach((step, index) => {
      if (step.route !== OM) return;
      for (const prompt of step.prompts)
        for (const key of ['text', 'textZh', 'label', 'labelZh'])
          assert.doesNotMatch(String(prompt[key] || ''), /Change Driver|改派司機/, `${tour.id} step ${index + 1} ${key}`);
    });
  const om = tours.filter((tour) => tour.steps.some((step) => step.route === OM));
  assert.ok(om.some((tour) => JSON.stringify(tour).includes('**Replan Orders**')));
  assert.ok(om.some((tour) => JSON.stringify(tour).includes('**重新安排訂單**')));
});

// The settled-words rules in tools/lib/tour-rules.mjs held raw backspace bytes where `\b` was meant, so "Simulate",
// "Cancel Order" and "under 10 minutes" passed validateTours unnoticed until 16 Dec 2026. Each word must fail now, and
// Replan Orders (the settled name again in design v4) must pass.
// calibration: putting the backspace byte back in front of `simulat` turned this red; restored byte-identical (cmp).
test('validateTours refuses every retired word and accepts Replan Orders (negative controls)', () => {
  const sample = (text, textZh = '這是一段說明。') => ({
    id: 'sample', title: 'Sample', titleZh: '範例', locales: ['en', 'zh-TW'],
    end: { title: 'Done', titleZh: '完成', text: 'Done.', textZh: '完成。' },
    steps: [{ route: '/', page: 'Home', pageZh: '首頁', advanceOn: 'next',
      prompts: [{ target: 'x', label: 'X', labelZh: 'X', kind: 'callout', text, textZh }] }],
  });
  assert.deepEqual(validateTours([sample('Select **Replan Orders** to move them.', '點選**重新安排訂單**。')]), []);
  for (const [text, textZh] of [
    ['Select Simulate to check it.', undefined],
    ['Cancel Order removes it.', undefined],
    ['A stop due in under 10 minutes is locked.', undefined],
    ['Pick one under Receiving drivers.', undefined],
    ['Read this.', '點選重新規劃訂單。'],
    ['Read this.', '在接手司機中選擇。'],
  ])
    assert.ok(validateTours([sample(text, textZh)]).some((p) => /retired|protection wording/.test(p)), `${text} ${textZh || ''}`);
});
