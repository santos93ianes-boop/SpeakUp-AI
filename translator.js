'use strict';
const LT=LanguageTools,$=id=>document.getElementById(id),studyCode=LT.getLang();
let pending=null,output='',outputLang='',toastTimer,voicePending=false;
const hasNative=()=>!!(window.Android&&typeof Android.translateText==='function');
function toast(text){const t=$('toast');t.textContent=text;t.hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.hidden=true,4500)}
window.audioUnavailable=()=>toast('Áudio indisponível. Confira a voz do idioma no Android.');
function status(msg){$('status').textContent=msg}
function count(){$('charCount').textContent=$('textInput').value.length+'/2000'}
function busy(value){for(const id of ['translateBtn','localLookup','source','target','swap','textInput','clear','voiceInput'])$(id).disabled=value;$('cancel').hidden=!value;$('translateBtn').textContent=value?'Traduzindo…':(hasNative()?'Traduzir com Google':'Consultar tradução')}
function showResult(text,lang,kind){output=String(text||'');outputLang=lang;$('result').textContent=output||'Sua tradução aparecerá aqui.';$('result').classList.toggle('placeholder',!output);$('resultTitle').textContent='Tradução • '+LT.LANGS[lang].name;$('resultKind').textContent=kind||'';$('attribution').hidden=kind!=='Automática';for(const id of ['speakOutput','slowOutput','copyOutput'])$(id).disabled=!output}
function clearResult(){showResult('',$('target').value,'')}
function inputData(){return {source:$('source').value,target:$('target').value,text:$('textInput').value.trim()}}
function validate(d){if(!LT.validLang(d.source)||!LT.validLang(d.target)){status('Selecione os idiomas.');return false}if(!d.text){status('Digite ou fale o texto que deseja traduzir.');return false}if(d.text.length>2000){status('O limite é de 2.000 caracteres.');return false}return true}
function local(d){return LT.lookup(VOCABULARY,DIALOGUES,d.text,d.source,d.target)}
function handleLocal(d,reason=''){const matches=local(d);if(matches.length){showResult(matches.join('\n'),d.target,d.source===d.target?'Mesmo idioma':'Vocabulário local');status(reason?reason+' Resultado encontrado no vocabulário.':(matches.length>1?'Há mais de uma tradução possível; escolha conforme o contexto.':'Correspondência encontrada no vocabulário.'));return true}clearResult();status(reason||'Esta expressão não está cadastrada no vocabulário local.');return false}
function translate(){if(pending)return;const d=inputData();if(!validate(d))return;clearResult();if(d.source===d.target){handleLocal(d);return}
 if(!hasNative()){handleLocal(d,'Tradução automática disponível no aplicativo Android.');return}
 const id=Date.now().toString(36)+Math.random().toString(36).slice(2,10);pending={id,...d};busy(true);status('Preparando modelo de tradução. O primeiro uso pode exigir download por Wi-Fi.');
 try{Android.translateText(id,d.source,d.target,d.text,$('mobileData').checked)}catch{pending=null;busy(false);handleLocal(d,'Não foi possível iniciar a tradução automática.')}
}
window.speakUpTranslationResult=(id,state,text)=>{if(!pending||pending.id!==id)return;const d=pending;if(state==='model'){status('Verificando ou baixando o modelo do idioma. Aguarde; conecte-se ao Wi-Fi no primeiro uso.');return}if(state==='translating'){status('Modelo pronto. Traduzindo no aparelho…');return}
 pending=null;busy(false);if(state==='ok'&&String(text||'').trim()){showResult(text,d.target,'Automática');status('Tradução concluída. Você pode ouvir ou copiar o resultado.')}else{handleLocal(d,String(text||'Não foi possível traduzir. Verifique a conexão e tente novamente.'))}
};
function cancel(){const p=pending;pending=null;if(p&&hasNative()&&typeof Android.cancelTranslation==='function'){try{Android.cancelTranslation(p.id)}catch{}}busy(false);status('Tradução cancelada. Você pode iniciar outra.')}
function invalidate(){clearResult();status('Digite ou fale e toque em Traduzir.');count()}
$('source').value='pt';$('target').value=studyCode;$('textInput').addEventListener('input',invalidate);$('source').onchange=invalidate;$('target').onchange=invalidate;
$('translateBtn').onclick=translate;$('cancel').onclick=cancel;$('localLookup').onclick=()=>{let d=inputData();if(validate(d))handleLocal(d)};
$('swap').onclick=()=>{const source=$('source').value,target=$('target').value;if(output)$('textInput').value=output.slice(0,2000);$('source').value=target;$('target').value=source;invalidate()};
$('clear').onclick=()=>{$('textInput').value='';invalidate();$('textInput').focus()};
$('speakInput').onclick=()=>LT.speak($('source').value,$('textInput').value,false,window.audioUnavailable);
$('speakOutput').onclick=()=>LT.speak(outputLang,output,false,window.audioUnavailable);$('slowOutput').onclick=()=>LT.speak(outputLang,output,true,window.audioUnavailable);$('copyOutput').onclick=async()=>toast(await LT.copy(output)?'Tradução copiada.':'Não foi possível copiar.');
$('voiceInput').onclick=()=>{if(voicePending)return;voicePending=true;$('voiceInput').disabled=true;status('Escutando…');const done=()=>{voicePending=false;if(!pending)$('voiceInput').disabled=false};LT.voice($('source').value,text=>{$('textInput').value=String(text).slice(0,2000);invalidate();done()},()=>{status('Reconhecimento de voz indisponível.');done()},()=>{status('Reconhecimento cancelado.');done()})};
for(const id of ['backStudy','navStudy'])$(id).href='study.html?lang='+studyCode;$('navChat').href='conversation.html?lang='+studyCode;$('navTranslator').href='translator.html?lang='+studyCode;
if(!hasNative()){$('translateBtn').textContent='Consultar tradução';status('No navegador, a consulta ao vocabulário está disponível. A tradução de textos livres funciona no Android.')}
count();clearResult();
