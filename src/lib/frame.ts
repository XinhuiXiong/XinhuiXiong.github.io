import { getConfig } from './config';
import { getRuntimeI18nConfig } from './i18n/config';

export function getFrameProps() {
  const base = getConfig();
  const i18n = getRuntimeI18nConfig(base.i18n);
  const menus = Object.fromEntries(i18n.locales.map(locale => [locale, getConfig(locale).navigation]));
  return { i18n, menus, name: base.author.name };
}
