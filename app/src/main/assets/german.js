'use strict';
const $ = id => document.getElementById(id);
const storageKey = 'speakup_german_progress_v1';
const allEntries = germanTopics.flatMap(t => t.entries.map((entry,index) => ({id:t.id+':'+index,entry})));
const lookup = id => germanTopics.find(t => t.id===id);
let progress = {xp:0,practiced:[]};
try {
  const raw = JSON.parse(localStorage.getItem(storageKey)||'null');
  if(raw && Array.isArray(raw.practiced) && Number.isFinite(raw.xp)) {
    progress = {xp:Math.max(0,Math.floor(raw.xp)), practiced:[...new Set(raw.practiced.filter(id=>allEntries.some(item=>item.id===id)))]};
  }
} catch(e) { /* Storage can be blocked in a browser preview. */ }
let activeTopic='basic', origin='main', chatItems=[], chatIndex=0, chatSolved=false, quizItems=[], quizIndex=0, quizScore=0, quizChoice=null, quizDone=false;
function setLanguage(){
  if(window.Android && Android.setLanguage) Android.setLanguage('de-DE');
}
setLanguage();
function saveProgress(){
  try{localStorage.setItem(storageKey,JSON.stringify(progress));}catch(e){}
  renderProgress();
}
function renderProgress(){
  $('xp').textContent=progress.xp;
  $('learned').textContent=progress.practiced.length;
  const percent=Math.round(progress.practiced.length*100/allEntries.length);
  $('bar').style.width=percent+'%';
  $('progressBar').setAttribute('aria-valuenow',String(percent));
  $('progressText').textContent=progress.practiced.length+' de '+allEntries.length+' itens praticados • '+percent+'%';
}
function reward(item, xp){
  if(!progress.practiced.includes(item.id))progress.practiced.push(item.id);
  progress.xp+=xp; saveProgress();
}
function button(label,callback,cls='btn ghost'){
  const b=document.createElement('button');b.type='button';b.className=cls;b.textContent=label;b.addEventListener('click',callback);return b;
}
function show(id){
  document.querySelectorAll('.screen').forEach(el=>el.classList.toggle('on',el.id===id));
  $('voiceStatus').textContent='';window.scrollTo(0,0);if(id==='main')renderProgress();
}
function currentScreen(){return document.querySelector('.screen.on').id}
function backFromPractice(){show(origin==='topic'?'topic':'main')}
function audioUnavailable(reason){
  $('voiceStatus').textContent=reason==='loading'?'O sistema de voz está inicializando. Tente novamente em alguns instantes.':reason==='language'?'A voz alemã não está instalada. Abra as configurações de texto para fala do Android e instale o idioma Deutsch (Deutschland).':'Não foi possível reproduzir o áudio. Verifique o sistema de texto para fala do aparelho.';
}
window.audioUnavailable=audioUnavailable;
window.voiceUnavailable=()=>{$('voiceStatus').textContent='Reconhecimento de voz indisponível. Verifique a permissão do microfone e o idioma alemão no serviço de voz do aparelho.'};
function speak(text){
  $('voiceStatus').textContent='';
  if(window.Android && Android.speak){setLanguage();Android.speak(text);return;}
  if(!('speechSynthesis' in window)){audioUnavailable('language');return;}
  const voices=speechSynthesis.getVoices(),de=voices.find(v=>v.lang.toLowerCase()==='de-de')||voices.find(v=>v.lang.toLowerCase().startsWith('de'));
  if(!de){audioUnavailable('language');return;}
  const u=new SpeechSynthesisUtterance(text);u.lang='de-DE';u.voice=de;u.rate=.88;u.onerror=()=>audioUnavailable('error');
  speechSynthesis.cancel();speechSynthesis.speak(u);
}
function voice(){
  if(window.Android && Android.startVoice){setLanguage();Android.startVoice();return;}
  const Recognition=window.SpeechRecognition||window.webkitSpeechRecognition;
  if(!Recognition){window.voiceUnavailable();return;}
  try{
    const r=new Recognition();r.lang='de-DE';r.onresult=e=>window.receiveVoice(e.results[0][0].transcript);r.onerror=window.voiceUnavailable;r.start();
  }catch(e){window.voiceUnavailable();}
}
window.receiveVoice=t=>{if(currentScreen()==='conversation')send(t);};
function openTopic(id){
  const topic=lookup(id);if(!topic)return;
  activeTopic=id;$('topicTitle').textContent=topic.title;$('topicHeadline').textContent=topic.icon+' '+topic.title;
  $('topicIntro').textContent=topic.desc;$('topicCount').textContent=topic.entries.length+' itens';
  $('topicRows').replaceChildren();
  topic.entries.forEach((e,index)=>{
    const row=document.createElement('div');row.className='phrase';
    const txt=document.createElement('div');
    const b=document.createElement('b');b.lang='de';b.textContent=e[0];
    const pt=document.createElement('small');pt.textContent=e[1];
    const de=document.createElement('small');de.lang='de';de.className='example';de.textContent=e[2];
    const tr=document.createElement('small');tr.textContent=e[3];
    txt.append(b,pt,de,tr);
    const actions=document.createElement('div');actions.className='actions';
    const key=id+':'+index;
    const word=button('🔊 Palavra',()=>{speak(e[0]);if(!progress.practiced.includes(key))reward({id:key},1)},'speak');
    const phrase=button('▶ Frase',()=>{speak(e[2]);if(!progress.practiced.includes(key))reward({id:key},1)},'speak');
    actions.append(word,phrase);row.append(txt,actions);$('topicRows').append(row);
  });
  show('topic');
}
function renderHome(){
  germanTopics.forEach(t=>{
    const b=button('',()=>openTopic(t.id),'tile');
    const icon=document.createElement('span');icon.textContent=t.icon;
    const title=document.createElement('b');title.textContent=t.title;
    const small=document.createElement('small');small.className='mut';small.textContent=t.desc;
    b.append(icon,title,small);$('tiles').append(b);
    const o=document.createElement('option');o.value=t.id;o.textContent=t.title;$('chatTheme').append(o);
  });
  germanGrammar.forEach(g=>{
    const card=document.createElement('div');card.className='card';
    const h=document.createElement('h2');h.textContent=g.title;
    const p=document.createElement('p');p.className='mut';p.textContent=g.explain;card.append(h,p);
    g.samples.forEach(s=>{
      const row=document.createElement('div');row.className='phrase';
      const words=document.createElement('div');
      const de=document.createElement('b');de.lang='de';de.textContent=s[0];
      const pt=document.createElement('small');pt.textContent=s[1];words.append(de,pt);
      row.append(words,button('🔊',()=>speak(s[0]),'speak'));card.append(row);
    });$('grammarRows').append(card);
  });
  renderProgress();
}
function normalize(text){
  return String(text).toLocaleLowerCase('de-DE').replace(/ß/g,'ss').replace(/ä/g,'ae').replace(/ö/g,'oe').replace(/ü/g,'ue').replace(/[^\p{L}\p{N}\s]/gu,' ').replace(/\s+/g,' ').trim();
}
function addChat(text,isMe=false){
  const b=document.createElement('div');b.className='bubble'+(isMe?' me':'');b.textContent=text;$('chat').append(b);$('chat').scrollTop=$('chat').scrollHeight;
}
function startChat(id='basic'){
  if(currentScreen()!=='conversation')origin=currentScreen()==='topic'?'topic':'main';
  if(!lookup(id))id='basic';
  $('chatTheme').value=id;chatItems=allEntries.filter(e=>e.id.startsWith(id+':'));chatIndex=0;
  $('chat').replaceChildren();$('msg').value='';$('chatFeedback').textContent='';
  show('conversation');
  addChat('Hallo! Ich bin Luna. Vamos praticar frases em alemão.');
  promptChat();
}
function promptChat(){
  chatSolved=false;$('chatFeedback').textContent='';
  const item=chatItems[chatIndex];addChat('Traduza para o alemão:\n'+item.entry[3]);
}
function send(value){
  const text=String(value??$('msg').value).trim();
  if(!text||!chatItems.length)return;
  $('msg').value='';addChat(text,true);
  if(chatSolved){addChat('Esta frase já foi concluída. Toque em Próxima para continuar.');return;}
  const expected=chatItems[chatIndex].entry[2];
  if(normalize(text)===normalize(expected)){
    chatSolved=true;reward(chatItems[chatIndex],10);addChat('Sehr gut! ✓ Muito bem!\n'+expected);speak(expected);
    $('chatFeedback').textContent='Resposta correspondente ao exemplo. +10 XP';
  } else {
    addChat('Versuch es noch einmal! Tente novamente.\nExemplo da lição: '+expected);
    $('chatFeedback').textContent='Compare com o exemplo. Uma tradução diferente também pode ser válida.';
  }
}
function helpReply(){if(chatItems.length){addChat('Dica: '+chatItems[chatIndex].entry[2]);speak(chatItems[chatIndex].entry[2]);}}
function repeatPrompt(){if(chatItems.length)speak(chatItems[chatIndex].entry[2]);}
function nextChat(){chatIndex=(chatIndex+1)%chatItems.length;promptChat();}
function shuffle(array){const v=array.slice();for(let i=v.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[v[i],v[j]]=[v[j],v[i]];}return v;}
function startQuiz(id){
  origin=currentScreen()==='topic'?'topic':'main';quizChoice=null;quizDone=false;quizScore=0;quizIndex=0;
  quizItems=shuffle(id==='all'?allEntries:allEntries.filter(x=>x.id.startsWith(id+':'))).slice(0,8);
  show('quiz');renderQuiz();
}
function renderQuiz(){
  const q=quizItems[quizIndex];quizChoice=null;quizDone=false;
  $('quizCounter').textContent=(quizIndex+1)+' / '+quizItems.length;
  $('quizBar').style.width=(quizIndex/quizItems.length*100)+'%';
  $('quizPrompt').textContent=q.entry[0];$('quizPrompt').lang='de';
  $('quizHint').textContent='Escolha a tradução correta em português.';
  $('quizListen').style.display='inline-block';$('options').replaceChildren();$('quizFeedback').textContent='';$('quizNext').style.display='none';
  const answer=q.entry[1];
  const others=[...new Set(shuffle(allEntries).map(e=>e.entry[1]).filter(v=>v!==answer))].slice(0,3);
  shuffle([answer,...others]).forEach(opt=>$('options').append(button(opt,()=>selectAnswer(opt),'btn option')));
}
function selectAnswer(choice){
  if(quizChoice!==null||quizDone)return;quizChoice=choice;
  const q=quizItems[quizIndex];const correct=choice===q.entry[1];
  if(correct){quizScore++;reward(q,5);}
  $('options').querySelectorAll('button').forEach(b=>{
    b.disabled=true;if(b.textContent===q.entry[1])b.classList.add('correct');else if(b.textContent===choice)b.classList.add('wrong');
  });
  $('quizFeedback').textContent=(correct?'Richtig! Correto. +5 XP':'A resposta correta é: '+q.entry[1])+'. '+q.entry[2]+' — '+q.entry[3];
  $('quizNext').textContent=quizIndex===quizItems.length-1?'Ver resultado':'Próxima';$('quizNext').style.display='block';
}
function listenQuiz(){if(!quizDone&&quizItems[quizIndex])speak(quizItems[quizIndex].entry[0]);}
function advanceQuiz(){
  if(quizDone){backFromPractice();return;}
  if(quizChoice===null)return;
  quizIndex++;
  if(quizIndex<quizItems.length){renderQuiz();return;}
  quizDone=true;$('quizCounter').textContent='Concluído';$('quizBar').style.width='100%';$('quizPrompt').lang='pt-BR';$('quizPrompt').textContent=quizScore+' de '+quizItems.length+' acertos';
  $('quizHint').textContent=quizScore===quizItems.length?'Sehr gut! Excelente trabalho.':'Continue praticando o vocabulário.';
  $('quizListen').style.display='none';$('options').replaceChildren();$('quizFeedback').textContent='Você ganhou '+quizScore*5+' XP neste quiz.';
  $('quizNext').textContent='Concluir';$('quizNext').style.display='block';
}
renderHome();
