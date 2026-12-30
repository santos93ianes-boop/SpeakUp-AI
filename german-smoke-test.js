/* Tests the German module in Node.js with simulated DOM and Android bridge.
   Run: node tests/german-smoke-test.js */
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const assets=path.join(__dirname,'../app/src/main/assets');
const html=fs.readFileSync(path.join(assets,'german.html'),'utf8');
class Element {
  constructor(tag='div'){this.tagName=tag;this.children=[];this.style={};this.attrs={};this.value='';this.textContent='';this.className='';this.disabled=false;this.events={};this.classList={toggle:(name,on)=>{const names=new Set(this.className.split(/\s+/).filter(Boolean));on?names.add(name):names.delete(name);this.className=[...names].join(' ')},add:n=>{this.classList.toggle(n,true)}};}
  append(...els){this.children.push(...els)}
  replaceChildren(...els){this.children=els}
  setAttribute(k,v){this.attrs[k]=v}
  addEventListener(k,cb){this.events[k]=cb}
  querySelectorAll(tag){return this.children.filter(e=>e.tagName===tag)}
}
const ids={};for(const match of html.matchAll(/id="([^"]+)"/g))ids[match[1]]=new Element();
const screens=['main','topic','grammar','conversation','quiz'].map(id=>{ids[id].id=id;ids[id].className='screen'+(id==='main'?' on':'');return ids[id]});
const document={getElementById:id=>{assert.ok(ids[id],id);return ids[id]},createElement:tag=>new Element(tag),querySelectorAll:q=>{assert.equal(q,'.screen');return screens},querySelector:q=>{assert.equal(q,'.screen.on');return screens.find(e=>e.className.includes(' on'))}};
const store={},calls=[];
const Android={setLanguage:l=>calls.push(['lang',l]),speak:t=>calls.push(['speak',t]),startVoice:()=>calls.push(['voice'])};
const context=vm.createContext({document,window:{Android,scrollTo:()=>{}},Android,localStorage:{getItem:k=>store[k],setItem:(k,v)=>store[k]=v},console});
for(const f of ['german-data.js','german.js'])vm.runInContext(fs.readFileSync(path.join(assets,f),'utf8'),context,{filename:f});
const run=s=>vm.runInContext(s,context);
assert.equal(ids.tiles.children.length,11);
assert.equal(ids.grammarRows.children.length,6);
assert.equal(run('allEntries.length'),114);
assert.ok(run('allEntries.every(x=>x.entry.length===4&&x.entry.every(t=>typeof t==="string"&&t.length>0))'));
assert.equal(calls[0][1],'de-DE');
run('openTopic("industry")');assert.equal(ids.topicRows.children.length,14);
ids.topicRows.children[0].children[1].children[0].events.click();
assert.deepEqual(calls.slice(-2),[['lang','de-DE'],['speak','der Kompressor']]);
run('startChat("industry"); send("Wir warten den Kompressor.")');assert.match(ids.chatFeedback.textContent,/10 XP/);
run('voice()');assert.deepEqual(calls.slice(-2),[['lang','de-DE'],['voice']]);
run('nextChat(); window.receiveVoice("Ich arbeite an Zentrifugalverdichtern.")');assert.match(ids.chatFeedback.textContent,/10 XP/);
run('send("Ich arbeite an Zentrifugalverdichtern.")');assert.equal(run('progress.xp'),21);
run('nextChat();send("wrong")');assert.equal(run('chatSolved'),false);
run('backFromPractice(); startQuiz("industry")');
for(let i=0;i<8;i++){
  assert.equal(ids.options.children.length,4);
  assert.equal(new Set(ids.options.children.map(x=>x.textContent)).size,4);
  run('selectAnswer(quizItems[quizIndex].entry[1])');
  assert.equal(ids.options.children.filter(x=>x.className.includes('correct')).length,1);
  run('advanceQuiz()');
}
assert.match(ids.quizPrompt.textContent,/8 de 8/);
assert.equal(run('progress.xp'),61);
assert.equal(JSON.parse(store.speakup_german_progress_v1).xp,61);
run('startQuiz("basic"); selectAnswer("wrong")');assert.equal(run('quizScore'),0);
assert.match(ids.quizFeedback.textContent,/resposta correta/);
run('window.audioUnavailable("language")');assert.match(ids.voiceStatus.textContent,/alemã/);
const index=fs.readFileSync(path.join(assets,'index.html'),'utf8');
for(const f of ['english.html','spanish.html','german.html']){
 assert.ok(fs.statSync(path.join(assets,f)).size>0);
 assert.ok(fs.readFileSync(path.join(assets,'study.js'),'utf8').includes(f));
}
for(const lang of ['en','es','de'])assert.ok(index.includes('study.html?lang='+lang));
const java=fs.readFileSync(path.join(assets,'../java/com/speakup/ai/MainActivity.java'),'utf8');
assert.match(java,/startsWith\("de"\) \? "de-DE"/);assert.match(java,/Locale\.forLanguageTag\(speechLanguage\)/);assert.match(java,/EXTRA_LANGUAGE, speechLanguage/);
console.log('PASS: three languages, 114 vocabulary items, 11 topics, grammar, German audio/voice bridge simulation, phrase feedback, quiz, XP storage.');
