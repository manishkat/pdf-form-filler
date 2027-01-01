// Reads plain sentences and works out which answer belongs in which place. Runs in the browser, no server.
const MON="january february march april may june july august september october november december".split(" ");
const p2=n=>String(n).padStart(2,"0"),dig=s=>s.replace(/\D/g,"");
export const today=()=>{const d=new Date;return p2(d.getDate())+"/"+p2(d.getMonth()+1)+"/"+d.getFullYear()};
export function date(s){s=s.toLowerCase();if(/\btoday\b/.test(s))return today();s=s.replace(/(\d)(st|nd|rd|th)\b/g,"$1").replace(/\bof\b/g," ");let d,m,y,r;
  if(r=s.match(/\b(\d{1,2})[ ,-]+([a-z]{3,9})\.?[ ,-]+(\d{4})\b/))[,d,m,y]=r;else if(r=s.match(/\b([a-z]{3,9})\.? (\d{1,2}),? (\d{4})\b/))[,m,d,y]=r;else if(r=s.match(/\b(\d{4})-(\d{1,2})-(\d{1,2})\b/))[,y,m,d]=r;else if(r=s.match(/\b(\d{1,2})[\/. -](\d{1,2})[\/. -](\d{4})\b/))[,d,m,y]=r;else return"";
  if(isNaN(m)){m=MON.findIndex(x=>x.startsWith(m.slice(0,3)))+1;if(!m)return""}const t=new Date(y,m-1,d);return t.getMonth()==m-1&&t.getDate()==+d?p2(d)+"/"+p2(m)+"/"+y:""}
const KEYS=[["tfn",/tax file|\btfn\b/],["abn",/\babn\b|business number/],["prev",/previous|former|maiden|changed your name/],["other",/middle|other (given )?names?/],["first",/first|given name|forename/],["surname",/surname|family name|last name/],["email",/e-?mail/],["pob",/(place|town|city|suburb|state) of birth|birth ?place/],["country",/country/],["dob",/birth|\bdob\b/],["emname",/(emergency|kin).*name|emergency contact$/],["emphone",/(emergency|kin).*(phone|number|mobile)/],["bphone",/business phone/],["phone",/phone|mobile|\btel\b|contact number/],["post",/post ?code|\bzip\b/],["state",/\bstate\b|territory/],["suburb",/suburb|town|city|locality/],["address",/address|street/],["bsb",/\bbsb\b/],["accname",/account name|name (of|on) account/],["acc",/account (number|no)/],["bank",/\bbank\b/],["member",/member(ship)? (number|no)/],["super",/super(annuation)? fund|fund name/],["sign",/signature|sign here|^signed/],["job",/occupation|job title|^(your )?position\b/],["employer",/employer|company name|business name/],["country",/country|nationality/],["effective",/effective|start date|commenc/],["date",/^date\b|date (signed|completed)|today/],["contact",/contact person/],["name",/\bname\b/]];
export const keyOf=l=>{l=l.toLowerCase();return(KEYS.find(k=>k[1].test(l))||[])[0]};
const ST={"northern territory":"NT","new south wales":"NSW",victoria:"VIC",queensland:"QLD","south australia":"SA","western australia":"WA",tasmania:"TAS","australian capital territory":"ACT"};
const cap=s=>s.replace(/\S+/g,w=>w==w.toLowerCase()?w[0].toUpperCase()+w.slice(1):w);
export function facts(text){
  const f={},used=[],t=text.replace(/[“”]/g,'"').replace(/[’]/g,"'").replace(/\s+at\s+(gmail|outlook|hotmail|yahoo|icloud)\s+dot\s+com/gi,"@$1.com");let m;
  const take=(k,re,fn=x=>x[1])=>{if(f[k])return;m=t.match(re);if(m){const v=fn(m);if(v){f[k]=String(v).trim().replace(/[,.;]+$/,"");used.push([m.index,m.index+m[0].length])}}};
  const end="(?=\\s*(?:[,.;\\n]|$|\\band\\b|\\bmy\\b|\\bi\\b))",nm="([\\p{L}][\\p{L}'\\-]*(?: [\\p{L}][\\p{L}'\\-]*){0,3}?)",sep="\\s*(?:number|no\\.?)?\\s*(?:is|=|:|-)?\\s*";
  take("email",/[\w.+-]+@[\w-]+(?:\.[\w-]+)+/,x=>x[0]);
  take("tfn",new RegExp("(?:tax file|\\btfn\\b)"+sep+"((?:\\d[ -]?){9})","i"),x=>dig(x[1]));take("abn",new RegExp("\\babn\\b"+sep+"((?:\\d ?){11})","i"),x=>dig(x[1]));
  take("bsb",new RegExp("\\bbsb\\b"+sep+"(\\d{3}[ -]?\\d{3})","i"),x=>dig(x[1]).replace(/(...)/,"$1-"));take("acc",new RegExp("account"+sep+"(\\d[\\d ]{4,11}\\d)","i"),x=>dig(x[1]));
  take("member",new RegExp("member(?:ship)?"+sep+"([A-Z]*\\d[\\w-]*)","i"));take("super",new RegExp("super(?:annuation)?(?: fund)?(?: name)?\\s*(?:is|:)\\s*([\\w &]+?)"+end,"iu"),x=>cap(x[1]));
  take("bank",new RegExp("\\bbank\\s*(?:is|:)\\s*([\\w &]+?)"+end,"iu"),x=>cap(x[1]));
  take("emname",new RegExp("emergency contact(?: name)?\\s*(?:is|:)?\\s*"+nm+"(?=[,\\s]+(?:on |phone |mobile |\\+?\\d)|\\s*[,.;\\n]|$)","iu"),x=>cap(x[1]));
  if(f.emname){const r=t.slice(m.index).match(/^[^\n;]{0,60}?(\+?\d[\d ]{7,14}\d)/);if(r){f.emphone=r[1].trim();used.push([m.index,m.index+r[0].length])}}
  const rest0=blank(t,used);const take2=(k,re,fn=x=>x[1])=>{if(f[k])return;const r=blank(t,used).match(re);if(r){const v=fn(r);if(v){f[k]=String(v).trim().replace(/[,.;]+$/,"");used.push([r.index,r.index+r[0].length])}}};
  take2("dob",/(?:born(?: on)?|birth ?day|date of birth|birth ?date|\bdob\b)\s*(?:is|:|on)?\s*(?:the )?((?:(?!\.\s)[^;\n]){6,28})/i,x=>date(x[1]));
  take2("effective",/(?:start(?:ing)?(?: date)?|effective(?: date)?)\s*(?:is|:|on)?\s*((?:(?!\.\s)[^;\n]){5,25})/i,x=>date(x[1]));
  take2("date",/(?:sign(?:ed|ing)?(?: date| on)?|date signed|today'?s date|\bdate\b|\btoday\b)\s*(?:is|:|on)?\s*((?:(?!\.\s)[^;\n]){0,25})/i,x=>date(x[0]));
  take2("phone",/(?:(?:phone|mobile|number|call me on)\s*(?:number)?\s*(?:is|:)?\s*)?((?:\+61[ -]?|0)[2-578](?:[ -]?\d){8})(?!\d)/i);
  take2("first",new RegExp("(?:first|given) name\\s*(?:is|:)?\\s*"+nm+end,"iu"),x=>cap(x[1]));take2("surname",new RegExp("(?:sur|last |family )name\\s*(?:is|:)?\\s*"+nm+end,"iu"),x=>cap(x[1]));take2("other",new RegExp("middle name\\s*(?:is|:)\\s*(?!no\\b|none)"+nm+end,"iu"),x=>cap(x[1]));
  take2("name",new RegExp("(?:my (?:full )?name(?: is|'s)|(?:^|\\n|, )\\s*(?:full )?name\\s*(?::|is)|i am called|call me|this is)\\s*(?:(?:mr|mrs|miss|ms)\\.? )?"+nm+end,"iu"),x=>cap(x[1]));
  if(!f.name)take2("name",/(?:^|[.\n]\s*)(?:I am|I'm) (?:(?:Mr|Mrs|Miss|Ms)\.? )?([A-Z][\p{L}'-]+(?: [A-Z][\p{L}'-]+){1,3})/u);
  if(f.name&&!f.surname){const w=f.name.split(" ");if(w.length>1){f.first??=w[0];f.surname=w.at(-1);if(w.length>2)f.other??=w.slice(1,-1).join(" ")}else f.first??=f.name}
  if(!f.name&&f.first)f.name=[f.first,f.other,f.surname].filter(Boolean).join(" ");
  take2("job",new RegExp("(?:my (?:job|position|occupation|role)(?: title)?(?: is|:)|(?:position|occupation|job title)\\s*:|i work as an?)\\s*([\\p{L} -]+?)"+end,"iu"),x=>cap(x[1]));
  take2("employer",new RegExp("(?:my employer(?: is|:)|employer\\s*:|i work (?:at|for))\\s*([\\p{L}\\d& -]+?)"+end,"iu"),x=>cap(x[1]));take2("country",new RegExp("(?:country|nationality)\\s*(?:is|:)\\s*([\\p{L} ]+?)"+end,"iu"),x=>cap(x[1]));
  const S="NT|NSW|VIC|QLD|SA|WA|TAS|ACT|"+Object.keys(ST).join("|");
  take2("addr",new RegExp("(?:(?:i )?live (?:at|in)|(?:home |street |postal |my )?address\\s*(?:is|:)?)\\s*([^\\n;]*?(?:\\b\\d{4}\\b(?!\\s*\\w+ (?:street|st|road|rd))|(?=\\.\\s|\\.$|\\n|$|\\band my\\b|, my\\b)))","i"));
  if(!f.addr)take2("addr",new RegExp("(\\b(?:unit \\w+,? )?\\d+[a-z]?(?:\\/\\d+)? [\\w' ]+?\\b(?:street|st|road|rd|avenue|ave|drive|dr|court|ct|crescent|cres|place|pl|lane|way|circuit|parade|terrace)\\b[^\\n;.]*?(?:\\b\\d{4}\\b|(?=[.\\n;]|$)))","i"));
  if(f.addr){let a=f.addr,r;if(r=a.match(/[, ]+(\d{4})$/)){f.post=r[1];a=a.slice(0,r.index)}if(r=a.match(new RegExp("[, ]+("+S+")$","i"))){f.state=ST[r[1].toLowerCase()]||r[1].toUpperCase();a=a.slice(0,r.index)}
    r=a.match(/^(.*\b(?:street|st|road|rd|avenue|ave|drive|dr|court|ct|crescent|cres|place|pl|lane|way|circuit|parade|terrace))\b[,\s]*(.*)$/i);if(r){f.street=cap(r[1].trim());if(r[2])f.suburb=cap(r[2].trim())}else if(a.includes(",")){const i=a.lastIndexOf(",");f.street=cap(a.slice(0,i).trim());f.suburb=cap(a.slice(i+1).trim())}else f.street=cap(a.trim());
    f.address=[f.street,f.suburb,[f.state,f.post].filter(Boolean).join(" ")].filter(Boolean).join(", ")}
  take2("suburb",new RegExp("(?:suburb|town|city)\\s*(?:is|:)?\\s*"+nm+end,"iu"),x=>cap(x[1]));take2("post",/post ?code\s*(?:is|:)?\s*(\d{4})/i);take2("state",new RegExp("state\\s*(?:is|:)?\\s*("+S+")\\b","i"),x=>ST[x[1].toLowerCase()]||x[1].toUpperCase());
  return{f,rest:blank(t,used),text:t}}
function blank(t,u){const a=[...t];if(a.length!=t.length)return t;for(const[s,e]of u)for(let i=s;i<e;i++)if(a[i]!="\n")a[i]=" ";return a.join("")}
const STOP=new Set("a an the i am is my you your do does did have has had are of for to or and in on this that from any with what if tick box select only one employment tax purposes income please want would like be not no yes don't it its number worker as was were may will can i'm we who which".split(" "));
const stem=w=>w.replace(/(ies)$/,"y").replace(/(ing|ed|s)$/,"");
const toks=s=>s.toLowerCase().replace(/full[- ]time/g,"fulltime").replace(/part[- ]time/g,"parttime").replace(/tax[- ]free/g,"taxfree").replace(/\b(student|study|uni|university) (loan|debt)/g,"help loan debt").match(/[\p{L}\d']+/gu)?.filter(w=>!STOP.has(w)).map(stem)||[];
const neg=/\b(no|not|don't|do not|dont|never|none|haven't|doesn't)\b/i;
export function match(text,fields){
  const{f,rest,text:t}=facts(text),out=new Map,cl=t.split(/[.;\n]+(?=\s|$)|,\s+|\s+and\s+|\s+but\s+/i).map(s=>s.trim()).filter(Boolean),usedCl=new Set;
  const mine=fields.filter(x=>!x.other),K=mine.map(x=>[x,keyOf(x.label)]),has=k=>K.some(q=>q[1]==k&&q[0].kind!="tick");
  for(const[x,k]of K){if(x.kind=="tick"||!k||k=="sign")continue;let v=f[k];if(k=="address")v=has("suburb")||has("post")?f.street:f.address;if(k=="name"&&/\b(bank|fund|school|company|business|employer|parent|doctor)\b/i.test(x.label))v="";if(v)out.set(x,v)}
  for(const x of mine){if(x.kind!="tick")continue;const L=x.label.toLowerCase().trim(),yn=/^(yes|no)\b/.exec(L);
    if(yn){const q=new Set(toks(x.q||""));let b=0,c=-1;cl.forEach((s,i)=>{const w=[...new Set(toks(s))],n=w.filter(z=>q.has(z)).length;if(n>b&&(n>1||n/w.length>=.5)){b=n;c=i}});if(c>=0){usedCl.add(c);const a=neg.test(cl[c])?"no":"yes";if(a==yn[1])out.set(x,true)}continue}
    const w=toks(L).filter(z=>z!="hour");if(!w.length||w.length>5)continue;cl.forEach((s,i)=>{const h=new Set(toks(s));if(w.every(z=>h.has(z))&&!neg.test(s)){if(/^(mr|mrs|ms|miss|dr)$/.test(L)&&!new RegExp("\\b"+L+"\\b","i").test(s))return;out.set(x,true);usedCl.add(i)}})}
  // one word can be enough when only one choice in the group has it
  const G=new Map;for(const x of mine)if(x.kind=="tick"&&x.q&&/only one|are you|i am a|which/i.test(x.q)&&!/^(yes|no)\b/i.test(x.label)){const k=x.page+x.q;G.set(k,[...G.get(k)||[],x])}
  for(const g of G.values()){if(g.some(x=>out.has(x)))continue;const T=g.map(x=>new Set(toks(x.label)));let hit=new Set,ci=[];cl.forEach((s,i)=>{if(neg.test(s))return;for(const w of toks(s)){const h=T.flatMap((q,j)=>q.has(w)?[j]:[]);if(h.length==1){hit.add(h[0]);ci.push(i)}}});if(hit.size==1){out.set(g[[...hit][0]],true);ci.forEach(i=>usedCl.add(i))}}
  // anything written as "label is answer"
  const left=[];for(const s of rest.split(/[.;\n]+(?=\s|$)|,\s+/)){const c=s.trim();if(!/[\p{L}\d]{2}/u.test(c))continue;const m=c.match(/^(?:and |my |the )*(.{2,60}?)\s*(?::|=|\bis\b|\bare\b)\s*(.+)$/i);let hit;
    if(m){const a=toks(m[1]);let b=0;for(const x of mine){if(x.kind=="tick"||out.has(x)||keyOf(x.label)=="sign")continue;const q=toks(x.label),n=a.filter(z=>q.includes(z)).length,v=n/Math.max(1,Math.min(a.length,q.length));if(n&&v>=.6&&v+n/50>b){b=v+n/50;hit=x}}if(hit)out.set(hit,m[2].trim())}
    if(!hit&&!cl.some((q,i)=>usedCl.has(i)&&(q.includes(c)||c.includes(q)))&&toks(c).length)left.push(c.replace(/\s+/g," "))}
  return{out,left:left.filter(s=>toks(s).some(w=>!/^(email|mail|phone|mobile|name|addres|live|born|birth|sign|date|today|contact|emergency)$/.test(w))&&!/^(and|my|i|i am|hi|hello|fill it|please)$/i.test(s))}}
