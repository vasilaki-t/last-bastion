// Original compact vector portraits. These remain legible at 44px and do not need WebGL.
type Design = {
  sky:string; ground:string; tone:string; shadow:string; bright:string; coat:string; head:string; motif:string;
};
const designs: Record<string, Design> = {
  vera:{sky:'#672b24',ground:'#211921',tone:'#cc8d70',shadow:'#442824',bright:'#ffd57b',coat:'#ad503a',
    head:'<path fill="#361f20" d="M23 43 21 31Q24 13 45 15l11 9-2 12-8-15-12 4-1 19z"/><path fill="#ffd57b" d="m22 31 33-6 2 5-35 7z"/>',
    motif:'<path d="M63 70 76 28M71 35l7-11 1 13z"/><path d="M9 67h16m-16 6h12"/>'},
  sokol:{sky:'#29475a',ground:'#161923',tone:'#d6a784',shadow:'#49312e',bright:'#bcf4ff',coat:'#416c81',
    head:'<path fill="#243847" d="M16 47q-1-24 20-34 10-2 25 14l-4 12-9-11-17 3-4 12 5 16-9-3z"/><path stroke="#bcf4ff" d="m50 27 10 7"/>',
    motif:'<path d="M63 67q27-17 4-42m0 0-4 42m4-22 10-6M9 57l10-7m-9 16 9-6"/>'},
  niva:{sky:'#3d5a35',ground:'#1a2925',tone:'#d6a77e',shadow:'#563929',bright:'#f8e594',coat:'#52845c',
    head:'<path fill="#66442d" d="M20 50q-4-27 17-32 12-4 21 12l-3 12-7-15-10-1-8 8-3 13 2 16z"/><path stroke="#f8e594" d="m28 29-8-13 1-8m0 11-8-1m40 9 8-12 1-8m-2 13 8-4"/><circle fill="#f8e594" stroke="none" cx="54" cy="35" r="3"/>',
    motif:'<path d="M65 72l8-33m-1 12q-10-3-9-11 10 0 10 10m0 0q-1-10 9-12 0 9-9 12M13 59q4-9 11-8-1 8-11 8z"/>'},
  ravna:{sky:'#623641',ground:'#232034',tone:'#d5a18e',shadow:'#4d3034',bright:'#ffe0a3',coat:'#7d4458',
    head:'<path fill="#aab5c1" d="m20 31 4-12 11-2 6-8 8 8 9 4 2 15-10-6-11-1-10 4-2 15-8-3z"/><path fill="#ffe0a3" d="m37 16 5-8 6 9-5 10z"/>',
    motif:'<path d="m59 47 17-6 6 5v10q-4 11-13 16-8-6-10-14z"/><path d="M70 50v14m-5-8h10"/>'},
  mirra:{sky:'#245853',ground:'#132932',tone:'#c78260',shadow:'#553129',bright:'#8dfae8',coat:'#31766e',
    head:'<path fill="#34252a" d="M22 42q-8-20 12-26 17-7 26 10l-5 11-10-15-10 4-3 16-2 13z"/><path fill="#c98454" d="m23 31 37-9 1 5-38 9z"/><circle fill="#63cccf" stroke="#c98454" cx="36" cy="30" r="5"/><circle fill="#63cccf" stroke="#c98454" cx="50" cy="27" r="5"/>',
    motif:'<path d="m71 66 5-23-8 3 10-20-3 15 8-3zM8 58l8-5-2 8 7-3"/>'}
};
function svg(d:Design):string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 88 88">
  <defs><linearGradient id="sky" x2="0" y2="1"><stop stop-color="${d.sky}"/><stop offset="1" stop-color="${d.ground}"/></linearGradient>
  <linearGradient id="skin" x2="1" y2=".5"><stop stop-color="${d.tone}"/><stop offset="1" stop-color="${d.shadow}"/></linearGradient></defs>
  <rect x="1" y="1" width="86" height="86" rx="13" fill="url(#sky)" stroke="${d.bright}" stroke-opacity=".72" stroke-width="2"/>
  <circle cx="43" cy="39" r="29" fill="${d.bright}" opacity=".14"/><path d="M7 64 81 37M8 73l73-28" stroke="${d.bright}" opacity=".12" stroke-width="2"/>
  <path fill="${d.coat}" stroke="#17202a" stroke-width="2" d="M15 78q0-13 13-19l9-5h12l13 7q9 5 11 17z"/>
  <path fill="url(#skin)" stroke="${d.shadow}" stroke-width="1.5" d="M31 26q11-9 21-3l5 12-2 9 3 5-5 3-2 6-11 3-8-5-6-14 1-10z"/>
  <path d="m38 40 6-2m5-1 4-1m-8 15 6-1" fill="none" stroke="#251e25" stroke-width="1.6" stroke-linecap="round"/>
  <g stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${d.head}</g>
  <path d="M23 78 34 64l10 8 9-10 10 15" stroke="${d.bright}" stroke-opacity=".7" stroke-width="2.5" fill="none"/>
  <g fill="none" stroke="${d.bright}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">${d.motif}</g>
  </svg>`;
}
export const LATEST_HERO_ART: Readonly<Record<string,string>> = Object.fromEntries(Object.entries(designs).map(([id,design])=>
  [id,'data:image/svg+xml,'+encodeURIComponent(svg(design)).replace(/['()]/g,c=>'%'+c.charCodeAt(0).toString(16))]
));
