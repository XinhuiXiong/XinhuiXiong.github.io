import {readFileSync} from 'node:fs';

type Point = [number, number];
type Candidate = {regions: string[]; point: Point};

function normalize(name:string) {
  return name.normalize('NFD').replace(/[\u0300-\u036f\s.'’_-]/g,'')
    .replace(/[省市]$/,'').toLowerCase();
}

// GeoNames cities15000, CC BY. Local subset ordered by descending population.
export function cityLookup(overrides:Record<string,Point> = {}) {
  const index = new Map<string,Candidate[]>();
  const countries = new Intl.DisplayNames(['en'], {type:'region'});
  for (const line of readFileSync('src/lib/cities.tsv','utf8').trim().split('\n')) {
    const [area,names,lat,lon] = line.split('\t');
    const regions = area.split('|');
    if (/^[A-Z]{2}$/.test(area)) regions.push(countries.of(area) || area);
    const entry:Candidate = {regions:regions.map(normalize),point:[Number(lat),Number(lon)]};
    for (const name of new Set(names.split('|').map(normalize))) {
      const matches = index.get(name) || [];
      matches.push(entry);
      index.set(name,matches);
    }
  }
  return (province:string,city:string):Point|undefined=>{
    const manual = overrides[province+'/'+city] ?? overrides[city];
    if (Array.isArray(manual)) return manual;
    const matches = index.get(normalize(city)) || [];
    const region = normalize(province);
    const local = matches.find(m=>m.regions.includes(region));
    if (local) return local.point;
    if (matches.length===1 && province===city) return matches[0].point;
  };
}
