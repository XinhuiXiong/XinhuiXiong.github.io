'use client';

import { usePathname, useRouter } from 'next/navigation';
import type { ReactNode } from 'react';
import type { getFrameProps } from '@/lib/frame';
import Frame from './Frame';

export default function SiteFrame(props: ReturnType<typeof getFrameProps> & {children: ReactNode}) {
  const router = useRouter();
  const path = usePathname();
  return <Frame {...props} path={path} navigate={router.push} prefetch={router.prefetch}/>;
}
