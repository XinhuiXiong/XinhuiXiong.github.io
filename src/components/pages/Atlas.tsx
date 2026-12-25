'use client';

import {useLayoutEffect, useMemo, useRef, useState} from 'react';
import {Minus, Plus, Scan} from 'lucide-react';
import {select as bind} from 'd3-selection';
import {zoom, zoomIdentity} from 'd3-zoom';
import 'd3-transition';
import type {GalleryData, Photo} from '@/lib/gallery';
import TianDiTu, {project} from './TianDiTu';

type Props = Pick<GalleryData,'locations'|'photos'> & {
  token?:string; province:string; city:string; focusId:number; select:(province:string,city?:string)=>void;
};
type Box = {x:number;y:number;w:number;h:number};
const overlaps=(a:Box,b:Box)=>Math.abs(a.x-b.x)*2<a.w+b.w && Math.abs(a.y-b.y)*2<a.h+b.h;
const duration=()=>window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 450;

export default function Atlas({token,locations,photos,province,city,focusId,select}:Props) {
  const [failed,setFailed]=useState(false);
  const online=token && !failed;
  const canvas=useRef<HTMLDivElement>(null);
  const [hover,setHover]=useState('');
  const [size,resize]=useState({w:640,h:302});
  const behavior=useMemo(()=>zoom<HTMLDivElement,unknown>().clickDistance(5)
    .on('zoom',e=>setView(e.transform)),[]);
  const pins=useMemo(()=>{
    const places=new Map<string,Photo>();
    for (const p of photos) {
      const id=p.province+'/'+p.city;
      if (locations[id] && !places.has(id)) places.set(id,p);
    }
    return Array.from(places,([id,photo])=>{
      const [lat,lon]=locations[id];
      return {id,photo,...project(lat,lon)};
    });
  },[locations,photos]);
  const {w,h}=size;
  // Render the fitted extent even before hydration or the first resize event.
  const target=useMemo(()=>{
    if (!pins.length) return zoomIdentity;
    const group=pins.filter(p=>(!province || p.photo.province===province) && (!city || p.photo.city===city));
    const focus=group.length ? group : pins;
    const xs=focus.map(p=>p.x), ys=focus.map(p=>p.y);
    const x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys);
    const min=Math.min(w,h)/3600;
    const span=focus.length>1 ? 30 : city ? 46 : province ? 100 : 220;
    const k=Math.max(min,Math.min((w-110)/Math.max(x1-x0,span),(h-90)/Math.max(y1-y0,span)));
    return zoomIdentity.translate(w/2,h/2).scale(k).translate(-(x0+x1)/2,-(y0+y1)/2);
  },[pins,w,h,province,city]);
  const [view,setView]=useState(target);
  const lastFocus=useRef(focusId);
  const hasPins=pins.length>0;
  useLayoutEffect(()=>{
    const node=canvas.current;
    if (!node) return;
    const layer=bind(node).call(behavior);
    const measure=()=>{
      const w=node.clientWidth,h=node.clientHeight;
      if (w && h) resize(prev=>prev.w===w && prev.h===h ? prev : {w,h});
    };
    measure();
    const observer=new ResizeObserver(measure);
    observer.observe(node);
    return ()=>{observer.disconnect();layer.interrupt().on('.zoom',null);};
  },[behavior,hasPins]);

  useLayoutEffect(()=>{
    if (!canvas.current || !w || !h) return;
    setHover('');
    const min=Math.min(w,h)/3600;
    behavior.scaleExtent([min,Math.min(w,h)/22]).translateExtent([[-1800,-1800],[1800,1800]]);
    const layer=bind(canvas.current).interrupt();
    if (lastFocus.current!==focusId && duration()) layer.transition().duration(duration()).call(behavior.transform,target);
    else layer.call(behavior.transform,target);
    lastFocus.current=focusId;
  },[behavior,target,w,h,focusId]);

  if (!hasPins) return null;
  const scale=(factor:number)=>{
    if (canvas.current) bind(canvas.current).interrupt().transition().duration(duration()/2).call(behavior.scaleBy,factor);
  };
  const selected=province+'/'+city;
  const featured=pins.find(p=>p.id===hover)?.photo ||
    photos.find(p=>(!province||p.province===province)&&(!city||p.city===city)) || photos[0];
  const points=pins.map(p=>({...p,x:view.applyX(p.x),y:view.applyY(p.y)}))
    .filter(p=>p.x>=0 && p.x<=w && p.y>=0 && p.y<=h);
  const occupied:Box[]=[{x:28,y:60,w:56,h:120},{x:w-87,y:h-14,w:174,h:28},
    ...points.map(p=>({x:p.x,y:p.y,w:18,h:18}))];
  const priority=(id:string)=>id===hover?2:id===selected?1:0;
  points.sort((a,b)=>priority(b.id)-priority(a.id));
  return <div className="atlas">
    <div className="atlas-frame" data-basemap={online ? "tianditu" : "none"}>
      <div className="atlas-pan" ref={canvas} role="group" aria-label="Photo map">
        {online && <TianDiTu token={token} w={w} h={h} view={view} onError={()=>setFailed(true)}/>}
        {points.map(({photo,id,x,y})=>{
          const crowded=points.some(p=>p.id!==id && Math.hypot(p.x-x,p.y-y)<32);
          const width=Array.from(photo.city).reduce((n,c)=>n+(c.charCodeAt(0)>255?14:8),18);
          const offset=width/2+14;
          const options=[[offset,0],[-offset,0],[0,-29],[0,29]];
          const label=options.map(([dx,dy])=>({x:x+dx,y:y+dy,w:width,h:26})).find(b=>
            b.x>b.w/2 && b.x<w-b.w/2 && b.y>14 && b.y<h-14 && !occupied.some(a=>overlaps(a,b)));
          if (label) occupied.push(label);
          return <button key={id} aria-label={photo.city+', '+photo.province}
            aria-pressed={selected===id} className="map-pin" data-crowded={crowded} style={{left:(x/w*100).toFixed(4)+'%',top:(y/h*100).toFixed(4)+'%',zIndex:1+priority(id)}}
            onPointerEnter={()=>setHover(id)} onPointerLeave={()=>setHover('')}
            onFocus={()=>setHover(id)} onBlur={()=>setHover('')}
            onClick={()=>select(photo.province,photo.city)}>
            {label && <span style={{left:'calc(50% + '+(label.x-x)+'px)',top:'calc(50% + '+(label.y-y)+'px)'}}>{photo.city}</span>}
          </button>;
        })}
      </div>
      <div className="map-tools">
        <button aria-label="Zoom in" onClick={()=>scale(1.6)}><Plus size={16}/></button>
        <button aria-label="Zoom out" onClick={()=>scale(1/1.6)}><Minus size={16}/></button>
        <button aria-label="Show all photos" title="Reset map and filters" onClick={()=>select('')}><Scan size={15}/></button>
      </div>
      <small>{online ? <a href="https://www.tianditu.gov.cn/" target="_blank" rel="noreferrer">天地图 · Tianditu</a> :
        failed ? <button onClick={()=>setFailed(false)}>Retry map</button> : 'City locations'} · <a href="https://www.geonames.org/" target="_blank" rel="noreferrer">GeoNames</a></small>
    </div>
    <button className="atlas-cover" onClick={()=>select(featured.province,featured.city)}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img alt="" src={featured.thumb}/>
      <span>{featured.city}</span>
    </button>
  </div>;
}
