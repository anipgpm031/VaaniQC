export type Reading={id:string;
timestamp:string;
worker:string;
part:string;
parameter:string;
value:string|number;
unit:string;
status:'PASS'|'FAIL'|'UNRECORDED';
language:string;
transcript:string;
confidence:number;
queued?:boolean};

const DB='vaaniqc-local',STORE='readings';

function openDB():Promise<IDBDatabase>{return new Promise((resolve,reject)=>{const q=indexedDB.open(DB,1);
q.onupgradeneeded=()=>{if(!q.result.objectStoreNames.contains(STORE))q.result.createObjectStore(STORE,{keyPath:'id'});
};
q.onsuccess=()=>resolve(q.result);
q.onerror=()=>reject(q.error);
});
}
export async function saveReading(r:Reading){const d=await openDB();
return new Promise<void>((resolve,reject)=>{const t=d.transaction(STORE,'readwrite');
t.objectStore(STORE).put(r);
t.oncomplete=()=>resolve();
t.onerror=()=>reject(t.error);
});
}
export async function getReadings():Promise<Reading[]>{const d=await openDB();
return new Promise((resolve,reject)=>{const q=d.transaction(STORE).objectStore(STORE).getAll();
q.onsuccess=()=>resolve(q.result);
q.onerror=()=>reject(q.error);
});
}
export async function seedReadings(){let rows=await getReadings();
if(rows.length)return rows;
const people=['Ravi','Arun','Kavitha'];
for(let i=0;
i<40;
i++){const parameter=['Length','Hole Dia','Surface'][i%3],value=parameter==='Length'?(i===7?46.1:i===22?44.2:Number((44.8+(i%6)*.08).toFixed(1))):parameter==='Hole Dia'?(i===16?12.3:Number((11.95+(i%4)*.03).toFixed(2))):(i===29?'FAIL':'PASS');
const status=parameter==='Surface'?(value==='FAIL'?'FAIL':'PASS'):parameter==='Length'?(Number(value)<44.5||Number(value)>45.5?'FAIL':'PASS'):(Number(value)<11.9||Number(value)>12.1?'FAIL':'PASS');
rows.push({id:'seed-'+i,timestamp:new Date(Date.now()-(40-i)*720000).toISOString(),worker:people[i%3],part:'BR-204 Brake Bracket',parameter,value,unit:parameter==='Surface'?'':'mm',status,language:['hi-IN','ta-IN','te-IN'][i%3],transcript:String(value),confidence:.84});
}for(const r of rows)await saveReading(r);
return rows;
}
