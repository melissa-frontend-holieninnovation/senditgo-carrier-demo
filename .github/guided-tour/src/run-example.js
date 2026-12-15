// Guide links and old presentation bookmarks must open the same native page.
export function runExample(task, locale) {
  const url = new URL('../run-management/order-management/', import.meta.url);
  url.searchParams.set('run', '48213');
  if (task === 'transfer') url.searchParams.set('sheet', '48214');
  url.searchParams.set('view', task === 'transfer' ? 'list' : 'map');
  url.searchParams.set('lang', locale === 'zh-TW' ? locale : 'en');
  return url.href;
}
