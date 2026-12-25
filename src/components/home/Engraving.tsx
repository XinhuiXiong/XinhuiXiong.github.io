import { memo } from 'react';

// Orthographic projection of a rippled sheet. Each strip occludes the one behind it.
function sheet(phase:number) {
  const steps=36;
  const point = (u:number,v:number) => {
    const x = -125 + 508*u + 90*v;
    const y = 155 + 84*Math.cos((2.76*u+v+.12)*Math.PI+phase)*(.99-.46*u)
      + (v-.5)*110 - 42*Math.sin(1.83*u*Math.PI+phase);
    return x.toFixed(1)+' '+y.toFixed(1);
  };
  const row = (v:number) => Array.from({length:2*steps+1}, (_,i)=>point(i/(2*steps),v));
  let prev=row(0);
  return Array.from({length:steps}, (_,j)=>{
    const v=(j+1)/steps;
    const curr=row(v);
    const top='M'+curr.join('L');
    const fill=top+'L'+prev.slice().reverse().join('L')+'Z';
    const cross=curr.map((p,i)=> i%2 ? '' : 'M'+p+'L'+prev[i]).join('');
    const intensity=Math.round(8+67*Math.sin(Math.PI*v));
    prev=curr;
    return <g key={j}>
      <path d={fill} fill={`color-mix(in srgb, var(--sheet) ${intensity}%, var(--paper))`}/>
      <path d={top} stroke="var(--etch)" strokeWidth=".95" opacity=".83" fill="none"/>
      <path d={cross} stroke="var(--etch)" strokeWidth=".84" opacity=".62" fill="none"/>
    </g>;
  });
}

export default memo(function Engraving({compact = false}:{compact?:boolean}) {
  return (
    <div className="engraving" aria-hidden="true">
      {!compact && <svg viewBox="0 -24 445 338" preserveAspectRatio="none">{sheet(-1.06)}</svg>}
      <svg viewBox={compact ? '0 -24 380 338' : '0 -24 445 338'} preserveAspectRatio="none">{sheet(1.5)}</svg>
    </div>
  );
});
