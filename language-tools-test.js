/* Tests shared data, dialogue controls, native translation callbacks and fallbacks.
 * Android translation quality and microphone require a real APK/device. */
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const assets=path.join(__dirname,'../app/src/main/assets');
const read=f=>fs.readFileSync(path.join(assets,f),'utf8');
const LT=require(path.join(assets,'language-tools.js'));
const data=vm.runInNewContext(read('dialogue-data.js')+'\nDIALOGUES'), vocab=vm.runInNewContext(read('vocabulary-data.js')+'\nVOCABULARY');
assert.equal(data.length,12);assert.equal(data.flatMap(x=>x.turns).length,48);
assert.equal(new Set(data.map(x=>x.id)).size,12);
for(const s of data){assert.equal(s.turns.length,4);for(const t of s.turns)for(const side of ['prompt','model'])for(const l of ['pt','en','es','de'])assert.ok(t[side][l].trim());}
assert.equal(vocab.flatMap(c=>c.items).length,620);
assert.ok(LT.lookup(vocab,data,'impelidor','pt','en').includes('impeller'));
assert.ok(LT.lookup(vocab,data,'impelidor','pt','es').includes('rodete'));
assert.ok(LT.lookup(vocab,data,'impelidor','pt','de').includes('das Laufrad'));
assert.ok(LT.lookup(vocab,data,'Eu sou do Brasil.','pt','de').includes('Ich komme aus Brasilien.'));
assert.ok(LT.lookup(vocab,data,'¡Hola! ¿Cómo te llamas?','es','pt').includes('Olá! Qual é o seu nome?'));
assert.deepEqual(LT.lookup(vocab,data,'frase não cadastrada zx92','pt','en'),[]);
assert.equal(LT.matchesModel('Ich heiße Ianes!','Ich heiße Ianes.'),true);assert.equal(LT.matchesModel('Ich heiße Ana.','Ich heiße Ianes.'),false);
class El{
 constructor(tag='div'){this.tag=tag;this.children=[];this.style={};this.attrs={};this.dataset={};this.value='';this.textContent='';this.className='';this.hidden=false;this.disabled=false;this.checked=false;this.events={};this.classList={toggle:(n,v)=>{let s=new Set(this.className.split(/\s+/).filter(Boolean));v?s.add(n):s.delete(n);this.className=[...s].join(' ')}}}
 append(...items){this.children.push(...items)}replaceChildren(...items){this.children=items}setAttribute(k,v){this.attrs[k]=v}addEventListener(k,v){this.events[k]=v}click(){if(!this.disabled)(this.events.click||this.onclick)?.({target:this})}focus(){}
}
const stored={},calls=[];
function boot(file,lang,native=true){
 const ids={};for(const m of read(file+'.html').matchAll(/id="([^"]+)"/g)){ids[m[1]]=new El();ids[m[1]].id=m[1]}
 const filters=['all','A1','A2','B1'].map(l=>{let b=new El('button');b.dataset.level=l;return b});
 const document={body:{scrollHeight:100},getElementById:id=>{assert.ok(ids[id],id);return ids[id]},createElement:t=>new El(t),querySelectorAll:s=>s==='[data-level]'?filters:assert.fail(s)};
 const ctx={document,location:{search:'?lang='+lang},URLSearchParams,localStorage:{getItem:k=>stored[k],setItem:(k,v)=>stored[k]=v},scrollTo(){},setTimeout:()=>1,clearTimeout:()=>{},console};
 ctx.window=ctx;
 if(native)ctx.Android={setLanguage:l=>calls.push(['lang',l]),speak:t=>calls.push(['speakDefault',t]),speakAtRate:(t,r)=>calls.push(['speak',t,r]),startVoice:()=>calls.push(['voice']),translateText:(...args)=>calls.push(['translate',...args]),cancelTranslation:id=>calls.push(['cancel',id]),copyText:t=>{calls.push(['copy',t]);return true}};
 const c=vm.createContext(ctx);const scripts=['language-tools.js','dialogue-data.js',...(file==='translator'?['vocabulary-data.js']:[]),file+'.js'];for(const script of scripts)vm.runInContext(read(script),c,{filename:script});
 return {ids,filters,c,run:s=>vm.runInContext(s,c)};
}
for(const lang of ['en','es','de']){
 const a=boot('conversation',lang),i=a.ids;
 assert.equal(i.navTranslator.href,'translator.html?lang='+lang);
 assert.equal(i.navStudy.href,'study.html?lang='+lang);
 assert.equal(i.scenarioGrid.children.length,12);
 i.scenarioGrid.children[0].click();
 assert.equal(i.chatPage.hidden,false);assert.equal(i.chatStep.textContent,'1/4');
 assert.equal(i.chatLog.children[0].children[1].textContent,data[0].turns[0].prompt[lang]);
 i.translationBtn.click();assert.equal(i.promptTranslation.hidden,false);assert.equal(i.promptTranslation.textContent,data[0].turns[0].prompt.pt);
 i.hintBtn.click();assert.ok(i.hintText.textContent.includes(data[0].turns[0].model[lang]));
 i.repeatBtn.click();assert.deepEqual(calls.at(-1),['speak',data[0].turns[0].prompt[lang],.92]);
 i.micBtn.click();a.c.receiveVoice(data[0].turns[0].model[lang]);assert.equal(i.response.value,data[0].turns[0].model[lang]);i.sendBtn.click();
 assert.equal(i.chatStep.textContent,'2/4');assert.ok(i.chatLog.children.some(x=>x.className.includes('guide')));
 for(let n=1;n<4;n++){i.response.value=data[0].turns[n].model[lang];i.sendBtn.click()}
 assert.equal(i.finishBox.hidden,false);assert.match(i.finishSummary.textContent,/4 respostas praticadas. 4/);
 i.more.click();assert.equal(i.completedCount.textContent,1);assert.equal(i.responseCount.textContent,4);
 a.filters[3].click();assert.equal(i.scenarioGrid.children.length,3);
 const reload=boot('conversation',lang);assert.equal(reload.ids.completedCount.textContent,1);assert.equal(reload.ids.responseCount.textContent,4);
}
let t=boot('translator','de'),i=t.ids;
assert.equal(i.source.value,'pt');assert.equal(i.target.value,'de');assert.equal(i.navChat.href,'conversation.html?lang=de');
i.textInput.value='Eu gostaria de aprender mais sobre a cultura alemã.';i.textInput.events.input();i.translateBtn.click();
let call=calls.at(-1);assert.equal(call[0],'translate');assert.equal(call[2],'pt');assert.equal(call[3],'de');assert.equal(call[4],i.textInput.value);assert.equal(call[5],false);assert.equal(i.translateBtn.disabled,true);
let id=call[1];t.c.speakUpTranslationResult(id,'model','');assert.match(i.status.textContent,/baixando/);t.c.speakUpTranslationResult(id,'translating','');assert.match(i.status.textContent,/Modelo pronto/);
t.c.speakUpTranslationResult(id,'ok','Ich möchte mehr über die deutsche Kultur erfahren.');assert.equal(i.result.textContent,'Ich möchte mehr über die deutsche Kultur erfahren.');assert.equal(i.attribution.hidden,false);assert.equal(i.translateBtn.disabled,false);assert.equal(i.resultKind.textContent,'Automática');
i.slowOutput.click();assert.deepEqual(calls.at(-1),['speak','Ich möchte mehr über die deutsche Kultur erfahren.',.68]);
i.swap.click();assert.equal(i.source.value,'de');assert.equal(i.target.value,'pt');assert.equal(i.textInput.value,'Ich möchte mehr über die deutsche Kultur erfahren.');assert.equal(i.copyOutput.disabled,true);
i.translateBtn.click();call=calls.at(-1);assert.equal(call[2],'de');assert.equal(call[3],'pt');i.cancel.click();assert.deepEqual(calls.at(-1),['cancel',call[1]]);t.c.speakUpTranslationResult(call[1],'ok','resposta atrasada');assert.notEqual(i.result.textContent,'resposta atrasada');
i.source.value='pt';i.target.value='es';i.textInput.value='impelidor';i.mobileData.checked=true;i.translateBtn.click();call=calls.at(-1);assert.equal(call[5],true);t.c.speakUpTranslationResult(call[1],'error','Falha no download.');assert.equal(i.result.textContent,'rodete');assert.equal(i.resultKind.textContent,'Vocabulário local');assert.equal(i.attribution.hidden,true);
i.voiceInput.click();t.c.receiveVoice('bom dia');assert.equal(i.textInput.value,'bom dia');i.localLookup.click();assert.match(i.result.textContent,/buenos días/);
let browser=boot('translator','es',false);browser.ids.textInput.value='bom dia';browser.ids.translateBtn.click();assert.match(browser.ids.result.textContent,/buenos días/);assert.match(browser.ids.resultKind.textContent,/Vocabulário/);browser.ids.textInput.value='texto inexistente 571jx';browser.ids.translateBtn.click();assert.match(browser.ids.status.textContent,/Android/);
const nativeJava=fs.readFileSync(path.join(assets,'../java/com/speakup/ai/TranslationBridge.java'),'utf8');assert.match(nativeJava,/downloadModelIfNeeded/);assert.match(nativeJava,/client\.translate\(input\)/);assert.match(nativeJava,/client\.close\(\)/);assert.match(nativeJava,/JSONObject\.quote\(message/);
const mainJava=fs.readFileSync(path.join(assets,'../java/com/speakup/ai/MainActivity.java'),'utf8');assert.match(mainJava,/translateText\(String id/);assert.match(mainJava,/cancelTranslation/);assert.match(mainJava,/pt-BR/);
for(const page of ['english.html','spanish.html','german.html','study.html','index.html'])assert.match(read(page),/translator\.html/);
console.log('PASS: 12 situações x 4 turnos x 3 idiomas; voz simulada, exemplos, progresso, tradutor native simulado, 4 idiomas, fallback, inverter, cancelar e navegação.');
