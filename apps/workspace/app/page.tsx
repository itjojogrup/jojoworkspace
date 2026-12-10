"use client";
import { useState } from "react";
const catalog = [
 ["hr","HR Management","Employee administration"],
 ["finance","Finance & Payroll","Payroll and financial records"],
 ["attendance","Attendance","Attendance and overtime"],
 ["operations","Operations","Daily reports and targets"],
 ["performance","Performance","KPI and evaluation"],
 ["training","Learning & Training","Competency and training"],
 ["recruitment","Recruitment","Candidate management"],
 ["self_service","Employee Self-Service","Employee portal"]
] as const;
type Mode = "manual"|"import"|"integrated"|"hybrid";
export default function Page(){
 const [active,setActive]=useState<string[]>(["hr","finance"]);
 const [mode,setMode]=useState<Mode>("manual");
 const attendance=active.includes("attendance");
 function toggle(id:string){
  setActive(old=>old.includes(id)?old.filter(x=>x!==id):[...old,id]);
  if(id==="attendance" && attendance && (mode==="integrated"||mode==="hybrid")) setMode("manual");
 }
 return <div className="shell"><aside><h2>Workspace<span>.</span></h2><small>PREVIEW</small><nav><p>Overview</p>{catalog.filter(([id])=>active.includes(id)).map(([id,name])=><p key={id}>{name}</p>)}<p className="selected">Module settings</p></nav></aside><main><header><small>SETTINGS / MODULES</small><h1>Configure your workspace.</h1><p>Aktifkan modul sesuai kebutuhan. Pengaturan ini hanya simulasi lokal, tidak menyimpan perubahan ke server.</p></header><section><div className="sectionHead"><h2>Available modules</h2><span>{active.length} / 8 active</span></div><div className="modules">{catalog.map(([id,name,desc])=><article key={id}><div><h3>{name}</h3><p>{desc}</p></div><button type="button" role="switch" aria-label={name} aria-checked={active.includes(id)} className={active.includes(id)?"on":"off"} onClick={()=>toggle(id)}><i/></button></article>)}</div></section>{active.includes("finance")&&<section><h2>Payroll input source</h2><p>Absensi bukan prasyarat penggajian manual.</p><label htmlFor="mode">Overtime data source</label><select id="mode" value={mode} onChange={e=>setMode(e.target.value as Mode)}><option value="manual">Manual input</option><option value="import">Excel import (planned)</option><option value="integrated" disabled={!attendance}>Attendance integration (planned)</option><option value="hybrid" disabled={!attendance}>Hybrid (planned)</option></select>{!attendance&&<p>Aktifkan Attendance untuk memilih integrasi.</p>}</section>}</main></div>
}
