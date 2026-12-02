(async function(){
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
let D; try{ D=await PS.load(); }catch(e){ $('#erro').hidden=false; return; }
const {s,a,m}=D, runs=s.runs, last=runs[runs.length-1];
const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e;};

/* cabeçalho: dias das passagens */
$('#upd').textContent=PS.fdt(a.atualizado);
const chips=(box,days)=>days.forEach(d=>{const c=el('span','chip');c.append(el('b',null,d.slice(8,10)),el('i',null,PS.dow(d)+' · '+PS.mon(d)));box.append(c);});
chips($('#chips-ida'),m.ida); chips($('#chips-volta'),m.volta);
const falta=Math.ceil((Date.parse(m.ida[0]+'T00:00:00-03:00')-Date.now())/864e5);
$('#falta').textContent=falta>0?falta+(falta===1?' dia':' dias'):'hoje';
$('#falta-txt').textContent=falta>0?'até a primeira ida possível ('+PS.dowdm(m.ida[0])+')':'é o dia da primeira ida possível';

/* KPIs */
const bi=Object.entries(a.ida).filter(([,v])=>v).sort((x,y)=>x[1].preco-y[1].preco)[0];
const bv=Object.entries(a.volta).filter(([,v])=>v).sort((x,y)=>x[1].preco-y[1].preco)[0];
const kpi=(t,v,sub,cls)=>{const k=el('div','kpi');k.append(el('span','k-t',t),el('strong','k-v',v),el('span','k-s '+(cls||''),sub));return k;};
const K=$('#kpis');
K.append(kpi('Menor total hoje',PS.BRL(a.melhor_total),a.melhor_total_delta24h==null?'sem base de 24 h':PS.delta(a.melhor_total_delta24h,' em 24 h'),PS.deltaClass(a.melhor_total_delta24h)));
K.append(kpi('Melhor ida',PS.BRL(bi[1].preco),PS.dowdm(bi[0])+' · '+bi[1].cia+' · '+bi[1].ap+' '+bi[1].saida));
K.append(kpi('Melhor volta',PS.BRL(bv[1].preco),PS.dowdm(bv[0])+' · '+bv[1].cia+' · '+bv[1].ap+' '+bv[1].saida));
K.append(kpi('Menor total já visto',PS.BRL(a.historico.min),PS.fdt(a.historico.min_quando)));

/* gráfico 1 */
const c1=echarts.init($('#c1'),null,{renderer:'canvas'});
const draw1=()=>c1.setOption(PS.mainOption(D,{zoom:true}),true);
draw1();
const lastTs=PS.ts(last.t);
const range=(h)=>c1.dispatchAction({type:'dataZoom',startValue:h?lastTs-h*3600e3:PS.ts(runs[0].t)-3600e3,endValue:h?lastTs+3*3600e3:Date.parse(m.ida[0]+'T00:00:00Z')});
$$('#r1 button').forEach(b=>b.addEventListener('click',()=>{$$('#r1 button').forEach(x=>x.setAttribute('aria-pressed','false'));b.setAttribute('aria-pressed','true');range(+b.dataset.h);}));

/* gráfico 2: por data (ida e volta) */
const PAL=['#1f5eff','#f08a00','#12a37f','#d6336c','#7b5cff'];
const opt2=(datas,key,titulo)=>{const th=PS.theme();
  return {useUTC:true,textStyle:{fontFamily:'IBM Plex Sans, system-ui, sans-serif'},grid:{left:52,right:16,top:36,bottom:62},
   legend:{top:0,textStyle:{color:th.ink,fontSize:12},itemWidth:18},tooltip:PS.tooltip(th),
   xAxis:PS.timeAxis(th,D,{max:lastTs+864e5/2}),yAxis:PS.valueAxis(th),dataZoom:PS.zoom(th,true),
   series:datas.map((d,i)=>({name:PS.dowdm(d),type:'line',showSymbol:true,symbolSize:4,connectNulls:true,lineStyle:{width:2,color:PAL[i]},itemStyle:{color:PAL[i]},
     data:runs.filter(r=>r[key][i]!=null).map(r=>[PS.ts(r.t),r[key][i]])}))};};
const c2a=echarts.init($('#c2a')), c2b=echarts.init($('#c2b'));
const draw2=()=>{c2a.setOption(opt2(m.ida,'i'),true);c2b.setOption(opt2(m.volta,'v'),true);};
draw2(); echarts.connect([c2a,c2b]);

/* gráfico 3: combinações de datas */
const tot=a.combos.filter(c=>c.total!=null).map(c=>c.total), mn=Math.min(...tot), mx=Math.max(...tot);
const M=$('#matriz'); M.style.setProperty('--cols',m.volta.length);
M.append(el('div','corner','R$ · ida ↓ volta →'));
m.volta.forEach(v=>{const h=el('div','vh');h.append(el('b',null,PS.dow(v)),el('span',null,PS.dm(v)));M.append(h);});
const cells={};
m.ida.forEach((i,ii)=>{const h=el('div','ih');h.append(el('b',null,PS.dow(i)),el('span',null,PS.dm(i)));M.append(h);
  m.volta.forEach(v=>{const c=a.combos.find(x=>x.ida===i&&x.volta===v);const b=el('button','cell');b.type='button';
    const t=c.total==null?0:(c.total-mn)/Math.max(1,mx-mn);b.style.setProperty('--h',Math.round(150-150*t));
    b.setAttribute('aria-label','Ida '+PS.dowdm(i)+', volta '+PS.dowdm(v)+', '+c.dias+' dias, '+PS.BRL(c.total));
    const sg=el('strong');sg.append(el('small',null,'R$ '),document.createTextNode(c.total==null?'—':Math.round(c.total).toLocaleString('pt-BR')));b.append(sg,el('span','dias',c.dias+' dias'));
    if(c.delta24h!=null) b.append(el('span','d24 '+PS.deltaClass(c.delta24h),(c.delta24h>0?'▲ ':c.delta24h<0?'▼ ':'= ')+Math.abs(c.delta24h)));
    if(c.total===mn) b.classList.add('best');
    b.addEventListener('click',()=>sel(i,v)); M.append(b); cells[i+'|'+v]=b;});});
const top=a.combos.filter(c=>c.total!=null).sort((x,y)=>x.total-y.total).slice(0,5);
const L=$('#top5');
top.forEach((c,n)=>{const li=el('li');const p=a.ida[c.ida],q=a.volta[c.volta];
  li.append(el('span','pos',(n+1)+'º'),el('span','tx',PS.dowdm(c.ida)+' → '+PS.dowdm(c.volta)),el('span','dd',c.dias+' dias'),el('strong',null,PS.BRL(c.total)));
  if(n===0){const lk=el('div','legs');[['Ida',p,c.ida],['Volta',q,c.volta]].forEach(([r,f,dd])=>{if(!f)return;const A=el('a',null,r+' '+PS.dm(dd)+' · '+f.cia+' · '+f.ap+' '+f.saida+'→'+f.chegada+' · '+PS.BRL(f.preco)+' ↗');A.href=f.link;A.target='_blank';A.rel='noopener';lk.append(A);});li.append(lk);}
  L.append(li);});
const c3=echarts.init($('#c3'));
function sel(i,v){Object.values(cells).forEach(b=>b.setAttribute('aria-pressed','false'));cells[i+'|'+v].setAttribute('aria-pressed','true');
  const ia=m.ida.indexOf(i), va=m.volta.indexOf(v), th=PS.theme(), dias=a.combos.find(x=>x.ida===i&&x.volta===v).dias;
  $('#c3-t').textContent='Evolução: ida '+PS.dowdm(i)+' → volta '+PS.dowdm(v)+' · '+dias+' dias';
  c3.setOption({useUTC:true,textStyle:{fontFamily:'IBM Plex Sans, system-ui, sans-serif'},grid:{left:52,right:16,top:16,bottom:62},tooltip:PS.tooltip(th),
    xAxis:PS.timeAxis(th,D,{max:lastTs+864e5/2}),yAxis:PS.valueAxis(th),dataZoom:PS.zoom(th,true),
    series:[{name:'Total ida+volta',type:'line',showSymbol:true,symbolSize:4,lineStyle:{width:3,color:'#1f5eff'},itemStyle:{color:'#1f5eff'},
      areaStyle:{color:'rgba(31,94,255,.12)'},data:runs.filter(r=>r.i[ia]!=null&&r.v[va]!=null).map(r=>[PS.ts(r.t),r.i[ia]+r.v[va]])}]},true);}
sel(top[0].ida,top[0].volta);

/* leitura do economista */
try{
  const A=await fetch('data/analise.json?v='+Date.now()).then(r=>r.json());
  [['g1','#t1'],['g2','#t2'],['g3','#t3'],['geral','#tg']].forEach(([k,sel])=>{$(sel).textContent=A[k];});
  $('#an-data').textContent=PS.fdt(A.gerado_em);$('#an-prox').textContent=A.proxima?A.proxima.slice(8,10)+'/'+A.proxima.slice(5,7):'—';
}catch(e){ $('#analise').hidden=true; }

addEventListener('resize',()=>[c1,c2a,c2b,c3].forEach(c=>c.resize()));
matchMedia('(prefers-color-scheme: dark)').addEventListener('change',()=>{draw1();draw2();sel(top[0].ida,top[0].volta);});
})();
