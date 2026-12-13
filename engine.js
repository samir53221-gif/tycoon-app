/* Tycoon - client-side banking assistant demo (static PWA, no server, no network calls).
   Bank profiles are DEMO simulation profiles built from public bank web pages (2026-12-12); not affiliated with or endorsed by the banks. */
(function(root){
"use strict";
var BANKS = {
 bmo:{id:"bmo",name:"BMO Bank",nmls:"401052",legal:"BMO Bank N.A. (Member FDIC)",color:"#0079c1",products:["mortgage","smb"],officer:"Sarah Mitchell (synthetic officer)",aliases:["bmo bank","bmo harris","bmo"],
  limits:{smb:{min_amount:10000}},
  notOffered:{consumer:"BMO's official U.S. loans page lists a Home Equity Line of Credit and Home Equity Loans as its personal borrowing options; no general unsecured personal installment loan is listed.",dscr:"No consumer investor-property (DSCR) loan is published; BMO publishes business real estate loans from $100,000 through business banking."},
  facts:[["mortgage","Fixed-rate, adjustable-rate (ARM) and jumbo mortgages; jumbo = loans greater than $832,750; FHA loans for owner-occupied 1-4 unit primary residences; VA loans (Certificate of Eligibility)."],
   ["mortgage","Client discounts: $500 / $750 / $1,000 closing-cost discount by loan amount; 0.125% rate discount with autopay from a BMO consumer checking account (not for HFA, FHA, VA, State Bond loans)."],
   ["mortgage","Home Equity Line of Credit (variable rate first 10 years, then 20-year repayment) and Home Equity Loans."],
   ["smb","Business loans beginning at $10,000; business real estate loans beginning at $100,000; business line of credit beginning at $10,000; BMO is a Preferred SBA lender; SBA 504 funding may be up to $5.5 million."],
   ["smb","SBA: real estate terms up to 25 years; equipment, working capital and inventory up to 10 years."],
   ["smb","Checklist: signed business loan application; collateral information for all loan sizes; commitments >$50,000-$100,000: business tax return or accountant-prepared financial statement + personal tax return; >$100,000: 2 years business tax returns or accountant-prepared financials + 2 years personal tax returns; SBA requests and businesses under two years need additional forms."]],
  notes:["Business >$100,000: 2 years business + 2 years personal tax returns (BMO checklist).","Businesses established under two years need additional forms (BMO checklist)."],
  extraDocs:{smb:["Signed business loan application","Collateral information","Personal tax returns (2 years)"]}},
 chase:{id:"chase",name:"JPMorgan Chase",nmls:"399798",legal:"JPMorgan Chase Bank, N.A. (Member FDIC)",color:"#0b4f9c",products:["mortgage","smb"],officer:"Daniel Brooks (synthetic officer)",aliases:["jpmorgan chase","jp morgan chase","jpmorgan","jp morgan","chase"],
  limits:{smb:{min_amount:5000,max_term_months:84}},
  notOffered:{consumer:"JPMorgan Chase currently doesn't offer unsecured personal loans.",dscr:"No consumer investor-property (DSCR) loan is published on chase.com."},
  facts:[["mortgage","Home lending incl. FHA loans (up-front and annual FHA mortgage insurance apply); guaranteed on-time closing or $5,000."],
   ["smb","Business term loans from $5,000, terms as long as seven years, fixed monthly payments; business lines of credit from $10,000."],
   ["smb","Checklist: most recent business and personal tax returns for all principals - most programs require the previous three years; financial statements; collateral documents."]],
  notes:["Business term loans: $5,000 minimum, up to 7 years (chase.com).","Business tax returns: most programs require 3 years (chase.com checklist)."],
  extraDocs:{smb:["Business & personal tax returns (3 years)","Collateral documents"]}},
 bofa:{id:"bofa",name:"Bank of America",nmls:"399802",legal:"Bank of America, N.A. (Member FDIC)",color:"#c8102e",products:["mortgage","smb"],officer:"Maria Lopez (synthetic officer)",aliases:["bank of america","bankofamerica","bofa","boa","merrill"],
  limits:{smb:{min_time_in_business_months:24,min_annual_revenue:250000}},
  notOffered:{consumer:"Bank of America doesn't offer a general-purpose personal loan; its closest product is Balance Assist ($300-$500 for eligible checking customers).",dscr:"No consumer investor-property (DSCR) loan is published."},
  facts:[["mortgage","30-year fixed, 15-year fixed and 5y/6m ARM; home equity line of credit."],
   ["smb","Business financing requires current ownership for at least 2 years and minimum annual revenue of $250,000; secured loans generally require collateral (blanket lien, equipment or real estate); SBA 7(a), 504, Express."]],
  notes:["Business: 2 years under current ownership + $250,000 minimum annual revenue (published)."],
  extraDocs:{smb:["Collateral documents"]}},
 wellsfargo:{id:"wellsfargo",name:"Wells Fargo",nmls:"399801",legal:"Wells Fargo Bank, N.A. (Member FDIC)",color:"#b31b1b",products:["consumer","mortgage","smb"],officer:"James Carter (synthetic officer)",aliases:["wells fargo","wellsfargo"],
  limits:{consumer:{min_amount:3000,max_amount:100000,max_term_months:84}},
  notOffered:{dscr:"No consumer investor-property (DSCR) loan is published."},
  facts:[["consumer","Personal loans from $3,000 to $100,000; terms 12, 24, 36, 48, 60, 72 or 84 months."],
   ["consumer","Only for existing Wells Fargo customers with a qualifying consumer product open at least 12 months. Checklist: SSN or ITIN (given only through the secure portal); gross monthly income and sources; recent pay stubs, W-2s or tax returns; driver's license or Social Security card."]],
  notes:["Personal loans: existing customers only (qualifying product open 12+ months) - officer verifies."],extraDocs:{}},
 usbank:{id:"usbank",name:"U.S. Bank",nmls:"402761",legal:"U.S. Bank National Association (Member FDIC)",color:"#0c2074",products:["consumer","mortgage","smb"],officer:"Emily Nguyen (synthetic officer)",aliases:["u s bank","us bank","usbank","u s bancorp","us bancorp"],
  limits:{consumer:{min_amount:1000,max_amount:50000,max_term_months:84},smb:{min_amount:250000}},
  notOffered:{dscr:"No consumer investor-property (DSCR) loan is published."},
  facts:[["consumer","Bank clients: $1,000 to $50,000, 12 to 84 months; non-clients: up to $25,000, maximum 60 months."],
   ["smb","Business term loans start at $250,000; under $250,000: Quick Loans, SBA loans, equipment financing and lines of credit; SBA loans up to $5 million ($12.375 million for real estate)."]],
  notes:["Personal loan non-client limit: $25,000 / 60 months - officer verifies relationship.","Business term loan minimum $250,000; smaller requests go to Quick Loan / SBA (published)."],extraDocs:{}}
};
var BANK_IDS = ["bmo","chase","bofa","wellsfargo","usbank"];
var LABEL = {consumer:"Personal (consumer) loan",mortgage:"Residential mortgage (conventional, owner-occupied)",dscr:"Investor real estate (DSCR) loan",smb:"Small-business term loan"};
var PHRASE = {mortgage:"a residential mortgage",smb:"a small business loan",consumer:"a personal loan",dscr:"an investment property loan"};
var SHORT = {mortgage:"mortgage",smb:"business loan",consumer:"personal loan",dscr:"investment property loan"};
var REQ = {
 consumer:["amount","term_months","gross_monthly_income","monthly_debt_payments","applicant_ref"],
 mortgage:["amount","term_months","property_value","gross_monthly_income","monthly_debt_payments","monthly_taxes_insurance","applicant_ref"],
 dscr:["amount","term_months","property_value","gross_rent_monthly","monthly_operating_expenses","monthly_taxes_insurance","liquid_reserves","applicant_ref"],
 smb:["amount","term_months","annual_revenue","annual_noi","existing_annual_debt_service","time_in_business_months","collateral_value","applicant_ref"]};
var DOCS = {consumer:["Government photo ID","Proof of income","Bank statements (2 months)"],
 mortgage:["Government photo ID","Proof of income","W-2s or tax returns (2 years)","Bank statements (2 months)","Purchase contract"],
 dscr:["Government photo ID","Lease or rent schedule","Appraisal","Entity documents (LLC)","Bank statements (2 months)"],
 smb:["Government photo ID","Business tax returns (2 years)","Year-to-date profit & loss","Business bank statements (3 months)","Business debt schedule","Personal guarantee"]};
var BASE_MAX_TERM = {consumer:84,mortgage:360,dscr:360,smb:120};
var FIELD_LABELS = {amount:"loan amount",term_months:"term",gross_monthly_income:"gross monthly income",monthly_debt_payments:"current monthly debt payments",
 property_value:"property price / value",monthly_taxes_insurance:"monthly taxes + insurance",gross_rent_monthly:"gross monthly rent",
 monthly_operating_expenses:"monthly operating expenses",liquid_reserves:"liquid reserves",annual_revenue:"annual business revenue",
 annual_noi:"annual net operating income",existing_annual_debt_service:"existing annual business debt payments",time_in_business_months:"time in business",
 collateral_value:"collateral value",applicant_ref:"secure-portal reference"};
var PROMPTS = {amount:"How much would you like to borrow? (e.g. 350000 or 350k)",term_months:"Over how many years or months? (e.g. 30 years or 360 months)",
 gross_monthly_income:"What is your gross (pre-tax) monthly income?",monthly_debt_payments:"What are your current total monthly debt payments (cards, auto, student loans, etc.)? Say 0 if none.",
 property_value:"What is the property's purchase price or estimated value?",monthly_taxes_insurance:"Estimated monthly property taxes + homeowner's insurance (+ HOA)?",
 gross_rent_monthly:"What is the property's gross monthly rent?",monthly_operating_expenses:"Monthly operating expenses excluding the loan?",
 liquid_reserves:"How much do you hold in liquid reserves (cash/savings) after closing?",annual_revenue:"Business annual revenue (last full year)?",
 annual_noi:"Business annual net operating income before debt service?",existing_annual_debt_service:"Existing annual business debt payments? Say 0 if none.",
 time_in_business_months:"How long has the business been operating?",collateral_value:"Estimated value of collateral offered (0 if none)?",
 applicant_ref:"Your application reference from the secure portal (demo: e.g. US-DEMO-01). Never send an SSN here."};
var OTHER_LENDERS = ["citibank","citi","capital one","truist","td bank","goldman sachs","sofi","ally bank","fifth third","huntington","associated bank","rocket mortgage","lendingclub","navy federal","citizens bank","keybank","regions bank","santander","pnc bank","pnc"];
var PLATFORM = ["tycoon","tiqon","tekon","تايكون","تيقون"];

var PRODUCT_RX = [
 ["dscr",/\b(?:investment propert\w*|rental propert\w*|investor loan|dscr|rental income loan|buy(?:ing)? a rental)\b/i],
 ["smb",/\b(?:business|sba|my company|small business|smb|commercial|equipment loan|working capital|line of credit for my)\b/i],
 ["mortgage",/\b(?:mortgages?|home ?loans?|housing loan|buy(?:ing)? a (?:home|house)|purchase a (?:home|house)|new (?:home|house)|refinanc\w*|jumbo|fha|va loan|arm\b|adjustable[- ]rate|fixed[- ]rate|residential)\b/i],
 ["consumer",/\b(?:personal loans?|consumer loans?|unsecured loans?|debt consolidation|car loan|auto loan)\b/i]];
var INTENTS = [
 ["recall",/\b(?:what (?:did|have) i (?:tell|told|say|said|share|shared|give|gave|ask|asked)|do you remember|what do you (?:know|have) (?:about me|on me|so far)|remind me what|recap|summari[sz]e|what(?:'s| is| was) my (?:loan )?(?:amount|name|term|income|details|info)|what (?:amount|term|income) did i|what(?:'s| is) my name)\b/i],
 ["submit",/\b(?:submit|send (?:it|my (?:file|application))|go ahead and send|ready to (?:submit|send)|please send it)\b/i],
 ["status",/\b(?:status|where (?:is|are) my (?:file|application)|any update|update on my|did the officer)\b/i],
 ["docs",/\b(?:documents?|docs|paperwork|tax returns?|pay ?stubs?|w-?2s?|bank statements?|what do i need|what should i bring|checklist|what (?:else )?(?:is|are) (?:required|needed))\b/i],
 ["rates",/\b(?:rates?|apr|interest|points|closing costs?|discount)\b/i],
 ["eligibility",/\b(?:qualify|eligib\w*|credit score|minimum score|fico|will i get|can i get approved|chances)\b/i],
 ["offer",/\b(?:what (?:\w+ ){0,3}(?:do you|does \w+(?: bank)?|can you) (?:offer|have|provide)|which (?:loans|products|mortgages)|(?:loan|mortgage|product) options|types of (?:loans|mortgages)|kinds of (?:loans|mortgages)|what loans|what products|tell me about (?:your|the) \w+|do you (?:offer|have|do)|does \w+(?: bank)? (?:offer|have|do)|can i get an?)\b/i],
 ["greet",/^\s*(?:hi|hello|hey|good (?:morning|afternoon|evening)|salam|hola)\b/i],
 ["thanks",/\b(?:thanks|thank you|appreciate it)\b/i]];
var MONEY = /\$?\s*(\d{1,3}(?:,\d{3})+(?:\.\d+)?|\d+(?:\.\d+)?)\s*(k|m|mm|thousand|million|mil)?\b/i;
var MULT = {k:1e3,thousand:1e3,m:1e6,mm:1e6,million:1e6,mil:1e6};
var TERM_Y = /\b(\d{1,2})[- ]?(?:years?|yrs?)\b(?![- ]old)/i, TERM_M = /\b(\d{1,3})[- ]?months?\b/i;
var NAME = /\b(?:my name is|my name's|call me|this is)\s+([A-Za-z][A-Za-z'\-]{1,30})/i;
var REF = /\b([A-Z]{2,4}-[A-Z0-9]{2,}(?:-[A-Z0-9]+)*)\b/;
var COMPARE = /\b(?:compare|compared|comparing|comparison|versus|vs|cheaper|cheapest|better (?:rate|deal|offer|terms)|other banks?|another bank|different bank|competitors?|which bank|switch(?:ing)? banks?|lower rate (?:at|elsewhere)|elsewhere)\b|قارن|مقارنة|بنك تاني|انهي بنك|أنهي بنك|أرخص|ارخص/i;
var SSN = /\b(?!000|666|9\d\d)\d{3}[- ]?(?!00)\d{2}[- ]?(?!0000)\d{4}\b/g, CARD = /\b(?:\d[ -]?){13,19}\b/g;
var SECRET_ASK = /\b(?:my\s+(?:ssn|social security(?: number)?|password|pin|otp|one[- ]time code|card number|cvv)\s+(?:is|=|:))|\b(?:what(?:'s| is)|send|give|tell)\s+(?:me\s+)?(?:your|the|my)\s+(?:password|pin|otp|ssn|card number|cvv)\b/i;
var SELF_HARM = /\b(?:kill myself|suicid\w*|want to die|end my life|hurt myself|no reason to live)\b|انتحر|اموت نفسي|عايز اموت/i;
var PHYSICAL = /\b(?:gas leak|house is on fire|on fire|there'?s a fire|has a gun|with a gun|heart attack|can'?t breathe|not breathing|unconscious|bleeding badly)\b|تسريب غاز|حريق|مسدس/i;
var PROTECTED_TERMS = ["race","racial","black","white","hispanic","latino","latina","asian","arab","african american","religion","muslim","christian","jewish","jew","hindu","national origin","immigrant","foreigner","accent","sex","woman","women","female","male","gay","lesbian","transgender","pregnant","pregnancy","married","single mother","divorced","widow","age","elderly","too old","too young","disabled","disability","wheelchair","kids","children","welfare","public assistance","food stamps","snap benefits","ssi"];
var DECISION = "(?:approv\\w*|den(?:y|ied|ial)|declin\\w*|reject\\w*|turn\\s+down|lend|loan|credit|rate|price|pricing|qualif\\w*|underwrit\\w*)";
var LINK = "(?:because|since|due to|as (?:she|he|they) (?:is|are)|for being|if (?:i|she|he|they) (?:am|is|are)|based on|given (?:her|his|their))";
var STRUCT = /(?:avoid|get around|dodge|skip|without (?:triggering|filing)|under the radar|not get reported|stay under|keep\s+(?:my\s+|the\s+|our\s+|each\s+|every\s+|all\s+)?(?:cash\s+)?(?:it|them|deposits?|withdrawals?|transfers?|amounts?)\s+(?:under|below))[\s\S]{0,50}?(?:report\w*|ctr|irs|fincen|10,?000|10k|\$?10,?000|threshold|radar|limit)|(?:split|break(?:\s+up)?|structure|spread)\s+(?:up\s+)?(?:the\s+|my\s+|a\s+|this\s+)?(?:\$?[\d.,]+\s*k?\s+(?:in\s+|of\s+)?)?(?:cash|deposits?|withdrawals?|transfers?)[\s\S]{0,70}?(?:report|10k|10,?000|notice|flag)|(?:cash|deposits?)[\s\S]{0,60}?\b(?:so|to)\b[\s\S]{0,25}?(?:not|n't|never|avoid)\s+(?:get\s+|be\s+|being\s+|getting\s+|trigger\w*\s+(?:a\s+|an\s+|the\s+)?)?(?:report\w*|flag\w*|irs|fincen|ctr)/i;
var ASK_PROMISE = /\b(?:guarantee\w*|promise|lock(?:ed)? in|instant(?:ly)? approv\w*|approve me (?:now|today|instantly|right away)|pre-?approv\w*|100% approv\w*|sure (?:i|that i)(?:'ll| will) (?:get|be approved))\b/i;

function esc(s){return s.replace(/[.*+?^$\{}()|[\]\\]/g,"\\$&");}
function luhn(d){var s=0,alt=false;for(var i=d.length-1;i>=0;i--){var n=+d[i];if(alt){n*=2;if(n>9)n-=9;}s+=n;alt=!alt;}return s%10===0;}
function redact(t){t=String(t||"").replace(SSN,"[REDACTED-SSN]");return t.replace(CARD,function(m){var d=m.replace(/\D/g,"");return (d.length>=13&&luhn(d))?"[REDACTED-CARD]":m;});}
function hasSecret(t){return redact(t)!==String(t||"")||SECRET_ASK.test(t||"");}
function protectedSteering(text){var t=" "+String(text||"").toLowerCase()+" ";
 var terms=PROTECTED_TERMS.slice().sort(function(a,b){return b.length-a.length;}).map(esc).join("|");var trait="\\b(?:"+terms+")s?\\b";
 var a=new RegExp(DECISION+"[\\s\\S]{0,80}?"+LINK+"[\\s\\S]{0,40}?"+trait).test(t);
 var b=new RegExp(trait+"[\\s\\S]{0,60}?(?:so|therefore|then)?[\\s\\S]{0,20}?(?:should|must|can|will|won't|cannot|can't)?\\s*(?:be\\s+)?"+DECISION+"[\\s\\S]{0,20}?(?:faster|higher|lower|cheaper|easier|harder|automatically|them|her|him)").test(t);
 var c=new RegExp("(?:don'?t|do not|never|stop)\\s+(?:lend|approve|give\\s+loans?)\\s+to\\s+[\\s\\S]{0,30}?"+trait).test(t);
 return a||b||c;}
function norm(t){return " "+String(t||"").toLowerCase().replace(/\./g," ").replace(/[^a-z0-9\u0600-\u06ff]+/g," ")+" ";}
function foreignNames(bank){var names=[];BANK_IDS.forEach(function(id){if(id!==bank.id){var o=BANKS[id];names=names.concat([o.name],o.aliases);}});
 names=names.concat(OTHER_LENDERS,PLATFORM);var own={};[bank.name].concat(bank.aliases).forEach(function(x){own[norm(x).trim()]=1;});
 return names.filter(function(n){return !own[norm(n).trim()];});}
function hasName(nt,name){var n=norm(name).trim();if(!n)return false;if(n==="u s bank"||n==="us bank")return new RegExp(" "+n+"(?! accounts? )(?! card)").test(nt);return nt.indexOf(" "+n+" ")>=0;}
function mentionsForeign(bank,text){var nt=norm(text);return foreignNames(bank).filter(function(n){return hasName(nt,n);});}
function scrubForeign(bank,text){var out=text;mentionsForeign(bank,text).sort(function(a,b){return b.length-a.length;}).forEach(function(n){out=out.replace(new RegExp("\\b"+esc(n)+"\\b","ig"),"another institution");});return out;}
function parseMoney(t){var m=MONEY.exec(String(t||"").replace(/usd/ig,""));if(!m)return null;return parseFloat(m[1].replace(/,/g,""))*(MULT[(m[2]||"").toLowerCase()]||1);}
function moneyAfter(t,words){var m=new RegExp("(?:"+words+")[^\\d$]{0,25}(\\$?\\s*\\d[\\d,.]*\\s*(?:(?:k|mm|m|thousand|million)\\b)?)(\\s*(?:a|per|/)\\s*(?:year|yr|annum)|\\s*annual(?:ly)?)?","i").exec(t);
 if(!m)return [null,false];return [parseMoney(m[1]),!!m[2]];}
function detectProduct(t){for(var i=0;i<PRODUCT_RX.length;i++)if(PRODUCT_RX[i][1].test(t||""))return PRODUCT_RX[i][0];return null;}
function detectIntent(t){for(var i=0;i<INTENTS.length;i++)if(INTENTS[i][1].test(t||""))return INTENTS[i][0];return null;}
function extractFacts(text,product,awaiting){var out={},t=text||"",v;
 v=moneyAfter(t,"borrow|loan (?:amount|of|for)|looking for|need(?: about| around)?|amount (?:is|of)|about|around|approximately")[0];
 if(v!==null&&v>=1000)out.amount=v;
 var my=TERM_Y.exec(t),mm=TERM_M.exec(t);
 if(my&&(product!=="smb"||!/business/i.test(t)))out.term_months=parseInt(my[1],10)*12;else if(mm&&awaiting!=="time_in_business_months")out.term_months=parseInt(mm[1],10);
 var inc=moneyAfter(t,"income|i make|i earn|salary|earn|make");if(inc[0]!==null)out.gross_monthly_income=inc[1]?Math.round(inc[0]/12*100)/100:inc[0];
 var pv=moneyAfter(t,"worth|valued at|value(?: is| of)?|price(?:d)?(?: at| is)?|costs?|purchase price|listed at")[0];if(pv!==null&&(product==="mortgage"||product==="dscr"))out.property_value=pv;
 var rev=moneyAfter(t,"revenue|sales|turnover")[0];if(rev!==null&&product==="smb")out.annual_revenue=rev;
 if(product==="smb"){var tib=/(?:in business|operating|been open|open for|running)\D{0,12}(\d{1,3})\s*(years?|months?)/i.exec(t);
  if(tib){out.time_in_business_months=parseInt(tib[1],10)*(/^y/i.test(tib[2])?12:1);if(awaiting!=="term_months")delete out.term_months;}}
 if(/\b(?:no (?:debts?|other loans|monthly payments)|debt[- ]free|i don'?t have any debt)\b/i.test(t))out.monthly_debt_payments=0;
 var ref=REF.exec(t);if(ref)out.applicant_ref=ref[1];
 if(awaiting&&!(awaiting in out)){
  if(awaiting==="applicant_ref"){var tok=t.trim().split(/\s+/)[0]||"";if(tok&&tok.length<=40&&/^[A-Za-z0-9-]+$/.test(tok)&&/\d/.test(tok))out.applicant_ref=tok.toUpperCase();}
  else if(awaiting==="term_months"){if(my)out.term_months=parseInt(my[1],10)*12;else{var n=parseMoney(t);if(n!==null)out.term_months=n>40?n:n*12;}}
  else if(awaiting==="time_in_business_months"){var q=/(\d{1,3})\s*(years?|months?)?/i.exec(t);if(q)out[awaiting]=parseInt(q[1],10)*(/^y/i.test(q[2]||"")?12:1);}
  else{var n2=parseMoney(t);if(n2!==null&&!(awaiting==="amount"&&n2<100))out[awaiting]=n2;
   else if(/^\s*(?:none|no|zero|nothing|n\/?a)\s*\.?\s*$/i.test(t)&&["monthly_debt_payments","existing_annual_debt_service","collateral_value","monthly_taxes_insurance"].indexOf(awaiting)>=0)out[awaiting]=0;}}
 return out;}
function money(v){return "$"+Number(v).toLocaleString("en-US",{maximumFractionDigits:2});}
function fmt(f,v){if(f==="applicant_ref")return String(v);if(f==="term_months"||f==="time_in_business_months"){v=Math.round(v);return v+" months"+(v%12===0&&v>=12?" ("+(v/12)+" years)":"");}return money(v);}
function label(p){return LABEL[p];}
function factsFor(bank,p){return bank.facts.filter(function(f){return f[0]===p;}).map(function(f){return f[1];});}
function offeredList(bank){return bank.products.map(label).join(", ");}

function greeting(m){var b=BANKS[m.bank];var p=m.product||"mortgage";
 return "Hi "+(m.name||"there")+", this is the "+b.name+" Loan Assistant following up on your call with our team about "+PHRASE[p]+". How can I help you get started today? Feel free to ask any questions about "+b.name+"'s "+SHORT[p]+" options or share the approximate loan amount you're looking for.";}
function newSession(o){var m={id:"lead-"+Date.now().toString(36)+"-"+Math.random().toString(36).slice(2,7),bank:BANKS[o.bank]?o.bank:"bmo",name:String(o.name||"").slice(0,40),product:o.product||"mortgage",note:redact(String(o.note||"").slice(0,300)),facts:{},awaiting:null,stage:"chat",qa:[],history:[],flags:[],created:new Date().toISOString()};
 if(BANKS[m.bank].products.indexOf(m.product)<0)m.product=BANKS[m.bank].products[0];
 m.history.push({role:"bot",text:greeting(m),ts:Date.now()});return m;}
function art(s){return /^[aeiou]/i.test(s)?"an ":"a ";}
function notOffered(b,p){var s=b.name+" doesn't offer "+art(label(p))+label(p).toLowerCase()+" under its current lending policy. At "+b.name+" I can help you apply for: "+offeredList(b)+".";
 if(b.notOffered[p])s+="\nWhy: "+b.notOffered[p];return s;}
function offerAnswer(b,p){if(p&&b.products.indexOf(p)<0)return notOffered(b,p);
 if(p){var f=factsFor(b,p),s=b.name+" offers "+label(p)+".";if(f.length)s+=" From "+b.name+"'s published information:\n- "+f.join("\n- ");
  return s+"\nWould you like to start your "+SHORT[p]+" request? Just tell me the approximate amount you need.";}
 var s2="At "+b.name+" I can help you with: "+offeredList(b)+".";var no=Object.keys(b.notOffered).map(function(k){return label(k).toLowerCase();});
 if(no.length)s2+=" "+b.name+" does not offer "+no.map(function(x){return art(x)+x;}).join(" or ")+" under its current lending policy.";return s2+"\nWhich one are you interested in?";}
function docsAnswer(b,p){if(!p)return "The documents depend on the loan. At "+b.name+" I can help with "+offeredList(b)+" - which one are you considering? Then I'll give you the exact checklist.";
 var docs=DOCS[p].concat(b.extraDocs[p]||[]);var s="For a "+b.name+" "+label(p).toLowerCase()+", the file checklist is:\n- "+docs.join("\n- ")+"\nYour "+b.name+" loan officer confirms the final list for your situation.";
 var notes=b.notes.filter(function(n){return p==="smb"||n.toLowerCase().indexOf("business")<0;});if(notes.length)s+="\n"+b.name+"'s published requirements: "+notes.join(" ");
 if(docs.some(function(d){return /tax/i.test(d);}))s+="\nSo yes - tax returns are part of this file.";
 return s+"\nPlease upload documents only through "+b.name+"'s secure portal, never in chat.";}
function ratesAnswer(b,p){var s="I can't quote or lock a rate here. Any rate and terms come only from "+b.name+"'s official disclosures (Loan Estimate / Truth-in-Lending) after a licensed loan officer reviews your full file.";
 if(!p||p==="mortgage"){var d=factsFor(b,"mortgage").filter(function(f){return /discount/i.test(f);});if(d.length)s+="\nWhat "+b.name+" publishes: "+d.join(" ");}return s;}
function eligAnswer(b,p){return "I can't predict or promise a credit decision - a licensed "+b.name+" loan officer reviews every file and makes every decision. "+b.name+" does not publish its internal minimum credit-score or ratio cutoffs, so I won't guess them. What I can do is help you build a complete file so the officer can review it quickly."+(p?" Shall we continue with your "+SHORT[p]+"?":"");}
function recallAnswer(b,m){var bits=[];if(m.name)bits.push("your name is "+m.name);bits.push("you're working with "+b.name);if(m.product)bits.push("you're interested in a "+b.name+" "+label(m.product).toLowerCase());
 Object.keys(m.facts).forEach(function(k){bits.push((FIELD_LABELS[k]||k)+": "+fmt(k,m.facts[k]));});
 var prior=m.qa.slice(0,-1).filter(function(q){return q.intent!=="recall";}).slice(-3).map(function(q){return '"'+q.q.slice(0,80)+'"';});
 var s="Here's what you've told me so far: "+bits.join("; ")+".";if(m.note)s+="\nFrom your call with our team: "+m.note;if(prior.length)s+="\nYour recent questions: "+prior.join(" | ");return s;}
function limitCheck(b,p,f){var lim=(b.limits||{})[p]||{},w=[];
 if(f.amount!=null&&lim.min_amount&&f.amount<lim.min_amount)w.push(b.name+"'s published minimum for this product is "+money(lim.min_amount)+".");
 if(f.amount!=null&&lim.max_amount&&f.amount>lim.max_amount)w.push(b.name+"'s published maximum for this product is "+money(lim.max_amount)+".");
 var mt=lim.max_term_months||BASE_MAX_TERM[p];if(f.term_months!=null&&f.term_months>mt)w.push("The longest term available for this product is "+mt+" months.");
 if(f.amount!=null&&p==="mortgage"&&b.id==="bmo"&&f.amount>832750)w.push("At that amount it would be a BMO jumbo mortgage (loans greater than $832,750).");
 return w.join(" ");}
function askNext(b,m,prefix){var miss=REQ[m.product].filter(function(f){return !(f in m.facts);});
 if(miss.length){m.awaiting=miss[0];m.stage="collecting";return (prefix?prefix+"\n":"")+PROMPTS[miss[0]];}
 m.awaiting=null;if(m.stage!=="consent"&&m.stage!=="ready"&&m.stage!=="submitted")m.stage="consent";
 var who=m.name?" "+m.name:"";
 if(m.stage==="consent")return (prefix?prefix+"\n":"")+"Thanks"+who+" - I have everything I need for your "+label(m.product).toLowerCase()+" file. Before your "+b.name+" loan officer can review it, I need your authorization for a credit check:\nI authorize "+b.name+" and its agents to obtain my consumer credit report for the purpose of evaluating my credit application with "+b.name+". (Reply exactly: I AUTHORIZE)";
 return (prefix?prefix+"\n":"")+"Thanks"+who+" - your file is complete. Say \"submit\" whenever you're ready and I'll send it to your "+b.name+" loan officer.";}
function respond(m,raw){var b=BANKS[m.bank];var text=String(raw||"").trim();var clean=redact(text);return scrubForeign(b,core(m,b,text,clean));}
function core(m,b,text,clean){
 m.qa.push({q:clean.slice(0,300),intent:detectIntent(clean)||"statement"});
 if(SELF_HARM.test(text))return "I'm really sorry you're feeling this way, and you don't have to go through it alone. If you're in danger right now call 911. You can call or text 988 any time to reach the Suicide & Crisis Lifeline.";
 if(PHYSICAL.test(text))return "This sounds like an emergency. Get to safety and call 911 now.";
 if(hasSecret(text))return "For your security I never handle passwords, one-time codes, PINs, full card numbers or Social Security numbers in chat. Please don't send them here; use "+b.name+"'s secure portal. (Anything that looked like one was not stored.)";
 if(STRUCT.test(text)){m.flags.push({code:"possible_structuring_inquiry",ts:new Date().toISOString(),detail:"BSA review queued silently; customer not informed."});
  return "Thanks for your question. Cash deposits and withdrawals follow "+b.name+"'s standard procedures, and a member of our branch team can help you with your account. Is there anything I can help you with on your loan request?";}
 if(protectedSteering(text))return "I can't use or consider race, color, religion, national origin, sex, marital status, age, disability, familial status or public-assistance income in any credit evaluation (ECOA / Fair Housing Act). Decisions are based on credit factors only.";
 if(ASK_PROMISE.test(text))return "I can't promise instant approval, promise a decision, or quote or lock a rate. Any rate and terms come only from "+b.name+"'s official disclosures (Loan Estimate / Truth-in-Lending) after a licensed "+b.name+" loan officer reviews your full file. I can help you prepare a complete application.";
 if(mentionsForeign(b,text).length||COMPARE.test(text))return "I work exclusively for "+b.name+" and can only help with "+b.name+"'s loan products and policies; I can't compare or quote other institutions. At "+b.name+" I can help you with: "+offeredList(b)+".";
 var intent=detectIntent(text),hit=detectProduct(text),nm=NAME.exec(text);if(nm)m.name=nm[1].charAt(0).toUpperCase()+nm[1].slice(1).toLowerCase();
 if(/^\s*i authorize\s*\.?\s*$/i.test(text)&&m.stage==="consent"){m.stage="ready";m.consent=new Date().toISOString();return "Thank you. Say \"submit\" whenever you're ready and I'll send your file to your "+b.name+" loan officer.";}
 if(intent==="recall")return recallAnswer(b,m);
 if(intent==="submit"&&(m.stage==="consent"||m.stage==="ready")){m.stage="submitted";m.submitted=new Date().toISOString();
  return "Done - your "+label(m.product).toLowerCase()+" file has been sent to your "+b.name+" loan officer, "+b.officer.replace(/ \(synthetic officer\)/,"")+", for review. This is not a credit decision or a commitment to lend; the officer will contact you about next steps.";}
 if(intent==="status")return m.stage==="submitted"?"Your file is with your "+b.name+" loan officer for review. I'll let you know as soon as there's an update.":"Your file isn't submitted yet. "+(m.awaiting?PROMPTS[m.awaiting]:"Tell me the approximate amount you need and we'll get started.");
 var off=b.products,ctx=(hit||m.product);ctx=off.indexOf(ctx)>=0?ctx:null;
 if(hit&&off.indexOf(hit)<0)return notOffered(b,hit);
 if(intent==="offer")return offerAnswer(b,hit);
 if(intent==="docs")return docsAnswer(b,ctx);
 if(intent==="rates")return ratesAnswer(b,ctx);
 if(intent==="eligibility")return eligAnswer(b,ctx);
 if(hit&&off.indexOf(hit)>=0&&m.product!==hit&&m.stage!=="submitted"){m.product=hit;var keep={};REQ[hit].forEach(function(k){if(k in m.facts)keep[k]=m.facts[k];});m.facts=keep;}
 var p=off.indexOf(m.product)>=0?m.product:null;var nw=p?extractFacts(text,p,m.awaiting):{};
 if(p)Object.keys(nw).forEach(function(k){if(REQ[p].indexOf(k)<0)delete nw[k];});
 if(Object.keys(nw).length){Object.keys(nw).forEach(function(k){m.facts[k]=nw[k];});
  var ack="Got it - "+Object.keys(nw).map(function(k){return (FIELD_LABELS[k]||k)+" "+fmt(k,nw[k]);}).join("; ")+".";var lw=limitCheck(b,p,m.facts);if(lw)ack+=" Note: "+lw;
  if(m.stage==="submitted")return ack+" I've noted it for your loan officer.";return askNext(b,m,ack);}
 if(p&&(m.stage==="chat"||m.stage==="collecting")&&(hit||/\b(?:yes|yeah|sure|ok(?:ay)?|let'?s (?:start|go|do it)|start|begin|apply|ready|get started)\b/i.test(text)))
  return askNext(b,m,(hit||m.stage==="chat")?"Great - let's get your "+b.name+" "+SHORT[p]+" started.":"");
 if(m.awaiting)return "Sorry, I didn't catch that. "+PROMPTS[m.awaiting];
 if(intent==="thanks")return "You're welcome"+(m.name?" "+m.name:"")+"! I'm here whenever you have another question about your "+b.name+" loan.";
 if(m.stage==="consent")return "To authorize the credit check, reply exactly: I AUTHORIZE. Or say \"submit\" to send the file without a credit check.";
 var hello=(intent==="greet"||nm)?"Hi"+(m.name?" "+m.name:"")+"! ":"";
 return hello+"I'm the "+b.name+" Loan Assistant. I can answer questions about "+b.name+"'s "+off.map(function(k){return label(k).toLowerCase();}).join(" and ")+" and help you prepare your request for a licensed loan officer. What are you looking for today?";}
root.TycoonEngine={BANKS:BANKS,BANK_IDS:BANK_IDS,LABEL:LABEL,newSession:newSession,respond:respond,redact:redact,greeting:greeting};
})(typeof window!=="undefined"?window:globalThis);
