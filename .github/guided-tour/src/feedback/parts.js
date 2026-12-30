// Which of our shared parts lies under a mark. The ID goes along in the report, for our own search over all places of the same part.
// It is never written on a page, in a picture or in a report people read: keep it out of texts/, `lines` and `text`.
// A product names its own parts first (`COMPONENTS` in site.js, a list of [CSS selector, ID]); what it does not name is found here.
/** Our own two parts: the feedback tool and the guide. */
export const TOOL = 'REV-02';
export const GUIDE = 'REV-04';
/** The shared looks of Carrier Web and of every page made with the same library, then plain HTML. The first that fits counts. */
export const COMMON = [
  ['.sgg-root', GUIDE],
  ['[data-v2-back]', 'ARW-04'], ['[data-row-arrow]', 'ARW-01'], ['[data-map-button]', 'MAP-07'], ['button[data-testid*="action-reschedule"],button[data-testid*="action-delay"]', 'BTN-06'],
  ['.tms-btn-warning', 'BTN-05'], ['.ant-btn-dangerous.ant-btn-primary', 'BTN-03'], ['.ant-btn-dangerous,button[data-tone="danger"]', 'BTN-04'], ['.ant-btn-primary', 'BTN-01'],
  ['.ant-btn-icon-only,.tms-more-btn', 'BTN-07'], ['td .ant-btn-link,td a[href]', 'BTN-09'], ['.ant-btn', 'BTN-02'], ['[data-testid="tab-count"]', 'TAG-06'], ['[data-testid="stop-kind"]', 'TAG-08'],
  ['.ant-tag,[data-status]', 'TAG'], ['.ant-picker-time,.ant-picker:has(.anticon-clock-circle)', 'FLD-04'], ['.ant-picker', 'FLD-03'],
  ['.ant-input-search,input[type="search"],[data-testid*="search"]:is(input,.ant-input-affix-wrapper)', 'FLD-05'], ['.ant-select', 'FLD-02'], ['.ant-checkbox-wrapper,input[type="checkbox"]', 'FLD-06'],
  ['.ant-radio-wrapper,input[type="radio"]', 'FLD-07'], ['.ant-switch,[role="switch"]', 'FLD-08'], ['.ant-input,.ant-input-affix-wrapper,.ant-input-number,textarea', 'FLD-01'], ['.ant-segmented', 'TAB-03'],
  ['[role="tab"]', 'TAB'], ['.ant-alert-warning', 'MSG-02'], ['.ant-alert-error', 'MSG-03'], ['.ant-alert', 'MSG-01'], ['[data-testid="empty-state"],.ant-empty', 'MSG-04'], ['.ant-spin-spinning', 'MSG-06'],
  ['.ant-steps-item-icon', 'ICO-02'], ['.anticon', 'ICO-01'], ['.ant-select-dropdown,.ant-picker-dropdown', 'MNU-03'], ['.ant-layout-sider .ant-menu', 'MNU-01'], ['.ant-dropdown', 'MNU-02'],
  ['.mapboxgl-marker', 'MAP'], ['.ant-pagination', 'TBL-04'], ['.ant-table-thead,thead', 'TBL-01'], ['.ant-table-row,tbody tr', 'TBL-02'], ['[data-testid*="-row-"]', 'TBL'], ['.ant-card,[data-testid*="-card-"]', 'CRD'],
  ['[data-page-title-row],[data-page-title-bar],[data-testid="page-title"],[data-testid="om-page-heading"]', 'HDR-01'], ['.ant-modal-confirm', 'WIN-02'], ['.ant-modal,dialog', 'WIN-01'], ['.ant-drawer', 'WIN-03'], ['.ant-popover', 'WIN-04'],
  ['[data-v2-top-bar]', 'HDR-03'], ['.mapboxgl-map', 'MAP'], ['.ant-table,table', 'TBL'],
  ['h1', 'HDR-01'], ['h2,h3', 'HDR-02'], ['input:not([type]),input[type="text"],input[type="tel"],input[type="email"],input[type="number"]', 'FLD-01'], ['select', 'FLD-02'], ['input[type="date"]', 'FLD-03'], ['input[type="time"]', 'FLD-04'],
  ['button', 'BTN'], ['a[href]', 'BTN-09'], ['img', 'PIC'], ['nav', 'MNU'], ['header', 'HDR-03'], ['p,li,dt,dd', 'TXT'],
];
export const familyOf = id => String(id || '').split('-')[0];
const fits = (node, css) => { try { return node.matches(css); } catch { return false; } };
/** The words of a test ID up to the first one with a number in it, so that no order, run or person goes along. */
const testOf = (node) => {
  const words = [];
  for (const word of String(node?.closest?.('[data-testid]')?.getAttribute('data-testid') || '').split('-')) { if (!/^[a-z][a-zA-Z]{0,23}$/.test(word)) break; words.push(word); }
  return words.join('-');
};
/** { id, family, test } of the shared part a node belongs to: its own look first, then the nearest one around it. Nothing when no part is known. */
export function componentAt(node, own = []) {
  const known = [...own, ...COMMON];
  for (let at = node; at && at !== document.body && at.matches; at = at.parentElement) {
    const id = known.find(([css]) => fits(at, css))?.[1];
    if (id) { const test = testOf(node); return { id, family: familyOf(id), ...(test ? { test } : {}) }; }
  }
  return null;
}
