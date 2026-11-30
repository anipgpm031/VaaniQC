export type Command='repeat'|'correct'|'skip'|'stop'|'help'|'yes'|'no'|'unknown';

const commands:Record<Exclude<Command,'unknown'>,string[]>={repeat:['repeat','again','dobara','phir se','marupadi','thirumba','malli','மீண்டும்','మళ్లీ'],correct:['correct','change','edit','sahi karo','maattru','மாற்று','సరిచేయి'],skip:['skip','next','chhodo','விடு','వదిలేయి'],stop:['stop','ruk jao','niruthu','நிறுத்து','ఆపు'],help:['help','madad','udhavi','உதவி','సహాయం'],yes:['yes','haan','aama','avunu','theek','ठीक','ஆமாம்','అవును'],no:['no','nahi','illa','kaadu','இல்லை','కాదు']};

const nums:Record<string,number>={zero:0,oh:0,one:1,two:2,three:3,four:4,five:5,six:6,seven:7,eight:8,nine:9,ten:10,twenty:20,thirty:30,forty:40,fifty:50,ek:1,do:2,teen:3,char:4,chaar:4,paanch:5,chhe:6,saat:7,aath:8,nau:9,das:10,rendu:2,ondru:1,moondru:3,naalu:4,anju:5,aaru:6,ezhu:7,ettu:8,okati:1,moodu:3,naalugu:4,aidu:5,edu:7,enimidi:8};

export const normalize=(s:string)=>s.toLowerCase().replace(/[^\p{L}\p{N}.\s]/gu,' ').replace(/\s+/g,' ').trim();

export function levenshtein(a:string,b:string){const d=Array.from({length:a.length+1},(_,i)=>[i,...Array(b.length).fill(0)]);
for(let j=0;
j<=b.length;
j++)d[0][j]=j;
for(let i=1;
i<=a.length;
i++)for(let j=1;
j<=b.length;
j++)d[i][j]=Math.min(d[i-1][j]+1,d[i][j-1]+1,d[i-1][j-1]+(a[i-1]===b[j-1]?0:1));
return d[a.length][b.length];
}
export function parseCommand(s:string):Command{const n=normalize(s);
for(const[k,words]of Object.entries(commands))if(words.some(w=>n===normalize(w)||n.includes(normalize(w))))return k as Command;
return'unknown';
}
export function parseSurface(s:string):'PASS'|'FAIL'|null{const n=normalize(s);
if(['pass','ok','okay','theek','good','நல்லது','బాగుంది','ठीक'].some(x=>n.includes(normalize(x))))return'PASS';
if(['fail','kharab','खराब','சரியில்லை','బాగాలేదు'].some(x=>n.includes(normalize(x))))return'FAIL';
return null;
}
export function parseMeasurement(s:string):number|null{const n=normalize(s).replace(/\b(mm|millimeter|millimeters)\b/g,'').trim();
const m=n.match(/-?\d+(?:\.\d+)?/);
if(m)return Number(m[0]);
const a=n.split(' '),p=a.findIndex(x=>['point','dot','decimal'].includes(x));
if(p>0){const l=a.slice(0,p).map(x=>nums[x]),r=a.slice(p+1).map(x=>nums[x]);
if(l.length&&r.length&&[...l,...r].every(x=>x!==undefined&&x<10))return Number(l.join('')+'.'+r.join(''));
}let total='';
for(const w of a){if(nums[w]===undefined)continue;
total+=String(nums[w]);
}return total?Number(total):null;
}
