'use client';

import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import type { GalleryData, Photo } from '@/lib/gallery';
import Atlas from './Atlas';

function Credit({photo}:{photo:Photo}) {
  const c=photo.credit;
  if (!c) return null;
  return <small>
    <a href={'https://commons.wikimedia.org/wiki/File:'+encodeURIComponent(c.file)}
       target="_blank" rel="noreferrer">{c.author}</a> · <a
       href={'https://creativecommons.org/licenses/'+c.license+'/'} target="_blank" rel="noreferrer">
      CC {c.license.replace('/',' ').toUpperCase()}</a>
  </small>;
}

export default function Gallery(data:GalleryData & {mapToken?:string}) {
  const {photos,title,description}=data;
  const [focusId,refocus]=useState(0);
  const [province,setProvince]=useState('');
  const [city,setCity]=useState('');
  const [index,setIndex]=useState(0);
  const dialog=useRef<HTMLDialogElement>(null);
  const provinces=Array.from(new Set(photos.map(p=>p.province))).sort();
  const regional=province ? photos.filter(p=>p.province===province) : photos;
  const cities=Array.from(new Set(regional.map(p=>p.city))).sort();
  const visible=city ? regional.filter(p=>p.city===city) : regional;
  const current=visible[index] || visible[0];
  const [opened,setOpened]=useState(false);
  const select=(region:string, nextCity='')=>{
    refocus(i=>i+1);
    setProvince(region);
    setCity(nextCity);
    setIndex(0);
  };
  const move=(delta:number)=>setIndex(i=>(i+delta+visible.length)%visible.length);

  useEffect(()=>{
    if (opened) dialog.current?.showModal();
  },[opened]);

  return <div className="reading standalone gallery">
    <h1>{title}</h1>
    {description && <p className="gallery-intro">{description}</p>}
    <Atlas token={data.mapToken} photos={photos} locations={data.locations} province={province} city={city}
      focusId={focusId} select={select}/>
    <div className="city-filter" role="group" aria-label="Filter photos by province">
      {['',...provinces].map(region=><button key={region} aria-pressed={province===region}
        onClick={()=>select(region)}>{region || 'All'}</button>)}
    </div>
    {province && cities.length>1 && <div className="city-filter subcities" role="group" aria-label="Filter photos by city">
      {['',...cities].map(c=><button key={c} aria-pressed={city===c}
        onClick={()=>select(province,c)}>{c || 'All Cities'}</button>)}
    </div>}
    {photos[0]?.credit && <p className="gallery-note">Sample photos from Wikimedia Commons · Resized for display</p>}
    <div key={province+'/'+city} className="photo-grid">
      {visible.map((photo,i)=><figure key={i}>
        <button onClick={()=>{setIndex(i);setOpened(true)}} aria-label={'View '+photo.title+' in '+photo.city}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={photo.thumb} loading="lazy" alt={photo.title}/>
          <span>{photo.title}</span>
        </button>
        <figcaption>{photo.city}{photo.date && <time>{photo.date}</time>}<Credit photo={photo}/></figcaption>
      </figure>)}
    </div>
    <dialog ref={dialog} className="viewer" aria-label="Photo viewer" onClose={()=>setOpened(false)}
      onClick={e=>{if(e.target===dialog.current) dialog.current.close();}}
      onKeyDown={e=>{if(e.key==='ArrowLeft') move(-1); if(e.key==='ArrowRight') move(1);}}>
      <button className="viewer-close" onClick={()=>dialog.current?.close()} aria-label="Close"><X/></button>
      {opened && <>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={current.src} alt={current.title}/>
        <div className="viewer-caption">
          <button disabled={visible.length<2} onClick={()=>move(-1)} aria-label="Previous photo"><ChevronLeft/></button>
          <div aria-live="polite">{current.title} · {current.city} {current.date}
            <small>{index+1} / {visible.length}</small><Credit photo={current}/></div>
          <button disabled={visible.length<2} onClick={()=>move(1)} aria-label="Next photo"><ChevronRight/></button>
        </div>
      </>}
    </dialog>
  </div>;
}
