'use client';

import { useLayoutEffect, useRef, type ReactNode } from 'react';
import type { getFrameProps } from '@/lib/frame';
import { ThemeProvider } from '@/components/ui/ThemeProvider';
import { LocaleProvider } from '@/components/ui/LocaleProvider';
import Navigation from './Navigation';
import Footer from './Footer';

type Props = ReturnType<typeof getFrameProps> & {
  children: ReactNode;
  path: string;
  navigate: (href: string) => void;
  prefetch?: (href: string) => void;
};

const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export default function Frame({children, path, navigate, ...props}: Props) {
  const main = useRef<HTMLElement>(null);
  const previous = useRef(path);
  const animation = useRef<Animation | null>(null);

  useLayoutEffect(() => {
    if (previous.current !== path && !reduced()) {
      animation.current = main.current?.animate(
        [{opacity: 0, transform: 'translateY(7px)'}, {opacity: 1, transform: 'none'}],
        {duration: 250, easing: 'ease-out'}
      ) ?? null;
    }
    previous.current = path;
    return () => animation.current?.cancel();
  }, [path]);

  function changePage(href: string) {
    animation.current?.cancel();
    if (href.replace(/\/$/, '') === path.replace(/\/$/, '')) {
      window.scrollTo({top: 0, behavior: reduced() ? 'auto' : 'smooth'});
      return;
    }
    if (!main.current || reduced()) {
      navigate(href);
      return;
    }
    const exit = main.current.animate([{opacity: 1}, {opacity: 0}], {
      duration: 120, easing: 'ease-out', fill: 'forwards',
    });
    animation.current = exit;
    exit.onfinish = () => {
      if (animation.current !== exit) return;
      navigate(href);
      // Restore the old content if navigation stalls.
      window.setTimeout(() => exit.cancel(), 900);
    };
  }

  return (
    <ThemeProvider>
      <LocaleProvider config={props.i18n}>
        <Navigation {...props} path={path} navigate={changePage}/>
        <main ref={main}>{children}</main>
        <Footer name={props.name} />
      </LocaleProvider>
    </ThemeProvider>
  );
}
