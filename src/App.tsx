import React,{useEffect,useRef,useState}from'react';
import{Activity,AlertTriangle,Bell,CheckCircle2,ChevronRight,Download,Mic,MicOff,Play,Plus,Settings,ShieldCheck,Volume2,Wifi,WifiOff,X}from'lucide-react';
import{getReadings,saveReading,seedReadings,Reading}from'./db';
import{parseCommand,parseMeasurement,parseSurface}from'./voiceParser';

type Lang='hi-IN'|'ta-IN'|'te-IN'|'en-IN';
const languages:Record<Lang,string>={'hi-IN':'Hindi','ta-IN':'Tamil','te-IN':'Telugu','en-IN':'Indian English'};
const questions=['Length','Hole Dia','Surface'];
const specs=[{nominal:45,tol:.5,unit:'mm'},{nominal:12,tol:.1,unit:'mm'},{nominal:0,tol:0,unit:''}];
const workers=['Ravi','Arun','Kavitha'];
const prompt:Record<Lang,string>={'hi-IN':'BR-204 check due. Length?','ta-IN':'BR-204 சோதனை நேரம். நீளம்?','te-IN':'BR-204 తనిఖీ సమయం. పొడవు?','en-IN':'BR-204 check due. Length?'};

function say(s:string,l:Lang){if(!('speechSynthesis'in window))return;
window.speechSynthesis.cancel();
const u=new SpeechSynthesisUtterance(s);
u.lang=l;
window.speechSynthesis.speak(u);
}function id(){return crypto.randomUUID?.()||String(Date.now());
}
export default function App(){const[role,setRole]=useState<'Worker'|'Supervisor'>('Worker'),[lang,setLang]=useState<Lang>('hi-IN'),[worker,setWorker]=useState('Ravi'),[online,setOnline]=useState(true),[noisy,setNoisy]=useState(false),[phase,setPhase]=useState<'idle'|'listening'|'confirm'|'summary'>('idle'),[index,setIndex]=useState(0),[value,setValue]=useState(''),[transcript,setTranscript]=useState(''),[notice,setNotice]=useState(''),[attempts,setAttempts]=useState(0),[readings,setReadings]=useState<Reading[]>([]),[session,setSession]=useState<Reading[]>([]),[sim,setSim]=useState(''),[demo,setDemo]=useState(false),[demoStep,setDemoStep]=useState(0),[seconds,setSeconds]=useState(252),[showConfig,setShowConfig]=useState(false),[partName,setPartName]=useState('BR-204 Brake Bracket'),[frequency,setFrequency]=useState('Every 15 min or 50 units');
const rec=useRef<any>(null);

 useEffect(()=>{seedReadings().then(setReadings).catch(()=>setNotice('Local storage unavailable'));
},[]);
useEffect(()=>{if(phase!=='idle')return;
const t=setInterval(()=>setSeconds(x=>{if(x<=1){say(prompt[lang],lang);
setPhase('listening');
return 252;
}return x-1;
}),1000);
return()=>clearInterval(t);
},[phase,lang]);

 const persist=async(v:string,raw:string)=>{const spec=specs[index],status=index===2?(v==='PASS'?'PASS':'FAIL'):(Number(v)>=spec.nominal-spec.tol&&Number(v)<=spec.nominal+spec.tol?'PASS':'FAIL');
const row:Reading={id:id(),timestamp:new Date().toISOString(),worker,part:partName,parameter:questions[index],value:index===2?v:Number(v),unit:spec.unit,status,language:lang,transcript:raw,confidence:.9,queued:!online};
await saveReading(row);
const all=await getReadings();
setReadings(all);
setSession(s=>[...s,row]);
if(status==='FAIL'){setNotice(`${questions[index]} ${v}, out of tolerance. Limit ${spec.nominal-spec.tol} to ${spec.nominal+spec.tol}. Recheck or confirm?`);
say(`${questions[index]} ${v}, out of tolerance. Recheck or confirm?`,lang);
return;
}advance();
};

 const advance=()=>{if(index<2){setIndex(x=>x+1);
setValue('');
setPhase('listening');
setNotice('');
say(`${questions[index+1]}?`,lang);
}else{setPhase('summary');
say('All three logged. One out of spec.',lang);
}};

 const handle=(raw:string,confidence=.9)=>{setTranscript(raw);
const cmd=parseCommand(raw);
if(cmd==='repeat'){say(prompt[lang],lang);
return;
}if(cmd==='stop'){setPhase('idle');
return;
}if(cmd==='help'){setNotice('Commands: repeat, correct, skip, stop, help.');
return;
}if(cmd==='skip'){advance();
return;
}if(cmd==='no'){setPhase('listening');
setNotice('Please repeat this parameter.');
return;
}if(cmd==='yes'&&phase==='confirm'){persist(value,transcript);
return;
}if(noisy||confidence<.6){setAttempts(x=>x+1);
setNotice('Too noisy, please repeat.');
say('Too noisy, please repeat.',lang);
return;
}const v=index===2?parseSurface(raw):parseMeasurement(raw);
if(v===null){setNotice('Could not understand. Please repeat or use keypad.');
return;
}if(index!==2&&(Number(v)<specs[index].nominal*.2||Number(v)>specs[index].nominal*3)){setValue(String(v));
setPhase('confirm');
setNotice(`Did you mean ${index===0?'45.2':'12.0'}?`);
return;
}setValue(String(v));
setPhase('confirm');
say(`${questions[index]} ${v}. Correct?`,lang);
};

 const listen=()=>{setPhase('listening');
setNotice('');
const SR=(window as any).SpeechRecognition||(window as any).webkitSpeechRecognition;
if(!SR){setNotice('Speech recognition unavailable. Use Simulate speech.');
return;
}try{const r=new SR();
r.lang=lang;
r.interimResults=true;
r.onresult=(e:any)=>{let s='';
for(let i=e.resultIndex;
i<e.results.length;
i++)s+=e.results[i][0].transcript;
setTranscript(s);
if(e.results[e.results.length-1].isFinal)handle(s,e.results[e.results.length-1][0].confidence);
};
r.onerror=()=>setNotice('Mic unavailable. Use Simulate speech.');
r.start();
rec.current=r;
}catch{setNotice('Microphone could not start.');
}};

 const manual=(v:string)=>{setValue(v);
setTranscript('Manual keypad');
setPhase('confirm');
};
const finish=()=>{setPhase('idle');
setIndex(0);
setSession([]);
setAttempts(0);
setSeconds(252);
setNotice('Ready for next check.');
};

 const runDemo=()=>{setRole('Worker');
setLang('en-IN');
setDemo(true);
setDemoStep(0);
setIndex(0);
setSession([]);
setPhase('confirm');
setValue('45.2');
setTranscript('forty five point two');
setNotice('Demo step 1: confirm a valid measurement.');
};

 const advanceDemo=async()=>{if(demoStep===0){await persist('45.2','forty five point two');
setIndex(1);
setValue('12.3');
setTranscript('twelve point three');
setPhase('confirm');
setNotice('Demo step 2: out-of-spec value.');
}else if(demoStep===1){await persist('12.3','twelve point three');
setOnline(false);
setIndex(2);
setValue('PASS');
setTranscript('pass');
setPhase('confirm');
setNotice('Demo step 3: offline record queues locally.');
}else{await persist('PASS','pass');
setOnline(true);
setNotice('Synced ✓');
setPhase('summary');
setDemo(false);
}setDemoStep(x=>x+1);
};

 const exportCSV=()=>{const cols=['timestamp','worker','part','parameter','value','unit','status','language','transcript','confidence'];
const lines=[cols.join(','),...readings.map(r=>cols.map(k=>JSON.stringify((r as any)[k]??'')).join(','))];
const a=document.createElement('a');
a.href=URL.createObjectURL(new Blob([lines.join('\n')],{type:'text/csv'}));
a.download='vaaniqc-readings.csv';
a.click();
URL.revokeObjectURL(a.href);
};

 const fails=readings.filter(r=>r.status==='FAIL').length,passRate=readings.length?Math.round(readings.filter(r=>r.status==='PASS').length/readings.length*100):0,queued=readings.filter(r=>r.queued).length;

 return <div className="shell"><header className="top"><div className="brand"><div className="logo"><Activity/></div><div><b>VaaniQC</b><small>VOICE-FIRST QUALITY CONTROL</small></div></div><div className="top-right"><span className={online?'online':'offline'}>● {online?'Online':'Offline'}</span><button className="role" onClick={()=>setRole(role==='Worker'?'Supervisor':'Worker')}>{role} <ChevronRight size={15}/></button><button className="square" onClick={()=>setOnline(x=>!x)} title="Simulate network loss">{online?<Wifi/>:<WifiOff/>}</button></div></header>
 {role==='Worker'?<main className="worker"><div className="statusbar"><span>Language <select value={lang} onChange={e=>setLang(e.target.value as Lang)}>{Object.entries(languages).map(([k,v])=><option value={k}>{v}</option>)}</select></span><span>{online?'● Online':'● Offline'}</span><span className={noisy?'amber':''}>Noise: {noisy?'High':'Low'}</span><button className="link" onClick={()=>setNoisy(x=>!x)}>Toggle noise</button></div><section className="workcard"><div className="eyebrow">WORKER CHECK-IN <span className="dot"/> LIVE</div><div className="workhead"><div><h1>BR-204</h1><p>{partName} · {worker}</p></div><select value={worker} onChange={e=>setWorker(e.target.value)}>{workers.map(w=><option>{w}</option>)}</select></div>
 {phase==='idle'&&<div className="center"><div className="timer">{String(Math.floor(seconds/60)).padStart(2,'0')}:{String(seconds%60).padStart(2,'0')}</div><h2>Next check in</h2><p>We’ll prompt you when your next quality check is due.</p><button className="green big" onClick={listen}><Mic/> Start check now</button></div>}
 {phase==='listening'&&<div className="center"><div className="pulse"><Mic size={38}/></div><h2>{questions[index]}?</h2><p>Listening · {languages[lang]}</p><div className="transcript">{transcript||'Speak your measurement…'}</div><div className="noise-meter"><i style={{width:noisy?'94%':'20%'}}/></div><button className="light big" onClick={()=>{rec.current?.stop();
setPhase('idle');
}}><MicOff/> Stop listening</button></div>}
 {phase==='confirm'&&<div className="center"><div className="eyebrow">READ-BACK · {questions[index].toUpperCase()}</div><div className="bigvalue">{value}<small>{specs[index].unit}</small></div><h2>Is this correct?</h2><p>Heard: “{transcript}”</p><div className="actions"><button className="green big" onClick={()=>persist(value,transcript)}><CheckCircle2/> Yes / Confirm</button><button className="light big" onClick={()=>{setPhase('listening');
setValue('');
setNotice('Say the value again.');
}}>No / Re-enter</button></div>{notice&&<div className="notice">{notice}</div>}{index===2&&<div className="actions"><button className="manual" onClick={()=>manual('PASS')}>PASS</button><button className="manual" onClick={()=>manual('FAIL')}>FAIL</button></div>}</div>}
 {phase==='summary'&&<div className="center"><CheckCircle2 size={54} color="#16a34a"/><h2>Check recorded</h2><p>{session.length} readings logged · {session.filter(x=>x.status==='FAIL').length} out of spec</p><button className="green big" onClick={finish}>Done · Next check</button></div>}
 {notice&&phase!=='confirm'&&<div className="notice">{notice}</div>}<div className="simulator"><label>SIMULATE SPEECH <small>Demo without microphone</small></label><div className="simrow"><input value={sim} onChange={e=>setSim(e.target.value)} placeholder="e.g. forty five point two / 45.2 / pass"/><button onClick={()=>{handle(sim);
setSim('');
}}>Submit</button></div>{attempts>=2&&<div className="actions"><b className="amber">NOISY</b>{['45.2','12.0','PASS','FAIL'].map(v=><button className="manual" onClick={()=>manual(v)}>{v}</button>)}</div>}</div><div className="hint">Say: <b>repeat</b> · <b>correct</b> · <b>skip</b> · <b>stop</b> · <b>help</b></div><div className="footer"><button onClick={runDemo}><Play size={15}/> Demo mode</button><span>{queued} queued locally</span><button onClick={()=>say(prompt[lang],lang)}><Volume2 size={15}/> Repeat prompt</button></div>{demo&&<div className="demobar"><b>DEMO MODE · scripted Hinglish session</b><button onClick={advanceDemo}>Next demo step <ChevronRight size={15}/></button><button onClick={()=>{setDemo(false);
setOnline(true);
finish();
}}>Exit</button></div>}</section></main>:<main className="supervisor"><div className="pagehead"><div><div className="eyebrow">QUALITY CONTROL · SUPERVISOR</div><h1>Production quality overview</h1><p>{partName} · Live inspection activity</p></div><div className="actions"><button className="light" onClick={exportCSV}><Download/> Export CSV</button><button className="green" onClick={()=>setShowConfig(true)}><Plus/> Configure part</button></div></div><div className="kpis"><KPI label="Checks today" value={readings.length} icon={<CheckCircle2/>}/><KPI label="Pass rate" value={`${passRate}%`} icon={<ShieldCheck/>}/><KPI label="Out of spec" value={fails} icon={<AlertTriangle/>}/><KPI label="Active workers" value="3" icon={<Activity/>}/></div>{fails>=2?<div className="critical"><Bell/> CRITICAL – consider line hold</div>:fails===1?<div className="warning"><AlertTriangle/> Warning · 1 out-of-spec reading</div>:null}<div className="dashgrid"><section className="panel"><div className="panelhead"><div><h2>Length over time</h2><p>Control limits · 44.5–45.5 mm</p></div><span className="tag">BR-204</span></div><div className="chart"><div className="ucl">45.5 UCL</div><svg viewBox="0 0 600 190" preserveAspectRatio="none"><line x1="0" y1="25" x2="600" y2="25" stroke="#f59e0b" strokeDasharray="6 5"/><line x1="0" y1="165" x2="600" y2="165" stroke="#f59e0b" strokeDasharray="6 5"/><polyline fill="none" stroke="#16a34a" strokeWidth="3" points={readings.filter(r=>r.parameter==='Length').slice(-12).map((r,i,a)=>`${i*600/Math.max(a.length-1,1)},${165-(Number(r.value)-44)*110}`).join(' ')}/></svg><div className="lcl">44.5 LCL</div></div><p className="muted">Green line: recorded length · amber lines: control limits</p></section><section className="panel"><div className="panelhead"><div><h2>Part configuration</h2><p>Current inspection specifications</p></div><Settings/></div><b>{partName}</b><p className="muted">{frequency}</p>{questions.map((q,i)=><div className="param"><span>{q}</span><b>{i===2?'Pass / Fail':`${specs[i].nominal.toFixed(1)} ± ${specs[i].tol} ${specs[i].unit}`}</b></div>)}</section></div><section className="panel feed"><div className="panelhead"><div><h2>Live inspection feed</h2><p>Latest worker readings</p></div><span className="tag green-tag">● LIVE</span></div><div className="tablewrap"><table><thead><tr><th>Time</th><th>Worker</th><th>Parameter</th><th>Value</th><th>Status</th><th>Language</th></tr></thead><tbody>{readings.slice().reverse().slice(0,14).map(r=><tr className={r.status==='FAIL'?'badrow':''}><td>{new Date(r.timestamp).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'})}</td><td>{r.worker}</td><td>{r.parameter}</td><td>{r.value} {r.unit}</td><td><span className={r.status==='PASS'?'pass':'fail'}>{r.status}</span></td><td>{r.language}</td></tr>)}</tbody></table></div></section><section className="panel"><div className="panelhead"><div><h2>Missed checks</h2><p>Expected every 15 minutes or 50 units</p></div><span className="tag">Schedule monitor</span></div><p className="muted">No missed checks detected in this demo session.</p></section></main>}
 {showConfig&&<div className="overlay"><div className="modal"><button className="close" onClick={()=>setShowConfig(false)}><X/></button><h2>Configure part</h2><p>Changes apply immediately in this prototype.</p><label>Part name</label><input value={partName} onChange={e=>setPartName(e.target.value)}/><label>Inspection frequency</label><input value={frequency} onChange={e=>setFrequency(e.target.value)}/><button className="green save" onClick={()=>setShowConfig(false)}>Save configuration</button></div></div>}</div>}
function KPI({label,value,icon}:{label:string,value:any,icon:any}){return <div className="kpi"><div>{icon}</div><span>{label}<b>{value}</b></span></div>}
