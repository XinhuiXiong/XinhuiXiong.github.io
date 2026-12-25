import { Fragment, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Github, Mail, MapPin } from 'lucide-react';
import type {SiteConfig} from '@/lib/config';
import Engraving from './Engraving';
import Portrait from './Portrait';

function ScholarIcon() {
  return (
    <svg viewBox="19 29 104 106" width="1.2em" height="1.25em" fill="currentColor" aria-hidden="true">
      <path fillRule="evenodd" d="
        M25 61 59 31H116L111 36V43Q113 44 113 47V79A4 4 0 0 1 105 79V47Q105 44 107 43V39L92 51
        C99 64 92 73 85 78C77 84 83 89 89 93C111 109 99 133 68 133
        C32 133 32 97 73 94Q68 89 71 82C58 83 48 73 48 61Z
        M65 44C49 50 63 83 77 77C91 71 79 38 65 44Z
        M77 99C48 97 42 126 70 127C92 128 98 112 77 99Z"/>
    </svg>
  );
}

function ContactDetail({kind, value, sidebar, mapUrl}: {
  kind: 'Email' | 'Address'; value: string; sidebar?: boolean; mapUrl?: string;
}) {
  const [open, setOpen] = useState(false);
  const wrapper = useRef<HTMLSpanElement>(null);
  const tip = useRef<HTMLSpanElement>(null);
  const firstTap = useRef(false);
  const id = 'contact-' + kind;
  useLayoutEffect(() => {
    const icon = wrapper.current;
    const box = tip.current;
    if (!open || !icon || !box) return;
    const align = () => {
      const rect = icon.getBoundingClientRect();
      const center = rect.left + rect.width / 2;
      const margin = box.offsetWidth / 2 + 12;
      const clamped = Math.max(margin, Math.min(center, document.documentElement.clientWidth - margin));
      box.style.setProperty('--shift', (clamped - center) + 'px');
    };
    align();
    const observer = new ResizeObserver(align);
    observer.observe(box);
    observer.observe(icon);
    window.addEventListener('resize', align);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', align);
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    function dismiss(event: PointerEvent) {
      if (!wrapper.current?.contains(event.target as Node)) setOpen(false);
    }
    function escape(event: KeyboardEvent) {
      if (event.key === 'Escape') setOpen(false);
    }
    document.addEventListener('pointerdown', dismiss);
    document.addEventListener('keydown', escape);
    return () => {
      document.removeEventListener('pointerdown', dismiss);
      document.removeEventListener('keydown', escape);
    };
  }, [open]);

  const trigger = {
    'aria-label': kind,
    'aria-describedby': id,
    onFocus: () => setOpen(true),
    onBlur: () => setOpen(false),
  };
  return (
    <span className="contact-detail" ref={wrapper}
      onPointerEnter={event => { if (event.pointerType === 'mouse') setOpen(true); }}
      onPointerLeave={event => { if (event.pointerType === 'mouse') setOpen(false); }}>
      {kind === 'Email' ? (
        <a {...trigger} href={'mailto:' + value}
          onPointerDown={event => { firstTap.current = event.pointerType === 'touch' && !open; }}
          onClick={event => {
            if (firstTap.current && event.detail) {
              event.preventDefault();
              setOpen(true);
            }
            firstTap.current = false;
          }}>
          <Mail aria-hidden="true"/>{!sidebar && value}
        </a>
      ) : (
        <a {...trigger} aria-label="Open Siyuan Building in Google Maps"
          href={mapUrl || 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(value)}
          target="_blank" rel="noopener noreferrer">
          <MapPin aria-hidden="true"/>
        </a>
      )}
      <span ref={tip} className="contact-tip" id={id} role="tooltip" hidden={!open}>{value}</span>
    </span>
  );
}

type ProfileProps = Pick<SiteConfig,'author'|'social'> & {
  sidebar?: boolean;
  previewPhoto?: boolean;
};

export default function Profile({author,social,sidebar,previewPhoto}:ProfileProps) {
  const email = social.email?.replace(/\s*\(a\.t\.\)\s*/i, '@');
  return (
    <section className="identity" aria-labelledby="name">
      {sidebar ? (
        <div className="portrait-band">
          <Engraving compact/>
          <Portrait src={author.avatar} name={author.name} preview={previewPhoto}/>
        </div>
      ) : <Engraving/>}
      <div className="titleblock">
        <h1 id="name">
          <span>{author.name}</span>
          {author.name_zh && <> <span className="chinese-name" lang="zh-Hans">({author.name_zh})</span></>}
        </h1>
        <p className="affiliation">
          <span>{author.title}</span>
          <span className="institutions">
            {[
              [author.institution, author.institution_url],
              [author.parent_institution, author.parent_institution_url],
            ].map(([name, url], index) => {
              if (!name) return null;
              const label = name.replace(/ (\([A-Z]+\))$/, '\u00a0$1');
              return <Fragment key={name}>
                {index > 0 && '\u00a0· '}
                {url ? <a href={url} target="_blank" rel="noopener noreferrer">{label}</a> : label}
              </Fragment>;
            })}
          </span>
        </p>
        <div className="contact">
          {email && <ContactDetail kind="Email" value={email} sidebar={sidebar}/>}
          {social.location && <ContactDetail kind="Address" value={social.location} mapUrl={social.location_url}/>}
          {social.google_scholar && <a href={social.google_scholar} target="_blank" rel="noopener noreferrer"
            title="Google Scholar" aria-label="Google Scholar">
            <ScholarIcon/>{!sidebar && 'Google Scholar'}
          </a>}
          {social.github && <a href={social.github} target="_blank" rel="noopener noreferrer"
            title="GitHub" aria-label="GitHub">
            <Github aria-hidden="true"/>{!sidebar && 'GitHub'}
          </a>}
        </div>
      </div>
    </section>
  );
}
