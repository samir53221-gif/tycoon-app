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
function speak(t){if(!("speechSynthesis" in window))return alert("Voice playback isn't supported in this browser.");
 try{speechSynthesis.cancel();var u=new SpeechSynthesisUtterance(t.replace(/\n- /g,". ").replace(/\n/g,". "));u.lang="en-US";
 var v=voices.filter(function(v){return /en-US/i.test(v.lang);});if(v.length)u.voice=v.find(function(x){return /Samantha|Google US English|Aria|Jenny/i.test(x.name);})||v[0];
 u.rate=1;speechSynthesis.speak(u);}catch(e){}}
function bubble(h){var d=document.createElement("div");d.className="msg "+(h.role==="me"?"me":"bot");d.textContent=h.text;
 if(h.role!=="me"){var b=document.createElement("button");b.className="play";b.type="button";b.textContent="▶ Play voice note";b.onclick=function(){speak(h.text);};d.appendChild(document.createElement("br"));d.appendChild(b);}
 return d;}
function render(){var m=cur(),b=E.BANKS[m.bank];$("hdrBank").textContent=b.name+" Loan Assistant";$("hdrSub").textContent=E.LABEL[m.product]+" · demo";
 $("who").textContent="Customer: "+(m.name||"(new)");$("autoSpeak").checked=!!S.autoSpeak;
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
 if(m.history.length>400)m.history=m.history.slice(-400);if(m.qa.length>200)m.qa=m.qa.slice(-200);save();render();if(S.autoSpeak)speak(reply);}
load();
E.BANK_IDS.forEach(function(id){var o=document.createElement("option");o.value=id;o.textContent=E.BANKS[id].name;$("oBank").appendChild(o);});
$("oBank").onchange=fillProducts;fillProducts();
$("tabCust").onclick=function(){show("c");};$("tabOff").onclick=function(){show("o");};
$("form").onsubmit=function(e){e.preventDefault();var v=$("inp").value;$("inp").value="";send(v);};
$("autoSpeak").onchange=function(){S.autoSpeak=this.checked;save();};
$("start").onclick=function(){var m=E.newSession({name:$("oName").value.trim(),bank:$("oBank").value,product:$("oProd").value,note:$("oNote").value});
 S.leads.push(m);S.active=m.id;save();render();show("c");if(S.autoSpeak)speak(m.history[0].text);};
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
