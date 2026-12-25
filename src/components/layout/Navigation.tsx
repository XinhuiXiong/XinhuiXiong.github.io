'use client';

import { useEffect, useRef, useState, type MouseEvent } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Moon, Sun } from 'lucide-react';
import { useLocaleStore } from '@/lib/stores/localeStore';
import { resolveTheme, useThemeStore } from '@/lib/stores/themeStore';
import type { getFrameProps } from '@/lib/frame';

export default function Navigation({i18n, menus, name, path, navigate, prefetch}: ReturnType<typeof getFrameProps> & {
  path: string;
  navigate: (href: string) => void;
  prefetch?: (href: string) => void;
}) {
  const {locale, setLocale} = useLocaleStore();
  const {theme, setTheme} = useThemeStore();
  const reduced = useReducedMotion();
  const items = menus[locale] || menus[i18n.defaultLocale];
  const next = i18n.locales[(i18n.locales.indexOf(locale)+1) % i18n.locales.length];

  function switchTheme(event: MouseEvent<HTMLButtonElement>) {
    const apply = () => setTheme(resolveTheme(theme) === 'dark' ? 'light' : 'dark');
    if (reduced || !document.startViewTransition) {
      apply();
      return;
    }
    const rect = event.currentTarget.getBoundingClientRect();
    const x = rect.left + rect.width / 2;
    const y = rect.top + rect.height / 2;
    const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    const root = document.documentElement;
    root.style.setProperty('--theme-origin', `${x}px ${y}px`);
    root.style.setProperty('--theme-radius', `${Math.ceil(radius)}px`);
    document.startViewTransition(apply);
  }

  const [first, last] = name.split(' ');
  const home = items.find(item => item.target === 'about')?.href ?? '/';
  const active = items.find(item => item.href.replace(/\/$/, '') === path.replace(/\/$/, ''))?.target;
  function follow(event: MouseEvent<HTMLAnchorElement>) {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const href = event.currentTarget.getAttribute('href');
    if (!href) return;
    event.preventDefault();
    navigate(href);
  }

  const [tapped, setTapped] = useState(false);
  const resetTap = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(resetTap.current), []);

  const header = useRef<HTMLElement>(null);

  useEffect(() => {
    const bar = header.current;
    if (!bar) return;
    const root = document.documentElement;
    const measure = () => root.style.setProperty('--nav-height', bar.offsetHeight + 'px');
    const observer = new ResizeObserver(measure);
    observer.observe(bar);
    measure();
    return () => {
      observer.disconnect();
      root.style.removeProperty('--nav-height');
    };
  }, [items]);

  return (
    <header ref={header} className="reading masthead">
      <a className="monogram" href={home} onClick={follow} aria-label={name + ' — Home'}
        data-tapped={tapped || undefined}
        onPointerUp={event => {
          if (event.pointerType === 'mouse' || reduced) return;
          window.clearTimeout(resetTap.current);
          setTapped(true);
          resetTap.current = window.setTimeout(() => setTapped(false), 1050);
        }}>
        {/* Computer Modern math italic X, converted to an outline for offline use. */}
        <svg viewBox="0 -5 600 105" fill="currentColor" aria-hidden="true">
          <defs><path id="math-x" transform="translate(-2 75) scale(.101 -.101)" d="M485 411 401 610C398 618 396 622 396 623C396 629 413 648 455 652C465 653 475 654 475 671C475 683 463 683 460 683C419 683 376 680 334 680C309 680 247 683 222 683C216 683 204 683 204 663C204 652 214 652 227 652C287 652 293 642 302 620L420 341L209 114L196 103C147 50 100 34 49 31C36 30 27 30 27 11C27 10 27 0 40 0C70 0 103 3 134 3C171 3 210 0 246 0C252 0 264 0 264 20C264 30 254 31 252 31C243 32 212 34 212 62C212 78 227 94 239 107L341 215L431 313L532 74C536 63 537 62 537 60C537 52 518 35 479 31C468 30 459 29 459 12C459 0 470 0 474 0C502 0 572 3 600 3C625 3 686 0 711 0C718 0 730 0 730 19C730 31 720 31 712 31C645 32 643 35 626 75C587 168 520 324 497 384C565 454 670 573 702 601C731 625 769 649 829 652C842 653 851 653 851 672C851 673 851 683 838 683C808 683 775 680 744 680C707 680 669 683 633 683C627 683 614 683 614 663C614 656 619 653 626 652C635 651 666 649 666 621C666 607 655 594 647 585Z"/>
          </defs>
          <g transform="translate(216 0)">
            <g className="first-name">
              <use className="factor-left" href="#math-x"/>
              <text x="83" y="75" textLength="199" lengthAdjust="spacingAndGlyphs">{first.slice(1)}</text>
            </g>
            <circle className="product-dot" cx="100" cy="40" r="7.6" fill="var(--turquoise)"/>
            <g className="last-name">
              <use className="factor-right" href="#math-x" x="118"/>
              <text x="201" y="75" textLength="165" lengthAdjust="spacingAndGlyphs">{last?.slice(1)}</text>
            </g>
            <path className="exponent" fill="var(--turquoise)" opacity="0"
              d="M130 8C130 1 136 -4 144 -4S158 1 158 8C158 14 153 19 142 27H158V34H130V27L144 15Q150 10 150 8C150 1 138 1 138 8Z"/>
          </g>
        </svg>
      </a>
      <nav aria-label={locale==='zh'?'主导航':'Main'}>
        {items.map(item =>
          <a key={item.target} aria-current={item.target===active?'page':undefined}
             href={item.href} onClick={item.type === 'page' ? follow : undefined}
             onMouseEnter={() => item.type === 'page' && prefetch?.(item.href)}
             onFocus={() => item.type === 'page' && prefetch?.(item.href)}>
            {item.title}
            {item.target === active && <motion.span className="nav-line" aria-hidden="true"
              layoutId="current-page" transition={{duration: reduced ? 0 : .3, ease: 'easeOut'}}/>}
          </a>
        )}
      </nav>
      <div className="settings">
        {i18n.switcher && next!==locale &&
          <button lang={next} onClick={()=>setLocale(next)}>{i18n.labels[next]}</button>}
        <button className="toggle" aria-label={locale==='zh'?'切换明暗主题':'Toggle dark mode'}
                onClick={switchTheme}>
          <Sun className="sun"/><Moon className="moon"/>
        </button>
      </div>
    </header>
  );
}
