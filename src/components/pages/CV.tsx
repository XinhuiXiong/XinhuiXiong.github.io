import ReactMarkdown from 'react-markdown';

export default function CV({ title, content }: { title: string; content: string }) {
  const sections = content.trim().split(/^## /m).filter(Boolean);
  return (
    <div className="cv">
      <h1>{title}</h1>
      {sections.map(section => {
        const [heading, ...body] = section.split('\n');
        return (
          <section key={heading}>
            <h2>{heading}</h2>
            <div className="cv-details">
              <ReactMarkdown>{body.join('\n')}</ReactMarkdown>
            </div>
          </section>
        );
      })}
    </div>
  );
}
