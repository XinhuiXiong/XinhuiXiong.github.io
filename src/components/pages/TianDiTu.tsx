import type {ZoomTransform} from 'd3-zoom';

const world=3600;

// Tianditu's _w matrix uses Web Mercator, origin at the north-west corner.
export function project(lat:number,lon:number) {
  const phi=Math.max(-85.05112878,Math.min(85.05112878,lat))*Math.PI/180;
  // Keep server and browser projections identical across math implementations.
  const y=-world*Math.asinh(Math.tan(phi))/(2*Math.PI);
  return {x:lon*10,y:Number(y.toFixed(8))};
}

type Props={token:string;view:ZoomTransform;w:number;h:number;onError:()=>void};

export default function TianDiTu({token,view,w,h,onError}:Props) {
  const pixels=world*view.k;
  const z=Math.max(1,Math.min(18,Math.round(Math.log2(pixels/256))));
  const count=2**z, side=pixels/count;
  const left=view.applyX(-world/2),top=view.applyY(-world/2);
  const tiles=[];
  for (let row=Math.max(0,Math.floor(-top/side));row<Math.min(count,Math.ceil((h-top)/side));row++) {
    for (let col=Math.max(0,Math.floor(-left/side));col<Math.min(count,Math.ceil((w-left)/side));col++) {
      const x=Math.round(left+col*side),y=Math.round(top+row*side);
      const width=Math.round(left+(col+1)*side)-x,height=Math.round(top+(row+1)*side)-y;
      const url='https://t'+((row+col)%8)+'.tianditu.gov.cn/vec_w/wmts?SERVICE=WMTS&REQUEST=GetTile&VERSION=1.0.0'+
        '&LAYER=vec&STYLE=default&TILEMATRIXSET=w&FORMAT=tiles&TILEMATRIX='+z+
        '&TILEROW='+row+'&TILECOL='+col+'&tk='+encodeURIComponent(token);
      // eslint-disable-next-line @next/next/no-img-element
      tiles.push(<img key={[z,row,col].join('/')} alt="" draggable={false} src={url}
        style={{left:x,top:y,width,height}} onError={onError}/>);
    }
  }
  return <div className="tdt-tiles" aria-hidden="true">{tiles}</div>;
}
