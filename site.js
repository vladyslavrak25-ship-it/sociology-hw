/* Presentation only: reads committed CSVs, does not estimate new models. */
"use strict";
const files=["wave_summary","survey_inventory","cohort_flags","cohort_thresholds","cohort_decomposition","religiosity_gaps","muslim_profile_summary","selection_summary","gender_gaps","backcast_results","forecast_2036","scenario_points","sensitivity_analysis"];
const dims=["believing","belonging","attendance"];
const names={believing:"Believing",belonging:"Belonging",attendance:"Monthly attendance",muslim:"Muslim identity",daily_prayer:"Daily prayer",monthly_attendance:"Monthly attendance",daily_prayer_no_monthly_attendance:"Daily prayer without monthly attendance"};
const scenarios={stability:"Stability",gradual_secularization:"Gradual secularization",transformation_example:"Transformation"};
const scenarioText={stability:"Persistence: each dimension remains at its 2018 valid-response estimate.",gradual_secularization:"Continue the smallest admissible historical annual slope for each dimension (including zero).",transformation_example:"An illustrative divergence: stable affiliation, full-wave linear belief trend, continuation of the 2011–2018 attendance slope."};
const mainYears={believing:[2001,2011,2018],belonging:[2007,2011,2018],attendance:[1990,2001,2007,2011,2018],muslim:[2007,2011,2018],daily_prayer:[2011,2018]};
const $=id=>document.getElementById(id);
const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const fmt=(v,d=1)=>v===""||v==null||!Number.isFinite(+v)?"—":Number(v).toFixed(d);
const pct=(v,d=1)=>fmt(v,d)==="—"?"—":fmt(v,d)+"%";
const pp=v=>(+v>0?"+":"")+fmt(v,2)+" pp";
const int=v=>Number(v).toLocaleString("en-US");
const color=k=>"var(--"+k+")";
const parseCSV=text=>{
 const rows=[];let row=[],field="",quoted=false;
 const s=text.replace(/^\uFEFF/,"");
 for(let i=0;i<s.length;i++){const c=s[i];if(quoted){if(c==='"'&&s[i+1]==='"'){field+='"';i++;}else if(c==='"')quoted=false;else field+=c;}else if(c==='"')quoted=true;else if(c===","){row.push(field);field="";}else if(c==="\n"||c==="\r"){if(c==="\r"&&s[i+1]==="\n")i++;row.push(field);if(row.some(v=>v!==""))rows.push(row);row=[];field="";}else field+=c;}
 if(field!==""||row.length){row.push(field);rows.push(row);}if(quoted)throw Error("Unclosed CSV quote");
 const keys=rows.shift()||[];return rows.map((r,i)=>{if(r.length!==keys.length)throw Error("CSV row "+(i+2)+" has wrong field count");return Object.fromEntries(keys.map((k,j)=>[k,r[j]]));});
};
let D={},scenario="stability",ready=false;
function table(id,head,rows){$(id).innerHTML='<div class="table-wrap"><table><thead><tr>'+head.map(v=>'<th scope="col">'+esc(v)+'</th>').join("")+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+r.map((v,i)=>i===0?'<th scope="row">'+esc(v)+'</th>':'<td>'+esc(v)+'</td>').join("")+'</tr>').join("")+'</tbody></table></div>';}
function legend(id,entries){$(id).innerHTML=entries.map(([label,c])=>'<span><i class="swatch" style="background:'+esc(c)+'"></i>'+esc(label)+'</span>').join("");}
function base(id,h,label){let w=Math.max(280,Math.min(1050,$(id).clientWidth||720));return {w,h,body:"",label,id};}
function finish(s){$(s.id).innerHTML='<svg xmlns="http://www.w3.org/2000/svg" role="group" aria-label="'+esc(s.label)+'" viewBox="0 0 '+s.w+' '+s.h+'">'+s.body+'</svg>';}
const text=(x,y,v,attrs="")=>'<text x="'+x+'" y="'+y+'" '+attrs+'>'+esc(v)+'</text>';
const line=(x,y,x2,y2,attrs="")=>'<line x1="'+x+'" y1="'+y+'" x2="'+x2+'" y2="'+y2+'" '+attrs+'/>';
const tipAttrs=t=>'class="mark" tabindex="0" role="img" aria-label="'+esc(t)+'" data-tip="'+esc(t)+'"';
const dot=(x,y,c,t,open=false,r=6)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+(open?"var(--paper)":c)+'" stroke="'+(open?c:"var(--paper)")+'" stroke-width="2" '+tipAttrs(t)+'><title>'+esc(t)+'</title></circle>';
const bar=(x,y,w,h,c,t)=>'<rect x="'+x+'" y="'+y+'" width="'+Math.max(0,w)+'" height="'+h+'" rx="2" fill="'+c+'" '+(t?tipAttrs(t):"")+'>'+(t?'<title>'+esc(t)+'</title>':"")+'</rect>';
function axes(s,xt,yt,x,y,x0,x1,y0,y1){
 for(const t of yt){s.body+=line(x0,y(t),x1,y(t),'class="grid"')+text(x0-7,y(t)+4,t+"%",'class="axis" text-anchor="end"');}
 for(const t of xt)s.body+=text(x(t),y1+22,t,'class="axis" text-anchor="middle"');
}
function drawHistory(){let selected=$("history-dim").value,show=$("flagged").checked,ks=selected==="all"?dims:[selected];
 let rows=D.wave_summary.filter(r=>ks.includes(r.indicator)&&r.pct!==""&&(mainYears[r.indicator].includes(+r.S020)||show&&(+r.S020===1996||(+r.S020===2001&&["belonging","muslim"].includes(r.indicator)))));
 let s=base("history-chart",320,"Observed WVS values by year"),L=42,R=22,T=25,B=278,x=v=>L+(s.w-L-R)*(v-1990)/28,y=p=>B-(B-T)*p/100;
 axes(s,[1990,1996,2001,2007,2011,2018],[0,25,50,75,100],x,y,L,s.w-R,T,B);
 for(const k of ks){for(const r of rows.filter(q=>q.indicator===k)){let flagged=!mainYears[k].includes(+r.S020);s.body+=dot(x(+r.S020),y(+r.pct),color(k),names[k]+" · "+r.S020+": "+pct(r.pct,2)+"\nValid N="+int(r.n)+"; effective N="+fmt(r.effective_n,1)+"\nWVS wave summary"+(flagged?" · sensitivity only":""),flagged);}}
 finish(s);legend("history-legend",ks.map(k=>[names[k],color(k)]));table("history-table",["Dimension","Year","Percent","Valid N","Effective N","Use"],rows.map(r=>[names[r.indicator],r.S020,pct(r.pct,2),int(r.n),fmt(r.effective_n,1),mainYears[r.indicator].includes(+r.S020)?"Main / descriptive":"Sensitivity only"]));
}
function chooseCohort(){let k=$("cohort-dim").value,v=$("cohort-view").value,sel=$("cohort-choice"),previous=sel.value;
 let rows=D.cohort_flags.filter(r=>r.indicator===k),values=[...new Set(rows.map(r=>v==="compare"?+r.cohort:+r.year))].sort((a,b)=>a-b);
 sel.innerHTML=values.map(n=>'<option value="'+n+'">'+(v==="compare"?n+"–"+(n+9):n)+'</option>').join("");
 sel.value=values.includes(+previous)?previous:String(v==="compare"?(values.includes(1970)?1970:values.at(-1)):values.at(-1));$("cohort-choice-label").firstChild.nodeValue=v==="compare"?"Birth decade ":"Survey year ";cohort();
}
function cohort(){let k=$("cohort-dim").value,v=$("cohort-view").value,choice=+$("cohort-choice").value,t=$("threshold").value;
 let rows=D.cohort_flags.filter(r=>r.indicator===k&&+(v==="compare"?r.cohort:r.year)===choice&&r["eligible_"+t]==="true").sort((a,b)=>+(v==="compare"?a.year:a.cohort)-+(v==="compare"?b.year:b.cohort));
 let s=base("cohort-chart",310,"Eligible cohort observations"),L=40,R=24,T=25,B=265;
 if(!rows.length){$(s.id).innerHTML='<p class="notice">No cells meet both N thresholds for this selection.</p>';table("cohort-table",["Year","Birth decade","Percent","Valid N","Effective N"],[]);return;}
 let xx=rows.map(r=>+(v==="compare"?r.year:r.cohort)),lo=Math.min(...xx),hi=Math.max(...xx),x=n=>lo===hi?(L+s.w-R)/2:L+(s.w-L-R)*(n-lo)/(hi-lo),y=n=>B-(B-T)*n/100;
 let ticks=xx.length>6?xx.filter((_,i)=>i%2===0||i===xx.length-1):xx;
 axes(s,ticks,[0,25,50,75,100],x,y,L,s.w-R,T,B);
 for(const r of rows){let a=+(v==="compare"?r.year:r.cohort);s.body+=dot(x(a),y(+r.pct),color(k),names[k]+" · "+r.cohort+"s in "+r.year+": "+pct(r.pct,2)+"\nValid N="+int(r.n)+"; effective N="+fmt(r.effective_n,1)+"\nWVS cohort flags");}
 finish(s);table("cohort-table",["Year","Birth decade","Percent","Valid N","Effective N"],rows.map(r=>[r.year,r.cohort+"s",pct(r.pct,2),int(r.n),fmt(r.effective_n,1)]));
}
function decomp(){let group=$("grouping").value,rows=D.cohort_decomposition.filter(r=>r.grouping===group),keys=["composition_pp","within_cohort_pp","new_cohort_pp","exit_cohort_pp"],labels=["Composition","Within cohort","Entry","Exit"];
 let s=base("decomp-chart",360,"Kitagawa decomposition in percentage points"),L=s.w<480?96:158,R=30,mid=L+(s.w-L-R)/2,scale=(s.w-L-R)/20;
 s.body+=line(mid,24,mid,322,'stroke="var(--muted)" stroke-dasharray="3 3"');
 for(const [i,r] of rows.entries()){let top=34+i*102;s.body+=text(4,top,names[r.indicator],'font-size="13" font-weight="700"');for(const [j,k] of keys.entries()){let n=+r[k],y=top+8+j*17;s.body+=text(L-6,y+11,labels[j],'class="axis" text-anchor="end"');s.body+=bar(n<0?mid+n*scale:mid,y,Math.abs(n)*scale,11,color(r.indicator),names[r.indicator]+" · "+labels[j]+": "+pp(n)+"\nCohort decomposition, "+group);if(n===0)s.body+=dot(mid,y+5,color(r.indicator),names[r.indicator]+" · "+labels[j]+": 0 pp",true,3);}}
 for(const t of [-10,-5,0,5,10])s.body+=text(mid+t*scale,346,t,'class="axis" text-anchor="middle"');finish(s);
 table("decomp-table",["Dimension","Composition","Within cohort","Entry","Exit","Total"],rows.map(r=>[names[r.indicator],...keys.map(k=>pp(r[k])),pp(r.total_pp)]));
}
function profiles(){let rows=D.muslim_profile_summary,keys=["believes_and_no_monthly_attendance_pct","believes_and_monthly_attendance_pct","no_belief_pct"],labels=["Believes, attends less than monthly","Believes, attends monthly","Does not believe"],cs=["#526b80","#2563eb","#0f766e"];
 $("profiles-chart").innerHTML=rows.map(r=>'<div class="profile-row"><div class="profile-label"><span>'+esc(r.year)+'</span><span>Complete Muslim N = '+int(r.muslim_complete_n)+'</span></div><div class="stack">'+keys.map((k,i)=>{let t=labels[i]+": "+pct(r[k],2)+"\nMuslim complete N="+int(r.muslim_complete_n)+"; "+r.year;return '<span tabindex="0" role="img" aria-label="'+esc(t)+'" data-tip="'+esc(t)+'" style="width:'+Number(r[k])+'%;background:'+cs[i]+'">'+(+r[k]>=13?'<small>'+pct(r[k])+'</small>':"")+'</span>';}).join("")+'</div><div class="profile-key">Does not believe: '+pct(r.no_belief_pct,2)+'</div></div>').join("")+'<div class="legend">'+labels.map((x,i)=>'<span><i class="swatch" style="background:'+cs[i]+'"></i>'+esc(x)+'</span>').join("")+'</div>';
 table("profiles-table",["Year","Complete Muslim N",...labels],rows.map(r=>[r.year,int(r.muslim_complete_n),...keys.map(k=>pct(r[k],2))]));
}
function gender(){let year=$("gender-year").value,rows=D.gender_gaps.filter(r=>r.year===year),s=base("gender-chart",312,"Paired religious practice by recorded sex"),L=65,R=44,scale=(s.w-L-R)/100;
 for(const [i,r] of rows.entries()){let y=22+i*95;let label=r.indicator==="daily_prayer_no_monthly_attendance"?"Daily prayer, no monthly attendance":names[r.indicator];s.body+=text(4,y,label,'font-weight="700" font-size="13"');
 for(const [j,sex] of ["male","female"].entries()){let p=+r[sex+"_pct"],yy=y+10+j*27,t=(sex==="male"?"Men":"Women")+" · "+label+": "+pct(p,2)+"\nPaired N="+int(r[sex+"_n"])+"; "+year+"; WVS";s.body+=text(L-7,yy+13,sex==="male"?"Men":"Women",'class="axis" text-anchor="end"')+bar(L,yy,p*scale,18,color(sex==="male"?"men":"women"),t)+text(L+p*scale+5,yy+13,pct(p),'font-size="12"');}}
 finish(s);$("gender-note").textContent="Paired valid responses: men "+int(rows[0].male_n)+", women "+int(rows[0].female_n)+".";
 table("gender-table",["Measure","Men","Women","Men − women"],rows.map(r=>[names[r.indicator],pct(r.male_pct,2),pct(r.female_pct,2),pp(r.male_minus_female_pp)]));
}
function back(){let s=base("back-chart",275,"Mean absolute retrospective forecast errors"),L=100,R=42,scale=(s.w-L-R)/6;
 for(const [i,r] of D.forecast_2036.entries()){let y=20+i*82;s.body+=text(4,y,names[r.indicator],'font-weight="700" font-size="13"');
 for(const [j,k] of ["persistence","linear"].entries()){let n=+r["mae_"+k+"_pp"],yy=y+10+j*25;s.body+=text(L-6,yy+13,k==='persistence'?"Persistence":"Linear",'class="axis" text-anchor="end"')+bar(L,yy,n*scale,16,j?"var(--muted)":color(r.indicator),names[r.indicator]+" · "+k+" MAE: "+fmt(n,2)+" pp") +text(L+n*scale+5,yy+13,fmt(n,2),'font-size="12"');}}
 finish(s);table("back-table",["Dimension","Train","Test","Model","Prediction","Observed","Abs. error (pp)","Raw prediction"],D.backcast_results.map(r=>[names[r.indicator],r.training_years.replace(/;/g,", "),r.test_year,r.model,pct(r.prediction_pct,2),pct(r.observed_pct,2),fmt(r.absolute_error_pp,2),pct(r.unbounded_pct,2)]));
}
function forecast(){let s=base("scenario-chart",320,"2018 observations and selected 2036 scenario"),L=24,R=32,x=p=>L+(s.w-L-R)*p/100;
 $("scenario-description").textContent=scenarioText[scenario];document.querySelectorAll("[data-scenario]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.scenario===scenario)));
 for(const [i,r] of D.forecast_2036.entries()){let p=+D.scenario_points.find(q=>q.indicator===r.indicator&&q.scenario===scenario).pct_2036,y=48+i*87,c=color(r.indicator),observed=+r.central_pct;s.body+=text(4,y-23,names[r.indicator],'font-size="13" font-weight="700"')+text(s.w-4,y-23,pct(p),'text-anchor="end" font-size="17" font-weight="750"');
 s.body+=line(x(0),y,x(100),y,'stroke="var(--grid)" stroke-width="8" stroke-linecap="round"')+line(x(+r.lower_scenario_pct),y,x(+r.upper_scenario_pct),y,'stroke="'+c+'" stroke-opacity=".30" stroke-width="18" stroke-linecap="round"')+line(x(observed),y+9,x(p),y-9,'stroke="'+c+'" stroke-dasharray="3 3"');
 s.body+=dot(x(observed),y+9,c,"Observed 2018: "+pct(observed,2)+"\nValid N="+int(r.latest_valid_n)+"; WVS",true,5)+dot(x(p),y-9,c,"2036 "+scenarios[scenario]+": "+pct(p,2)+"\nConditional scenario; no future sample",false,6);
 s.body+=text(4,y+33,"Envelope "+pct(r.lower_scenario_pct)+" – "+pct(r.upper_scenario_pct),'class="axis"');}
 for(const p of [0,25,50,75,100])s.body+=text(x(p),302,p+"%",'class="axis" text-anchor="middle"');finish(s);
 table("scenario-table",["Dimension",...Object.values(scenarios)],dims.map(k=>[names[k],...Object.keys(scenarios).map(q=>pct(D.scenario_points.find(r=>r.indicator===k&&r.scenario===q).pct_2036,2))]));
}
function ranges(){let k=$("range-dim").value,r=D.forecast_2036.find(q=>q.indicator===k),s=base("range-chart",210,"Scenario envelope construction for "+names[k]),L=21,R=23,x=p=>L+(s.w-L-R)*p/100,c=color(k);
 const bands=[["Candidate forecasts",+r.candidate_min_pct,+r.candidate_max_pct],["With historical error",Math.max(0,+r.candidate_min_pct-+r.backcast_stress_pp),Math.min(100,+r.candidate_max_pct+ +r.backcast_stress_pp)],["Final: add missingness shifts",+r.lower_scenario_pct,+r.upper_scenario_pct]];
 for(const [i,[label,a,b]] of bands.entries()){let y=36+i*55;s.body+=text(3,y-14,label,'font-size="' +(s.w<480?11:13)+'" font-weight="700"')+text(s.w-3,y-14,fmt(a,1)+"–"+pct(b),'text-anchor="end" class="axis"')+line(x(0),y,x(100),y,'stroke="var(--grid)" stroke-width="8" stroke-linecap="round"')+bar(x(a),y-6,x(b)-x(a),12,c,label+": "+pct(a,2)+" to "+pct(b,2));}
 for(const p of [0,25,50,75,100])s.body+=text(x(p),200,p+"%",'class="axis" text-anchor="middle"');finish(s);
 $("range-formula").textContent="Lower = max(0, "+fmt(r.candidate_min_pct,3)+" − "+fmt(r.backcast_stress_pp,3)+" − "+fmt(r.missing_lower_shift_pp,3)+") = "+pct(r.lower_scenario_pct,2)+". Upper = min(100, "+fmt(r.candidate_max_pct,3)+" + "+fmt(r.backcast_stress_pp,3)+" + "+fmt(r.missing_upper_shift_pp,3)+") = "+pct(r.upper_scenario_pct,2)+".";
 table("range-table",["Component","Value"],[["Candidate minimum",pct(r.candidate_min_pct,3)],["Candidate maximum",pct(r.candidate_max_pct,3)],["Maximum back-cast absolute error",fmt(r.backcast_stress_pp,3)+" pp"],["Missingness downward shift",fmt(r.missing_lower_shift_pp,3)+" pp"],["Missingness upward shift",fmt(r.missing_upper_shift_pp,3)+" pp"],["2018 valid / positive / missing N",[r.latest_valid_n,r.latest_yes_n,r.latest_missing_n].map(int).join(" / ")],["2018 all-adult extreme bounds",pct(r.latest_all_adults_lower_pct,2)+" – "+pct(r.latest_all_adults_upper_pct,2)],["Unclipped lower / upper",pct(r.unclipped_lower_pct,3)+" / "+pct(r.unclipped_upper_pct,3)],["Final lower / upper",pct(r.lower_scenario_pct,2)+" / "+pct(r.upper_scenario_pct,2)]]);
 table("sensitivity-table",["Variant","Model","Waves","2036 point","Unclipped"],D.sensitivity_analysis.filter(q=>q.indicator===k).map(q=>[q.variant.replace(/_/g," "),q.model,q.n_waves,pct(q.forecast_pct,2),pct(q.unbounded_pct,2)]));
}
function staticData(){
 $("hero-stats").innerHTML=D.forecast_2036.map(r=>'<div class="stat '+esc(r.indicator)+'"><span>'+esc(names[r.indicator])+'</span><strong>'+pct(r.central_pct)+'</strong><small>Scenario range '+pct(r.lower_scenario_pct)+'–'+pct(r.upper_scenario_pct)+'</small></div>').join("");
 const N=D.survey_inventory.reduce((a,r)=>a+ +r.n,0),adults=D.survey_inventory.reduce((a,r)=>a+ +r.n_age_18plus,0);
 $("audit-stats").innerHTML=[[int(N),"All records"],[int(adults),"Adults"],[D.survey_inventory.length,"Survey waves"]].map(([n,t])=>'<div class="panel"><span class="metric">'+esc(n)+'</span><span class="label">'+esc(t)+'</span></div>').join("");
 table("inventory",["Year","Records","Adults","Role"],D.survey_inventory.map(r=>[r.S020,int(r.n),int(r.n_age_18plus),r.S020==="1996"?"Sensitivity only":"Variable-specific eligibility"]));
 table("gap-table",["Year","Belief − attendance","Affiliation − attendance","Affiliation − belief"],D.religiosity_gaps.map(r=>[r.year,pp(r.belief_minus_attendance_pp),pp(r.affiliation_minus_attendance_pp),pp(r.affiliation_minus_belief_pp)]));
 table("selection-table",["F025","Adults","Complete","Missing belief","Missing attendance","Both missing"],D.selection_summary.map(r=>[r.F025_code,r.n_adult,r.complete,r.missing_belief,r.missing_attendance,r.both_missing]));
 const wave=(k,y)=>+D.wave_summary.find(r=>r.indicator===k&&+r.S020===y).pct;
 $("history-change").innerHTML='<p><strong>2011–2018:</strong> '+[...dims,"muslim","daily_prayer"].map(k=>esc(names[k])+": "+pp(wave(k,2018)-wave(k,2011))).join("; ")+'. These are observed descriptive changes, not significance tests.</p>';
 let g=D.gender_gaps.find(r=>r.year==="2018"&&r.indicator==="monthly_attendance"),pr=D.gender_gaps.find(r=>r.year==="2018"&&r.indicator==="daily_prayer");
 $("gender-finding").textContent="In 2018, men led monthly attendance by "+fmt(g.male_minus_female_pp,1)+" points, while women led daily prayer by "+fmt(-pr.male_minus_female_pp,1)+" points.";
}
function render(){drawHistory();cohort();decomp();gender();back();forecast();ranges();}
async function init(){
 try{const a=await Promise.all(files.map(async k=>{let r=await fetch("results/"+k+".csv");if(!r.ok)throw Error(k+" ("+r.status+")");return [k,parseCSV(await r.text())];}));D=Object.fromEntries(a);staticData();chooseCohort();profiles();render();ready=true;$("load-status").textContent="";}
 catch(e){$("load-status").textContent="Interactive data could not be loaded: "+e.message+". Use GitHub Pages or a local HTTP server; the repository retains all source tables.";console.error(e);}
 try{let r=await fetch("SCENARIO.md");if(!r.ok)throw Error("Scenario unavailable");let t=await r.text();$("scenario-text").innerHTML=t.trim().split(/\r?\n\s*\r?\n/).filter(p=>!p.startsWith("# ")).map(p=>"<p>"+esc(p).replace(/\*\*([^*]+)\*\*/g,"<strong>$1</strong>")+"</p>").join("");}catch(e){/* existing link remains */}
}
function setTheme(t){if(t==="auto")document.documentElement.removeAttribute("data-theme");else document.documentElement.setAttribute("data-theme",t);$("theme").textContent="Theme: "+t;$("theme").dataset.theme=t;try{localStorage.setItem("religion-theme",t)}catch(e){}}
function setup(){
 let stored="auto";try{stored=localStorage.getItem("religion-theme")||"auto"}catch(e){}setTheme(["auto","light","dark"].includes(stored)?stored:"auto");
 $("theme").addEventListener("click",()=>{const a=["auto","light","dark"];setTheme(a[(a.indexOf($("theme").dataset.theme)+1)%3]);});
 $("print").addEventListener("click",()=>window.print());let previouslyOpen=[];window.addEventListener("beforeprint",()=>{previouslyOpen=[...document.querySelectorAll("details")].filter(d=>d.open);document.querySelectorAll("details").forEach(d=>d.open=true);});window.addEventListener("afterprint",()=>document.querySelectorAll("details").forEach(d=>d.open=previouslyOpen.includes(d)));
 const listen=(id,fn)=>$(id).addEventListener("change",()=>{if(ready)fn()});
 listen("history-dim",drawHistory);listen("flagged",drawHistory);listen("cohort-dim",chooseCohort);listen("cohort-view",chooseCohort);listen("cohort-choice",cohort);listen("threshold",cohort);listen("grouping",decomp);listen("gender-year",gender);listen("range-dim",ranges);
 $("scenario-controls").addEventListener("click",e=>{let b=e.target.closest("[data-scenario]");if(b&&ready){scenario=b.dataset.scenario;forecast();}});
 const tip=$("tooltip");function show(el,x,y){tip.textContent=el.dataset.tip;tip.hidden=false;const r=tip.getBoundingClientRect();tip.style.left=Math.max(4,Math.min(innerWidth-r.width-4,x+12))+"px";tip.style.top=Math.max(4,Math.min(innerHeight-r.height-4,y+12))+"px";}
 document.addEventListener("pointerover",e=>{let a=e.target.closest("[data-tip]");if(a)show(a,e.clientX,e.clientY);});document.addEventListener("pointerout",e=>{if(e.target.closest("[data-tip]"))tip.hidden=true;});document.addEventListener("focusin",e=>{let a=e.target.closest("[data-tip]");if(a){let r=a.getBoundingClientRect();show(a,r.left,r.bottom);}});document.addEventListener("focusout",e=>{if(e.target.closest("[data-tip]"))tip.hidden=true;});document.addEventListener("click",e=>{let a=e.target.closest("[data-tip]");if(a)show(a,e.clientX,e.clientY);else tip.hidden=true;});document.addEventListener("keydown",e=>{if(e.key==="Escape")tip.hidden=true;});
 const sections=[...document.querySelectorAll("main section")],links=[...$("nav").querySelectorAll("a")];let active="";function progress(){let h=document.documentElement,p=Math.min(100,Math.max(0,100*h.scrollTop/Math.max(1,h.scrollHeight-h.clientHeight)));$("progress").style.width=p+"%";$("progress").setAttribute("aria-valuenow",String(Math.round(p)));let id=sections.filter(s=>s.getBoundingClientRect().top<150).at(-1)?.id||"question";if(id!==active){active=id;for(const l of links){if(l.hash==="#"+id){l.setAttribute("aria-current","location");if(l.offsetLeft< $("nav").scrollLeft||l.offsetLeft+l.offsetWidth>$("nav").scrollLeft+$("nav").clientWidth)$("nav").scrollLeft=l.offsetLeft-16;}else l.removeAttribute("aria-current");}}}
 window.addEventListener("scroll",progress,{passive:true});let timer;window.addEventListener("resize",()=>{clearTimeout(timer);timer=setTimeout(()=>{if(ready)render();progress();},120);});progress();init();
}
if(typeof document!=="undefined")setup();
