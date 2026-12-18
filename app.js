(function(){
"use strict";
var E=window.TycoonEngine,KEY="tycoon.app.v1",S;
/* Live link to the bank officer on Telegram (@Tiqon_bot) through a free public relay (ntfy.sh, CORS *). The sync id is a 128-bit random
   id that arrives ONLY in the URL fragment (#sync=...), so it is never sent to GitHub or in a Referer. Customer text is redacted first. */
var RELAY="https://ntfy.sh",SYNC_RX=/^[0-9a-f]{32}$/;
/* Language mode: ?lang=en (or #...&lang=en) forces English replies from the AI; remembered on this phone. Without it nothing changes (replies follow the customer's language). */
function langPref(){try{var a=new URLSearchParams(location.search).get("lang"),h=(location.hash||"");var b=h.indexOf("lang=")>=0?new URLSearchParams(h.slice(1)).get("lang"):null;var v=(a||b||"").toLowerCase();if(v){if(v==="auto")localStorage.removeItem("tycoon_lang");else localStorage.setItem("tycoon_lang",v.slice(0,5));}return (localStorage.getItem("tycoon_lang")||"");}catch(e){return "";}}
function $(id){return document.getElementById(id);}
function load(){try{S=JSON.parse(localStorage.getItem(KEY)||"null");}catch(e){S=null;}
 if(!S||!S.leads||!S.leads.length){var m=E.newSession({name:"Ahmed",bank:"bmo",product:"mortgage",note:"Called the bank about a residential mortgage."});S={leads:[m],active:m.id,autoSpeak:false};save();}
 (function(){var ids={};(S.leads||[]).forEach(function(m,k){if(ids[m.id]){var act=S.active===m.id&&k===S.leads.length-1;m.id=m.id+"-"+k;if(act)S.active=m.id;}ids[m.id]=1;});})();}
function linkFromHash(){var h=location.hash||"";if(h.indexOf("sync=")<0)return;var q=new URLSearchParams(h.slice(1)),sid=(q.get("sync")||"").toLowerCase();
 try{history.replaceState(null,"",location.pathname+location.search);}catch(e){}
 if(!SYNC_RX.test(sid))return;for(var i=0;i<S.leads.length;i++)if(S.leads[i].sync===sid){S.active=S.leads[i].id;save();return;}
 var m=E.newSession({name:q.get("name")||"",bank:q.get("bank")||"bmo",product:q.get("product")||"mortgage",note:q.get("note")||""});
 m.sync=sid;m.seq=0;m.outbox=[];m.downSince="all";S.leads.push(m);S.active=m.id;save();
 queueUp(m,{k:"open",name:m.name,bank:m.bank,product:m.product,greeting:m.history[0].text,ts:Date.now()});}
var flushing=false;
function queueUp(m,p){if(!m.sync)return;(m.outbox=m.outbox||[]).push(p);save();flush();}
function flush(){if(flushing)return;var m=null;for(var i=0;i<S.leads.length;i++)if(S.leads[i].sync&&S.leads[i].outbox&&S.leads[i].outbox.length){m=S.leads[i];break;}
 if(!m)return;flushing=true;var p=m.outbox[0];
 fetch(RELAY+"/tycoon-up-"+m.sync,{method:"POST",body:JSON.stringify(p),referrerPolicy:"no-referrer",cache:"no-store"}).then(function(r){if(!r.ok)throw new Error("relay "+r.status);
  m.outbox.shift();save();flushing=false;setStatus();flush();}).catch(function(){flushing=false;setStatus("retrying");setTimeout(flush,5000);});}
function pollDown(){var m=cur();if(!m||!m.sync||document.hidden)return;
 fetch(RELAY+"/tycoon-down-"+m.sync+"/json?poll=1&since="+encodeURIComponent(m.downSince||"all"),{cache:"no-store",referrerPolicy:"no-referrer"}).then(function(r){return r.text();}).then(function(t){
  var got=false;t.split("\n").forEach(function(l){if(!l.trim())return;var ev;try{ev=JSON.parse(l);}catch(e){return;}if(ev.event!=="message")return;m.downSince=ev.id;
   var p;try{p=JSON.parse(ev.message);}catch(e){return;}if(p&&p.k==="officer"&&p.text){m.history.push({role:"off",text:"Message from your "+E.BANKS[m.bank].name+" loan officer"+(p.officer?" ("+p.officer+")":"")+": "+E.redact(p.text),ts:Date.now()});got=true;}});
  save();if(got&&m.id===cur().id){render();var oh=m.history[m.history.length-1];if(aiOn())ttsFor(oh).catch(function(){});if(S.autoSpeak)speakMsg(oh,lastBtn());}}).catch(function(){});}
function setStatus(x){var m=cur(),p=$("linkPill"),f=$("finish");if(!p)return;p.style.display=m&&m.sync?"inline-block":"none";f.style.display=m&&m.sync?"block":"none";
 p.textContent=x==="retrying"?"🔗 Linked to Bank Officer · reconnecting…":"🔗 Linked to Bank Officer";}
function finishSend(){var m=cur();if(!m.sync){alert("This conversation isn't linked to a bank officer.");return;}
 queueUp(m,{k:"finish",reason:"customer_button",facts:m.facts,stage:m.stage,ts:Date.now()});
 m.history.push({role:"sys",text:"✓ Your full conversation and details were sent to your "+E.BANKS[m.bank].name+" loan officer.",ts:Date.now()});save();render();}
function transcriptText(m){var b=E.BANKS[m.bank],L=["Tycoon - Full Conversation File","Customer: "+(m.name||"-")+" | Bank: "+b.name+" | Loan: "+E.LABEL[m.product]+" | Stage: "+m.stage,"Created: "+m.created,"","Collected details:"];
 Object.keys(m.facts||{}).forEach(function(k){L.push("- "+k+": "+m.facts[k]);});if(!Object.keys(m.facts||{}).length)L.push("- (none yet)");
 L.push("","Transcript:");m.history.forEach(function(h){L.push("["+(h.ts?new Date(h.ts).toLocaleString():"")+"] "+({me:"Customer",bot:"Tycoon",off:"Bank Officer",sys:"System"}[h.role]||h.role)+": "+h.text);});
 L.push("","The assistant never approves, declines, or quotes rates - a licensed loan officer decides. SSN / card numbers are redacted.");return L.join("\n");}
function dlTxt(){var m=cur(),blob=new Blob([transcriptText(m)],{type:"text/plain"}),a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download="tycoon-conversation-"+(m.name||"customer")+".txt";document.body.appendChild(a);a.click();setTimeout(function(){URL.revokeObjectURL(a.href);a.remove();},1000);}
function dlPdf(){var m=cur(),w=window.open("","_blank");var esc=function(s){return String(s).replace(/[&<>]/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;"}[c];});};
 var html="<html><head><meta name=viewport content='width=device-width'><title>Tycoon conversation</title><style>body{font-family:-apple-system,Arial;padding:18px;font-size:13px}pre{white-space:pre-wrap}</style></head><body><pre>"+esc(transcriptText(m))+"</pre><script>setTimeout(function(){print()},300)<\/script></body></html>";
 if(w){w.document.write(html);w.document.close();}else{alert("Allow pop-ups to save as PDF, or use the TXT download.");}}
function save(){try{localStorage.setItem(KEY,JSON.stringify(S));}catch(e){}}
function cur(){for(var i=0;i<S.leads.length;i++)if(S.leads[i].id===S.active)return S.leads[i];return S.leads[0];}
var voices=[];function loadVoices(){try{voices=speechSynthesis.getVoices()||[];}catch(e){}}
if("speechSynthesis" in window){loadVoices();speechSynthesis.onvoiceschanged=loadVoices;}
/* Natural voice notes: studio neural MP3 clips (audio/*.mp3 male, audio/f/*.mp3 female) matched by reply text. */
var AM=window.TycoonAudio||{};
function nrm(t){return String(t).replace(/\s+/g," ").trim();}
function hsh(t){t=nrm(t);var x=5381;for(var i=0;i<t.length;i++){x=((Math.imul(x,33)>>>0)^t.charCodeAt(i))>>>0;}return x.toString(36);}
function clipFor(t){var c=[nrm(t)],n=c[0];
 c.push(n.replace(/^Hi [A-Z][A-Za-z'\-]*, this is/,"Hi there, this is"));c.push(n.replace(/^Hi [A-Z][A-Za-z'\-]*! /,""));
 c.push(n.replace(/^You're welcome [A-Z][A-Za-z'\-]*!/,"You're welcome!"));c.push(n.replace(/^Thanks [A-Z][A-Za-z'\-]* - /,"Thanks - "));
 for(var i=0;i<c.length;i++){var k=AM[hsh(c[i])];if(k)return k;}return null;}
function plan(t){var k=clipFor(t);if(k)return [{clip:k}];
 return String(t).split("\n").filter(function(l){return l.trim();}).map(function(l){var c=clipFor(l);return c?{clip:c}:{tts:l};});}
function isStudio(p){return p.every(function(s){return s.clip;});}
function pickVoice(){var v=voices.filter(function(v){return /^en[-_]US/i.test(v.lang);});if(!v.length)v=voices.filter(function(v){return /^en/i.test(v.lang);});
 var fem=S.voice==="f",good=/Premium|Enhanced|Siri|Neural|Natural/i,pref=fem?/Ava|Zoe|Allison|Samantha|Susan|Nicky|Aria|Jenny|Female/i:/Evan|Nathan|Tom|Aaron|Alex|Reed|Guy|Andrew|Male/i;
 return v.find(function(x){return good.test(x.name)&&pref.test(x.name);})||v.find(function(x){return pref.test(x.name);})||v.find(function(x){return good.test(x.name);})||v[0]||null;}
var player=new Audio();player.preload="auto";var playing=null;
function stopAll(){try{player.pause();}catch(e){}try{speechSynthesis.cancel();}catch(e){}if(playing&&playing.btn)playing.btn.textContent=playing.label;playing=null;}
function speak(t,btn){var p=plan(t),label=btn?btn.textContent:"";
 if(playing&&btn&&playing.btn===btn){stopAll();return;}stopAll();var job={btn:btn,label:label};playing=job;if(btn)btn.textContent="❚❚ Pause";
 var i=0;function next(){if(playing!==job)return;if(i>=p.length){stopAll();return;}var s=p[i++];
  if(s.clip){player.onended=next;player.onerror=next;player.src="./audio/"+(S.voice==="f"?"f/":"")+s.clip+".mp3";var pr=player.play();if(pr&&pr.catch)pr.catch(function(){if(playing===job)stopAll();});}
  else{if(!("speechSynthesis" in window)){next();return;}try{var u=new SpeechSynthesisUtterance(s.tts.replace(/^- /,""));var isAr=/[؀-ۿ]/.test(s.tts);u.lang=isAr?"ar-EG":"en-US";var vv=isAr?(voices.find(function(x){return /^ar[-_]EG/i.test(x.lang);})||voices.find(function(x){return /^ar/i.test(x.lang);})||null):pickVoice();if(vv)u.voice=vv;u.rate=0.98;u.onend=next;u.onerror=next;speechSynthesis.speak(u);}catch(e){next();}}}
 next();}
function bubble(h){var d=document.createElement("div");d.className="msg "+(h.role==="me"?"me":h.role==="off"?"bot off":h.role==="sys"?"sys":"bot");d.setAttribute("dir","auto");d.textContent=h.text;if(h.role==="sys")return d;
 if(h.role!=="me"){var b=document.createElement("button");b.className="play";b.type="button";b.textContent=(h.audio||isStudio(plan(h.text))||aiOn())?"▶ Play voice note":"▶ Play (live voice)";b.onclick=function(){speakMsg(h,b);};d.appendChild(document.createElement("br"));d.appendChild(b);h._btn=b;}
 return d;}
function lastBtn(){var b=document.querySelectorAll("#msgs .play");return b.length?b[b.length-1]:null;}
function render(){var m=cur(),b=E.BANKS[m.bank];$("hdrBank").textContent=b.name+" Loan Assistant";$("hdrSub").textContent=E.LABEL[m.product]+" · demo";
 $("who").textContent="Customer: "+(m.name||"(new)");$("autoSpeak").checked=!!S.autoSpeak;$("voiceSel").value=S.voice==="f"?"f":"m";
 var box=$("msgs");box.innerHTML="";m.history.forEach(function(h){box.appendChild(bubble(h));});if(thinking>0){var th=document.createElement("div");th.className="msg bot think";th.id="thinking";th.textContent="Thinking…";box.appendChild(th);}box.scrollTop=box.scrollHeight;aiPill();renderOfficer();setStatus();}
function renderOfficer(){var L=$("leads");L.innerHTML="";S.leads.slice().reverse().forEach(function(m){var r=document.createElement("div");r.className="lead";
 var s=document.createElement("div");s.innerHTML="";var t=document.createElement("b");t.textContent=(m.name||"(no name)");s.appendChild(t);
 s.appendChild(document.createTextNode(" · "+E.BANKS[m.bank].name+" · "+m.product+" · "+m.stage+(m.facts.amount?" · $"+Number(m.facts.amount).toLocaleString():"")+(m.id===S.active?" (active)":"")));
 var o=document.createElement("button");o.textContent="Open";o.onclick=function(){S.active=m.id;save();render();show("c");};r.appendChild(s);r.appendChild(o);L.appendChild(r);});
 var f=[];S.leads.forEach(function(m){(m.flags||[]).forEach(function(x){f.push((m.name||m.id)+": "+x.code+" — "+x.detail);});});
 var F=$("flags");F.innerHTML="";if(!f.length)F.textContent="No flags.";else f.forEach(function(x){var d=document.createElement("div");d.className="flag";d.textContent="⚑ "+x;F.appendChild(d);});}
function fillProducts(){var b=E.BANKS[$("oBank").value];var p=$("oProd");p.innerHTML="";b.products.forEach(function(k){var o=document.createElement("option");o.value=k;o.textContent=E.LABEL[k];p.appendChild(o);});}
function show(w){$("vCust").classList.toggle("on",w==="c");$("vOff").classList.toggle("on",w!=="c");$("tabCust").classList.toggle("on",w==="c");$("tabOff").classList.toggle("on",w!=="c");if(w==="c"){var x=$("msgs");x.scrollTop=x.scrollHeight;}}
function finishReply(m,me,reply,meta){var h={role:"bot",text:reply,ts:Date.now()};if(meta){if(meta.audio)h.audio=meta.audio;if(meta.lang)h.lang=meta.lang;if(meta.ai)h.ai=true;}
 m.history.push(h);
 if(h.audio&&/^https:/.test(h.audio)){h.audioG=gender();loadAudio(h.audio).catch(function(){});}
 if(m.sync){m.seq=(m.seq||0)+1;queueUp(m,{k:"turn",n:m.seq,me:me,bot:reply,facts:m.facts,stage:m.stage,ts:Date.now()});}
 if(m.history.length>400)m.history=m.history.slice(-400);if(m.qa.length>200)m.qa=m.qa.slice(-200);save();render();
 if(S.autoSpeak&&m.id===cur().id)speakMsg(h,lastBtn());}
function send(text){text=(text||"").trim();if(!text)return;var m=cur(),me=E.redact(text);
 var prior=m.history.slice(-16).filter(function(h){return h.role!=="sys";}).map(function(h){return {role:h.role,text:h.text};});
 var local=null;try{local=E.respond(m,text);}catch(e){local=null;}   /* keeps the officer file (facts / stage) in sync */
 m.history.push({role:"me",text:me,ts:Date.now()});save();
 if(!aiOn()){render();finishReply(m,me,local||"Sorry, something went wrong. Please try again.",null);return;}
 thinking++;render();
 aiChat(m,me,prior).then(function(d){thinking=Math.max(0,thinking-1);finishReply(m,me,d.text,{audio:d.audio_url,lang:d.lang,ai:true});})
  .catch(function(){thinking=Math.max(0,thinking-1);setAi(false);if(!m._offNote){m._offNote=1;m.history.push({role:"sys",text:"Offline mode — the live AI is unreachable right now; showing a basic answer.",ts:Date.now()});}
   finishReply(m,me,local||"Sorry, the assistant is unreachable right now. Please try again in a moment.",null);});}
/* ---- Live AI backend (OpenAI + natural neural voice). URL discovered from the officer inbox (backend_config / new_lead), never hardcoded. ---- */
var thinking=0,aiLive=false,aiChecked=false;
function aiOn(){return !!(S.backend&&aiLive);}
function aiPill(){var p=$("aiPill");if(!p)return;if(!S.backend||!aiChecked){p.style.display="none";return;}p.style.display="inline-block";
 p.textContent=aiLive?"🤖 AI Live":"⚠️ Offline mode";p.className="pill "+(aiLive?"ai":"offm");}
function setAi(v){aiLive=!!v;aiChecked=true;aiPill();}
function tfetch(url,opt,ms){opt=opt||{};opt.headers=Object.assign({"X-Pinggy-No-Screen":"1"},opt.headers||{});var c=window.AbortController?new AbortController():null,t=null;if(c){opt.signal=c.signal;t=setTimeout(function(){try{c.abort();}catch(e){}},ms||25000);}
 return fetch(url,opt).then(function(r){if(t)clearTimeout(t);return r;},function(e){if(t)clearTimeout(t);throw e;});}
/* Primary backend = permanent Render free web service (fixed URL; may need up to ~60 s to wake after idle). The officer-inbox (ntfy) / tunnel URL is only a fallback.
   checkBackend() probes both at once: the first healthy one is used immediately, and the primary takes over as soon as it answers. */
var PRIMARY="https://tycoon-ai.onrender.com";
function ping(u,ms){return tfetch(u+"/health",{cache:"no-store",referrerPolicy:"no-referrer"},ms).then(function(r){return r.ok?r.json():null;}).then(function(j){return !!(j&&j.ok);}).catch(function(){return false;});}
var checking=null;
function checkBackend(){if(checking)return checking;
 if(S.backend&&S.backend!==PRIMARY&&!S.alt)S.alt=S.backend;   /* migrate: the old tunnel URL becomes the fallback */
 if(!S.backend)S.backend=PRIMARY;
 var done=0,any=false,alt=S.alt&&S.alt!==PRIMARY?S.alt:"",total=alt?2:1;
 checking=new Promise(function(res){
  function fin(){done++;if(done>=total){setAi(any);checking=null;res(any);}}
  ping(PRIMARY,70000).then(function(ok){if(ok){any=true;S.backend=PRIMARY;save();setAi(true);}fin();});
  if(alt)ping(alt,9000).then(function(ok){if(ok){any=true;if(!(aiLive&&S.backend===PRIMARY)){S.backend=alt;save();setAi(true);}}fin();});
 });return checking;}
var recheck=false;
function setBackend(u){u=String(u||"").replace(/\/+$/,"");if(!/^https:\/\/[A-Za-z0-9.-]+(:\d+)?$/.test(u)||u===S.alt||u===PRIMARY)return;S.alt=u;save();
 /* if a probe is already running (e.g. the dead primary at startup), re-check as soon as it finishes instead of waiting for the 60 s timer */
 if(checking){if(!recheck){recheck=true;checking.then(function(){recheck=false;if(!aiLive)checkBackend();});}return;}
 checkBackend();}
function gender(){return S.voice==="f"?"female":"male";}
function officerInstr(m){return ((m.note||"")+"\nOpening message the customer received: "+((m.history[0]&&m.history[0].text)||"")).slice(0,2500);}
function aiChat(m,me,prior){var b=E.BANKS[m.bank];
 return tfetch(S.backend+"/chat",{method:"POST",headers:{"Content-Type":"application/json"},referrerPolicy:"no-referrer",cache:"no-store",
  body:JSON.stringify({bank_id:m.bank,bank_name:b.name,customer_name:m.name||"",lead_id:m.sync||"",officer_instructions:officerInstr(m),history:prior,message:me,lang:langPref(),voice_gender:gender(),async_audio:true,client_tz:(function(){try{return Intl.DateTimeFormat().resolvedOptions().timeZone||"";}catch(e){return "";}})()})},65000)
  .then(function(r){if(!r.ok)throw new Error("ai "+r.status);return r.json();}).then(function(d){if(!d||!d.text)throw new Error("empty");return d;});}
function ttsFor(h){return tfetch(S.backend+"/tts",{method:"POST",headers:{"Content-Type":"application/json"},referrerPolicy:"no-referrer",cache:"no-store",
  body:JSON.stringify({text:h.text,voice_gender:gender(),lang:(h.lang||langPref()||undefined),lead_id:(cur()&&cur().sync)||"",async_audio:true})},20000).then(function(r){if(!r.ok)throw new Error("tts");return r.json();})
  .then(function(d){if(!d.audio_url)throw new Error("no audio");h.audio=d.audio_url;h.audioG=gender();save();return h.audio;});}
var SILENT="data:audio/mpeg;base64,SUQzBAAAAAAAIlRTU0UAAAAOAAADTGF2ZjYxLjcuMTAzAAAAAAAAAAAAAAD/83DAAAAAAAAAAAAASW5mbwAAAA8AAAAIAAAD+gBHR0dHR0dHR0dHR0diYmJiYmJiYmJiYmJ8fHx8fHx8fHx8fHx8lpaWlpaWlpaWlpaWsbGxsbGxsbGxsbGxscvLy8vLy8vLy8vLy+Xl5eXl5eXl5eXl5eX///////////////8AAAAATGF2YzYxLjE5AAAAAAAAAAAAAAAAJALUAAAAAAAAA/rLK5WzAAAAAAAAAAAAAAAAAP/zQMQAAAADSAAAAABMQU1FMy4xMDBVVVVVVVVVVVVVTEFNRTMuMTAwVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//NCxFsAAANIAAAAAFVVVVVVVVVVVVVVVVVVVVVVVVVVTEFNRTMuMTAwVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//NAxKQAAANIAAAAAFVVVVVVVVVVVVVVVVVVVVVVVVVMQU1FMy4xMDBVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVX/80LEowAAA0gAAAAAVVVVVVVVVVVVVVVVVVVVVVVVVVVMQU1FMy4xMDBVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVX/80DEpAAAA0gAAAAAVVVVVVVVVVVVVVVVVVVVVVVVVUxBTUUzLjEwMFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVf/zQsSjAAADSAAAAABVVVVVVVVVVVVVVVVVVVVVVVVVVUxBTUUzLjEwMFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVf/zQMSkAAADSAAAAABVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//NCxKMAAANIAAAAAFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV";
var blobs={},inflight={};
function loadAudio(u){if(!/^https:/.test(u))return Promise.resolve(u);if(blobs[u])return Promise.resolve(blobs[u]);if(inflight[u])return inflight[u];
 return inflight[u]=tfetch(u,{cache:"force-cache",referrerPolicy:"no-referrer"},115000).then(function(r){if(!r.ok)throw new Error("audio "+r.status);return r.blob();})
  .then(function(b){if(!b||b.size<1000)throw new Error("audio small");var x=URL.createObjectURL(b.type?b:new Blob([b],{type:"audio/mpeg"}));blobs[u]=x;delete inflight[u];return x;},function(e){delete inflight[u];throw e;});}
function unlockAudio(){try{if(playing)return;player.src=SILENT;var p=player.play();if(p&&p.catch)p.catch(function(){});}catch(e){}}
/* Natural voice first: the reply's own MP3 -> studio clip -> fresh /tts MP3 -> browser speech only as last resort. */
function speakMsg(h,btn){
 if(playing&&btn&&playing.btn===btn){stopAll();return;}
 var useAudio=h.audio&&(!h.audioG||h.audioG===gender());
 if(!useAudio&&isStudio(plan(h.text))){speak(h.text,btn);return;}
 if(!useAudio&&!aiOn()){speak(h.text,btn);return;}
 stopAll();var job={btn:btn,label:btn?btn.textContent:""};playing=job;if(btn)btn.textContent="⏳ Loading…";
 unlockAudio();
 function playUrl(u,retry){if(playing!==job)return;player.onended=function(){if(playing===job)stopAll();};
  player.onerror=function(){if(playing!==job)return;if(retry&&aiOn()){ttsFor(h).then(function(x){playUrl(x,false);}).catch(function(){stopAll();speak(h.text,btn);});}else{stopAll();speak(h.text,btn);}};
  if(btn)btn.textContent="⏳ Loading…";
  loadAudio(u).then(function(src){if(playing!==job)return;player.src=src;if(btn)btn.textContent="❚❚ Pause";var pr=player.play();if(pr&&pr.catch)pr.catch(function(){if(playing===job){stopAll();}});},
   function(){if(playing!==job)return;player.onerror();});}
 if(useAudio)playUrl(h.audio,true);
 else ttsFor(h).then(function(u){playUrl(u,false);}).catch(function(){if(playing===job){stopAll();speak(h.text,btn);}});}
/* Permanent customer inbox: the installed Home Screen app (bare URL, no #sync) listens here for every new Bank Officer order sent from @Tiqon_bot. */
var INBOX="tycoon-inbox-ahmed-9b4f2e1a7c8d",SEEN_KEY="tycoon_seen_sync_ids",inboxBusy=false;
function seenIds(){try{var a=JSON.parse(localStorage.getItem(SEEN_KEY)||"[]");return Array.isArray(a)?a:[];}catch(e){return [];}}
function markSeen(id){var a=seenIds();if(a.indexOf(id)<0){a.push(id);if(a.length>200)a=a.slice(-200);try{localStorage.setItem(SEEN_KEY,JSON.stringify(a));}catch(e){}}}
function toast(m){var old=$("toast");if(old)old.remove();var d=document.createElement("div");d.id="toast";d.setAttribute("role","status");
 d.style.cssText="position:fixed;left:12px;right:12px;top:calc(env(safe-area-inset-top,0px) + 10px);z-index:99;background:#0F2942;color:#fff;border:1px solid #d4af37;border-radius:14px;padding:12px 14px;box-shadow:0 8px 24px rgba(0,0,0,.35);font-size:15px;display:flex;align-items:center;gap:10px";
 var t=document.createElement("span");t.style.flex="1";t.textContent="📩 New message from "+E.BANKS[m.bank].name;d.appendChild(t);
 var b=document.createElement("button");b.type="button";b.textContent="▶ Play";b.style.cssText="background:#d4af37;color:#0F2942;border:0;border-radius:10px;padding:7px 12px;font-weight:700";
 b.onclick=function(){var x=document.querySelectorAll("#msgs .play");speakMsg(m.history[0],x.length?x[0]:null);d.remove();};d.appendChild(b);
 var c=document.createElement("button");c.type="button";c.textContent="✕";c.setAttribute("aria-label","Close");c.style.cssText="background:none;border:0;color:#fff;font-size:16px";c.onclick=function(){d.remove();};d.appendChild(c);
 document.body.appendChild(d);setTimeout(function(){if(d.parentNode)d.remove();},12000);}
function pollInbox(){if(inboxBusy||document.hidden)return;inboxBusy=true;
 fetch(RELAY+"/"+INBOX+"/json?poll=1&since="+encodeURIComponent(S.inboxSince||"2h"),{cache:"no-store",referrerPolicy:"no-referrer",signal:(window.AbortSignal&&AbortSignal.timeout?AbortSignal.timeout(8000):undefined)}).then(function(r){if(!r.ok)throw new Error("inbox "+r.status);return r.text();}).then(function(t){
  var seen=seenIds(),added=null,lastBackend="";
  t.split("\n").forEach(function(l){if(!l.trim())return;var ev;try{ev=JSON.parse(l);}catch(e){return;}if(ev.event!=="message")return;S.inboxSince=ev.id;
   var p;try{p=JSON.parse(ev.message);}catch(e){return;}if(p&&p.backend_url)lastBackend=p.backend_url;if(!p||p.type!=="new_lead")return;var sid=String(p.sync_id||"").toLowerCase();if(!SYNC_RX.test(sid)||seen.indexOf(sid)>=0)return;
   seen.push(sid);markSeen(sid);for(var i=0;i<S.leads.length;i++)if(S.leads[i].sync===sid)return;
   var m=E.newSession({name:String(p.name||""),bank:E.BANKS[p.bank]?p.bank:"bmo",product:String(p.product||"mortgage"),note:String(p.note||"")});
   if(p.greeting)m.history[0].text=E.redact(String(p.greeting)).slice(0,2000);m.sync=sid;m.seq=0;m.outbox=[];m.downSince="all";m.fromInbox=true;S.leads.push(m);added=m;
   queueUp(m,{k:"open",name:m.name,bank:m.bank,product:m.product,greeting:m.history[0].text,ts:Date.now()});});
  inboxBusy=false;if(lastBackend)setBackend(lastBackend);save();if(added){S.active=added.id;save();render();show("c");toast(added);var gh=added.history[0];
   checkBackend().then(function(ok){if(ok)ttsFor(gh).then(function(){render();}).catch(function(){});});if(S.autoSpeak)speakMsg(gh,null);}
 }).catch(function(){inboxBusy=false;});}
langPref();load();linkFromHash();
window.addEventListener("hashchange",function(){linkFromHash();render();show("c");});
E.BANK_IDS.forEach(function(id){var o=document.createElement("option");o.value=id;o.textContent=E.BANKS[id].name;$("oBank").appendChild(o);});
$("oBank").onchange=fillProducts;fillProducts();
$("tabCust").onclick=function(){show("c");};$("tabOff").onclick=function(){show("o");};
$("form").onsubmit=function(e){e.preventDefault();try{stopListening();}catch(x){}if(S.autoSpeak)unlockAudio();var v=$("inp").value;$("inp").value="";send(v);};
$("autoSpeak").onchange=function(){S.autoSpeak=this.checked;save();};
$("voiceSel").onchange=function(){S.voice=this.value;save();stopAll();};
$("start").onclick=function(){var m=E.newSession({name:$("oName").value.trim(),bank:$("oBank").value,product:$("oProd").value,note:$("oNote").value});
 S.leads.push(m);S.active=m.id;save();render();show("c");if(S.autoSpeak)speakMsg(m.history[0],lastBtn());};
$("reset").onclick=function(){if(confirm("Clear all conversations and memory on this phone?")){localStorage.removeItem(KEY);load();render();show("c");}};
/* ---- Voice input: can NEVER freeze the UI. The input box and Send stay enabled the whole time; every exit path goes through stopListening(). ---- */
var SR=window.SpeechRecognition||window.webkitSpeechRecognition,rec=null,mic=$("mic"),isListening=false,tm={a:null,b:null,c:null},gotAudio=false,gotResult=false,finalT="",progWrite=false;
function note(msg,ms){var old=$("status");if(old)old.remove();var d=document.createElement("div");d.id="status";d.setAttribute("role","status");
 d.style.cssText="position:fixed;left:12px;right:12px;top:calc(env(safe-area-inset-top,0px) + 8px);z-index:98;background:#0F2942;color:#fff;border:1px solid #d4af37;border-radius:14px;padding:11px 14px;box-shadow:0 8px 24px rgba(0,0,0,.35);font-size:14px;line-height:1.35";
 d.textContent=msg;d.onclick=function(){d.remove();};document.body.appendChild(d);setTimeout(function(){if(d.parentNode)d.remove();},ms||9000);}
function setInp(v){progWrite=true;try{$("inp").value=v;}finally{progWrite=false;}}
function clearTimers(){for(var k in tm){if(tm[k]){clearTimeout(tm[k]);tm[k]=null;}}}
function micReset(){try{mic.classList.remove("rec");mic.textContent="🎤";mic.setAttribute("aria-pressed","false");mic.disabled=false;}catch(e){}}
/* Single exit: abort recognition, clear every timer, restore the button. Never throws. */
function stopListening(){var r=rec;rec=null;isListening=false;try{clearTimers();}catch(e){}
 try{if(r){r.onresult=r.onerror=r.onend=r.onaudiostart=r.onspeechstart=r.onstart=null;try{r.abort();}catch(e){try{r.stop();}catch(e2){}}}}catch(e){}
 micReset();}
function hangFallback(msg){stopListening();try{$("inp").focus();}catch(e){}
 note(msg||"iPhone web mic didn't respond — tap the box and use your iPhone keyboard 🎙️ to speak, or type here.");}
function armWatchdogs(r){clearTimers();
 tm.a=setTimeout(function(){if(rec===r&&!gotAudio&&!gotResult)hangFallback();},5000);        /* no audio start / result within 5 s = silent iOS hang */
 tm.b=setTimeout(function(){if(rec===r&&!gotResult)hangFallback();},12000);                  /* no transcript at all within 12 s */
 tm.c=setTimeout(function(){if(rec===r){var t=finalT||$("inp").value;stopListening();if(t.trim()){setInp("");send(t);}}},30000);} /* hard cap */
function startListening(){
 try{rec=new SR();}catch(e){rec=null;hangFallback("Voice input isn't available here — use your iPhone keyboard 🎙️ or type.");return;}
 var r=rec;isListening=true;gotAudio=false;gotResult=false;finalT="";mic.classList.add("rec");mic.setAttribute("aria-pressed","true");
 try{r.lang="en-US";r.interimResults=true;r.continuous=false;try{r.maxAlternatives=1;}catch(e){}}catch(e){}
 r.onstart=function(){};
 r.onaudiostart=function(){if(rec===r)gotAudio=true;};
 r.onspeechstart=function(){if(rec===r)gotAudio=true;};
 r.onresult=function(ev){if(rec!==r)return;try{gotResult=gotAudio=true;var t="";for(var i=0;i<ev.results.length;i++)t+=ev.results[i][0].transcript;setInp(t);
   if(ev.results[ev.results.length-1].isFinal)finalT=t;
   if(tm.b){clearTimeout(tm.b);tm.b=setTimeout(function(){if(rec===r){var x=finalT||$("inp").value;stopListening();if(x.trim()){setInp("");send(x);}}},8000);}}catch(e){stopListening();}};
 r.onerror=function(ev){if(rec!==r)return;var c=ev&&ev.error||"";try{
   if(c==="not-allowed"||c==="service-not-allowed")hangFallback("Microphone is blocked for this app — use your iPhone keyboard 🎙️ to speak, or type here.");
   else if(c==="no-speech")hangFallback("Didn't hear anything — try again, or use your iPhone keyboard 🎙️ / type here.");
   else if(c==="audio-capture")hangFallback("No microphone found — use your iPhone keyboard 🎙️ or type here.");
   else if(c==="aborted"){stopListening();}
   else hangFallback("Voice input hiccup ("+(c||"error")+") — use your iPhone keyboard 🎙️ or type here.");
  }finally{stopListening();}};
 r.onend=function(){if(rec!==r)return;var t="";try{t=finalT||$("inp").value;}finally{stopListening();}
  if(t&&t.trim()){setInp("");send(t);}else if(!gotResult){try{$("inp").focus();}catch(e){}note("Didn't catch that — tap 🎤 to retry, or use your iPhone keyboard 🎙️ / type here.",6000);}};
 try{armWatchdogs(r);r.start();}catch(e){hangFallback("Voice input couldn't start — use your iPhone keyboard 🎙️ or type here.");}
}
mic.onclick=function(){
 try{
  if(isListening||rec){var t=$("inp").value;stopListening();if(t.trim())note("Tap ➤ to send what I heard, or keep typing.",4000);return;}  /* tap while listening = immediate stop */
  if(!SR){try{$("inp").focus();}catch(e){}note("Voice input isn't available in this browser — tap the box and use your iPhone keyboard 🎙️ to speak, or type here.");return;}
  startListening();
 }catch(e){stopListening();}
};
/* typing or submitting while listening immediately cancels the mic so the two never fight over the input */
$("inp").addEventListener("input",function(){if(!progWrite&&isListening)stopListening();});
$("inp").addEventListener("focus",function(){if(isListening&&gotAudio===false&&!gotResult){/* keep listening; watchdog covers a hang */}});
document.addEventListener("visibilitychange",function(){if(document.hidden&&isListening)stopListening();});
window.addEventListener("pagehide",function(){stopListening();});
/* ↻ : check the inbox for new bank orders now + ask the service worker for a newer version */
$("refresh").onclick=function(){var b=this;b.classList.add("spin");try{if(window.tycoonCheckUpdate)window.tycoonCheckUpdate();}catch(e){}
 inboxBusy=false;var before=S.leads.length;pollInbox();
 setTimeout(function(){b.classList.remove("spin");note(S.leads.length>before?"📩 New bank order received":"✓ Up to date · "+(window.TYCOON_VERSION||"")+" · no new bank orders",3500);},1500);};
$("ver").textContent=window.TYCOON_VERSION||"v7";
$("finish").onclick=finishSend;$("dlTxt").onclick=dlTxt;$("dlPdf").onclick=dlPdf;
render();checkBackend();setInterval(function(){if(!document.hidden)checkBackend();},60000);flush();setInterval(pollDown,6000);setTimeout(pollDown,800);pollInbox();setInterval(pollInbox,4000);document.addEventListener("visibilitychange",function(){if(!document.hidden){pollInbox();pollDown();flush();checkBackend();}});
})();
