import type { ReactNode } from 'react';
import ReactMarkdown from 'react-markdown';

export default function About({content,title,children}:{content:string;title?:string;children?:ReactNode}) {
  return <section className="bio prose">
    <h2>{title}</h2>
    <ReactMarkdown>{content}</ReactMarkdown>
    {children}
  </section>;
}
