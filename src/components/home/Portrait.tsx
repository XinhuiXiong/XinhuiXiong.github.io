'use client';

import { useEffect, useState } from 'react';
import { Camera, X } from 'lucide-react';
import { useLocaleStore } from '@/lib/stores/localeStore';

function Silhouette() {
  return <svg viewBox="0 0 160 200" aria-hidden="true">
    <defs>
      <linearGradient id="portrait-paper" x2=".9" y2="1">
        <stop stopColor="#edf5f2"/><stop offset="1" stopColor="#b6d1cd"/>
      </linearGradient>
      <linearGradient id="portrait-ink" x2=".6" y2="1">
        <stop stopColor="#849e9e"/><stop offset="1" stopColor="#37575d"/>
      </linearGradient>
    </defs>
    <path fill="url(#portrait-paper)" d="M0 0h160v200H0z"/>
    <path fill="url(#portrait-ink)" d="M-2 205Q1 164 15 155Q23 148 51 139Q63 134 62 115Q54 108 51 92Q44 91 43 77Q42 70 46 70C37 37 59 22 81 22C104 22 121 38 114 70Q120 70 117 83Q114 94 109 92Q105 107 98 115Q96 132 109 139Q137 148 145 155Q159 164 162 205Z"/>
    <path fill="#1d3b44" opacity=".42" d="M-2 200Q1 151 48 140Q81 178 112 140Q159 151 162 200Z"/>
  </svg>;
}

export default function Portrait({src,name,preview}:{src:string;name:string;preview?:boolean}) {
  const zh = useLocaleStore(state => state.locale === 'zh');
  const [photo,setPhoto] = useState('');
  const [failed,setFailed] = useState(false);
  useEffect(() => () => {
    if (photo) URL.revokeObjectURL(photo);
  }, [photo]);

  const pick = zh ? '选择本机照片试放，不会上传' : 'Try a photo from this device, without uploading';
  const reset = zh ? '还原照片' : 'Reset photo';
  return <div className="portrait">
    {photo || src ?
      // The standalone preview also needs to render local blob URLs.
      // eslint-disable-next-line @next/next/no-img-element
      <img src={photo || src} alt={name} width="160" height="200"
           onError={() => { if (photo) { setPhoto(''); setFailed(true); } }}/> :
      <Silhouette/>}
    {preview && <>
      <label title={pick}>
        <input type="file" accept="image/jpeg,image/png,image/webp,image/avif" aria-label={pick}
          onChange={event => {
            const file = event.currentTarget.files?.[0];
            if (file) {
              setFailed(false);
              setPhoto(URL.createObjectURL(file));
              event.currentTarget.value = '';
            }
          }}/>
        <span><Camera aria-hidden="true"/></span>
      </label>
      {photo && <button type="button" title={reset} aria-label={reset} onClick={() => setPhoto('')}>
        <X aria-hidden="true"/>
      </button>}
      {failed && <small role="alert">{zh ? '请试试 JPG 或 PNG 照片' : 'Try a JPG or PNG file'}</small>}
    </>}
  </div>;
}
