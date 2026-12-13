(function(){
"use strict";
var E=window.TycoonEngine,KEY="tycoon.app.v1",S;
/* Live link to the bank officer on Telegram (@Tiqon_bot) through a free public relay (ntfy.sh, CORS *). The sync id is a 128-bit random
   id that arrives ONLY in the URL fragment (#sync=...), so it is never sent to GitHub or in a Referer. Customer text is redacted first. */
var RELAY="https://ntfy.sh",SYNC_RX=/^[0-9a-f]{32}$/;
function $(id){return document.getElementById(id);}
function load(){try{S=JSON.parse(localStorage.getItem(KEY)||"null");}catch(e){S=null;}
 if(!S||!S.leads||!S.leads.length){var m=E.newSession({name:"Ahmed",bank:"bmo",product:"mortgage",note:"Called the bank about a residential mortgage."});S={leads:[m],active:m.id,autoSpeak:false};save();}}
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
  save();if(got&&m.id===cur().id){render();if(S.autoSpeak)speak(m.history[m.history.length-1].text,lastBtn());}}).catch(function(){});}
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
  else{if(!("speechSynthesis" in window)){next();return;}try{var u=new SpeechSynthesisUtterance(s.tts.replace(/^- /,""));u.lang="en-US";var vv=pickVoice();if(vv)u.voice=vv;u.rate=0.98;u.onend=next;u.onerror=next;speechSynthesis.speak(u);}catch(e){next();}}}
 next();}
function bubble(h){var d=document.createElement("div");d.className="msg "+(h.role==="me"?"me":h.role==="off"?"bot off":h.role==="sys"?"sys":"bot");d.textContent=h.text;if(h.role==="sys")return d;
 if(h.role!=="me"){var b=document.createElement("button");b.className="play";b.type="button";b.textContent=isStudio(plan(h.text))?"▶ Play voice note":"▶ Play (live voice)";b.onclick=function(){speak(h.text,b);};d.appendChild(document.createElement("br"));d.appendChild(b);h._btn=b;}
 return d;}
function lastBtn(){var b=document.querySelectorAll("#msgs .play");return b.length?b[b.length-1]:null;}
function render(){var m=cur(),b=E.BANKS[m.bank];$("hdrBank").textContent=b.name+" Loan Assistant";$("hdrSub").textContent=E.LABEL[m.product]+" · demo";
 $("who").textContent="Customer: "+(m.name||"(new)");$("autoSpeak").checked=!!S.autoSpeak;$("voiceSel").value=S.voice==="f"?"f":"m";
 var box=$("msgs");box.innerHTML="";m.history.forEach(function(h){box.appendChild(bubble(h));});box.scrollTop=box.scrollHeight;renderOfficer();setStatus();}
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
 if(m.sync){m.seq=(m.seq||0)+1;queueUp(m,{k:"turn",n:m.seq,me:E.redact(text),bot:reply,facts:m.facts,stage:m.stage,ts:Date.now()});}
 if(m.history.length>400)m.history=m.history.slice(-400);if(m.qa.length>200)m.qa=m.qa.slice(-200);save();render();if(S.autoSpeak)speak(reply,lastBtn());}
/* Permanent customer inbox: the installed Home Screen app (bare URL, no #sync) listens here for every new Bank Officer order sent from @Tiqon_bot. */
var INBOX="tycoon-inbox-ahmed-9b4f2e1a7c8d",SEEN_KEY="tycoon_seen_sync_ids",inboxBusy=false;
function seenIds(){try{var a=JSON.parse(localStorage.getItem(SEEN_KEY)||"[]");return Array.isArray(a)?a:[];}catch(e){return [];}}
function markSeen(id){var a=seenIds();if(a.indexOf(id)<0){a.push(id);if(a.length>200)a=a.slice(-200);try{localStorage.setItem(SEEN_KEY,JSON.stringify(a));}catch(e){}}}
function toast(m){var old=$("toast");if(old)old.remove();var d=document.createElement("div");d.id="toast";d.setAttribute("role","status");
 d.style.cssText="position:fixed;left:12px;right:12px;top:calc(env(safe-area-inset-top,0px) + 10px);z-index:99;background:#0F2942;color:#fff;border:1px solid #d4af37;border-radius:14px;padding:12px 14px;box-shadow:0 8px 24px rgba(0,0,0,.35);font-size:15px;display:flex;align-items:center;gap:10px";
 var t=document.createElement("span");t.style.flex="1";t.textContent="📩 New message from "+E.BANKS[m.bank].name;d.appendChild(t);
 var b=document.createElement("button");b.type="button";b.textContent="▶ Play";b.style.cssText="background:#d4af37;color:#0F2942;border:0;border-radius:10px;padding:7px 12px;font-weight:700";
 b.onclick=function(){var x=document.querySelectorAll("#msgs .play");speak(m.history[0].text,x.length?x[0]:null);d.remove();};d.appendChild(b);
 var c=document.createElement("button");c.type="button";c.textContent="✕";c.setAttribute("aria-label","Close");c.style.cssText="background:none;border:0;color:#fff;font-size:16px";c.onclick=function(){d.remove();};d.appendChild(c);
 document.body.appendChild(d);setTimeout(function(){if(d.parentNode)d.remove();},12000);}
function pollInbox(){if(inboxBusy||document.hidden)return;inboxBusy=true;
 fetch(RELAY+"/"+INBOX+"/json?poll=1&since="+encodeURIComponent(S.inboxSince||"2h"),{cache:"no-store",referrerPolicy:"no-referrer"}).then(function(r){if(!r.ok)throw new Error("inbox "+r.status);return r.text();}).then(function(t){
  var seen=seenIds(),added=null;
  t.split("\n").forEach(function(l){if(!l.trim())return;var ev;try{ev=JSON.parse(l);}catch(e){return;}if(ev.event!=="message")return;S.inboxSince=ev.id;
   var p;try{p=JSON.parse(ev.message);}catch(e){return;}if(!p||p.type!=="new_lead")return;var sid=String(p.sync_id||"").toLowerCase();if(!SYNC_RX.test(sid)||seen.indexOf(sid)>=0)return;
   seen.push(sid);markSeen(sid);for(var i=0;i<S.leads.length;i++)if(S.leads[i].sync===sid)return;
   var m=E.newSession({name:String(p.name||""),bank:E.BANKS[p.bank]?p.bank:"bmo",product:String(p.product||"mortgage"),note:String(p.note||"")});
   if(p.greeting)m.history[0].text=E.redact(String(p.greeting)).slice(0,2000);m.sync=sid;m.seq=0;m.outbox=[];m.downSince="all";m.fromInbox=true;S.leads.push(m);added=m;
   queueUp(m,{k:"open",name:m.name,bank:m.bank,product:m.product,greeting:m.history[0].text,ts:Date.now()});});
  inboxBusy=false;save();if(added){S.active=added.id;save();render();show("c");toast(added);if(S.autoSpeak)speak(added.history[0].text,null);}
 }).catch(function(){inboxBusy=false;});}
load();linkFromHash();
window.addEventListener("hashchange",function(){linkFromHash();render();show("c");});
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
$("finish").onclick=finishSend;$("dlTxt").onclick=dlTxt;$("dlPdf").onclick=dlPdf;
render();flush();setInterval(pollDown,6000);setTimeout(pollDown,800);pollInbox();setInterval(pollInbox,4000);document.addEventListener("visibilitychange",function(){if(!document.hidden){pollInbox();pollDown();flush();}});
if("serviceWorker" in navigator){window.addEventListener("load",function(){navigator.serviceWorker.register("./sw.js").catch(function(){});});}
})();
