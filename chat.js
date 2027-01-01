import{date,match}from"./match.js?v=6";
// turning spoken or typed words into an answer for one question
const NUM={zero:0,oh:0,o:0,one:1,two:2,to:2,three:3,four:4,for:4,five:5,six:6,seven:7,eight:8,nine:9};
export const digits=s=>{let o="",x=1;for(const w of s.toLowerCase().split(/[\s-]+/)){if(w=="double"){x=2;continue}if(w=="triple"){x=3;continue}const d=w in NUM?String(NUM[w]):w.replace(/\D/g,"");o+=d.repeat(x);x=1}return o};
const cap=s=>s.replace(/\S+/g,w=>w==w.toLowerCase()?w[0].toUpperCase()+w.slice(1):w);
// "M A N I S H", "M for Mike, A for apple" or "M-A-N-I-S-H" become one word
export function spell(s){const t=s.replace(/^\s*(it'?s\s+)?spell(ed|ing|t)?\s*(it|as)?\s*:?\s*/i,""),asked=t!=s;let w=t.replace(/\b([a-z])\s+(?:for|as in)\s+[a-z]+/gi,"$1").replace(/\./g," ").split(/[\s,-]+/).filter(Boolean);if(w.length<2)return asked?cap(t.toLowerCase()):"";const parts=[[]];for(const x of w){if(/^(space|new)$/i.test(x))parts.push([]);else if(/^[a-z]$/i.test(x))parts.at(-1).push(x);else if(asked&&/^[a-z]{2,}$/i.test(x)&&x==x.toUpperCase())parts.at(-1).push(x);else return""}return parts.filter(p=>p.length).map(p=>cap(p.join("").toLowerCase())).join(" ")}
const NAME=["first","surname","other","name","prev","emname","contact","accname"],NUMK=["tfn","abn","bsb","acc","post","phone","emphone","bphone"];export const SECRET=["tfn","bsb","acc"];
export function read(q,t,saved={}){t=t.trim().replace(/[.!?]+$/,"");const k=q.k,l=t.toLowerCase();
 if(q.kind=="tick"){const L=q.f.map(f=>f.label.toLowerCase().trim()),yes=/\b(yes|yeah|yep|yup|correct|sure|i do|i am)\b/.test(l),no=/\b(no|nope|nah|not|don'?t|never)\b/.test(l);
  if(L.some(x=>/^(yes|no)\b/.test(x))){if(yes==no)return{err:"Say yes or no."};const i=L.findIndex(x=>x.startsWith(no?"no":"yes"));return i<0?{err:"Choose one of these."}:{pick:i,say:q.f[i].label}}
  if(q.f.length==1)return yes!=no?{pick:no?-1:0,say:no?"No":"Yes"}:{err:"Say yes or no."};
  const n=l.match(/^(?:number |option )?(\d|one|two|three|four|five|six)$/);if(n){const i=(NUM[n[1]]??+n[1])-1;if(q.f[i])return{pick:i,say:q.f[i].label}}
  const W=new Set(l.replace(/\bmister\b/g,"mr").replace(/\b(misses|missus)\b/g,"mrs").match(/[\p{L}\d]+/gu)||[]),sc=L.map(x=>{const w=x.match(/[\p{L}\d]+/gu)||[];return w.filter(z=>W.has(z)).length/Math.max(1,w.length)+(x==l?1:0)+w.filter(z=>W.has(z)&&!L.some(o=>o!=x&&o.includes(z))).length}),m=Math.max(...sc);return m>0&&sc.filter(s=>s==m).length==1?{pick:sc.indexOf(m),say:q.f[sc.indexOf(m)].label}:{err:"Choose one of these."}}
 if(["dob","date","effective"].includes(k)){const d=date(t);return d?{val:d,say:d}:{err:"I need the day, month and year, like 5 March 1999."}}
 if(k=="email"){const e=l.replace(/\s+at\s+(the\s+rate\s+)?/," @ ").replace(/\s+dot\s+/g,".").replace(/\s+underscore\s+/g,"_").replace(/\s+(dash|hyphen)\s+/g,"-").replace(/^(my )?e-?mail (address )?is\s+/,"").replace(/\s/g,"");return/^[\w.+-]+@[\w-]+(\.[\w-]+)+$/.test(e)?{val:e,say:e}:{err:"That doesn’t look like an email address. Try typing it."}}
 if(NUMK.includes(k)){const d=digits(t.replace(/^.*?\b(is|number)\b/i,"")),n={post:4,tfn:9,abn:11,bsb:6}[k];if(!d)return{err:"I need a number."};if(n&&d.length!=n)return{err:`That needs ${n} digits. I got ${d.length}.`};return{val:d,say:SECRET.includes(k)?"Saved on the form":d}}
 if(NAME.includes(k)){const s=spell(t);if(s)return{val:s,say:s};const v=cap(t.replace(/^(my |the |it'?s |it is |i am |i'm )*((first|last|middle|full|family|given|sur) ?)?(name)?\s*(is|:)?\s*/i,"").trim());return v?{val:v,say:v}:{err:"I didn’t catch the name."}}
 if(k=="address"&&/\d/.test(t)){const r=match("I live at "+t.replace(/^(i live (at|in)|my address is|it'?s)\s+/i,""),[q.f[0],...(q.near||[])]),v=r.out.get(q.f[0]);if(v)return{val:v,say:v,also:[...r.out].filter(([f])=>f!=q.f[0])}}
 const v=(spell(t)&&/^spell/i.test(l)?spell(t):t.replace(/^(it'?s|it is|my .{2,30}? is)\s+/i,"")).trim();return v?{val:["suburb","state"].includes(k)&&v.length<4?v.toUpperCase():cap(v[0])+v.slice(1),say:v}:{err:"I didn’t catch that."}}
// a name that speech got wrong is swapped for the saved one
export const fixName=(t,n)=>n?t.replace(/\b(my (?:full )?name(?: is|'s)|i am called|call me)\s+(?:(?!and\b|i\b|my\b)[\p{L}'-]+\s*){1,4}?(?=\s*(?:$|[.,]|\band\b|\bi\b|\bmy\b))/iu,(_,a)=>a+" "+n+" ").replace(/\s+([.,]|$)/g,"$1").replace(/ {2,}/g," "):t;
