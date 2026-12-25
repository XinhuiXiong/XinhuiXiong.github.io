import {useMessages} from '@/lib/i18n/useMessages';

function playSketch(item: HTMLLIElement) {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  item.querySelectorAll<SVGAnimationElement>('animate, animateMotion')
    .forEach(animation => animation.beginElement?.());
}

function Sketch({index}:{index:number}){
  const grid=[-2,-1,0,1,2];
  return <svg viewBox="0 0 44 34" fill="none" stroke="currentColor" strokeWidth="1.28" aria-hidden="true">
    {/* Align the artwork's center with (22, 17) without resizing the SVG box. */}
    {index===0?<g transform="translate(22 17) scale(1.08) translate(-21.5 -14.3)">
      {grid.map(i=><path key={i} d={`M${8+i*2} ${8+i*2.8}q14 23 27 3`}/>)}
      {[0,.25,.5,.75,1].map(t=><path key={t} d={`M${4+28*t-t*t} ${2.4+46*t-43*t*t}l8 11.2`}/>)}
      <circle r="3.5" fill="var(--turquoise)" stroke="var(--ink)" opacity="0">
        <animateMotion begin="indefinite" dur="800ms" path="M8 8q14 23 27 3"/>
        <animate begin="indefinite" attributeName="opacity" dur="800ms"
          values="0;1;1;0" keyTimes="0;.09;.86;1"/>
      </circle>
    </g>:index===1?<g transform="translate(22 17) scale(.95) translate(-22 -17)">
      <path d="M7 4H4v26h3M37 4h3v26h-3"/>
      {[10,21,32].map(x=>[9,17,25].map(y=><rect key={x+'-'+y} x={x-2} y={y-2} width="5" height="4" fill={x===10||y===9?'currentColor':'none'}/>))}
      {/* Highlight one column and one row, then their outer product. */}
      <g>{[10,21,32].map((x,col)=>[9,17,25].map((y,row)=>(
        <rect key={x+'-'+y} x={x-2} y={y-2} width="5" height="4"
          fill="var(--turquoise)" stroke="var(--jade)" opacity="0">
          <animate begin="indefinite" attributeName="opacity" dur="800ms" values={
            col===0 ? '0;1;1;1;1;0' : row===0 ? '0;0;1;1;1;0' : '0;0;0;0;1;0'
          }/>
        </rect>
      )))}</g>
    </g>:<g>
      <path d="M2 4Q18 49 42 5" strokeWidth="1.7"/>
      <path strokeDasharray="3 2" d="M12 33.8 41 14.45"/>
      <circle cx="25.43" cy="24.84" r="2.6" fill="currentColor"/>
    </g>}
  </svg>;
}

export default function Interests({items,inline=false}:{items:string[];inline?:boolean}) {
  const m=useMessages();
  const entries=items.map((label,i)=>(
    <li key={label}
      onPointerEnter={event => { if (event.pointerType !== 'touch') playSketch(event.currentTarget); }}
      onPointerUp={event => { if (event.pointerType === 'touch') playSketch(event.currentTarget); }}>
      <Sketch index={i}/>{label}
    </li>
  ));
  if (inline) return <ul className="research-tags" aria-label={m.profile.researchInterests}>{entries}</ul>;
  return <section className="interests">
    <h2>{m.profile.researchInterests}</h2>
    <ul>{entries}</ul>
  </section>;
}
