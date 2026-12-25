'use client';

import Profile from '@/components/home/Profile';
import About from '@/components/home/About';
import Interests from '@/components/home/Interests';
import News, { NewsItem } from '@/components/home/News';
import PublicationsList from '@/components/publications/PublicationsList';
import type { SiteConfig } from '@/lib/config';
import { Publication } from '@/types/publication';
import { CardPageConfig, PublicationPageConfig, TextPageConfig } from '@/types/page';
import { useLocaleStore } from '@/lib/stores/localeStore';

interface SectionConfig {
  id: string;
  type: 'markdown' | 'publications' | 'list';
  title?: string;
  source?: string;
  filter?: string;
  limit?: number;
  content?: string;
  publications?: Publication[];
  items?: NewsItem[];
}

type PageData =
  | { type: 'about'; id: string; sections: SectionConfig[] }
  | { type: 'publication'; id: string; config: PublicationPageConfig; publications: Publication[] }
  | { type: 'text'; id: string; config: TextPageConfig; content: string }
  | { type: 'card'; id: string; config: CardPageConfig };

export interface HomePageLocaleData {
  author: SiteConfig['author'];
  social: SiteConfig['social'];
  features: SiteConfig['features'];
  enableOnePageMode?: boolean;
  researchInterests?: string[];
  pagesToShow: PageData[];
}

interface HomePageClientProps {
  dataByLocale: Record<string, HomePageLocaleData>;
  defaultLocale: string;
  previewPhoto?: boolean;
}

export default function HomePageClient({ dataByLocale, defaultLocale, previewPhoto }: HomePageClientProps) {
  const locale = useLocaleStore((state) => state.locale);
  const fallback = dataByLocale[defaultLocale] || Object.values(dataByLocale)[0];
  const data = dataByLocale[locale] || fallback;

  if (!data) {
    return null;
  }

  const about=data.pagesToShow.find(page=>page.type==='about');
  const sections=about?.sections || [];
  const lists=(news:boolean)=>sections.map(section=>{
    if(section.type!=='list' || (section.id==='news')!==news) return null;
    return <News key={section.id} id={section.id} items={section.items||[]} title={section.title}/>;
  });

  const sidebar = data.features.profile_layout === 'sidebar';
  const profile = <Profile author={data.author} social={data.social} sidebar={sidebar} previewPhoto={previewPhoto}/>;
  const interests = data.researchInterests?.length ? <Interests items={data.researchInterests} inline={sidebar}/> : null;
  const bio = sections.map(section=>section.type==='markdown' &&
    <About key={section.id} title={section.title} content={section.content||''}>
      {sidebar && section.id==='bio' && interests}
    </About>);
  const publications = data.pagesToShow.map(page=>page.type==='publication' &&
    <section key={page.id} id={page.id}>
      <PublicationsList config={page.config} publications={page.publications} embedded/>
    </section>);

  if (sidebar) {
    return (
      <div id="about" className="reading sidebar-layout">
        <aside className="profile-rail">{profile}</aside>
        <div className="lead">{bio}{lists(true)}{publications}{lists(false)}</div>
      </div>
    );
  }

  return (
    <div id="about">
      {profile}
      <div className="reading spread">
        <div className="lead">{bio}{publications}{lists(false)}</div>
        <aside>{interests}{lists(true)}</aside>
      </div>
    </div>
  );
}
