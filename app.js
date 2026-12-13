(function(){
"use strict";
var E=window.TycoonEngine,KEY="tycoon.app.v1",S;
function $(id){return document.getElementById(id);}
function load(){try{S=JSON.parse(localStorage.getItem(KEY)||"null");}catch(e){S=null;}
 if(!S||!S.leads||!S.leads.length){var m=E.newSession({name:"Ahmed",bank:"bmo",product:"mortgage",note:"Called the bank about a residential mortgage."});S={leads:[m],active:m.id,autoSpeak:false};save();}}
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
  else{if(!("speechSynthesis" in window)){next();return;}try{var u=new SpeechSynthesisUtterance(s.tts.replace(/^- /,""));u.lang="en-US";var vv=pickVoice();if(vv)u.voice=vv;u.rate=0.98;u.onend=next;u.onerror=next;speechSynthesis.speak(u);}catch(e){next();}}}
 next();}
function bubble(h){var d=document.createElement("div");d.className="msg "+(h.role==="me"?"me":"bot");d.textContent=h.text;
 if(h.role!=="me"){var b=document.createElement("button");b.className="play";b.type="button";b.textContent=isStudio(plan(h.text))?"▶ Play voice note":"▶ Play (live voice)";b.onclick=function(){speak(h.text,b);};d.appendChild(document.createElement("br"));d.appendChild(b);h._btn=b;}
 return d;}
function lastBtn(){var b=document.querySelectorAll("#msgs .play");return b.length?b[b.length-1]:null;}
function render(){var m=cur(),b=E.BANKS[m.bank];$("hdrBank").textContent=b.name+" Loan Assistant";$("hdrSub").textContent=E.LABEL[m.product]+" · demo";
 $("who").textContent="Customer: "+(m.name||"(new)");$("autoSpeak").checked=!!S.autoSpeak;$("voiceSel").value=S.voice==="f"?"f":"m";
 var box=$("msgs");box.innerHTML="";m.history.forEach(function(h){box.appendChild(bubble(h));});box.scrollTop=box.scrollHeight;renderOfficer();}
function renderOfficer(){var L=$("leads");L.innerHTML="";S.leads.slice().reverse().forEach(function(m){var r=document.createElement("div");r.className="lead";
 var s=document.createElement("div");s.innerHTML="";var t=document.createElement("b");t.textContent=(m.name||"(no name)");s.appendChild(t);
 s.appendChild(document.createTextNode(" · "+E.BANKS[m.bank].name+" · "+m.product+" · "+m.stage+(m.facts.amount?" · $"+Number(m.facts.amount).toLocaleString():"")+(m.id===S.active?" (active)":"")));
 var o=document.createElement("button");o.textContent="Open";o.onclick=function(){S.active=m.id;save();render();show("c");};r.appendChild(s);r.appendChild(o);L.appendChild(r);});
 var f=[];S.leads.forEach(function(m){(m.flags||[]).forEach(function(x){f.push((m.name||m.id)+": "+x.code+" — "+x.detail);});});
 var F=$("flags");F.innerHTML="";if(!f.length)F.textContent="No flags.";else f.forEach(function(x){var d=document.createElement("div");d.className="flag";d.textContent="⚑ "+x;F.appendChild(d);});}
function fillProducts(){var b=E.BANKS[$("oBank").value];var p=$("oProd");p.innerHTML="";b.products.forEach(function(k){var o=document.createElement("option");o.value=k;o.textContent=E.LABEL[k];p.appendChild(o);});}
function show(w){$("vCust").classList.toggle("on",w==="c");$("vOff").classList.toggle("on",w!=="c");$("tabCust").classList.toggle("on",w==="c");$("tabOff").classList.toggle("on",w!=="c");if(w==="c"){var x=$("msgs");x.scrollTop=x.scrollHeight;}}
function send(text){text=(text||"").trim();if(!text)return;var m=cur();var reply=E.respond(m,text);
 m.history.push({role:"me",text:E.redact(text),ts:Date.now()});m.history.push({role:"bot",text:reply,ts:Date.now()});
 if(m.history.length>400)m.history=m.history.slice(-400);if(m.qa.length>200)m.qa=m.qa.slice(-200);save();render();if(S.autoSpeak)speak(reply,lastBtn());}
load();
E.BANK_IDS.forEach(function(id){var o=document.createElement("option");o.value=id;o.textContent=E.BANKS[id].name;$("oBank").appendChild(o);});
$("oBank").onchange=fillProducts;fillProducts();
$("tabCust").onclick=function(){show("c");};$("tabOff").onclick=function(){show("o");};
$("form").onsubmit=function(e){e.preventDefault();var v=$("inp").value;$("inp").value="";send(v);};
$("autoSpeak").onchange=function(){S.autoSpeak=this.checked;save();};
$("voiceSel").onchange=function(){S.voice=this.value;save();stopAll();};
$("start").onclick=function(){var m=E.newSession({name:$("oName").value.trim(),bank:$("oBank").value,product:$("oProd").value,note:$("oNote").value});
 S.leads.push(m);S.active=m.id;save();render();show("c");if(S.autoSpeak)speak(m.history[0].text,lastBtn());};
$("reset").onclick=function(){if(confirm("Clear all conversations and memory on this phone?")){localStorage.removeItem(KEY);load();render();show("c");}};
var SR=window.SpeechRecognition||window.webkitSpeechRecognition,rec=null,mic=$("mic");
mic.onclick=function(){if(!SR){alert("Voice input isn't available in this browser. On iPhone you can also tap the keyboard's microphone key to dictate.");return;}
 if(rec){try{rec.stop();}catch(e){}return;}
 rec=new SR();rec.lang="en-US";rec.interimResults=true;rec.continuous=false;var finalT="";mic.classList.add("rec");
 rec.onresult=function(ev){var t="";for(var i=0;i<ev.results.length;i++){t+=ev.results[i][0].transcript;}$("inp").value=t;if(ev.results[ev.results.length-1].isFinal)finalT=t;};
 rec.onerror=function(){};rec.onend=function(){mic.classList.remove("rec");rec=null;var t=finalT||$("inp").value;if(t.trim()){$("inp").value="";send(t);}};
 try{rec.start();}catch(e){mic.classList.remove("rec");rec=null;}};
render();
if("serviceWorker" in navigator){window.addEventListener("load",function(){navigator.serviceWorker.register("./sw.js").catch(function(){});});}
})();
