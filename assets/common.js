/* Funções compartilhadas pelo site e pela imagem diária. */
(function(){
const PS=window.PS={};
const DOW=['dom','seg','ter','qua','qui','sex','sáb'];
PS.BRL=n=>n==null?'—':'R$ '+Math.round(n).toLocaleString('pt-BR');
PS.dow=iso=>DOW[new Date(iso+'T12:00:00Z').getUTCDay()];
PS.mon=iso=>['jan','fev','mar','abr','mai','jun','jul','ago','set','out','nov','dez'][+iso.slice(5,7)-1];
PS.dm=iso=>iso.slice(8,10)+'/'+iso.slice(5,7);
PS.dowdm=iso=>PS.dow(iso)+' '+PS.dm(iso);
PS.ts=t=>Date.parse(t+':00Z');                    // horário de Brasília tratado como UTC (o gráfico usa useUTC)
PS.fdt=t=>t.slice(8,10)+'/'+t.slice(5,7)+' '+t.slice(11,16);
PS.dark=()=>PS.forceDark!==undefined?PS.forceDark:matchMedia('(prefers-color-scheme: dark)').matches;
PS.theme=()=>PS.dark()?{ink:'#e8eef6',mut:'#93a3b8',grid:'#22324a',bg:'#101a28'}:{ink:'#0d1b2a',mut:'#5b6b80',grid:'#dfe5ee',bg:'#ffffff'};
PS.load=async()=>{
  const get=n=>fetch('data/'+n+'.json?v='+Date.now()).then(r=>{if(!r.ok)throw new Error(n);return r.json();});
  const [s,a,m]=await Promise.all([get('series'),get('agora'),get('meta')]);
  return {s,a,m};
};
PS.delta=(n,un='')=>n==null?'':(n>0?'▲ ':n<0?'▼ ':'= ')+PS.BRL(Math.abs(n))+un;
PS.deltaClass=n=>n>0?'up':n<0?'down':'flat';
const axisLabel=(th,size)=>({color:th.mut,fontSize:size||12});
const yFmt=v=>v.toLocaleString('pt-BR');
PS.timeAxis=(th,d,extra)=>Object.assign({type:'time',max:Date.parse(d.m.ida[0]+'T00:00:00Z'),
  axisLine:{lineStyle:{color:th.grid}},splitLine:{show:false},
  axisLabel:Object.assign(axisLabel(th),{hideOverlap:true,formatter:{year:'{yyyy}',month:'{dd}/{MM}',day:'{dd}/{MM}',hour:'{HH}:{mm}',minute:'{HH}:{mm}',second:'{HH}:{mm}:{ss}',millisecond:'{HH}:{mm}'}})},extra||{});
PS.valueAxis=(th)=>({type:'value',scale:true,boundaryGap:['8%','8%'],axisLabel:Object.assign(axisLabel(th),{formatter:yFmt}),
  splitLine:{lineStyle:{color:th.grid}},axisLine:{show:false},name:'R$',nameTextStyle:{color:th.mut,align:'right'}});
PS.tooltip=(th,fmtTitle)=>({trigger:'axis',confine:true,backgroundColor:th.bg,borderColor:th.grid,textStyle:{color:th.ink,fontSize:12},
  axisPointer:{type:'line',lineStyle:{color:th.mut}},
  formatter:ps=>{ if(!ps.length)return ''; const t=PS.fdt(new Date(ps[0].value[0]).toISOString().slice(0,16));
    return '<b>'+t+'</b><br>'+ps.filter(p=>p.value[1]!=null).map(p=>p.marker+p.seriesName+': <b>'+PS.BRL(p.value[1])+'</b>').join('<br>'); }});
PS.zoom=(th,show)=>[{type:'inside',filterMode:'filter',zoomOnMouseWheel:true,moveOnMouseMove:true,minValueSpan:3600*1000*2},
  ...(show?[{type:'slider',filterMode:'filter',height:22,bottom:6,borderColor:th.grid,fillerColor:'rgba(31,94,255,.15)',textStyle:{color:th.mut},
     labelFormatter:v=>PS.fdt(new Date(v).toISOString().slice(0,16))}]:[])];
/* Gráfico 1: evolução do menor total */
PS.SERIES1=[['b','Mais barato (CGH, GRU ou VCP)','#1f5eff',3,'solid'],['c','Congonhas','#f08a00',2,'solid'],
            ['bl','Mais barato, só LATAM','#d6336c',2,'dotted'],['cl','Congonhas, só LATAM','#7b5cff',2,'dotted']];
PS.markers=(d,th,compact)=>({silent:true,
  area:{data:[[{xAxis:Date.parse(d.m.black_friday+'T00:00:00Z'),name:'Black Friday'},{xAxis:Date.parse(d.m.black_friday+'T00:00:00Z')+864e5}]],
        itemStyle:{color:'rgba(255,176,0,.20)'},label:{color:th.ink,fontSize:compact?13:11,fontWeight:600,position:'insideTop',formatter:'Black Friday'}},
  line:{symbol:'none',data:[{xAxis:Date.parse(d.m.ida[0]+'T00:00:00Z'),label:{formatter:'1ª ida · '+PS.dm(d.m.ida[0]),color:th.ink,fontSize:compact?13:11,position:'insideEndTop'}}],
        lineStyle:{color:th.mut,type:'dashed'}}});
PS.mainOption=(d,o)=>{o=o||{};const th=PS.theme(),mk=PS.markers(d,th,o.snap);
  return {useUTC:true,animation:!o.snap,textStyle:{fontFamily:'IBM Plex Sans, system-ui, sans-serif'},
    grid:{left:o.snap?64:52,right:o.snap?28:16,top:o.snap?24:20,bottom:o.snap?40:(o.zoom?66:36)},
    legend:o.snap?{show:false}:{show:true,top:0,textStyle:{color:th.ink,fontSize:12},itemWidth:18,type:'scroll'},
    tooltip:o.snap?{show:false}:PS.tooltip(th),
    xAxis:PS.timeAxis(th,d,o.snap?{axisLabel:{color:th.mut,fontSize:15,hideOverlap:true,formatter:{year:'{yyyy}',month:'{dd}/{MM}',day:'{dd}/{MM}',hour:'{HH}:{mm}',minute:'{HH}:{mm}'}}}:{}),
    yAxis:Object.assign(PS.valueAxis(th),o.snap?{axisLabel:{color:th.mut,fontSize:15,formatter:yFmt}}:{}),
    dataZoom:o.zoom?PS.zoom(th,true):[],
    series:PS.SERIES1.filter(s=>!o.only||o.only.includes(s[0])).map((s,i)=>({name:s[1],type:'line',showSymbol:true,symbolSize:o.snap?6:5,showAllSymbol:'auto',connectNulls:true,
      lineStyle:{width:o.snap?s[3]+1:s[3],type:s[4],color:s[2]},itemStyle:{color:s[2]},
      areaStyle:(s[0]==='b')?{color:{type:'linear',x:0,y:0,x2:0,y2:1,colorStops:[{offset:0,color:'rgba(31,94,255,.22)'},{offset:1,color:'rgba(31,94,255,0)'}]}}:undefined,
      data:d.s.runs.filter(r=>r[s[0]]!=null).map(r=>[PS.ts(r.t),r[s[0]]]),
      markArea:i===0?mk.area:undefined,markLine:i===0?mk.line:undefined}))};};
})();
