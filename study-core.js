(function(root){
'use strict';
const DAY=86400000, intervals=[1,2,4,7,14,30];
const normalize=s=>String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/ß/g,'ss').replace(/[’']/g,'').replace(/[^\p{L}\p{N}]+/gu,' ').trim();
const shuffle=(a,random=Math.random)=>{a=a.slice();for(let i=a.length-1;i>0;i--){let j=Math.floor(random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const dayKey=(d=new Date())=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
function blank(){return {items:{},days:{},attempts:0,correct:0,favorites:[]}}
function load(storage,key){try{const v=JSON.parse(storage.getItem(key)||'null');return v&&typeof v.items==='object'&&v.items&&v.days&&Array.isArray(v.favorites)?{...blank(),...v}:blank()}catch{return blank()}}
function record(s,id,correct,now=Date.now()){let p=s.items[id]||{stage:0,attempts:0,correct:0};let stage=correct?Math.min(intervals.length,(p.stage||0)+1):0;s.items[id]={stage,attempts:(p.attempts||0)+1,correct:(p.correct||0)+(correct?1:0),due:correct?now+intervals[stage-1]*DAY:now};s.attempts++;if(correct)s.correct++;let key=dayKey(new Date(now));let day=s.days[key]||[];if(!day.includes(id))day.push(id);s.days[key]=day;return s}
function due(items,s,now=Date.now()){return items.filter(x=>s.items[x.id]&&s.items[x.id].due<=now).sort((a,b)=>s.items[a.id].due-s.items[b.id].due)}
function daily(items,s,limit=10,now=Date.now()){let today=s.days[dayKey(new Date(now))]||[];let d=due(items,s,now), fresh=items.filter(x=>!s.items[x.id]), seen=items.filter(x=>s.items[x.id]);let group=[...d.filter(x=>!today.includes(x.id)),...fresh,...d,...seen];return [...new Map(group.map(x=>[x.id,x])).values()].slice(0,limit)}
function filterTopics(cats,level='all'){return cats.filter(c=>level==='all'||(level==='common'?c.common:c.level===level))}
function interleave(groups){const out=[];const max=Math.max(0,...groups.map(g=>g.length));for(let i=0;i<max;i++)for(const g of groups)if(g[i])out.push(g[i]);return out}
function search(cats,q,lang,level='all'){let key=normalize(q);return filterTopics(cats,level).flatMap(c=>c.items.filter(x=>!key||normalize(x.pt).includes(key)||normalize(x[lang]).includes(key)).map(x=>({...x,category:c.title,common:!!c.common})))}
function options(item,pool,lang,random=Math.random,direction='foreign'){const answerKey=direction==='foreign'?'pt':lang;const questionKey=direction==='foreign'?lang:'pt';const answer=item[answerKey],q=normalize(item[questionKey]);const keys=new Set([normalize(answer)]);let a=[answer];for(const x of shuffle(pool,random)){const val=x[answerKey],k=normalize(val);if(normalize(x[questionKey])===q||keys.has(k))continue;keys.add(k);a.push(val);if(a.length===4)break}return shuffle(a,random)}
function comparable(x){return normalize(x).replace(/^(der|die|das|ein|eine) /,'')}
function speechMatches(expected,said){return expected.split(' / ').some(x=>comparable(x)===comparable(said))}
const api={normalize,shuffle,dayKey,blank,load,record,due,daily,search,filterTopics,interleave,options,speechMatches};if(typeof module!=='undefined')module.exports=api;else root.StudyCore=api;
})(typeof globalThis!=='undefined'?globalThis:this);
