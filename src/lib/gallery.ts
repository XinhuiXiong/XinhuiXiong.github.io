import {cityLookup} from './cityLocations';
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { parse } from 'exifr';
import { getPageConfig } from './content';

type GalleryConfig = {
  title: string;
  description?: string;
  locations: Record<string, [number, number]>;
};
export type Photo = {
  province: string;
  city: string;
  title: string;
  src: string;
  thumb: string;
  date?: string;
  credit?: {file: string; author: string; license: string};
};
export type GalleryData = GalleryConfig & {photos: Photo[]};

// Wikimedia Commons samples only appear until the first personal photo is added.
const samples = [
  ['Beijing','Temple of Heaven','heaven','Temple_of_Heaven_20160323_01.jpg','Shujianyang','by-sa/4.0'],
  ['Lanzhou','The Yellow River','river','Skyline_Lanzhou_August_2025.jpg','Megalizard29','by-sa/4.0'],
  ['Wuhan','Yellow Crane Tower','tower','Yellow_Crane_Tower,_2013_photo.jpg','Meraj Chhaya','by/2.0'],
  ['Xiangtan','Wan Pavilion','pavilion','Wan_Pavilion_(Light).jpg','Ddayzzz','by/4.0'],
  ['Beijing','Great Wall','wall','Peking_Grosse_Mauer-20071019-RM-114506.jpg','Reinhold Möller (Ermell)','by-sa/4.0'],
  ['Wuhan','Optics Valley Square','optics','Optics_Valley_Square_2021.jpg','Arnie97','by-sa/4.0'],
  ['Lanzhou','Zhongshan Bridge','bridge','Lanzhou_Zhongshan_Qiao_2013.12.28_17-26-24.jpg','Zhangzhugang','by-sa/3.0'],
];

export async function getGallery(offline = false): Promise<GalleryData> {
  const config = getPageConfig<GalleryConfig>('photography');
  if (!config) throw new Error('Missing content/photography.toml');
  const root = path.resolve('public/photos');
  const photos: Photo[] = [];
  async function readFolder(province: string, subfolder?: string) {
    const city = subfolder || province;
    const parts = subfolder ? [province, city] : [province];
    const folder = path.join(root, ...parts);
    for (const entry of fs.readdirSync(folder, {withFileTypes:true})) {
      if (entry.name.startsWith('.')) continue;
      if (entry.isDirectory() && !subfolder) {
        await readFolder(province, entry.name);
        continue;
      }
      if (!entry.isFile() || !/\.(jpe?g|png|webp|avif)$/i.test(entry.name)) continue;
      const stem = path.parse(entry.name).name;
      const prefix = stem.match(/^\d{4}-\d{2}-\d{2}/)?.[0];
      const file = path.join(folder, entry.name);
      const exif = await parse(file, {pick:['DateTimeOriginal'],reviveValues:false}).catch(()=>null);
      const date = prefix || String(exif?.DateTimeOriginal || '').match(/^\d{4}:\d{2}:\d{2}/)?.[0].replaceAll(':','-');
      photos.push({
        province, city, date, thumb:'',
        title:stem.slice(prefix?.length || 0).replace(/[_-]+/g,' ').trim() || city,
        src:'/photos/'+[...parts,entry.name].map(encodeURIComponent).join('/'),
      });
    }
  }
  if (fs.existsSync(root)) {
    for (const dir of fs.readdirSync(root, {withFileTypes:true})) {
      if (dir.isDirectory() && !dir.name.startsWith('.')) await readFolder(dir.name);
    }
    photos.sort((a,b)=>(b.date || '').localeCompare(a.date || ''));
  }
  if (!photos.length) {
    const provinces: Record<string,string> = {Lanzhou:'Gansu', Wuhan:'Hubei', Xiangtan:'Hunan'};
    for (const [city,title,key,file,author,license] of samples) {
      photos.push({province:provinces[city] || city,city,title,src:'/gallery-samples/'+key+'.webp',thumb:'',credit:{file,author,license}});
    }
  }
  for (const photo of photos) {
    const original = sharp(path.join('public',decodeURIComponent(photo.src))).rotate();
    const sized = async (width:number) => {
      const data = await original.clone().resize({width,height:width,fit:'inside',withoutEnlargement:true})
        .webp({quality:82}).toBuffer();
      return 'data:image/webp;base64,' + data.toString('base64');
    };
    photo.thumb = await sized(640);
    if (offline) photo.src = await sized(1600);
  }
  const lookup = cityLookup(config.locations);
  const locations:GalleryConfig['locations'] = {};
  const seen = new Set<string>();
  for (const {province,city} of photos) {
    const key = province+'/'+city;
    if (seen.has(key)) continue;
    seen.add(key);
    const point = lookup(province,city);
    if (point) locations[key] = point;
    else console.warn('Photography: no coordinates for '+key+'; check spelling or content/photography.toml');
  }
  return {...config,locations,photos};
}
