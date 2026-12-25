'use client';

import ReactMarkdown from 'react-markdown';
import type { CardPageConfig } from '@/types/page';

export default function CardPage({ config, embedded = false }: { config: CardPageConfig; embedded?: boolean }) {
  const Heading = embedded ? 'h2' : 'h1';
  const ItemHeading = embedded ? 'h3' : 'h2';

  return (
    <section className="card-page">
      <Heading>{config.title}</Heading>
      {config.description && <ReactMarkdown>{config.description}</ReactMarkdown>}
      <div className="award-list">
        {config.items.map((item, index) => (
          <article className="award-card" key={item.title + item.date}
            style={{animationDelay: Math.min(index, 4) * 55 + 'ms'}}>
            <div className="award-heading">
              <ItemHeading>{item.title}</ItemHeading>
              {item.date && <span className="award-date">{item.date}</span>}
            </div>
            {item.subtitle && <p className="award-institution">{item.subtitle}</p>}
            {item.content && <div className="prose"><ReactMarkdown>{item.content}</ReactMarkdown></div>}
            {item.tags?.length ? <ul className="award-tags">
              {item.tags.map(tag => <li key={tag}>{tag}</li>)}
            </ul> : null}
          </article>
        ))}
      </div>
    </section>
  );
}
