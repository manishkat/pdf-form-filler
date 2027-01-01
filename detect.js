// Finds the places to write on a page: comb boxes, tick boxes, blank boxes and underlined blanks. Units are points, y goes down.
export function toLines(items){
  const a=items.filter(i=>i.s.trim()).sort((p,q)=>Math.abs(p.y-q.y)>2.5?p.y-q.y:p.x-q.x),L=[];
  for(const i of a){const l=L.find(l=>Math.abs(l.y-i.y)<=2.5&&i.x-l.x1<Math.max(5,i.h*.7)&&i.x>=l.x1-3);
    if(l){l.s+=(i.x-l.x1>i.h*.12&&!/\s$/.test(l.s)?" ":"")+i.s;l.x1=Math.max(l.x1,i.x+i.w);l.h=Math.max(l.h,i.h)}else L.push({x:i.x,x1:i.x+i.w,y:i.y,h:i.h,s:i.s,f:i.f})}
  return L.map(l=>({...l,s:l.s.replace(/\s+/g," ").trim(),top:l.y-l.h*.8,bot:l.y+l.h*.2})).filter(l=>!/^\d{1,2}[.)]?$/.test(l.s));
}
export function detect(gray,W,H,k,lines){
  const dark=new Uint8Array(W*H),seen=new Uint8Array(W*H);for(let i=0;i<W*H;i++)dark[i]=gray[i]<165?1:0;
  const st=new Int32Array(W*H),rects=[];
  for(let s=0;s<W*H;s++){if(dark[s]||seen[s])continue;let n=0,t=0,x0=W,x1=0,y0=H,y1=0;st[t++]=s;seen[s]=1;
    while(t){const p=st[--t],x=p%W,y=(p-x)/W;n++;if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;
      if(x&&!dark[p-1]&&!seen[p-1])seen[p-1]=1,st[t++]=p-1;if(x<W-1&&!dark[p+1]&&!seen[p+1])seen[p+1]=1,st[t++]=p+1;
      if(y&&!dark[p-W]&&!seen[p-W])seen[p-W]=1,st[t++]=p-W;if(y<H-1&&!dark[p+W]&&!seen[p+W])seen[p+W]=1,st[t++]=p+W}
    const w=(x1-x0+1)/k,h=(y1-y0+1)/k;if(w<4.5||h<4.5||w>W/k*.97||h>H/k*.5)continue;
    rects.push({x:x0/k,y:y0/k,w,h,r:n/((x1-x0+1)*(y1-y0+1))})}
  const inside=b=>lines.filter(l=>l.x>=b.x-2&&l.x1<=b.x+b.w+2&&l.y>b.y&&l.y<b.y+b.h+2);
  const small=rects.filter(b=>b.r>.93&&b.w<=27&&b.h<=32&&b.w/b.h>.45&&b.w/b.h<1.9&&!inside(b).length).sort((a,b)=>Math.abs(a.y-b.y)>3?a.y-b.y:a.x-b.x);
  // rows of touching cells become one answer
  const runs=[];for(const c of small){const g=runs.find(g=>{const q=g.at(-1);return Math.abs(q.y-c.y)<2.5&&Math.abs(q.h-c.h)<2.5&&Math.abs(q.w-c.w)<3&&c.x-(q.x+q.w)<Math.max(4.5,c.w*.4)&&c.x>q.x});g?g.push(c):runs.push([c])}
  let combs=runs.filter(r=>r.length>1),ticks=runs.filter(r=>r.length==1).map(r=>r[0]);
  if(runs.some(r=>r.length==2&&r[0].w<8.5)){ticks.push(...combs.filter(r=>r.length==2&&r[0].w<8.5).flat());combs=combs.filter(r=>!(r.length==2&&r[0].w<8.5))}
  combs.sort((a,b)=>Math.abs(a[0].y-b[0].y)>3?a[0].y-b[0].y:a[0].x-b[0].x);
  const merged=[];for(const r of combs){const q=merged.at(-1),l=q?.at(-1);
    if(l&&Math.abs(l.y-r[0].y)<2.5&&r[0].x-l.x-l.w<l.w*1.6&&Math.abs(l.w-r[0].w)<3&&q.length+r.length<=16&&!lines.some(t=>/[a-z]/i.test(t.s)&&t.y>l.y&&t.y<l.y+l.h&&t.x>l.x&&t.x1<r[0].x+2))q.push(...r);else merged.push([...r])}
  const F=[],med=lines.map(l=>l.h).sort((a,b)=>a-b)[lines.length>>1]||9;
  const box=c=>({x:c[0].x,y:c[0].y,w:c.at(-1).x+c.at(-1).w-c[0].x,h:c[0].h});
  for(const c of merged){const b=box(c),p=F.find(f=>f.kind=="comb"&&f.rows.at(-1).length==c.length&&c.length>8&&Math.abs(f.rows.at(-1)[0].x-b.x)<2&&b.y-(f.y+f.h)>0&&b.y-(f.y+f.h)<16&&!lines.some(l=>l.y>f.y+f.h-1&&l.y<b.y+3&&l.x<b.x+b.w&&l.x1>b.x));
    if(p){p.rows.push(c);p.h=b.y+b.h-p.y}else F.push({kind:"comb",...b,rows:[c]})}
  for(const b of ticks)F.push({kind:"tick",...b});
  for(const b of rects.filter(b=>b.w>27&&b.h>=9&&b.h<=95&&b.r>.8)){const t=inside(b);
    if(F.some(f=>f.x<b.x+b.w&&f.x+f.w>b.x&&f.y<b.y+b.h&&f.y+f.h>b.y))continue;
    if(!t.length&&b.r>.97)F.push({kind:"text",...b});else if(t.length==1&&/sign/i.test(t[0].s)&&t[0].s.length<30)F.push({kind:"text",...b,own:"Signature"});
    else if(t.length==1&&/:$/.test(t[0].s)&&b.x+b.w-t[0].x1>40)F.push({kind:"text",x:t[0].x1+3,y:b.y,w:b.x+b.w-t[0].x1-4,h:b.h,own:t[0].s})}
  // underlined blanks that follow a label
  const hs=[];for(let y=0;y<H;y++){let s=-1,last=-9;for(let x=0;x<=W;x++){const d=x<W&&dark[y*W+x];if(d){if(s<0)s=x;last=x}else if(s>=0&&x-last>k*1.2){if(last-s>k*36){const q=hs.find(q=>y-q.y1<=1&&Math.abs(q.a-s)<4*k&&Math.abs(q.b-last)<4*k);q?q.y1=y:hs.push({a:s,b:last,y0:y,y1:y})}s=-1}}}
  for(const q of hs){const x=q.a/k,x1=q.b/k,y=q.y0/k;if((q.y1-q.y0)/k>2.4)continue;
    if(rects.some(b=>b.r>.8&&x<b.x+b.w&&x1>b.x&&(Math.abs(b.y+b.h-y)<2.5||Math.abs(b.y-y)<2.5)))continue;
    let own="",lx=-1;for(const l of lines){if(Math.abs(l.y-y)>7)continue;const m=l.s.search(/_{3,}/);
      if(m>=0&&l.x<x1&&l.x1>x-3){const parts=l.s.split(/_{3,}/),same=hs.filter(o=>Math.abs(o.y0-q.y0)<4&&o.a/k>=l.x-2&&o.b/k<=l.x1+4).sort((a,b)=>a.a-b.a);own=(parts[Math.max(0,same.indexOf(q))]||"").trim();if(own)break}
      else if(m<0&&l.x1<=x+4&&l.x1>x-45&&l.x1>lx){own=l.s;lx=l.x1}}
    // labels on the left, blanks lined up in a column further right
    if(!own){const c=lines.filter(l=>Math.abs(l.y-y)<=7&&l.x1<=x+4).sort((a,b)=>b.x1-a.x1)[0],mid=c&&hs.some(o=>o!=q&&Math.abs(o.y0-q.y0)<6*k&&o.a/k>c.x1-2&&o.b/k<=x+2);
      if(c&&!mid&&x-c.x1<260&&c.s.length<60&&(/[:?*]$/.test(c.s)||c.s.length<40&&!/[.,;]$/.test(c.s)&&hs.filter(o=>Math.abs(o.a-q.a)<2*k&&Math.abs(o.b-q.b)<2*k).length>2&&!lines.some(l=>l.x<x1&&l.x1>x&&l.y<y+2&&l.y>y-11)))own=c.s}
    if(!own||own.length>90||x1-x>W/k*.4&&!/:$/.test(own)&&!lines.some(l=>/_{3,}/.test(l.s)&&Math.abs(l.y-y)<7)||F.some(f=>f.kind=="text"&&Math.abs(f.y+f.h-y)<9&&Math.abs(f.x-x)<8))continue;
    F.push({kind:"text",x,y:y-14,w:x1-x,h:14,own})}
  const skip=/^(day|month|year|dd|mm|yyyy|or|\W+)$/i,head=l=>/completed by|^section\b/i.test(l.s)||l.h>med*1.5;
  const free=(f,l)=>!F.some(o=>o!=f&&(l.x1<=f.x?o.x>l.x1-2&&o.x+o.w<=f.x+1&&o.y<f.y+f.h&&o.y+o.h>f.y:o.y>l.y-3&&o.y+o.h<=f.y+1&&o.x<f.x+f.w&&o.x+o.w>f.x));
  const grow=l=>{let s=l.s,a=l,b=l;for(let i=0;i<3;i++){const p=lines.find(o=>o!=a&&Math.abs(o.x-l.x)<14&&Math.abs(o.h-l.h)<1.2&&a.y-o.y>4&&a.y-o.y<l.h*1.45&&!skip.test(o.s)&&!/[?:.]$/.test(o.s));if(!p)break;s=p.s+" "+s;a=p}
    for(let i=0;i<2&&!/[?:.]$/.test(b.s);i++){const n=lines.find(o=>Math.abs(o.x-l.x)<3&&Math.abs(o.h-l.h)<.6&&o.y-b.y>4&&o.y-b.y<l.h*1.45&&/^[a-z(]/.test(o.s));if(!n)break;s+=" "+n.s;b=n}return s};
  for(const f of F){if(f.kind=="tick"){
      const L=lines.filter(l=>l.y>f.y-3&&l.y<f.y+f.h+5&&!skip.test(l.s)&&free(f,l));let lf=1e9,rt=1e9;
      for(const l of L){if(l.x1<=f.x+2)lf=Math.min(lf,f.x-l.x1);if(l.x>=f.x+f.w-2)rt=Math.min(rt,l.x-f.x-f.w)}
      // several tick boxes can sit inside one line of text, using a box character
      const gl=lines.find(l=>/[☐□❑❏]/.test(l.s)&&l.x-3<=f.x&&l.x1>=f.x&&Math.abs(l.y-f.y-f.h)<6);
      if(gl){const same=F.filter(o=>o.kind=="tick"&&o.x>=gl.x-3&&o.x<=gl.x1&&Math.abs(o.y-f.y)<4).sort((a,b)=>a.x-b.x);const pt=gl.s.split(/[☐□❑❏]/).map(t=>t.trim()),i=same.indexOf(f)+1;f.label=pt[i]||"";
        // boxes printed together before their words
        let a=i,b=i;while(a>1&&!pt[a-1])a--;while(b<pt.length-1&&!pt[b])b++;const near=[pt[b],...lines.filter(l=>l!=gl&&l.x>gl.x1&&Math.abs(l.y-gl.y)<3).map(l=>l.s)].join(" ").trim().split(/\s+/);if(b>a&&near.length==b-a+1)f.label=near[i-a]}
      if(!f.label){const row=F.filter(o=>o.kind=="tick"&&Math.abs(o.y-f.y)<4),A=row.reduce((a,b)=>b.x<a.x?b:a),Z=row.reduce((a,b)=>b.x>a.x?b:a),near=(b,s)=>lines.some(l=>l.y>b.y-3&&l.y<b.y+b.h+5&&(s=="l"?l.x1<=b.x+2&&b.x-l.x1<40:l.x>=b.x+b.w-2&&l.x-b.x-b.w<25)),l0=near(A,"l"),r0=near(Z,"r"),side=l0&&!r0&&lf<60?"l":r0&&!l0&&rt<60?"r":lf<=rt?"l":"r",m=side=="l"?lf:rt;if(m<60)f.label=L.filter(l=>side=="l"?l.x1<=f.x+2&&f.x-l.x1<m+14:l.x>=f.x+f.w-2&&l.x-f.x-f.w<m+6).sort((a,b)=>a.y-b.y).map(l=>l.s).join(" ")}
      let best=1e9;for(const l of lines){if(!/[?:]/.test(l.s)||l.y>f.y+f.h+3||f.y-l.y>80||l.x>f.x+2||f.x-l.x>(f.y+f.h-l.y>9?330:500))continue;const d=Math.max(0,f.y-l.y)+(f.x-l.x)*.3;if(d<best&&l.s!=f.label){best=d;f.q=grow(l).split(/[☐□❑❏]/)[0].trim()}}
      f.label=(f.label||"Tick box").replace(/[☐□❑❏]/g,"").trim();continue}
    if(f.own){f.label=f.own;continue}
    let best=70,g;for(const l of lines){if(skip.test(l.s)||head(l)||l.s.length>110||/[☐□]/.test(l.s))continue;let d=1e9;
      if(l.y<=f.y+3&&l.x<f.x+f.w&&l.x1>f.x-2&&f.y-l.y<26)d=Math.max(0,f.y-l.y)+Math.abs(l.x-f.x)*.06;
      else if(l.x1<=f.x+3&&l.y>f.y-14&&l.y<f.y+f.h+6)d=(f.x-l.x1)*.3+4;
      if(d<best&&free(f,l)){best=d;g=l}}
    if(!g){const u=F.find(o=>o!=f&&o.kind=="text"&&o.label&&o.label!="Box"&&Math.abs(o.x-f.x)<2&&Math.abs(o.w-f.w)<2&&f.y-o.y-o.h<6&&f.y>o.y);if(u){f.label=u.label;continue}}
    f.label=g?grow(g):"Box"}
  for(const f of F){f.label=f.label.replace(/^\d{1,2}[.)]?\s+(?=[A-Z])/,"").replace(/[_.]{3,}/g,"").replace(/\s*:$/,"").trim()||"Box";
    // whose part of the form is it?
    let best=-1;for(const l of lines){if(l.y>f.y+2||l.s.length>95||l.x>f.x+f.w)continue;const o=/completed by (the )?(payer|employer|office)|^(payer|employer|company|witness|office use|for office)\b|(declaration|signature) (by|of) (the )?(payer|employer|witness)|company witness/i.test(l.s),m=/completed by (the )?(payee|employee|applicant|you)|^(payee|employee|applicant|personnel|your details)\b|declaration by (the )?(payee|employee|applicant)/i.test(l.s);
      if(!(o||m)||/\?$/.test(l.s))continue;const v=l.y+l.x*.02;if(v>best){best=v;f.other=o}}
    if(/^(employer|company|witness|payer)\b/i.test(f.label))f.other=true}
  const mid=W/k*.5,two=F.length>12&&F.filter(f=>f.x<mid-25&&f.x+f.w>mid+25).length<2,col=f=>two&&f.x>W/k*.48?1:0;
  return F.sort((a,b)=>Math.abs(a.y-b.y)>5?a.y-b.y:a.x-b.x).sort((a,b)=>0||((a.other?1:0)-(b.other?1:0))||col(a)-col(b));
}
