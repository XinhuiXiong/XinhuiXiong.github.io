'use client';

import { useState, useRef } from 'react';
import { Search, X, CodeXml, Copy, Check, FileText, Presentation, GalleryVertical, BookOpen, AlignLeft } from 'lucide-react';
import type { Publication } from '@/types/publication';
import type { PublicationPageConfig } from '@/types/page';
import { useMessages } from '@/lib/i18n/useMessages';
import { useLocaleStore } from '@/lib/stores/localeStore';
import FormattedBibTeXText from './FormattedBibTeXText';

function Paper({pub}:{pub:Publication}) {
  const [opened,setOpened]=useState('');
  const [copied,setCopied]=useState(false);
  const cite=useRef<HTMLPreElement>(null);
  const zh=useLocaleStore(state=>state.locale)==='zh';
  const m=useMessages();
  const isPreprint=pub.type==='preprint' || /^https?:\/\/arxiv\.org\//i.test(pub.url || '');
  const source=pub.journal || pub.conference || (pub.arxivId ? 'arXiv:'+pub.arxivId : '');
  const text=pub.description || pub.abstract;
  const toggle=(key:string)=>setOpened(opened===key?'':key);

  async function copyReference(){
    let done=false;
    try{
      await navigator.clipboard.writeText(pub.bibtex || '');
      done=true;
    } catch {
      const selection=window.getSelection();
      if(!cite.current || !selection) return;
      const range=document.createRange();
      range.selectNodeContents(cite.current);
      selection.removeAllRanges();
      selection.addRange(range);
      try{done=document.execCommand('copy')}catch{}
      if(done) selection.removeAllRanges();
    }
    setCopied(done);
    if(done) setTimeout(()=>setCopied(false),2000);
  }

  return <article className="entry">
    <div className="entry-main">
      <h3><FormattedBibTeXText nodes={pub.titleNodes} fallback={pub.title}/></h3>
      <div className="authors">{pub.authors.map((a,i)=>
        <span key={a.name}>{i>0?', ':''}{a.isHighlighted?<strong>{a.name}</strong>:a.name}</span>)}
      </div>
      <p className="publication-source">{source && source+', '}{pub.status==='accepted' && 'accepted in '}{pub.year}</p>
      <div className="actions">
        {pub.url && <a href={pub.url} target="_blank" rel="noopener noreferrer">
          <FileText/>{isPreprint?'Preprint':(zh?'论文':'Paper')}</a>}
        {pub.code && <a href={pub.code} target="_blank" rel="noopener noreferrer"><CodeXml/>{m.publications.code}</a>}
        {pub.slides && <a href={pub.slides} target="_blank" rel="noopener noreferrer"><Presentation/>Slides</a>}
        {pub.poster && <a href={pub.poster} target="_blank" rel="noopener noreferrer"><GalleryVertical/>Poster</a>}
        {pub.bibtex && <button aria-expanded={opened==='cite'} onClick={()=>toggle('cite')}><BookOpen/>BibTeX</button>}
        {text && <button aria-expanded={opened==='note'} onClick={()=>toggle('note')}>
          <AlignLeft/>{pub.description?(zh?'概述':'Summary'):m.publications.abstract}</button>}
      </div>
      {opened==='note' && <p className="note">{text}</p>}
      {opened==='cite' && <div className="citation">
        <pre ref={cite}>{pub.bibtex}</pre>
        <button onClick={copyReference} aria-live="polite">
          {copied?<Check/>:<Copy/>}{copied?(zh?'已复制':'Copied'):m.common.copyToClipboard}
        </button>
      </div>}
    </div>
  </article>;
}

export default function PublicationsList({config,publications,embedded=false}:{
  config:PublicationPageConfig; publications:Publication[]; embedded?:boolean
}){
  const [search,setSearch]=useState(!embedded);
  const [query,setQuery]=useState('');
  const [year,setYear]=useState('');
  const [type,setType]=useState('');
  const t=useMessages().publications;
  const zh=useLocaleStore(state=>state.locale)==='zh';
  const years=Array.from(new Set(publications.map(p=>p.year)));
  const types=Array.from(new Set(publications.map(p=>p.type)));
  const filtered=publications.filter(p=>
    (!year || year===String(p.year)) && (!type || type===p.type) &&
    [p.title,...p.authors.map(a=>a.name),p.conference,p.journal,p.status,p.arxivId,p.url,p.code,p.year,...p.tags]
      .join(' ').toLowerCase().includes(query.toLowerCase().trim()));
  const H=embedded?'h2':'h1';
  return <div className="publications">
    <div className="section-head">
      <H>{config.title}</H>
      {embedded && <button className="finder" aria-label={t.searchPlaceholder} aria-expanded={search}
        onClick={()=>{setSearch(!search); setQuery(''); setYear(''); setType('')}}>
        {search?<X/>:<Search/>}{search?(zh?'收起':'Close'):(zh?'搜索':'Search')}
      </button>}
    </div>
    {search && <div className="find">
      <input type="search" autoFocus={embedded} aria-label={t.searchPlaceholder} placeholder={t.searchPlaceholder}
             value={query} onChange={e=>setQuery(e.target.value)}/>
      {years.length>1 && <select aria-label={t.year} value={year} onChange={e=>setYear(e.target.value)}>
        <option value="">{t.year}</option>{years.map(y=><option key={y}>{y}</option>)}</select>}
      {embedded && types.length>1 && <select aria-label={t.type} value={type} onChange={e=>setType(e.target.value)}>
        <option value="">{t.type}</option>{types.map(k=><option key={k}>{k}</option>)}</select>}
    </div>}
    {filtered.map(pub=><Paper key={pub.id} pub={pub}/>)}
    {!filtered.length && <p role="status">{t.noResults}</p>}
  </div>;
}
