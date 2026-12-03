// Reproduce all final aggregate calculations and charts using Node.js 18+.
// Run from the repository root: node final_analysis.js
function analyze(data){
 const parse=t=>{let [head,...lines]=t.trim().split(/\r?\n/);let k=head.split(",");return lines.filter(Boolean).map(l=>Object.fromEntries(l.split(",").map((v,i)=>[k[i],v])));};
 const W=parse(data.wave_summary), C=parse(data.cohort_summary), S=parse(data.selection_2018), G=parse(data.gender_paired), P=parse(data.muslim_profiles), A=parse(data.survey_inventory), V=parse(data.variable_availability), Q=parse(data.weight_audit), E=parse(data.pew_published_benchmarks);
 const years={believing:[2001,2011,2018],belonging:[2007,2011,2018],attendance:[1990,2001,2007,2011,2018]}, labels={believing:"Believing",belonging:"Belonging",attendance:"Monthly attendance"}, colors={believing:"#2563eb",belonging:"#0f766e",attendance:"#b45309"};
 const sum=a=>a.reduce((s,x)=>s+x,0),mean=a=>sum(a)/a.length,clip=x=>Math.max(0,Math.min(100,x)),fmt=x=>x.toFixed(1),assert=(b,s)=>{if(!b)throw Error(s)};
 const pts=(v,ys)=>{let a=W.filter(z=>z.indicator===v&&ys.includes(+z.S020)&&z.pct!=="").map(z=>({y:+z.S020,p:+z.pct,n:+z.n,eff:+z.effective_n})).sort((a,b)=>a.y-b.y);assert(a.length===ys.length,"Missing wave "+v);return a;};
 function trend(a,t){const x=mean(a.map(z=>z.y)),y=mean(a.map(z=>z.p));return y+(t-x)*sum(a.map(z=>(z.y-x)*(z.p-y)))/sum(a.map(z=>(z.y-x)**2));}
 const back=[],forecast=[],sensitivity=[],scenarios=[],thresholds=[],cohortflags=[],gaps=[],profiles=[],selection=[],decomp=[],bench=[],checks=[],gendergaps=[];
 const count=(f)=>sum(S.filter(f).map(r=>+r.n));const adults=count(r=>r.adult==="True");assert(adults===2414&&count(()=>true)===2415,"2018 totals");
 for(const r of S)assert(r.complete==="True"===["adult","valid_weight","valid_affiliation","valid_belief","valid_attendance"].every(k=>r[k]==="True"),"complete-case flag mismatch");
 for(const code of [...new Set(S.map(r=>+r.F025))].sort((a,b)=>a-b)){const f=r=>+r.F025===code&&r.adult==="True";selection.push({F025_code:code,n_all:count(r=>+r.F025===code),n_adult:count(f),complete:count(r=>f(r)&&r.complete==="True"),missing_belief:count(r=>f(r)&&r.valid_belief==="False"),missing_attendance:count(r=>f(r)&&r.valid_attendance==="False"),both_missing:count(r=>f(r)&&r.valid_belief==="False"&&r.valid_attendance==="False")});}
 assert(count(r=>r.complete==="True")===2206,"complete count");
 assert(count(r=>r.adult==="True"&&r.valid_affiliation==="True"&&+r.F025!==5&&r.F028==="-5")===31,"non-Muslim attendance missing");
 for(const [v,ys] of Object.entries(years)){
  const a=pts(v,ys),last=a.at(-1);
  for(let i=2;i<a.length;i++){let train=a.slice(0,i),obs=a[i],naive=train.at(-1).p,raw=trend(train,obs.y);for(const [model,pred] of [["persistence",naive],["linear",raw]])back.push({indicator:v,training_years:train.map(x=>x.y).join(";"),test_year:obs.y,model,prediction_pct:clip(pred),unbounded_pct:pred,observed_pct:obs.p,absolute_error_pp:Math.abs(clip(pred)-obs.p)});}
  const test=back.filter(r=>r.indicator===v);const en=mean(test.filter(r=>r.model==="persistence").map(r=>r.absolute_error_pp)),el=mean(test.filter(r=>r.model==="linear").map(r=>r.absolute_error_pp));assert(en<=el,"Model selection changed");
  const add=(variant,b)=>{for(const [model,pred] of [["persistence",b.at(-1).p],["linear",trend(b,2036)]])sensitivity.push({indicator:v,variant,model,n_waves:b.length,forecast_pct:clip(pred),unbounded_pct:pred});};
  add("main",a);for(const x of a)add("omit_"+x.y,a.filter(z=>z.y!==x.y));add("include_1996",pts(v,[...ys,1996]));if(v==="belonging")add("include_2001",pts(v,[...ys,2001]));
  let slopes=[0];for(let i=0;i<a.length;i++)for(let j=i+1;j<a.length;j++)slopes.push((a[j].p-a[i].p)/(a[j].y-a[i].y));
  const minS=Math.min(...slopes),maxS=Math.max(...slopes),h=2036-last.y;
  const stable=last.p, secular=clip(last.p+h*minS), transformation=v==="belonging"?last.p:v==="believing"?clip(trend(a,2036)):clip(last.p+h*(last.p-a.at(-2).p)/(last.y-a.at(-2).y));
  for(const [scenario,pct] of [["stability",stable],["gradual_secularization",secular],["transformation_example",transformation]])scenarios.push({indicator:v,scenario,pct_2036:pct});
  const candidates=[stable,secular,transformation,clip(last.p+h*maxS),...sensitivity.filter(r=>r.indicator===v).map(r=>r.forecast_pct)];
  const lo=Math.min(...candidates),hi=Math.max(...candidates),stress=Math.max(...test.map(r=>r.absolute_error_pp));
  assert(last.n===last.eff,"2018 weights expected constant");const yes=Math.round(last.n*last.p/100);assert(Math.abs(100*yes/last.n-last.p)<1e-8,"2018 count reconstruction");
  const ml=100*yes/adults,mh=100*(yes+adults-last.n)/adults,down=last.p-ml,up=mh-last.p;
  forecast.push({indicator:v,year:2036,central_model:"persistence",central_pct:stable,lower_scenario_pct:clip(lo-stress-down),upper_scenario_pct:clip(hi+stress+up),candidate_min_pct:lo,candidate_max_pct:hi,backcast_stress_pp:stress,missing_lower_shift_pp:down,missing_upper_shift_pp:up,unclipped_lower_pct:lo-stress-down,unclipped_upper_pct:hi+stress+up,min_historical_slope_pp_year:minS,max_historical_slope_pp_year:maxS,latest_valid_n:last.n,latest_yes_n:yes,latest_missing_n:adults-last.n,latest_all_adults_lower_pct:ml,latest_all_adults_upper_pct:mh,mae_persistence_pp:en,mae_linear_pp:el});
  const cells=C.filter(r=>r.indicator===v&&ys.includes(+r.S020)&&+r.n>0);
  for(const r of cells){assert(+r.effective_n<=+r.n+1e-6,"effective n exceeds count");cohortflags.push({indicator:v,year:+r.S020,cohort:+r.cohort,n:+r.n,effective_n:+r.effective_n,pct:+r.pct,eligible_50:+r.n>=50&&+r.effective_n>=50,eligible_100:+r.n>=100&&+r.effective_n>=100});}
  for(const t of [50,100])thresholds.push({indicator:v,threshold:t,eligible_cells:cells.filter(r=>+r.n>=t&&+r.effective_n>=t).length,total_nonempty_cells:cells.length});
  // Symmetric Kitagawa accounting on valid-answer weighted cohorts; entrants and exits separate.
  for(const grouping of ["decade","broad"]){
   const group=(c)=>grouping==="decade"?String(c):c<=1960?"pre1970":c<=1980?"1970-1989":"1990+";
   function map(y){const rows=C.filter(r=>r.indicator===v&&+r.S020===y&&+r.n>0), total=sum(rows.map(r=>+r.weight_sum)),m={};for(const r of rows){let k=group(+r.cohort),x=m[k]??={w:0,q:0};x.w+=+r.weight_sum/total;x.q+=+r.weight_sum/total*+r.pct;}for(const x of Object.values(m))x.p=x.q/x.w;return m;}
   const x=map(2011),y=map(2018);let comp=0,within=0,entry=0,exit=0;for(const k of new Set([...Object.keys(x),...Object.keys(y)])){let a=x[k],b=y[k];if(a&&b){comp+=(b.w-a.w)*(a.p+b.p)/2;within+=(b.p-a.p)*(a.w+b.w)/2;}else if(b)entry+=b.q;else exit-=a.q;}
   const total=comp+within+entry+exit;assert(Math.abs(total-(sum(Object.values(y).map(x=>x.q))-sum(Object.values(x).map(x=>x.q))))<1e-8,"decomp accounting");
   decomp.push({indicator:v,grouping,composition_pp:comp,within_cohort_pp:within,new_cohort_pp:entry,exit_cohort_pp:exit,total_pp:total});
  }
 }
 for(const year of [2011,2018]){const val=v=>+W.find(r=>+r.S020===year&&r.indicator===v).pct;gaps.push({year,belief_minus_attendance_pp:val("believing")-val("attendance"),affiliation_minus_attendance_pp:val("belonging")-val("attendance"),affiliation_minus_belief_pp:val("belonging")-val("believing")});
  for(const i of ["monthly_attendance","daily_prayer","daily_prayer_no_monthly_attendance"]){const male=G.find(r=>+r.year===year&&r.sex_code==="1"&&r.indicator===i),female=G.find(r=>+r.year===year&&r.sex_code==="2"&&r.indicator===i);gendergaps.push({year,indicator:i,male_pct:+male.pct,female_pct:+female.pct,male_minus_female_pp:+male.pct-+female.pct,male_n:+male.n,female_n:+female.n});}
 }
 for(const year of [2001,2011,2018]){let a=P.filter(r=>+r.S020===year&&r.profile[1]==="1"),den=sum(a.map(r=>+r.pct)),n=sum(a.map(r=>+r.n));assert(n>0,"profile denominator");let rate=f=>100*sum(a.filter(f).map(r=>+r.pct))/den;
 profiles.push({year,muslim_complete_n:n,believes_and_no_monthly_attendance_pct:rate(r=>r.profile==="110"),believes_and_monthly_attendance_pct:rate(r=>r.profile==="111"),no_belief_pct:rate(r=>r.profile[0]==="0"),monthly_attendance_pct:rate(r=>r.profile[2]==="1")});}
 const pew=+E.find(r=>r.item==="Q34"&&r.threshold==="at least monthly").published_percent, wvs=profiles.find(r=>r.year===2011).monthly_attendance_pct;
 bench.push({year:2011,indicator:"monthly_attendance",wvs_pct:wvs,pew_pct:pew,wvs_minus_pew_pp:wvs-pew,comparison:"approximate; Muslim complete cases versus Muslim adults; service versus mosque wording"});
 bench.push({year:2011,indicator:"prayer",wvs_pct:+W.find(r=>+r.S020===2011&&r.indicator==="daily_prayer").pct,pew_pct:"",wvs_minus_pew_pp:"",comparison:"not directly comparable: general daily prayer versus outside services; no numeric equivalence claimed"});
 assert(sum(A.map(r=>+r.n))===11704,"survey N");assert(Q.filter(r=>r.variable==="S017").every(r=>+r.n===+r.n_positive),"positive weights");
 assert(V.filter(r=>["F024","F066"].includes(r.variable)).every(r=>+r.n_nonnegative_candidate===0),"structural missing");
 assert(forecast.every(r=>r.lower_scenario_pct<=r.central_pct&&r.central_pct<=r.upper_scenario_pct),"scenario ordering");
 checks.push({check:"survey totals and positive weights",status:"pass"},{check:"2018 selection and 31 non-Muslim missing attendance",status:"pass"},{check:"cohort effective n and decomposition identity",status:"pass"},{check:"back-cast all dimensions and ordered scenario ranges",status:"pass"},{check:"EVS microdata and blind holdout",status:"not available"},{check:"raw-data end-to-end rerun in assistant environment",status:"not run"});
 const csv=rows=>{const q=x=>{let s=String(x??"");return /[",\n]/.test(s)?'"'+s.replace(/"/g,'""')+'"':s};return Object.keys(rows[0]).join(",")+"\n"+rows.map(r=>Object.values(r).map(q).join(",")).join("\n")+"\n";};
 const out={};for(const [k,a] of Object.entries({backcast_results:back,forecast_2036:forecast,sensitivity_analysis:sensitivity,scenario_points:scenarios,cohort_thresholds:thresholds,cohort_flags:cohortflags,religiosity_gaps:gaps,muslim_profile_summary:profiles,selection_summary:selection,cohort_decomposition:decomp,external_validation:bench,gender_gaps:gendergaps,verification_checks:checks}))out["results/"+k+".csv"]=csv(a);
 // Reproducible static SVG charts, deliberately explicit axes, sample restrictions and labels.
 const esc=s=>String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");
 const txt=(x,y,s,attrs="")=>`<text x="${x}" y="${y}" ${attrs}>${esc(s)}</text>`;
 const line=(x1,y1,x2,y2,attrs="")=>`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" ${attrs}/>`;
 const circle=(x,y,c)=>`<circle cx="${x}" cy="${y}" r="5" fill="${c}"/>`;
 const rect=(x,y,w,h,c)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="3" fill="${c}"/>`;
 const svg=(title,sub,body,h=430)=>`<svg xmlns="http://www.w3.org/2000/svg" width="840" height="${h}" viewBox="0 0 840 ${h}" role="img"><title>${esc(title)}</title><rect width="840" height="${h}" fill="#ffffff"/><g font-family="Arial, sans-serif" font-size="13" fill="#253247">${txt(36,35,title,'font-size="23" font-weight="bold"')}${txt(36,58,sub,'font-size="13" fill="#64748b"')}${body}</g></svg>\n`;
 let body="";const X=y=>75+(y-1990)*25,Y=p=>350-2.6*p;
 for(let p=0;p<=100;p+=20){body+=line(75,Y(p),775,Y(p),'stroke="#e2e8f0"')+txt(63,Y(p)+4,p+"%",'text-anchor="end"');}
 for(const y of [1990,1996,2001,2007,2011,2018])body+=txt(X(y),374,y,'text-anchor="middle"');
 for(const [i,v] of Object.keys(years).entries()){let a=pts(v,years[v]),c=colors[v];body+=`<polyline points="${a.map(r=>X(r.y)+","+Y(r.p)).join(" ")}" fill="none" stroke="${c}" stroke-width="2.5" stroke-dasharray="5 3"/>`;for(const r of a)body+=circle(X(r.y),Y(r.p),c);let r=pts(v,[1996])[0];body+=`<circle cx="${X(1996)}" cy="${Y(r.p)}" r="5" fill="white" stroke="${c}" stroke-width="2"/>`;body+=rect(85+i*230,393,12,12,c)+txt(103+i*230,404,labels[v]);}
 out["figures/historical_trends.svg"]=svg("Religious dimensions, 1990–2018","WVS weighted valid adult responses; open markers = 1996 sensitivity only",body);
 body="";for(const [i,r] of forecast.entries()){let y=125+i*78,x=p=>225+5.6*p;body+=txt(36,y+5,labels[r.indicator],'font-weight="bold"')+line(x(0),y,x(100),y,'stroke="#e2e8f0" stroke-width="10" stroke-linecap="round"')+line(x(r.lower_scenario_pct),y,x(r.upper_scenario_pct),y,`stroke="${colors[r.indicator]}" stroke-opacity=".45" stroke-width="15" stroke-linecap="round"`)+circle(x(r.central_pct),y,colors[r.indicator])+txt(225,y+26,`${fmt(r.central_pct)}% central | ${fmt(r.lower_scenario_pct)}–${fmt(r.upper_scenario_pct)}% scenario envelope`);}
 for(let p=0;p<=100;p+=20)body+=txt(225+5.6*p,350,p+"%",'text-anchor="middle"');
 out["figures/forecast_2036.svg"]=svg("Türkiye in 2036: scenario envelopes","Not confidence intervals; central values use 2018 persistence",body,380);
 body="";for(const [i,r] of gendergaps.filter(r=>r.year===2018).entries()){const y=112+i*90;const lab=["Monthly attendance","Daily prayer","Daily prayer without monthly attendance"][i];body+=txt(36,y-13,lab,'font-weight="bold"');for(const [j,p] of [r.male_pct,r.female_pct].entries()){let yy=y+j*24;body+=txt(36,yy+14,j===0?"Men":"Women")+rect(125,yy,6.2*p,18,j===0?"#2563eb":"#0f766e")+txt(133+6.2*p,yy+14,fmt(p)+"%");}}
 out["figures/gender_practice.svg"]=svg("Public and daily religious practice by sex","WVS 2018; paired valid answers, men n=1,118, women n=1,073",body,400);
 body="";for(const [i,r] of forecast.entries()){let y=118+i*86;body+=txt(36,y-10,labels[r.indicator],'font-weight="bold"');for(const [j,e] of [r.mae_persistence_pp,r.mae_linear_pp].entries()){let yy=y+j*24;body+=txt(36,yy+14,j===0?"Persistence":"Linear")+rect(175,yy,110*e,18,j===0?"#0f766e":"#94a3b8")+txt(185+110*e,yy+14,e.toFixed(2)+" pp");}}
 out["figures/backcast.svg"]=svg("Retrospective forecasting errors","MAE: one holdout for belief and affiliation; three rolling holdouts for attendance",body,400);
 body="";let cs=cohortflags.filter(r=>r.year===2018&&r.eligible_50),cohs=[...new Set(cs.map(r=>r.cohort))];for(const [i,c] of cohs.entries()){let y=104+i*59;body+=txt(36,y+12,c+"–"+(c+9),'font-weight="bold"');for(const [j,v] of Object.keys(years).entries()){let r=cs.find(r=>r.cohort===c&&r.indicator===v);if(!r)continue;let yy=y+j*16;body+=rect(160,yy,5.9*r.pct,12,colors[v])+txt(168+5.9*r.pct,yy+11,fmt(r.pct)+"%");}}
 for(const [i,v] of Object.keys(years).entries())body+=rect(85+i*230,414,12,12,colors[v])+txt(103+i*230,425,labels[v]);
 out["figures/cohorts_2018.svg"]=svg("Religiosity by birth cohort, 2018","Only cells with both valid N and Kish effective N ≥50; 1950s fail threshold 100",body,450);
 return {out,forecast,scenarios,checks,decomp,profiles,bench,gendergaps,selection};
}
const fs=require('node:fs'); const path=require('node:path');
const keys=["wave_summary","cohort_summary","selection_2018","gender_paired","muslim_profiles","survey_inventory","weight_audit","variable_availability","pew_published_benchmarks"];
const data=Object.fromEntries(keys.map(k=>[k,fs.readFileSync('results/'+k+'.csv','utf8')]));
const result=analyze(data); for(const [name,content] of Object.entries(result.out)){fs.mkdirSync(path.dirname(name),{recursive:true});fs.writeFileSync(name,content);}
console.log(JSON.stringify(result.checks,null,2));
