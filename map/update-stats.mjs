// Adds new months to stats.js from the Nova Scotia Association of REALTORS monthly reports.
// Run by .github/workflows/market-stats.yml. By hand: npm install --no-save pdfjs-dist@6.5.438 && node map/update-stats.mjs
import {readFile, writeFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';

const PAGE='https://www.nsrealtors.ca/EN/Web/Public/Media/Housing-Statistics.aspx';
const FILE=new URL('./stats.js',import.meta.url);
const AREAS={'Halifax-Dartmouth':'halifax','Annapolis Valley':'valley','South Shore':'south','Yarmouth':'yarmouth','Northern Nova Scotia':'northern','Highland Region':'highland','Cape Breton':'capebreton'};
const IDS=Object.values(AREAS);
const NAMES=['January','February','March','April','May','June','July','August','September','October','November','December'];
const int=s=>Number(s.replace(/,/g,''));

// Report text in, {'2026-11':{active, all:[sold, price], halifax:[...], ...}} out, with a list of anything that looked wrong.
export function parse(text){
  const t=text.replace(/\s+/g,' '), months={}, problems=[];
  // Each month's story comes before its table, so its active listings figure sits between the last table and this one.
  const heads=[...t.matchAll(new RegExp(`Nova Scotia (${NAMES.join('|')}) (20\\d\\d) (YTD )?Residential Sales`,'g'))];
  let from=0;
  heads.forEach((h,i)=>{
    if(h[3])return;
    const key=`${h[2]}-${String(NAMES.indexOf(h[1])+1).padStart(2,'0')}`, story=t.slice(from,h.index), table=t.slice(h.index+h[0].length,heads[i+1]?.index);
    from=h.index;
    const row=name=>{const m=table.match(new RegExp(`${name} ([\\d,]+) -?[\\d.,]+ \\$([\\d,]+)`));return m&&[int(m[1]),int(m[2])]};
    const listed=[...story.matchAll(/Active residential listings numbered ([\d,]+) units on the market at the end of (\w+)/g)].filter(m=>m[2]===h[1]).at(-1);
    const month={active:listed&&int(listed[1]),all:row('(?<!Northern )Nova Scotia')};
    for(const [name,id] of Object.entries(AREAS))month[id]=row(name);
    const missing=Object.keys(month).filter(k=>!month[k]);
    if(missing.length)return problems.push(`${key}: could not read ${missing.join(', ')}`);
    const sold=IDS.reduce((n,id)=>n+month[id][0],0), price=IDS.reduce((n,id)=>n+month[id][0]*month[id][1],0)/sold;
    if(sold!==month.all[0]||Math.abs(price-month.all[1])>5)return problems.push(`${key}: areas give ${sold} sales at $${Math.round(price)}, the report says ${month.all.join(' at $')}`);
    if(months[key])return problems.push(`${key}: appears twice`);
    months[key]=month;
  });
  return {months,problems};
}

// One line per month, newest first, so each update is easy to read in the file's history.
export function format(all){
  const lines=Object.keys(all).sort().reverse().map(k=>{
    const {active,all:total,forSale}=all[k], m={active,all:total};
    for(const id of IDS)m[id]=all[k][id];
    if(forSale)m.forSale=forSale;
    return `${JSON.stringify(k)}:${JSON.stringify(m)}`;
  });
  return `// Monthly home sales behind the map, written by update-stats.mjs. Real published figures only.
// Source: Nova Scotia Association of REALTORS, MLS Statistical Report, ${PAGE}
// Each area is [homes sold, average price]. active is the homes for sale in all of Nova Scotia at the end of the month.
// The association doesn't publish homes for sale by area. To show your own permitted figures, add them to
// a month's line like this: ,"forSale":{"halifax":1234} and updates will keep them.
export const MONTHS={
${lines.join(',\n')}
};
`;
}

async function get(url){
  const r=await fetch(url,{headers:{'user-agent':'monthly-statistics-check'},signal:AbortSignal.timeout(60000)});
  if(!r.ok)throw new Error(`${r.status} from ${url}`);
  return r;
}

async function pdfText(data){
  const {getDocument}=await import('pdfjs-dist/legacy/build/pdf.mjs');
  const doc=await getDocument({data}).promise;
  let out='';
  for(let i=1;i<=doc.numPages;i++){
    let y=null;
    for(const item of (await (await doc.getPage(i)).getTextContent()).items){
      const at=Math.round(item.transform[5]);
      if(y!==null&&Math.abs(at-y)>3)out+='\n';
      y=at;out+=item.str;
    }
    out+='\n';
  }
  // Drop the banner repeated on each page, which can fall in the middle of a table.
  return out.replace(/Nova Scotia Association of REALTORS\s*®\s*MLS\s*®\s*Statistical Report\s/g,'');
}

async function main(){
  const html=await (await get(PAGE)).text();
  const links=[...new Set([...html.matchAll(/href="([^"]*stats\d{4}\.pdf)"/gi)].map(m=>new URL(m[1].replace(/&amp;/g,'&'),PAGE).href))]
    .filter(u=>/(^|\.)nsrealtors\.ca$/.test(new URL(u).hostname));
  if(!links.length)throw new Error('No reports are linked on the statistics page. Its layout may have changed.');
  const {MONTHS:old}=await import(FILE), all={...old}, problems=[];
  for(const url of links){
    const {months,problems:p}=parse(await pdfText(new Uint8Array(await (await get(url)).arrayBuffer())));
    const n=Object.keys(months).length;
    console.log(`${n} months read from ${url}`);
    if(!n)problems.push(`No months found in ${url}`);
    problems.push(...p);
    for(const [k,m] of Object.entries(months))all[k]=old[k]?.forSale?{...m,forSale:old[k].forSale}:m;
  }
  const text=format(all);
  if(text===await readFile(FILE,'utf8'))console.log('Nothing new. Latest month:',Object.keys(all).sort().at(-1));
  else{await writeFile(FILE,text);console.log('Updated stats.js. Latest month:',Object.keys(all).sort().at(-1))}
  // Good months are saved first. The run is still marked as failed so that someone looks.
  if(problems.length){console.error(problems.join('\n'));process.exitCode=1}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)await main();
