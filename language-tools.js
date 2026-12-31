/* Shared language helpers for conversation and translation. */
(function(root){
'use strict';
const LANGS={pt:{name:'Português',locale:'pt-BR',flag:'🇧🇷'},en:{name:'Inglês',locale:'en-US',flag:'🇺🇸'},es:{name:'Espanhol',locale:'es-ES',flag:'🇪🇸'},de:{name:'Alemão',locale:'de-DE',flag:'🇩🇪'}};
const validLang=l=>Object.prototype.hasOwnProperty.call(LANGS,l);
const studyLang=l=>validLang(l)&&l!=='pt'?l:'en';
const normalize=s=>String(s??'').normalize('NFC').toLocaleLowerCase().replace(/[’']/g,"'").replace(/[¿¡!?.,;:]+$/g,'').replace(/^[¿¡]+/g,'').replace(/\s+/g,' ').trim();
const comparable=s=>normalize(s).replace(/[^\p{L}\p{N}]+/gu,' ').trim();
const matchesModel=(said,model)=>comparable(said)===comparable(model);
function lookup(vocab,dialogs,input,source,target){
 if(!validLang(source)||!validLang(target)||!String(input).trim())return [];
 if(source===target)return [String(input).trim()];
 const q=normalize(input),out=new Set(),scan=x=>{
  if(x&&typeof x[source]==='string'&&typeof x[target]==='string'){
   const terms=[x[source],...x[source].split(' / ')];if(terms.some(t=>normalize(t)===q))out.add(x[target]);
  }
 };
 for(const c of vocab)for(const x of c.items){scan(x);scan(x.example)}
 for(const d of dialogs)for(const t of d.turns){scan(t.prompt);scan(t.model)}
 return [...out];
}
function getLang(){return studyLang(new URLSearchParams(location.search).get('lang'))}
function speak(code,text,slow=false,onError=()=>{}){
 if(!validLang(code)||!String(text).trim())return;
 try{
  if(window.Android&&typeof Android.speak==='function'){Android.setLanguage(LANGS[code].locale);if(typeof Android.speakAtRate==='function')Android.speakAtRate(String(text),slow?.68:.92);else Android.speak(String(text));return}
  if('speechSynthesis' in window&&'SpeechSynthesisUtterance' in window){let u=new SpeechSynthesisUtterance(String(text));u.lang=LANGS[code].locale;u.rate=slow?.68:.92;u.onerror=onError;speechSynthesis.cancel();speechSynthesis.speak(u);return}
 }catch{}
 onError();
}
function voice(code,onResult,onError,onCancel=()=>{}){
 if(!validLang(code))return onError();
 window.receiveVoice=onResult;window.voiceUnavailable=onError;window.voiceCancelled=onCancel;
 try{
  if(window.Android&&typeof Android.startVoice==='function'){Android.setLanguage(LANGS[code].locale);Android.startVoice();return}
  const R=window.SpeechRecognition||window.webkitSpeechRecognition;if(!R)return onError();let rec=new R();rec.lang=LANGS[code].locale;let done=false;rec.onresult=e=>{done=true;onResult(e.results[0][0].transcript)};rec.onerror=()=>{done=true;onError()};rec.onend=()=>{if(!done)onCancel()};rec.start();
 }catch{onError()}
}
async function copy(text){
 if(!String(text).trim())return false;
 try{if(window.Android&&typeof Android.copyText==='function'){return !!Android.copyText(String(text))}
 if(navigator.clipboard&&navigator.clipboard.writeText){await navigator.clipboard.writeText(String(text));return true}
 }catch{}
 try{const el=document.createElement('textarea');el.value=String(text);el.style.position='fixed';el.style.opacity='0';document.body.append(el);el.select();const ok=document.execCommand('copy');el.remove();return ok}catch{return false}
}
const api={LANGS,validLang,studyLang,normalize,comparable,matchesModel,lookup,getLang,speak,voice,copy};
if(typeof module!=='undefined')module.exports=api;else root.LanguageTools=api;
})(typeof globalThis!=='undefined'?globalThis:this);
