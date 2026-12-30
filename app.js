{
const $=i=>document.getElementById(i);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const MK='①②③④⑤',MAX=1000,P='dl-cycle';
const shuf=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const get=(k,d)=>{try{return localStorage.getItem(k)||d}catch(e){return d}},put=(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}};
const bar=$('bar'),top=$('top'),list=$('list'),score=$('score');
let Q=[],view='terms',set=[],answered={},picked={},sub='today',fld='전체',sgrp='주의',lic=get('dl-lic','1'),range=get('dl-range','0'),failed=false;

// ---- progress: this device, plus the signed-in viewer's own record ----
const blank=()=>({round:1,seen:[],ok:[],ng:[],fx:[]});
const ld=()=>{try{const v=JSON.parse(localStorage.getItem(P));if(v&&Array.isArray(v.seen))return{...blank(),...v}}catch(e){}return mem};
let mem=blank();
const svLocal=v=>{mem=v;put(P,JSON.stringify(v))};
let cref=null,cloudOK=false,ctimer=null,pend=null;
const push=()=>{if(!cloudOK||!pend)return;const v=pend;pend=null;clearTimeout(ctimer);cref.set({round:v.round,seen:v.seen,ok:v.ok,ng:v.ng,fx:v.fx,at:Date.now()}).catch(()=>{})};
const sv=v=>{svLocal(v);if(cloudOK){pend=v;clearTimeout(ctimer);ctimer=setTimeout(push,300)}};
addEventListener('pagehide',push);document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')push()});
function merge(a,b){if(!b||!Array.isArray(b.seen))return a;const B={...blank(),...b};if(B.round>a.round)return{round:B.round,seen:[...B.seen],ok:[...B.ok],ng:[...B.ng],fx:[...B.fx]};if(B.round<a.round)return a;
  const u=(x,y)=>[...new Set([...x,...y])],ng=u(a.ng,B.ng),s=new Set(ng);return{round:a.round,seen:u(a.seen,B.seen),ng,ok:u(a.ok,B.ok).filter(i=>!s.has(i)),fx:u(a.fx,B.fx).filter(i=>s.has(i))}}
(async()=>{try{
  const use=window.claude&&window.claude.use;if(!use)return;
  const [db,u]=await Promise.all([claude.use('db'),claude.use('user')]);if(!db||!u)return;
  const id=await u.id();if(!id)return;
  cref=db.doc('data/users/'+id+'/progress');
  const snap=await cref.get();if(snap.metadata&&snap.metadata.fromCache&&!snap.exists)return;
  const m=merge(ld(),snap.exists?snap.data():null);cloudOK=true;sv(m);hprog();
}catch(e){}})();
const byId=id=>Q[id-1];
const left=()=>{const c=ld(),f=new Set(c.fx);return c.ng.filter(i=>!f.has(i))};
// record one answer; returns the finished cycle if this was its last question
function record(q,ok){if(q.id>MAX)return null;const c=ld();
  if(!c.seen.includes(q.id)){c.seen.push(q.id);(ok?c.ok:c.ng).push(q.id)}
  else if(!ok){c.ok=c.ok.filter(i=>i!==q.id);if(!c.ng.includes(q.id))c.ng.push(q.id);c.fx=c.fx.filter(i=>i!==q.id)}
  else if(view==='wrong'&&c.ng.includes(q.id)&&!c.fx.includes(q.id))c.fx.push(q.id);
  if(c.seen.length>=MAX){sv({...blank(),round:c.round+1,seen:[]});return c}
  sv(c);return null}

// ---- drawing ----
const CIRC='<svg class="pen pc" viewBox="0 0 60 54" preserveAspectRatio="none" aria-hidden="true"><path pathLength="1" d="M33 6C50 4 59 22 49 38C39 52 10 50 5 30C2 14 18 3 38 9"/></svg>';
const STRK='<svg class="pen pc" viewBox="0 0 60 54" preserveAspectRatio="none" aria-hidden="true"><path pathLength="1" d="M7 49C21 36 38 21 55 5"/></svg>';
const mark=(t,p)=>{const k=t.indexOf(p);return k<0?esc(t):esc(t.slice(0,k))+'<span class="pu">'+esc(p)+'</span>'+esc(t.slice(k+p.length))};
// i = [sheet, sheet width, sheet height, top of this picture, its width, its height]
const crop=(i,alt)=>`<span class="cr" role="img" aria-label="${esc(alt)}" style="aspect-ratio:${+i[4]}/${+i[5]};--r:${+i[4]/+i[5]}"><img loading="lazy" alt="" src="${esc(i[0])}" width="${+i[1]}" height="${+i[2]}" style="width:${(i[1]/i[4]*100).toFixed(3)}%;transform:translateY(-${(i[3]/i[2]*100).toFixed(4)}%)"></span>`;
const pic=(i,alt,c='')=>`<div class="pic ${c}" style="max-width:${Math.min(+i[4],c?Math.round(190*i[4]/i[5]):640)}px">${crop(i,alt)}</div>`;
const srcOf=q=>`2026.11.30 시행 문제은행 ${q.id}번`;
function card(q,i){
  return `<div class="q" data-i="${i}"><div class="src"><b class="qn">${i+1}</b>${esc(q.c)} · ${q.id}번${q.a.length>1?`<span class="two">답 ${q.a.length}개 고르기</span>`:''}</div>
<p class="stem">${esc(q.q)}</p>${q.i?pic(q.i,q.c==='안전표지형'?'문제의 표지 그림':'문제의 도로 상황 그림',q.c==='안전표지형'?'sign':''):''}${q.s?`<ul class="sc">${q.s.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`:''}${q.c==='동영상형'?`<div class="vid">영상을 보고 푸는 문제예요. 영상은 <a href="https://www.safedriving.or.kr/main.do" target="_blank" rel="noopener">공단 안전운전 통합민원</a>의 운전면허 시험 → 학과시험 문제은행 → 동영상 문제에서 볼 수 있어요.</div>`:''}
<div class="opts">${q.o.map((o,j)=>`<button type="button" class="opt" data-j="${j}"><span>${MK[j]}</span>${esc(o)}</button>`).join('')}</div><div class="res" aria-live="polite"></div></div>`}
function hprog(){const c=ld(),n=c.seen.length,a=c.ok.length+c.ng.length;
  $('hprog').innerHTML=`${MAX}문제 중 <em>${n}</em>문제 풀었어요 · <em>${MAX-n}</em>문제 남음<div class="okng">${c.round}회독 <span>맞음 ${c.ok.length}</span> <span class="r">틀림 ${c.ng.length}</span>${a?` <span>정답률 ${Math.round(c.ok.length/a*100)}%</span>`:''}</div><small>${cloudOK?'계정에 저장됨':'이 기기에 저장됨'}</small><div class="track"><i style="width:${(n/MAX*100).toFixed(1)}%"></i></div>`}
function tcard(t){const D=Array.isArray(t.d)?t.d:[t.d],A=t.p||[],ok=A.filter(x=>x[0]!=='!'),ng=A.filter(x=>x[0]==='!').map(x=>x.slice(1)),ul=a=>`<ul>${a.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`;
  return `<div class="term tc"><h3>${esc(t.t)}</h3><div class="def">${D.map(l=>{const k=l.indexOf(': ');return `<p>${k>0&&k<24?`<b>${esc(l.slice(0,k))}</b> ${esc(l.slice(k+2))}`:esc(l)}</p>`}).join('')}</div>${t.e?`<div class="blk ex"><h4>예시</h4>${ul(t.e)}</div>`:''}${ok.length?`<div class="blk"><h4>알아둘 것</h4>${ul(ok)}</div>`:''}${ng.length?`<div class="blk ng"><h4>시험엔 이렇게 나와요</h4>${ul(ng)}</div>`:''}<p class="cref">출처: 공단 문제은행(2026.11.30 시행) ${t.n.join(', ')}번</p></div>`}
let lo=[],lp=0;const nextLine=()=>{if(lp>=lo.length){lo=shuf(L);lp=0}return lo[lp++]};
const lineBox=()=>`<div class="line"><small>한 줄 암기</small><span id="lntxt">${esc(nextLine())}</span><button id="lnnext" type="button" class="lnb">↻ 다른 문장</button></div>`;
let pick=[],seenN=0;
function drawPick(){let s=[];try{s=JSON.parse(get('dl-terms','[]'))}catch(e){}let l=T.map((t,i)=>i).filter(i=>!s.includes(i));if(l.length<3){s=[];l=T.map((t,i)=>i)}pick=shuf(l).slice(0,3);s.push(...pick);put('dl-terms',JSON.stringify(s));seenN=s.length}
const chips=(id,a,cur,k)=>`<div class="chips${id==='flds'?'':' big'}" id="${id}">${a.map(([v,n])=>`<button type="button" data-${k}="${esc(v)}" aria-pressed="${v===cur}">${esc(n)}</button>`).join('')}</div>`;
// unseen questions first, then seen ones
function take(pool,k,seen){return[...shuf(pool.filter(q=>!seen.has(q.id))),...shuf(pool.filter(q=>seen.has(q.id)))].slice(0,k)}
const KIND={one:q=>q.c==='문장형'&&q.a.length===1,two:q=>q.c==='문장형'&&q.a.length>1,sign:q=>q.c==='안전표지형',photo:q=>q.c==='사진형',ill:q=>q.c==='일러스트형',vid:q=>q.c==='동영상형'};
const draw=plan=>{const s=new Set(ld().seen);return plan.flatMap(([k,n])=>take(Q.filter(KIND[k]),n,s))};
const PT=q=>q.c==='동영상형'?5:q.c==='안전표지형'||(q.c==='문장형'&&q.a.length===1)?2:3;
const RANGES=[['문장형',1,680],['사진형',681,780],['일러스트형',781,865],['안전표지형',866,965],['동영상형',966,1000],['대형·특수',1001,1136]].flatMap(([c,a,b])=>{const r=[];for(let s=a;s<=b;s+=40)r.push([c,s,Math.min(b,s+39)]);return r});
const txt=q=>q.q+' '+q.o.join(' ')+' '+q.e;
function weak(ids){const X=ids.map(byId).map(txt);return T.map(t=>({t,n:X.filter(x=>t.k.some(w=>x.includes(w))).length})).filter(x=>x.n).sort((a,b)=>b.n-a.n)}
let wOff=0;
const wnHTML=()=>{const a=ld().ng.length,l=left().length;return `<div class="prog wn"><p>틀린 문제 <em>${a}</em>개 중 <em>${l}</em>개 남았어요 · ${a-l}개 해결</p><div class="track"><i style="width:${a?((a-l)/a*100).toFixed(1):0}%"></i></div><small>여기서 맞히면 하나씩 줄어요</small></div>`};
function show(){
  hprog();answered={};picked={};set=[];score.innerHTML='';top.innerHTML='';bar.innerHTML='';
  document.querySelectorAll('#nav button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===view));
  document.querySelectorAll('#lic button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.l===lic));
  if(view==='terms'){
    bar.innerHTML='<b>핵심 정리</b>';top.innerHTML=chips('subs',[['today','오늘의 정리'],['term','용어 전체'],['sign','표지판']],sub,'s');let h='';
    if(sub==='today'){if(!pick.length)drawPick();h=lineBox()+`<div class="sec">오늘의 정리 3개<small>${T.length}개 중 ${seenN}개 봤어요</small></div>`+pick.map(i=>tcard(T[i])).join('')+'<button id="again" type="button" class="again">다시 뽑기 · 새로운 3개 보기</button>'}
    else if(sub==='term'){const F=['전체',...new Set(T.map(t=>t.f))];h=lineBox()+chips('flds',F.map(f=>[f,f]),fld,'f');let cur='';for(const t of T.filter(t=>fld==='전체'||t.f===fld)){if(fld==='전체'&&t.f!==cur)h+=`<div class="tsec">${esc(cur=t.f)}</div>`;h+=tcard(t)}}
    else if(!Q.length)h='<p class="empty">표지판을 불러오는 중…</p>';
    else{const G={주의:'빨간 테두리 세모 · 위험을 미리 알려요',규제:'빨간 테두리 동그라미가 많아요 · 하면 안 되는 것',지시:'파란 바탕 · 따라야 하는 것',노면:'도로 바닥에 그린 표시'};
      h=chips('sgs',Object.keys(G).map(g=>[g,g==='노면'?'노면표시':g+'표지']),sgrp,'g')+`<div class="sec">${esc(G[sgrp])}</div><div class="sgrid">${SG.filter(s=>s[2]===sgrp).map(([id,n])=>{const i=byId(id).i;return `<div><div class="im">${crop(i,n+' 표지')}</div>${esc(n)}</div>`}).join('')}</div>`}
    list.innerHTML=h;
  }else if(!Q.length){list.innerHTML=`<p class="empty">${failed?'문제를 불러오지 못했어요. 새로고침해 주세요.':'문제를 불러오는 중…'}</p>`}
  else if(view==='random'){
    set=draw([['one',9],['two',2],['sign',3],['photo',3],['ill',3]]);
    bar.innerHTML='<b>랜덤 20문제</b><button id="re" class="rf" type="button" aria-label="새 20문제 뽑기">↻</button>';
    top.innerHTML='<p class="rmx">안 풀어 본 문제부터 나와요. 문장 11 · 표지 3 · 사진 3 · 일러스트 3</p>';list.innerHTML=set.map(card).join('');
  }else if(view==='real'){
    set=draw([['one',17],['two',4],['sign',5],['photo',6],['ill',7],['vid',1]]);
    bar.innerHTML='<b>실전 40문제</b><button id="re" class="rf" type="button" aria-label="새 시험지 뽑기">↻</button>';
    top.innerHTML=`<p class="rmx">100점 만점이고 ${lic}종은 ${lic==='1'?70:60}점부터 합격이에요. 실제 시험 시간은 40분이에요. 배점은 문장·표지 2점, 답 2개·사진·일러스트 3점, 동영상 5점이에요.</p>`;list.innerHTML=set.map(card).join('');
  }else if(view==='num'){
    const r=RANGES[+range]||RANGES[0];set=Q.filter(q=>q.id>=r[1]&&q.id<=r[2]);
    bar.innerHTML=`<b>번호순</b><select id="sel" aria-label="문제 범위">${RANGES.map((x,i)=>`<option value="${i}"${x===r?' selected':''}>${esc(x[0])} ${x[1]}~${x[2]}번</option>`).join('')}</select>`;
    if(r[0]==='대형·특수')top.innerHTML='<p class="rmx">1001번부터는 1종 대형·특수 면허용 추가 문제로 알려져 있어서 랜덤, 실전, 진도에는 넣지 않았어요.</p>';
    list.innerHTML=set.map(card).join('')+(+range<RANGES.length-1?'<button id="nextr" type="button" class="again">다음 범위로</button>':'');
  }else{
    const ng=left();top.innerHTML=wnHTML();bar.innerHTML=`<b>오답노트</b>${ng.length?'<button id="wre" class="rf" type="button" aria-label="다른 문제 보기">↻</button>':''}`;
    if(!ng.length)list.innerHTML='<p class="empty">남은 오답이 없어요.<br>문제를 풀다 틀리면 여기에 모이고,<br>여기서 다시 맞히면 빠져요.</p>';
    else{const W=weak(ng),fc={};W.forEach(w=>fc[w.t.f]=(fc[w.t.f]||0)+w.n);const F=Object.entries(fc).sort((a,b)=>b[1]-a[1]).slice(0,4);let h='';
      if(F.length)h+=`<div class="weak"><p>내가 많이 틀린 분야</p>${F.map(([f,n])=>`<div class="wrow"><span>${esc(f)}</span><i style="width:${Math.max(8,n/F[0][1]*100)}%"></i><em>${n}</em></div>`).join('')}</div>`;
      set=shuf(ng).slice(0,10).map(byId);h+=`<div class="sec">틀린 문제 다시 풀기<small>${set.length}문제</small></div>`+set.map(card).join('');
      if(W.length){const S=W.length<=3?W:[0,1,2].map(k=>W[(wOff+k)%W.length]);h+='<div class="sec">자주 틀리는 부분 핵심 요약</div>'+S.map(w=>`<div class="tag">틀린 문제 ${w.n}개와 관련</div>`+tcard(w.t)).join('')}
      list.innerHTML=h}
  }
}
const go=()=>{show();scrollTo(0,0)};
function grade(box,i){
  const q=set[i],p=picked[i],ok=p.length===q.a.length&&p.every(j=>q.a.includes(j+1));answered[i]=ok;
  box.querySelectorAll('.opt').forEach((o,k)=>{o.classList.remove('pickd');if(q.a.includes(k+1)){o.classList.add('ok');if(!p.includes(k))o.classList.add('miss')}else if(p.includes(k))o.classList.add('no')});
  const n=box.querySelector('.qn');n.classList.add('mk');n.insertAdjacentHTML('beforeend',ok?CIRC:STRK);
  const U=!ok&&q.u&&q.q.includes(q.u[0])&&q.e.includes(q.u[1])?q.u:null;
  box.querySelector('.res').innerHTML=`<div class="exp"><b class="${ok?'':'x'}">${ok?'정답!':'오답'} · 정답 ${q.a.map(a=>MK[a-1]).join(' ')}</b>\n${U?mark(q.e,U[1]):esc(q.e)}${q.ei?'\n'+pic(q.ei,'해설 그림'):''}<small>출처: ${esc(srcOf(q))}</small></div>`;
  if(U)box.querySelector('.stem').innerHTML=mark(q.q,U[0]);
  const wasWrong=view==='wrong',fin=record(q,ok);hprog();
  if(wasWrong){const w=top.querySelector('.wn');if(w)w.outerHTML=wnHTML();if(ok)box.querySelector('.exp').insertAdjacentHTML('beforeend','<b>맞혔어요! 오답노트에서 뺐어요.</b>')}
  if(fin)score.insertAdjacentHTML('beforebegin',`<div class="score">${MAX}문제를 한 바퀴 다 풀었어요! 이제 ${fin.round+1}회독을 0부터 시작해요</div>`);
  if(Object.keys(answered).length===set.length&&!wasWrong)finish();
}
function finish(){const c=Object.values(answered).filter(Boolean).length,real=view==='real',cut=lic==='1'?70:60;
  const pt=real?set.reduce((s,q,i)=>s+(answered[i]?PT(q):0),0):Math.round(c/set.length*100),pass=pt>=cut;
  const h=`<div class="pscore" role="status"><span class="pn">${pt}<small>점</small></span><svg class="pul" viewBox="0 0 200 24" preserveAspectRatio="none" aria-hidden="true"><path pathLength="1" d="M6 9C60 4 130 7 194 5"/><path pathLength="1" class="p2" d="M14 19C70 14 136 17 188 14"/></svg><span class="pd">${set.length}문제 중 ${c}개 맞음 · ${pass?`${lic}종 합격!`:`${lic}종 합격까지 ${cut-pt}점`}</span></div>`;
  score.innerHTML=h+(real||view==='random'?`<button id="re2" type="button" class="again">새 ${set.length}문제 풀기</button>`:'')}

// ---- events ----
list.addEventListener('click',e=>{
  if(e.target.closest('#again')){drawPick();go();return}
  if(e.target.closest('#lnnext')){$('lntxt').textContent=nextLine();return}
  if(e.target.closest('#nextr')){range=String(+range+1);put('dl-range',range);go();return}
  const f=e.target.closest('#flds button');if(f){fld=f.dataset.f;const y=scrollY;show();scrollTo(0,y);return}
  const g=e.target.closest('#sgs button');if(g){sgrp=g.dataset.g;const y=scrollY;show();scrollTo(0,y);return}
  const b=e.target.closest('.opt');if(!b)return;const box=b.closest('.q'),i=+box.dataset.i;if(answered[i]!==undefined)return;
  const q=set[i],j=+b.dataset.j,p=picked[i]||(picked[i]=[]);
  if(p.includes(j)){p.splice(p.indexOf(j),1);b.classList.remove('pickd');b.removeAttribute('aria-pressed');return}
  p.push(j);b.classList.add('pickd');b.setAttribute('aria-pressed','true');if(p.length===q.a.length)grade(box,i)});
bar.addEventListener('click',e=>{if(e.target.closest('#re'))go();else if(e.target.closest('#wre')){wOff+=3;go()}});
bar.addEventListener('change',e=>{if(e.target.id==='sel'){range=e.target.value;put('dl-range',range);go()}});
score.addEventListener('click',e=>{if(e.target.closest('#re2'))go()});
top.addEventListener('click',e=>{const b=e.target.closest('#subs button');if(b){sub=b.dataset.s;show()}});
$('nav').addEventListener('click',e=>{const b=e.target.closest('button');if(b){view=b.dataset.v;show()}});
$('lic').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;lic=b.dataset.l;put('dl-lic',lic);document.querySelectorAll('#lic button').forEach(x=>x.setAttribute('aria-pressed',x===b));
  if(view==='real'){const r=top.querySelector('.rmx');if(r)r.textContent=r.textContent.replace(/\d종은 \d+점/,`${lic}종은 ${lic==='1'?70:60}점`)}
  if(score.querySelector('.pscore'))finish()});
$('totop').addEventListener('click',()=>scrollTo({top:0,behavior:'smooth'}));
// progress code: 2 bits a question
function enc(c){const b=new Uint8Array(MAX/4),f=new Set(c.fx),s=(i,v)=>{if(i>0&&i<=MAX)b[(i-1)>>2]|=v<<(((i-1)&3)*2)};c.ok.forEach(i=>s(i,1));c.ng.forEach(i=>s(i,f.has(i)?3:2));return'DL'+c.round+'-'+btoa(String.fromCharCode(...b)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')}
function dec(t){const m=/^DL(\d+)-([A-Za-z0-9_-]+)$/.exec(String(t).replace(/\s+/g,''));if(!m)return null;let s;try{s=atob(m[2].replace(/-/g,'+').replace(/_/g,'/'))}catch(e){return null}if(s.length!==MAX/4)return null;const c={...blank(),round:+m[1]||1,seen:[],ok:[],ng:[],fx:[]};for(let k=0;k<MAX;k++){const v=(s.charCodeAt(k>>2)>>((k&3)*2))&3;if(!v)continue;c.seen.push(k+1);(v===1?c.ok:c.ng).push(k+1);if(v===3)c.fx.push(k+1)}return c}
$('mvcopy').addEventListener('click',async()=>{const c=enc(ld());$('mvin').value=c;try{await navigator.clipboard.writeText(c);$('mvmsg').textContent='복사했어요. 카톡 나에게 보내기에 붙여넣어 두세요.'}catch(e){$('mvin').select();$('mvmsg').textContent='입력칸의 코드를 길게 눌러 복사해 주세요.'}});
$('mvload').addEventListener('click',()=>{const d=dec($('mvin').value);if(!d){$('mvmsg').textContent='DL로 시작하는 코드 전체를 붙여넣어 주세요.';return}const m=merge(ld(),d);sv(m);hprog();$('mvin').value='';$('mvmsg').textContent=`불러왔어요. ${m.round}회독 · ${m.seen.length}문제 푼 상태예요.`});
show();
fetch('bank.json').then(r=>{if(!r.ok)throw 0;return r.json()}).then(q=>{Q=q;if(view!=='terms'||sub==='sign')show()}).catch(()=>{failed=true;if(view!=='terms'||sub==='sign')show()});
}
