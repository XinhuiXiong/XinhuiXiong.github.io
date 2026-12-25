import { Medal } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import { useLocaleStore } from '@/lib/stores/localeStore';

export interface NewsItem {
  date: string;
  title?: string;
  content: string;
  icon?: 'medal';
}

export default function News({id,title,items}:{id:string;title?:string;items:NewsItem[]}) {
  const locale=useLocaleStore(state=>state.locale);
  const category=locale==='zh'?'讨论班讲稿':'Seminar notes';
  const isNews=id==='news';
  const isPresentation=id==='talks' || id==='presentations';
  const orderedItems = isNews
    ? [...items].sort((a, b) => b.date.localeCompare(a.date))
    : items;
  return <section id={id} className="chronicle">
    <h2>{title}</h2>
    {orderedItems.map((item, index) => {
      const splitDate = isNews && /^\d{4}-\d{2}-\d{2}$/.test(item.date);
      const label = splitDate ? item.date.slice(0, 4) : item.date;
      const showDate = !splitDate || label !== orderedItems[index - 1]?.date.slice(0, 4);
      const content = splitDate ? `${item.date.slice(5)}: ${item.content}` : item.content;
      return (
        <article key={item.date+item.content}>
          {showDate && <time dateTime={item.date}>{label}</time>}
          <div className="prose">
            {item.title && <p className="item-title">
              <strong>{item.title}</strong>
              {isPresentation && <span className="venue">{category}</span>}
            </p>}
            <div className={item.title?'item-desc':undefined}>
              <ReactMarkdown components={isNews && item.icon === 'medal' ? {
                p: ({children}) => <p>{children}&nbsp;<Medal className="news-medal" aria-hidden="true"/></p>,
              } : undefined}>{content}</ReactMarkdown>
            </div>
          </div>
        </article>
      );
    })}
  </section>;
}
