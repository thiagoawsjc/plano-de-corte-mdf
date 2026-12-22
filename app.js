(function(){
var KEY='plano-corte-mdf-v1';
var COLORS=['#4e79a7','#f28e2b','#59a14f','#b07aa1','#e15759','#76b7b2','#9c755f','#edc948','#ff9da7','#7f7f7f','#2a9d8f','#8e6bbf'];
function uid(){return Math.random().toString(36).slice(2,8)}
function $(s){return document.querySelector(s)}
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}

function seed(){
  var a=uid(),b=uid(),c=uid();
  return {materials:[{id:a,name:'MDF Branco 15 mm',grain:false},{id:b,name:'MDF Amadeirado 15 mm',grain:true},{id:c,name:'MDF Cru 6 mm (fundo)',grain:false}],
  stock:[
    {id:uid(),mat:a,w:2750,h:1850,qty:3,scrap:false},
    {id:uid(),mat:b,w:2750,h:1850,qty:2,scrap:false},
    {id:uid(),mat:c,w:2750,h:1850,qty:1,scrap:false}],
  parts:[
    {id:uid(),name:'Lateral',mat:a,w:850,h:550,qty:2,color:COLORS[0]},
    {id:uid(),name:'Base',mat:a,w:1170,h:550,qty:1,color:COLORS[1]},
    {id:uid(),name:'Porta',mat:a,w:720,h:395,qty:2,color:COLORS[2]},
    {id:uid(),name:'Prateleira',mat:a,w:560,h:520,qty:1,color:COLORS[3]},
    {id:uid(),name:'Frente de gaveta',mat:a,w:560,h:180,qty:4,color:COLORS[4]},
    {id:uid(),name:'Fundo de gaveta',mat:a,w:520,h:120,qty:4,color:COLORS[5]}],
  cfg:{v2:1,v3:1,sobra:'auto',dir:'auto',grain:true,prio:'maior',rotate:true,scrap:true,kerf:3,trim:10}};
}
var S=null;
try{var raw=localStorage.getItem(KEY);if(raw)S=JSON.parse(raw)}catch(e){}
if(!S||!S.stock||!S.parts||!S.cfg)S=seed();
if(!S.proj)S.proj={id:null,name:''};
if(!S.cfg.v2){S.cfg.prio='maior';S.cfg.v2=1}
if(!S.cfg.sobra)S.cfg.sobra='auto';
if(!S.cfg.v3){S.cfg.scrap=true;S.cfg.v3=1}
if(!S.materials){migrateMat(S);try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}}
/* Cadastro em dois níveis: materiais (nome, veio) e, em cada material, as medidas de chapa e retalhos em estoque.
   Converte o formato antigo (uma lista de chapas com nome) agrupando pelo nome. Peças passam a apontar para o material. */
function migrateMat(D){
  if(D.materials)return D;
  var mats=[],byKey={},s2m={},old=D.stock||[];
  function nk(t){return String(t||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/\b(retalho|retalhos|sobra|sobras|de|do|da)\b/g,' ').replace(/[^a-z0-9]+/g,' ').trim()}
  function mk(st){var m={id:'m'+uid(),name:st.name||'Material',grain:!!st.grain};mats.push(m);byKey[nk(st.name)]=m;return m}
  old.forEach(function(st){if(st.scrap)return;var m=byKey[nk(st.name)]||mk(st);if(st.grain)m.grain=true;s2m[st.id]=m.id});
  old.forEach(function(st){if(!st.scrap)return;var mid=st.of&&s2m[st.of];
    if(!mid){var a=nk(st.name);var hit=mats.find(function(m){var b=nk(m.name);return a&&b&&(a===b||a.indexOf(b)>=0||b.indexOf(a)>=0)});mid=hit?hit.id:mk(st).id}
    s2m[st.id]=mid});
  D.materials=mats;
  D.stock=old.map(function(st){return {id:st.id,mat:s2m[st.id],w:st.w,h:st.h,qty:st.qty,scrap:!!st.scrap}});
  (D.parts||[]).forEach(function(p){if(s2m[p.mat])p.mat=s2m[p.mat]});
  return D;
}
function matById(id){return (S.materials||[]).find(function(m){return m.id===id})}
function save(){try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}}

var lastMeta={},plan=null,dirty=true,sel=null,hist=[],V={},alts={},act='H';
var colorMode='prog';try{colorMode=localStorage.getItem(KEY+'-view')||'prog'}catch(e){}
function savePlan(){try{localStorage.setItem(KEY+'-plan',JSON.stringify({alts:alts,act:act,dirty:dirty}))}catch(e){}}
try{var rp=JSON.parse(localStorage.getItem(KEY+'-plan')||'null');if(rp&&rp.alts&&rp.alts[rp.act]){alts=rp.alts;act=rp.act;plan=alts[act];dirty=!!rp.dirty}}catch(e){}
function toast(m){var t=$('#toast');t.textContent=m;t.classList.add('on');clearTimeout(toast.t);toast.t=setTimeout(function(){t.classList.remove('on')},2400)}

/* ---------- abas ---------- */
function go(t){
  document.querySelectorAll('.panel').forEach(function(p){p.classList.toggle('on',p.id==='p-'+t)});
  document.querySelectorAll('#tabs button').forEach(function(b){b.classList.toggle('on',b.dataset.t===t)});
  if(t==='plano'){if(!plan||dirty)generate();renderPlan()}
  window.scrollTo(0,0);
}
document.querySelectorAll('#tabs button').forEach(function(b){b.onclick=function(){go(b.dataset.t)}});
document.querySelectorAll('[data-go]').forEach(function(b){b.onclick=function(){go(b.dataset.go)}});

/* ---------- estoque ---------- */
function renderStock(){
  $('#stockList').innerHTML=S.materials.map(function(m){
    var rows=S.stock.filter(function(q){return q.mat===m.id}).map(function(q){
      return '<tr data-sid="'+q.id+'"><td><input type="number" inputmode="numeric" data-k="w" min="1" value="'+q.w+'" aria-label="Comprimento"></td>'+
      '<td><input type="number" inputmode="numeric" data-k="h" min="1" value="'+q.h+'" aria-label="Largura"></td>'+
      '<td><input type="number" inputmode="numeric" data-k="qty" min="0" value="'+q.qty+'" aria-label="Quantidade"></td>'+
      '<td style="text-align:center"><input type="checkbox" data-k="scrap"'+(q.scrap?' checked':'')+' aria-label="Retalho"></td>'+
      '<td class="c9"><button class="btn del" data-dels="1" aria-label="Remover medida" title="Remover">✕</button></td></tr>'}).join('');
    return '<div class="card" data-mid="'+m.id+'"><div class="rowc">'+
      '<label class="nm">Material<input type="text" data-mk="name" value="'+esc(m.name)+'"></label>'+
      '<label class="ck"><input type="checkbox" data-mk="grain"'+(m.grain?' checked':'')+'>Tem veio</label>'+
      '<button class="btn del" data-delm="1">Remover material</button></div>'+
      '<p class="sub" style="margin:10px 0 6px">Medidas em estoque deste material (chapas inteiras e retalhos)</p>'+
      (rows?'<div class="tw"><table class="pt"><thead><tr><th>Comprimento</th><th>Largura</th><th>Qtd.</th><th>Retalho</th><th></th></tr></thead><tbody>'+rows+'</tbody></table></div>':'<div class="note">Nenhuma medida. Adicione as chapas deste material.</div>')+
      '<button class="btn sec sm" data-adds="1" style="margin-top:8px">+ Adicionar medida</button></div>'}).join('')||'<div class="note">Nenhum material. Adicione um para começar.</div>';
}
function stockEv(e){
  var t=e.target,card=t.closest('[data-mid]');if(!card)return;var m=matById(card.dataset.mid);if(!m)return;
  if(t.dataset.mk){m[t.dataset.mk]=t.type==='checkbox'?t.checked:t.value;changed();if(e.type==='change'&&t.dataset.mk==='name')renderParts();return}
  var row=t.closest('[data-sid]'),k=t.dataset.k;if(!row||!k)return;
  var q=S.stock.find(function(x){return x.id===row.dataset.sid});if(!q)return;
  q[k]=t.type==='checkbox'?t.checked:Math.max(0,parseFloat(t.value)||0);changed();
}
$('#stockList').addEventListener('input',stockEv);
$('#stockList').addEventListener('change',stockEv);
$('#stockList').addEventListener('click',function(e){
  var t=e.target,card=t.closest('[data-mid]');if(!card)return;var mid=card.dataset.mid;
  if(t.dataset.adds){var last=S.stock.filter(function(q){return q.mat===mid}).pop();S.stock.push({id:uid(),mat:mid,w:last?last.w:2750,h:last?last.h:1850,qty:1,scrap:false});changed();renderStock()}
  else if(t.dataset.dels){var sid=t.closest('[data-sid]').dataset.sid;S.stock=S.stock.filter(function(q){return q.id!==sid});changed();renderStock()}
  else if(t.dataset.delm){arm(t,'Confirmar: remover material',function(){S.materials=S.materials.filter(function(m){return m.id!==mid});S.stock=S.stock.filter(function(q){return q.mat!==mid});changed();renderStock();renderParts()})}
});
$('#addStock').onclick=function(){var id=uid();S.materials.push({id:id,name:'Novo material',grain:false});S.stock.push({id:uid(),mat:id,w:2750,h:1850,qty:1,scrap:false});changed();renderStock();renderParts()};
function editRow(e,list){
  var k=e.target.dataset.k;if(!k)return;var id=e.target.closest('[data-id]').dataset.id;
  var o=list.find(function(x){return x.id===id});if(!o)return;
  if(e.target.type==='checkbox')o[k]=e.target.checked;
  else if(e.target.type==='number')o[k]=Math.max(0,parseFloat(e.target.value)||0);
  else o[k]=e.target.value;
  changed();
}
function changed(){dirty=true;save();savePlan()}

/* ---------- peças ---------- */
function renderParts(){
  renderQMat();
  var rows=S.parts.map(function(p,i){
    var opts=S.materials.map(function(s){return '<option value="'+s.id+'"'+(s.id===p.mat?' selected':'')+'>'+esc(s.name)+'</option>'}).join('');
    return '<tr data-id="'+p.id+'"><td class="c0">'+(i+1)+'</td>'+
    '<td class="c1"><input type="color" data-k="color" value="'+p.color+'" aria-label="Cor"></td>'+
    '<td><input type="text" data-k="name" value="'+esc(p.name)+'" aria-label="Nome da peça"></td>'+
    '<td><input type="number" inputmode="numeric" data-k="w" min="1" value="'+p.w+'" aria-label="Comprimento"></td>'+
    '<td><input type="number" inputmode="numeric" data-k="h" min="1" value="'+p.h+'" aria-label="Largura"></td>'+
    '<td><input type="number" inputmode="numeric" data-k="qty" min="0" value="'+p.qty+'" aria-label="Quantidade"></td>'+
    '<td><select data-k="mat" aria-label="Material">'+opts+'</select></td>'+
    '<td class="c9"><button class="btn del" data-del="1" aria-label="Remover peça" title="Remover">✕</button></td></tr>'}).join('');
  $('#partList').innerHTML=rows?'<div class="tw"><table class="pt"><thead><tr><th>#</th><th>Cor</th><th>Nome</th><th>Compr.</th><th>Larg.</th><th>Qtd.</th><th>Material</th><th></th></tr></thead><tbody>'+rows+'</tbody></table></div>':'<div class="note">Nenhuma peça. Adicione as peças que precisa cortar.</div>';
}
function renderQMat(){
  var q=$('#qMat'),cur=q.value;
  q.innerHTML=S.materials.map(function(s){return '<option value="'+s.id+'">'+esc(s.name)+'</option>'}).join('');
  if(cur&&S.materials.some(function(s){return s.id===cur}))q.value=cur;
}
function parseLine(t){
  t=t.replace(/[,;]+\s*$/,'').trim();if(!t)return null;
  var num='(\\d+(?:[.,]\\d+)?)',m=t.match(new RegExp(num+'\\s*[xX×*]\\s*'+num)),w,h,q=1,name;
  function n(v){return parseFloat(String(v).replace(',','.'))}
  var m3=t.match(new RegExp(num+'\\s*[xX×*]\\s*'+num+'\\s*[xX×*]\\s*'+num));
  if(m3){
    var a=n(m3[1]),b2=n(m3[2]),c3=n(m3[3]);
    if(a<=99&&b2>99&&c3>99){q=Math.round(a);w=b2;h=c3}else{w=a;h=b2;q=Math.round(c3)}
    name=(t.slice(0,m3.index)+' '+t.slice(m3.index+m3[0].length)).replace(/\s+/g,' ').trim();
  }else if(m){
    w=n(m[1]);h=n(m[2]);
    var rest=(t.slice(0,m.index)+' | '+t.slice(m.index+m[0].length)).replace(/\s+/g,' ');
    var after=t.slice(m.index+m[0].length),qm=after.match(/(\d+)/);
    if(qm)q=parseInt(qm[1],10);
    else{var bm=t.slice(0,m.index).match(/(\d+)\s*[xX×]\s*$/);if(bm){q=parseInt(bm[1],10)}}
    name=t.slice(0,m.index).replace(/(\d+)\s*[xX×]\s*$/,'').replace(/\s+/g,' ').trim();
    if(!name)name=after.replace(/[\d.,xX×*]+/g,' ').replace(/\b(un|pç|pcs|peças?|qtd|quantidade)\b/gi,'').replace(/\s+/g,' ').trim();
  }else{
    var nums=t.match(/\d+(?:[.,]\d+)?/g)||[];if(nums.length<2)return null;
    w=n(nums[0]);h=n(nums[1]);if(nums[2])q=Math.round(n(nums[2]));
    name=t.replace(/\d+(?:[.,]\d+)?/g,' ').replace(/\s+/g,' ').trim();
  }
  if(!(w>0&&h>0)||!(q>=1))return null;
  return {name:name,w:w,h:h,qty:q};
}
function addQuick(){
  var el=$('#qIn'),lines=el.value.split(/\n+/),added=[],bad=[];
  if(!S.materials.length){toast('Cadastre um material antes, na aba Estoque');return}
  lines.forEach(function(l){if(!l.trim())return;var p=parseLine(l);if(p)added.push(p);else bad.push(l.trim())});
  added.forEach(function(p){
    S.parts.push({id:uid(),name:p.name||('Peça '+(S.parts.length+1)),mat:$('#qMat').value||S.materials[0].id,w:p.w,h:p.h,qty:p.qty,color:COLORS[S.parts.length%COLORS.length]});
  });
  if(added.length){changed();renderParts();toast(added.length===1?'Adicionada: '+(added[0].name||'Peça')+' '+added[0].w+'×'+added[0].h+' ×'+added[0].qty:added.length+' peças adicionadas')}
  el.value=bad.join('\n');el.style.height='auto';
  if(bad.length)toast('Não entendi: '+bad[0]+'. Use nome, 850x550 e quantidade');
  el.focus();
  var list=$('#partList tbody tr:last-child');if(added.length&&list)list.scrollIntoView({block:'nearest'});
}
var QF=['#qName','#qH','#qW','#qQ'];
function numv(s){return parseFloat(String(s).replace(',','.'))}
function addStep(){
  if(!S.materials.length){toast('Cadastre um material antes, na aba Estoque');return}
  var h=numv($('#qH').value),w=numv($('#qW').value),qs=$('#qQ').value.trim(),q=qs?Math.round(numv(qs)):1;
  if(!(h>0)){toast('Digite a largura');$('#qH').focus();return}
  if(!(w>0)){toast('Digite o comprimento');$('#qW').focus();return}
  if(!(q>=1)){toast('Quantidade inválida');$('#qQ').focus();return}
  var name=$('#qName').value.trim()||('Peça '+(S.parts.length+1));
  S.parts.push({id:uid(),name:name,mat:$('#qMat').value||S.materials[0].id,w:w,h:h,qty:q,color:COLORS[S.parts.length%COLORS.length]});
  changed();renderParts();
  toast('Incluída: '+name+' '+w+'×'+h+' ×'+q);
  QF.forEach(function(s){$(s).value=''});
  $('#qName').focus();
  var last=$('#partList tbody tr:last-child');if(last)last.scrollIntoView({block:'nearest'});
}
QF.forEach(function(s,i){
  var el=$(s);
  el.addEventListener('keydown',function(e){
    if(e.key!=='Enter'||e.isComposing)return;e.preventDefault();
    if(i<QF.length-1){var nx=$(QF[i+1]);nx.focus();try{nx.select()}catch(x){}}else addStep();
  });
});
$('#qAdd').onclick=addStep;
$('#qIn').addEventListener('keydown',function(e){if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();addQuick()}});
$('#qIn').addEventListener('input',function(){this.style.height='auto';this.style.height=Math.min(this.scrollHeight,200)+'px'});
$('#partList').addEventListener('input',function(e){editRow(e,S.parts)});
$('#partList').addEventListener('change',function(e){editRow(e,S.parts)});
$('#partList').addEventListener('click',function(e){if(e.target.dataset.del){var id=e.target.closest('[data-id]').dataset.id;S.parts=S.parts.filter(function(s){return s.id!==id});changed();renderParts()}});
$('#addPart').onclick=function(){
  S.parts.push({id:uid(),name:'Peça '+(S.parts.length+1),mat:(S.materials[0]||{}).id||'',w:500,h:300,qty:1,color:COLORS[S.parts.length%COLORS.length]});changed();renderParts()};
$('#clearAll').onclick=function(){S={materials:[],stock:[],parts:[],cfg:S.cfg,proj:S.proj};plan=null;changed();renderStock();renderParts();toast('Dados do exemplo removidos')};

/* ---------- ajustes ---------- */
function seg(id,key,conv){
  var el=$(id);
  function paint(){el.querySelectorAll('button').forEach(function(b){b.classList.toggle('on',String(conv?conv(S.cfg[key]):S.cfg[key])===b.dataset.v)})}
  el.onclick=function(e){var b=e.target.closest('button');if(!b)return;S.cfg[key]=conv?b.dataset.v==='1':b.dataset.v;changed();paint();replan()};
  paint();
}
function renderCfg(){
  seg('#sg-dir','dir');seg('#sg-grain','grain',function(v){return v?1:0});seg('#sg-prio','prio');seg('#sg-sobra','sobra');
  var c=S.cfg;$('#c-rot').checked=!!c.rotate;$('#c-scr').checked=!!c.scrap;$('#c-kerf').value=c.kerf;$('#c-trim').value=c.trim;cfgSummary();
}
var rpT=null;
function replan(){generate(600);renderPlan();cfgSummary()}
function replanSoon(){clearTimeout(rpT);rpT=setTimeout(replan,350)}
function cfgSummary(){
  var c=S.cfg,d={auto:'Auto',L:'Longitudinal',H:'Horizontal',V:'Vertical'}[c.dir]||c.dir;
  $('#cfgSum').textContent=d+' · '+(c.grain?'respeita veio':'ignora veio')+' · serra '+c.kerf+' mm · refilo '+c.trim+' mm';
}
function setCfgOpen(o){
  $('#cfgBody').hidden=!o;$('#cfgToggle').setAttribute('aria-expanded',o?'true':'false');$('#cfgArrow').textContent=o?'▾':'▸';
  try{localStorage.setItem(KEY+'-cfgopen',o?'1':'0')}catch(e){}
}
$('#cfgToggle').onclick=function(){setCfgOpen($('#cfgBody').hidden)};
(function(){var o=window.innerWidth>=700;try{var v=localStorage.getItem(KEY+'-cfgopen');if(v!==null)o=v==='1'}catch(e){}setCfgOpen(o)})();
$('#c-rot').onchange=function(){S.cfg.rotate=this.checked;changed();replan()};
$('#c-scr').onchange=function(){S.cfg.scrap=this.checked;changed();replan()};
$('#c-kerf').oninput=function(){S.cfg.kerf=Math.max(0,parseFloat(this.value)||0);changed();cfgSummary();replanSoon()};
$('#c-trim').oninput=function(){S.cfg.trim=Math.max(0,parseFloat(this.value)||0);changed();cfgSummary();replanSoon()};
document.querySelectorAll('[data-s]').forEach(function(b){b.onclick=function(){
  var el=$('#'+b.dataset.s),v=Math.max(0,Math.round(((parseFloat(el.value)||0)+(+b.dataset.d))*2)/2);
  el.value=v;S.cfg[b.dataset.s==='c-kerf'?'kerf':'trim']=v;changed();cfgSummary();replanSoon();
}});

/* ---------- algoritmo ---------- */
function packSheet(items,sh,cfg,split,policy,fit,rotOK){
  var T=cfg.trim,K=cfg.kerf,free=[{x:T,y:T,w:sh.w-2*T,h:sh.h-2*T}],placed=[],rest=[],cuts=0;
  if(free[0].w<=0||free[0].h<=0)return {placed:[],rest:items.slice(),cuts:0};
  items.forEach(function(it){
    var opts=[[it.w,it.h]];
    if(rotOK&&it.w!==it.h){
      var sw=[it.h,it.w];
      if(policy==='any')opts.push(sw);
      else if(policy==='longx')opts=[it.w>=it.h?[it.w,it.h]:sw];
    }
    var best=null;
    for(var fi=0;fi<free.length;fi++){
      var fr=free[fi];
      for(var oi=0;oi<opts.length;oi++){
        var pw=opts[oi][0],ph=opts[oi][1];
        if(pw>fr.w+1e-6||ph>fr.h+1e-6)continue;
        var lw=fr.w-pw,lh=fr.h-ph,sc;
        if(fit==='baf')sc=fr.w*fr.h-pw*ph;
        else if(fit==='blsf')sc=Math.max(lw,lh)*1e4+Math.min(lw,lh);
        else if(fit==='tl')sc=fr.y*1e6+fr.x;
        else sc=Math.min(lw,lh)*1e4+Math.max(lw,lh);
        if(!best||sc<best.sc)best={sc:sc,fi:fi,pw:pw,ph:ph};
      }
    }
    if(!best){rest.push(it);return}
    var f=free[best.fi],pw2=best.pw,ph2=best.ph;
    placed.push({item:it,x:f.x,y:f.y,w:pw2,h:ph2});
    var rw=f.w-pw2-K,bh=f.h-ph2-K,sp=split;
    if(sp==='SAS')sp=f.w<f.h?'H':'V';else if(sp==='LAS')sp=f.w<f.h?'V':'H';
    free.splice(best.fi,1);
    if(rw>0.5){free.push(sp==='H'?{x:f.x+pw2+K,y:f.y,w:rw,h:ph2}:{x:f.x+pw2+K,y:f.y,w:rw,h:f.h});cuts++}
    if(bh>0.5){free.push(sp==='H'?{x:f.x,y:f.y+ph2+K,w:f.w,h:bh}:{x:f.x,y:f.y+ph2+K,w:pw2,h:bh});cuts++}
  });
  return {placed:placed,rest:rest,cuts:cuts};
}
function fillScrap(items,inst,cfg,ms){
  var rotOK=S.cfg.rotate&&!(S.cfg.grain&&inst.grain),best=null,t0=Date.now(),n=0;
  var splits=['H','V','SAS','LAS'],pols=rotOK?['none','any','longx']:['none'],fits=['bssf','baf','blsf','tl'];
  var fitsIn=items.filter(function(it){var a=it.w<=inst.w-2*cfg.trim&&it.h<=inst.h-2*cfg.trim,b=rotOK&&it.h<=inst.w-2*cfg.trim&&it.w<=inst.h-2*cfg.trim;return a||b});
  if(!fitsIn.length)return null;
  function area(pl){return pl.reduce(function(a,p){return a+p.w*p.h},0)}
  function tryO(arr,sp,pl,f){var r=packSheet(arr,inst,cfg,sp,pl,f,rotOK);n++;var a=area(r.placed);
    if(r.placed.length&&(!best||a>best.a+0.5||(Math.abs(a-best.a)<=0.5&&r.cuts<best.cuts)))best={a:a,placed:r.placed,cuts:r.cuts}}
  var sorts=[function(a,b){return b.w*b.h-a.w*a.h},function(a,b){return b.w-a.w||b.h-a.h},function(a,b){return b.h-a.h||b.w-a.w},function(a,b){return Math.max(b.w,b.h)-Math.max(a.w,a.h)}];
  sorts.forEach(function(sf){var arr=fitsIn.slice().sort(sf);splits.forEach(function(sp){pols.forEach(function(pl){fits.forEach(function(f){tryO(arr,sp,pl,f)})})})});
  while(Date.now()-t0<ms&&n<20000){
    var arr=fitsIn.map(function(q){return {q:q,k:Math.random()}}).sort(function(a,b){return a.k-b.k}).map(function(o){return o.q});
    if(Math.random()<0.5)arr.sort(function(a,b){return (b.w*b.h)*(0.6+Math.random()*0.8)-(a.w*a.h)*(0.6+Math.random()*0.8)});
    tryO(arr,splits[n%4],pols[Math.floor(Math.random()*pols.length)],fits[Math.floor(Math.random()*4)]);
  }
  if(!best)return null;
  var used=best.placed.map(function(p){return p.item});
  return {placed:best.placed,rest:items.filter(function(it){return used.indexOf(it)<0})};
}
function runCand(items,insts,cfg,split,policy,key,fit){
  var its=items.slice();if(key!=='given')its.sort(function(a,b){
    if(key==='w')return b.w-a.w||b.h-a.h;
    if(key==='h')return b.h-a.h||b.w-a.w;
    if(key==='long')return Math.max(b.w,b.h)-Math.max(a.w,a.h)||b.w*b.h-a.w*a.h;
    return b.w*b.h-a.w*a.h});
  var rest=its,sheets=[],cuts=0,usedArea=0;
  for(var i=0;i<insts.length&&rest.length;i++){
    var inst=insts[i],rotOK=S.cfg.rotate&&!(S.cfg.grain&&inst.grain);
    var res=packSheet(rest,inst,cfg,split,policy,fit,rotOK);
    if(!res.placed.length)continue;
    sheets.push({inst:inst,placed:res.placed});rest=res.rest;cuts+=res.cuts+res.placed.length;usedArea+=inst.w*inst.h;
  }
  return {sheets:sheets,rest:rest,restArea:rest.reduce(function(a,q){return a+q.w*q.h},0),cuts:cuts,area:usedArea,order:its};
}
function maxHole(W,H,placed,T,ori){
  if(ori==='H'||ori==='V'){var r=maxHole0(W,H,placed,T,ori+'!');if(r.a>0)return r}
  return maxHole0(W,H,placed,T,ori);
}
function maxHole0(W,H,placed,T,ori){
  var xs=[T,W-T];placed.forEach(function(p){xs.push(p.x,p.x+p.w)});
  xs=xs.filter(function(v){return v>=T-0.01&&v<=W-T+0.01}).sort(function(a,b){return a-b}).filter(function(v,i,a){return !i||v-a[i-1]>0.01});
  var best={a:0,x:T,y:T,w:0,h:0};
  for(var i=0;i<xs.length;i++)for(var j=i+1;j<xs.length;j++){
    var x1=xs[i],x2=xs[j],w=x2-x1;if(w*(H-2*T)<=best.a)continue;
    var iv=[];placed.forEach(function(p){if(p.x<x2-0.01&&p.x+p.w>x1+0.01)iv.push([p.y,p.y+p.h])});
    iv.sort(function(a,b){return a[0]-b[0]});
    var cur=T,gaps=[];
    iv.forEach(function(r){if(r[0]-cur>0.5)gaps.push([cur,r[0]]);if(r[1]>cur)cur=r[1]});
    if(H-T-cur>0.5)gaps.push([cur,H-T]);
    gaps.forEach(function(g){
      var gh=g[1]-g[0];
      if(ori==='H'&&w<gh)return;if(ori==='V'&&gh<=w)return;if(ori==='H!'&&w<3*gh)return;if(ori==='V!'&&gh<3*w)return;
      if(w*gh>best.a)best={a:w*gh,x:x1,y:g[0],w:w,h:gh};
    });
  }
  return best;
}
function holeOf(c,ori){
  var k=ori||'x';c.holes=c.holes||{};
  if(c.holes[k]==null){
    var r=[0,0,0];
    if(c.sheets.every(function(s){return s.placed.length<=70})){
      var firsts=[],pool=[];
      c.sheets.forEach(function(s){
        var pl=s.placed.slice(),T=S.cfg.trim;
        for(var n=0;n<3;n++){
          var h=maxHole(s.inst.w,s.inst.h,pl,T,ori);if(h.a<=0)break;
          if(n)pool.push(h.a);else firsts.push(h.a);
          pl.push({x:h.x,y:h.y,w:h.w,h:h.h});
        }
      });
      firsts.sort(function(a,b){return b-a});
      if(firsts.length){r[0]=firsts[0];pool=pool.concat(firsts.slice(1))}
      pool.sort(function(a,b){return b-a});r[1]=pool[0]||0;r[2]=pool[1]||0;
    }
    c.holes[k]=r;
  }
  return c.holes[k];
}
function cutCountSheet(W,H,placed){
  var T=S.cfg.trim,E=0.6,pref=S.cfg.dir==='V'?'V':'H',n=0,guard=0;
  var q=[{x:T,y:T,w:W-2*T,h:H-2*T,ps:placed}];
  while(q.length&&guard++<800){
    var nd=q.shift(),ps=nd.ps;if(!ps.length)continue;
    var x1=1e9,y1=1e9,x2=-1e9,y2=-1e9;
    ps.forEach(function(p){if(p.x<x1)x1=p.x;if(p.y<y1)y1=p.y;if(p.x+p.w>x2)x2=p.x+p.w;if(p.y+p.h>y2)y2=p.y+p.h});
    var cx=nd.x,cy=nd.y,cw=nd.w,ch=nd.h;
    if(x1-cx>E){n++;cw-=x1-cx;cx=x1}
    if(cx+cw-x2>E){n++;cw=x2-cx}
    if(y1-cy>E){n++;ch-=y1-cy;cy=y1}
    if(cy+ch-y2>E){n++;ch=y2-cy}
    if(ps.length<2)continue;
    var done=false;
    [pref,pref==='H'?'V':'H'].forEach(function(o){
      if(done)return;
      var key=o==='V'?'x':'y',sz=o==='V'?'w':'h',sorted=ps.slice().sort(function(a,b){return a[key]-b[key]});
      var maxR=-1e9,minL=[];
      var sufMin=new Array(sorted.length+1);sufMin[sorted.length]=1e9;
      for(var j=sorted.length-1;j>=0;j--)sufMin[j]=Math.min(sufMin[j+1],sorted[j][key]);
      for(var i=1;i<sorted.length;i++){
        maxR=Math.max(maxR,sorted[i-1][key]+sorted[i-1][sz]);
        if(maxR<=sufMin[i]+E){
          n++;var A=sorted.slice(0,i),B=sorted.slice(i);
          if(o==='V'){q.push({x:cx,y:cy,w:maxR-cx,h:ch,ps:A});q.push({x:sufMin[i],y:cy,w:cx+cw-sufMin[i],h:ch,ps:B})}
          else{q.push({x:cx,y:cy,w:cw,h:maxR-cy,ps:A});q.push({x:cx,y:sufMin[i],w:cw,h:cy+ch-sufMin[i],ps:B})}
          done=true;return;
        }
      }
    });
    if(!done)return -1;
  }
  return n;
}
function cutCount(c){
  if(c.cc==null){var t=0;for(var i=0;i<c.sheets.length;i++){var sh=c.sheets[i],k=cutCountSheet(sh.inst.w,sh.inst.h,sh.placed);if(k<0){t=c.cuts;break}t+=k}c.cc=t}
  return c.cc;
}
function cutCountPlan(pl){var t=0;pl.sheets.forEach(function(sh){var k=cutCountSheet(sh.w,sh.h,sh.placed);t+=k<0?0:k});return t}
function better(a,b,ori){
  if(!b)return true;if(a.restArea!==b.restArea)return a.restArea<b.restArea;if(a.rest.length!==b.rest.length)return a.rest.length<b.rest.length;
  var pr=S.cfg.prio;
  if(pr==='cortes'){if(a.cuts!==b.cuts)return a.cuts<b.cuts;if(a.area!==b.area)return a.area<b.area}
  else if(a.area!==b.area)return a.area<b.area;
  var ha=holeOf(a,ori),hb=holeOf(b,ori);
  for(var i=0;i<3;i++){var mx=Math.max(ha[i],hb[i]);if(Math.abs(ha[i]-hb[i])>Math.max(1,mx*[0.02,0.1,0.25][i]))return ha[i]>hb[i]}
  var ca=cutCount(a),cb=cutCount(b);if(ca!==cb)return ca<cb;
  return a.cuts<b.cuts;
}
function altSig(pl){return JSON.stringify(pl.sheets.map(function(sh){return sh.placed.map(function(p){return [p.name,p.x,p.y,p.w,p.h]})}))}
function holeBest(pl,ori){
  var b=null,bi=0;
  pl.sheets.forEach(function(sh,i){var h=maxHole(sh.w,sh.h,sh.placed,S.cfg.trim,ori);if(!b||h.a>b.a){b=h;bi=i}});
  if(b)b.sheet=bi;return b;
}
function generate(ms){
  if(typeof ms!=='number')ms=1400;
  var doneSet={};Object.keys(alts).forEach(function(k){alts[k].sheets.forEach(function(sh){sh.placed.forEach(function(p){if(p.done)doneSet[p.pid+'|'+p.n]=1})})});
  var cfg=S.cfg,outs={H:[],V:[]},unpl={H:[],V:[]};
  var cands=cfg.dir==='auto'?[['H',0],['V',0],['SAS',0],['LAS',0]]:cfg.dir==='L'?[['H','L']]:[[cfg.dir,0]];
  var mats={};S.parts.forEach(function(p){(mats[p.mat]=mats[p.mat]||[]).push(p)});
  Object.keys(mats).forEach(function(mid){
    var st=matById(mid);
    var items=[];mats[mid].forEach(function(p){for(var i=0;i<p.qty;i++)items.push({pid:p.id,name:p.name,color:p.color,w:p.w,h:p.h,n:i+1,of:p.qty})});
    if(!st){unpl.H=unpl.H.concat(items);unpl.V=unpl.V.concat(items);return}
    var insts=[];S.stock.filter(function(q){return q.mat===mid}).forEach(function(q){for(var i=0;i<q.qty;i++)insts.push({stockId:q.id,name:st.name,w:q.w,h:q.h,grain:!!st.grain,scrap:!!q.scrap})});
    if(cfg.scrap)insts.sort(function(a,b){return (b.scrap?1:0)-(a.scrap?1:0)||(a.scrap&&b.scrap?b.w*b.h-a.w*a.h:0)});
    else insts.sort(function(a,b){return (a.scrap?1:0)-(b.scrap?1:0)});
    /* Retalhos primeiro: cada retalho é preenchido com o máximo de área de peças possível (testando várias ordens e encaixes)
       antes de abrir qualquer chapa inteira. Só o que sobra vai para as chapas inteiras. */
    var pre=[];
    if(cfg.scrap){
      var full=insts.filter(function(q){return !q.scrap});
      insts.filter(function(q){return q.scrap}).forEach(function(inst){
        if(!items.length)return;var f=fillScrap(items,inst,cfg,Math.min(600,Math.max(150,ms/4)));
        if(f&&f.placed.length){pre.push({inst:inst,placed:f.placed});items=f.rest}
      });
      insts=full;
    }
    var bH=null,bV=null;
    cands.forEach(function(cd){
      var pols=!cfg.rotate?['none']:(cd[1]==='L'?['longx']:['none','any','longx']);
      pols.forEach(function(pl){['area','h','w','long'].forEach(function(k){['bssf','baf','blsf','tl'].forEach(function(f){
        var c=runCand(items,insts,cfg,cd[0],pl,k,f);c.meta=[cd[0],pl,f];
        if(better(c,bH,'H'))bH=c;if(better(c,bV,'V'))bV=c})})});
    });
    var t0=Date.now(),it=0;
    var splits=cfg.dir==='auto'?['H','V','SAS','LAS']:cfg.dir==='L'?['H']:[cfg.dir];
    var polsAll=!cfg.rotate?['none']:(cfg.dir==='L'?['longx']:['none','any','longx']),fitsAll=['bssf','baf','blsf','tl'];
    function pick(a){return a[Math.floor(Math.random()*a.length)]}
    function tryC(arr,sp,pl,f){var c=runCand(arr,insts,cfg,sp,pl,'given',f);c.meta=[sp,pl,f];if(better(c,bH,'H'))bH=c;if(better(c,bV,'V'))bV=c}
    while(items.length>1&&Date.now()-t0<ms&&it<8000){
      it++;var r=Math.random(),arr,sp,pl,f;
      if(r<0.3){
        arr=items.map(function(q){return {q:q,k:q.w*q.h*(0.5+Math.random())}}).sort(function(a,b){return b.k-a.k}).map(function(o){return o.q});
        sp=pick(splits);pl=pick(polsAll);f=pick(fitsAll);
      }else{
        var base=Math.random()<0.5?bH:bV;
        arr=base.order.slice();
        var nm=1+Math.floor(Math.random()*3);
        for(var m=0;m<nm;m++){
          var i=Math.floor(Math.random()*arr.length),j=Math.floor(Math.random()*arr.length);
          if(Math.random()<0.5){var tmp=arr[i];arr[i]=arr[j];arr[j]=tmp}else{var el=arr.splice(i,1)[0];arr.splice(j,0,el)}
        }
        if(base.meta&&Math.random()<0.7){sp=base.meta[0];pl=base.meta[1];f=base.meta[2]}else{sp=pick(splits);pl=pick(polsAll);f=pick(fitsAll)}
      }
      tryC(arr,sp,pl,f);
    }
    lastMeta={H:bH&&bH.meta,V:bV&&bV.meta};
    [['H',bH],['V',bV]].forEach(function(e){
      pre.concat(e[1].sheets).forEach(function(sh){
        outs[e[0]].push({name:sh.inst.name,stockId:sh.inst.stockId,w:sh.inst.w,h:sh.inst.h,grain:sh.inst.grain,scrap:!!sh.inst.scrap,
          placed:sh.placed.map(function(p){return {id:uid(),pid:p.item.pid,name:p.item.name,color:p.item.color,n:p.item.n,of:p.item.of,ow:p.item.w,oh:p.item.h,x:p.x,y:p.y,w:p.w,h:p.h}})});
      });
      unpl[e[0]]=unpl[e[0]].concat(e[1].rest);
    });
  });
  alts={};
  ['H','V'].forEach(function(k){var n=0,nr=0;outs[k].forEach(function(sh){sh.label=(sh.scrap?'Retalho '+(++nr):'Chapa '+(++n))+' · '+sh.name});alts[k]={sheets:outs[k],unplaced:unpl[k]}});
  Object.keys(alts).forEach(function(k){alts[k].sheets.forEach(function(sh){sh.placed.forEach(function(p){if(doneSet[p.pid+'|'+p.n])p.done=true})})});
  if(altSig(alts.H)===altSig(alts.V))delete alts.V;
  act='H';
  if(alts.V){var hh=holeBest(alts.H,'H'),hv=holeBest(alts.V,'V');if((hv?hv.a:0)>(hh?hh.a:0))act='V'}
  if((S.cfg.sobra==='H'||S.cfg.sobra==='V')&&alts[S.cfg.sobra])act=S.cfg.sobra;
  plan=alts[act];dirty=false;sel=null;hist=[];V={};savePlan();
}
function setPlan(p){plan=p;alts[act]=p}
function curOri(){return alts.H&&alts.V?act:undefined}
function doneCnt(sh){return sh.placed.filter(function(p){return p.done}).length}
function pieceFill(p){return p.color}
function checkSvg(p){
  if(!p.done)return '';
  var z=Math.min(p.h,p.w)*0.3;if(z>70)z=70;if(z<16)return '';
  var r=z*0.62,cx=p.x+p.w-r*1.35,cy=p.y+r*1.35;
  return '<circle cx="'+cx+'" cy="'+cy+'" r="'+r+'" fill="#00c853" stroke="#ffffff" stroke-width="'+Math.max(3,r*0.12)+'"/>'+
    '<text x="'+cx+'" y="'+(cy+z*0.32)+'" font-size="'+(z*0.95)+'" text-anchor="middle" style="stroke:none">✓</text>';
}
/* ---------- plano ---------- */
function groupPieces(placed){
  var g={},order=[];
  placed.forEach(function(p){var k=p.pid+'|'+p.name+'|'+p.w+'|'+p.h;
    if(!g[k]){g[k]={pid:p.pid,ow:p.ow,oh:p.oh,name:p.name,color:p.color,w:p.w,h:p.h,rot:p.w!==p.ow,qty:0,done:0,pos:[]};order.push(k)}
    if(p.done)g[k].done++;
    g[k].qty++;g[k].pos.push(Math.round(p.x)+', '+Math.round(p.y))});
  return order.map(function(k){return g[k]}).sort(function(a,b){return a.name.localeCompare(b.name)||b.w*b.h-a.w*a.h});
}
function topHoles(pl,k){
  var first=[],pool=[],T=S.cfg.trim;
  pl.sheets.forEach(function(sh,si){var pp=sh.placed.slice();
    if(pp.length>90)return;
    for(var n=0;n<3;n++){var h=maxHole(sh.w,sh.h,pp,T,k);if(h.a<=0)break;h.sheet=si;(n?pool:first).push(h);pp.push({x:h.x,y:h.y,w:h.w,h:h.h})}});
  var byA=function(a,b){return b.a-a.a};first.sort(byA);
  var r=first.length?[first[0]]:[];pool=pool.concat(first.slice(1)).sort(byA);
  return r.concat(pool.slice(0,2));
}
function optDetail(pl,k,t,u){
  var hs=topHoles(pl,k),m2=function(a){return (a/1e6).toFixed(2).replace('.',',')+' m²'},pc=function(a){return t?Math.round(a/t*100)+'%':'0%'};
  var rows=[0,1,2].map(function(i){var h=hs[i];return '<i>Sobra '+(i+1)+'</i><em>'+(h?Math.round(h.w)+'×'+Math.round(h.h)+' mm · '+m2(h.a)+' · '+pc(h.a):'—')+'</em>'}).join('');
  return '<span class="od"><i>Aproveitado</i><em>'+pc(u)+'</em>'+rows+'<i>Sobra total</i><em>'+m2(t-u)+' · '+pc(t-u)+'</em><i>Cortes</i><em>'+cutCountPlan(pl)+' no total</em></span>';
}
function sheetUsed(sh){return sh.placed.reduce(function(a,p){return a+p.w*p.h},0)}
/* Fonte das peças no plano: nível de 5 a 20 (10 = tamanho padrão). */
var LMIN=5,LMAX=20,labLv=10;
try{var li=parseInt(localStorage.getItem(KEY+'-lv'),10);if(li>=LMIN&&li<=LMAX)labLv=li}catch(e){}
function labScale(){return labLv/10}
function wrapWords(words,maxW,f,meas){
  var lines=[],cur='';
  for(var i=0;i<words.length;i++){
    if(meas(words[i],f)>maxW)return null;
    var t=cur?cur+' '+words[i]:words[i];
    if(meas(t,f)<=maxW)cur=t;else{lines.push(cur);cur=words[i]}
  }
  if(cur)lines.push(cur);return lines;
}
function layoutIn(name,dims,bw,bh,fmax,minf,meas){
  var words=name.split(/\s+/).filter(Boolean);
  for(var f=fmax;f>=minf;f*=0.93){
    var lines=wrapWords(words,bw,f,meas);if(!lines)continue;
    var fd=f*0.75,lh=f*1.12,hN=lines.length*lh,hD=fd*1.25;
    if(meas(dims,fd)<=bw&&hN+hD<=bh)return {f:f,fd:fd,lh:lh,lines:lines,dims:dims,h:hN+hD};
  }
  /* A medida aparece sempre: sem espaço para o nome, mostra só a medida, do tamanho que couber. */
  if(!dims)return null;
  for(var g=fmax;g>=0.5;g*=0.93){
    if(meas(dims,g)<=bw&&g*1.25<=bh)return {f:g,fd:g,lh:g*1.12,lines:[],dims:dims,h:g*1.25};
  }
  return null;
}
function layoutLabel(name,dims,w,h,fmax,minf,meas){
  var hz=layoutIn(name,dims,w*0.92,h*0.92,fmax,minf,meas),vt=layoutIn(name,dims,h*0.92,w*0.92,fmax,minf,meas);
  function sc(L){return L?(L.lines.length?1e6:0)+L.f:-1}
  if(vt&&sc(vt)>sc(hz)*1.05){vt.vert=true;return vt}
  return hz;
}
function labelSvg(p){
  var meas=function(t,f){return t.length*0.6*f},L=layoutLabel(p.name,p.w+'×'+p.h,p.w,p.h,90*labScale(),Math.min(10,90*labScale()*0.5),meas);
  if(!L)return '';
  var cx=p.x+p.w/2,cy=p.y+p.h/2,top=cy-L.h/2,s='';
  L.lines.forEach(function(t,i){s+='<text x="'+cx+'" y="'+(top+i*L.lh+L.f*0.82)+'" font-size="'+L.f+'" text-anchor="middle">'+esc(t)+'</text>'});
  if(L.dims)s+='<text x="'+cx+'" y="'+(top+L.lines.length*L.lh+L.fd*0.95)+'" font-size="'+L.fd+'" text-anchor="middle" style="font-weight:500">'+L.dims+'</text>';
  return L.vert?'<g transform="rotate(-90 '+cx+' '+cy+')">'+s+'</g>':s;
}
function holeSvg(sh){
  var si=plan.sheets.indexOf(sh),hs=topHoles(plan,curOri()),out='';
  hs.forEach(function(h,rank){
    if(h.sheet!==si||h.w<40||h.h<40)return;
    out+='<g style="pointer-events:none"><rect x="'+h.x+'" y="'+h.y+'" width="'+h.w+'" height="'+h.h+'" fill="rgba(255,255,255,.3)" stroke="var(--accent)" stroke-width="6" stroke-dasharray="30 18"/>';
    var L=layoutLabel('Sobra '+(rank+1),Math.round(h.w)+'×'+Math.round(h.h),h.w,h.h,90*labScale(),12,function(t,f){return t.length*0.6*f});
    if(L){var cx=h.x+h.w/2,cy=h.y+h.h/2,top=cy-L.h/2,g='';
      L.lines.forEach(function(t,i){g+='<text x="'+cx+'" y="'+(top+i*L.lh+L.f*0.82)+'" font-size="'+L.f+'" text-anchor="middle">'+esc(t)+'</text>'});
      if(L.dims)g+='<text x="'+cx+'" y="'+(top+L.lines.length*L.lh+L.fd*0.95)+'" font-size="'+L.fd+'" text-anchor="middle" style="font-weight:500">'+L.dims+'</text>';
      out+='<g style="fill:var(--ink);font-weight:700;font-family:var(--f-body);stroke:none"'+(L.vert?' transform="rotate(-90 '+cx+' '+cy+')"':'')+'>'+g+'</g>'}
    out+='</g>'});
  return out;
}
function bestHoleText(){
  var b=null,bi=0;
  plan.sheets.forEach(function(sh,i){var h=maxHole(sh.w,sh.h,sh.placed,S.cfg.trim,curOri());if(!b||h.a>b.a){b=h;bi=i}});
  return b&&b.w>=150&&b.h>=150?' · maior sobra '+Math.round(b.w)+'×'+Math.round(b.h)+' mm (chapa '+(bi+1)+')':'';
}
function vbox(sh,rot){var W=sh.w,H=sh.h;return (rot%180?(H+40)+' '+(W+40):(W+40)+' '+(H+40))}
function vtf(sh,rot){var W=sh.w,H=sh.h;return rot===90?'matrix(0,1,-1,0,'+H+',0)':rot===180?'matrix(-1,0,0,-1,'+W+','+H+')':rot===270?'matrix(0,-1,1,0,0,'+W+')':''}
function renderPlan(){
  if(!plan)return;
  var openD={},scr={};
  document.querySelectorAll('#sheets details[open]').forEach(function(d){openD[d.dataset.i]=1});
  document.querySelectorAll('#sheets .vp').forEach(function(v){scr[v.dataset.i]=[v.scrollLeft,v.scrollTop]});
  var tot=0,used=0,np=0,nd=0;plan.sheets.forEach(function(s){tot+=s.w*s.h;used+=sheetUsed(s);np+=s.placed.length;nd+=doneCnt(s)});
  var optHtml='';
  if(alts.H&&alts.V){optHtml='<div class="opts">'+['H','V'].map(function(k){
    var pl=alts[k],h=holeBest(pl,k),t=0,u=0;pl.sheets.forEach(function(sh){t+=sh.w*sh.h;u+=sheetUsed(sh)});
    return '<button class="opt'+(act===k?' on':'')+'" data-opt="'+k+'"><b>'+(k==='H'?'Opção A · sobra horizontal':'Opção B · sobra vertical')+'</b><span>'+(h&&h.a?'Sobra '+Math.round(h.w)+'×'+Math.round(h.h)+' mm':'Sem sobra grande')+' · '+pl.sheets.length+' chapa(s)</span>'+optDetail(pl,k,t,u)+'</button>'}).join('')+'</div>'}
  var top=optHtml+'<div class="mini">'+(tot?Math.round(used/tot*100):0)+'% aproveitado · '+plan.sheets.length+' chapa(s) · '+np+' peças · '+nd+' cortadas'+bestHoleText()+'</div>';
  if(plan.unplaced.length){var g={};plan.unplaced.forEach(function(u){g[u.name]=(g[u.name]||0)+1});
    top+='<div class="warn"><b>'+plan.unplaced.length+' peça(s) não couberam:</b> '+Object.keys(g).map(function(k){return esc(k)+' ×'+g[k]}).join(', ')+'. Aumente o estoque, confira o material ou os ajustes de giro e veio.</div>'}
  if(!S.parts.length)top+='<div class="note">Cadastre peças e chapas para gerar o plano.</div>';
  top+='<div class="tbar"><button class="btn sec sm" id="regen">Gerar de novo</button><button class="btn sec sm" id="clearDone">Desmarcar tudo</button><button class="btn sec sm" id="copy">Copiar lista</button><button class="btn sm" id="expPng">Imagem PNG</button><button class="btn sm" id="expPdf">PDF</button></div>'+
    '<details class="how"><summary>Como marcar o corte</summary><p>Toque numa peça quando terminar de cortá-la: ela ganha um ✓ verde no canto e continua com a sua cor. Toque de novo para desmarcar. Dois dedos dão zoom; com zoom, arraste o fundo para mover a vista.</p></details>';
  $('#planTop').innerHTML=top;
  document.querySelectorAll('[data-opt]').forEach(function(b){b.onclick=function(){act=b.dataset.opt;plan=alts[act];sel=null;hist=[];savePlan();renderPlan()}});
  $('#bestCut').onclick=function(){var b=this,old=b.textContent;b.textContent='Calculando…';b.disabled=true;
    setTimeout(function(){var keep=S.cfg;S.cfg=Object.assign({},keep,{dir:'auto',prio:'maior'});
      try{generate(7000)}finally{S.cfg=keep}
      var m=lastMeta[act],sp=m&&m[0];keep.dir=(sp==='H'||sp==='V')?sp:'auto';keep.prio='maior';changed();
      seg('#sg-dir','dir');seg('#sg-prio','prio');
      var dn={auto:'Auto',H:'Horizontal',V:'Vertical'}[keep.dir];
      $('#bestNote').textContent='Aplicado: Direção '+dn+', Prioridade Maior sobra, Sobra preferida '+({auto:'Automática',H:'Horizontal',V:'Vertical'}[keep.sobra||'auto'])+' ('+(act==='H'?'Opção A':'Opção B')+'). Veio, girar, serra e refilo ficaram como estavam.';
      renderPlan();cfgSummary();b.textContent=old;b.disabled=false;toast('Melhor corte: Direção '+dn+' e Maior sobra aplicados')},40)};
  $('#regen').onclick=function(){var b=this;b.textContent='Calculando…';b.disabled=true;setTimeout(function(){generate(4000);renderPlan()},40)};
  $('#clearDone').onclick=function(){arm($('#clearDone'),'Confirmar: desmarcar tudo',function(){plan.sheets.forEach(function(sh){sh.placed.forEach(function(p){delete p.done})});savePlan();renderPlan()})};$('#copy').onclick=copyList;
  $('#expPng').onclick=function(){exportPng(null)};$('#expPdf').onclick=function(){exportPdf()};
  $('#sheets').innerHTML=plan.sheets.map(function(sh,i){
    var T=S.cfg.trim,pct=Math.round(sheetUsed(sh)/(sh.w*sh.h)*100);
    var vw=V[i]||(V[i]={z:1,rot:(window.innerWidth<600&&sh.w>sh.h)?90:0});
    var svg='<div class="vp" data-i="'+i+'"><svg class="sheet" data-i="'+i+'" viewBox="-20 -20 '+vbox(sh,vw.rot)+'" style="'+(vw.z>1?'width:'+(vw.z*100)+'%':'width:100%;max-height:76vh')+'"><g class="cg" transform="'+vtf(sh,vw.rot)+'">'+
      '<rect x="0" y="0" width="'+sh.w+'" height="'+sh.h+'" fill="var(--sheet)" stroke="var(--muted)" stroke-width="4"/>'+
      '<rect x="'+T+'" y="'+T+'" width="'+(sh.w-2*T)+'" height="'+(sh.h-2*T)+'" fill="none" stroke="var(--muted)" stroke-width="2" stroke-dasharray="14 10"/>'+
      sh.placed.map(function(p){return '<g class="pc'+(sel===p.id?' sel':'')+'" data-id="'+p.id+'"><rect class="b" x="'+p.x+'" y="'+p.y+'" width="'+p.w+'" height="'+p.h+'" fill="'+pieceFill(p)+'" stroke="rgba(255,255,255,.7)" stroke-width="3"/>'+labelSvg(p)+checkSvg(p)+'</g>'}).join('')+holeSvg(sh)+'</g></svg></div>';
    var rows=groupPieces(sh.placed).map(function(p){
      return '<tr><td><span class="dot" style="background:'+p.color+'"></span>'+esc(p.name)+'</td><td class="dm">'+p.ow+' × '+p.oh+(p.rot?' <small>girada</small>':'')+'</td><td><b>'+p.qty+'</b></td><td>'+p.done+'/'+p.qty+'</td></tr>'}).join('');
    return '<div class="card sheetcard"><div class="sh-head"><span class="t">'+esc(sh.label)+'</span><span class="m">'+sh.w+'×'+sh.h+' mm · '+pct+'% · '+doneCnt(sh)+'/'+sh.placed.length+' cortadas'+(sh.grain?' · veio':'')+'</span><span class="tools"><button class="btn sec xs" data-z="out" data-i="'+i+'" aria-label="Diminuir zoom">−</button><button class="btn sec xs" data-z="in" data-i="'+i+'" aria-label="Aumentar zoom">+</button><button class="btn sec xs" data-ls="-1" aria-label="Diminuir fonte das peças" title="Fonte das peças">A−</button><span class="m" title="Fonte das peças (5 a 20)" style="align-self:center;min-width:42px;text-align:center">Fonte '+labLv+'</span><button class="btn sec xs" data-ls="1" aria-label="Aumentar fonte das peças" title="Fonte das peças">A+</button><button class="btn sec xs" data-z="fit" data-i="'+i+'">Ajustar</button><button class="btn sec xs" data-z="rot" data-i="'+i+'">Girar</button><button class="btn sec xs" data-img="'+i+'">Imagem</button></span></div>'+svg+
      '<details data-i="'+i+'"><summary>Lista de cortes desta chapa</summary><div class="tw"><table class="cuts"><tr><th>Peça</th><th>Comprimento × Largura (mm)</th><th>Qtd.</th><th>Cortadas</th></tr>'+rows+'</table></div></details></div>';
  }).join('');
  document.querySelectorAll('.ed').forEach(function(i){i.onchange=function(){editDims(i)}});
  document.querySelectorAll('.sb').forEach(function(b){b.onclick=function(){var inp=b.parentNode.querySelector('input');editDims({value:(parseFloat(inp.value)||0)+(+b.dataset.step),dataset:inp.dataset})}});
  Object.keys(openD).forEach(function(k){var d=document.querySelector('#sheets details[data-i="'+k+'"]');if(d)d.open=true});
  Object.keys(scr).forEach(function(k){var v=document.querySelector('#sheets .vp[data-i="'+k+'"]');if(v){v.scrollLeft=scr[k][0];v.scrollTop=scr[k][1]}});
  document.querySelectorAll('[data-ls]').forEach(function(b){b.onclick=function(){
    var nv=Math.max(LMIN,Math.min(LMAX,labLv+(+b.dataset.ls)));if(nv===labLv){toast(nv===LMIN?'Fonte mínima: 5':'Fonte máxima: 20');return}
    labLv=nv;try{localStorage.setItem(KEY+'-lv',labLv)}catch(e){}renderPlan()}});
  document.querySelectorAll('[data-z]').forEach(function(b){b.onclick=function(){viewAct(+b.dataset.i,b.dataset.z)}});
  document.querySelectorAll('[data-img]').forEach(function(b){b.onclick=function(){exportPng(+b.dataset.img)}});
  renderSel();
}
function edField(p,k){
  var a='data-k="'+k+'" data-pid="'+esc(p.pid)+'" data-ow="'+p.ow+'" data-oh="'+p.oh+'"',v=k==='ow'?p.ow:p.oh,l=(k==='ow'?'Comprimento':'Largura')+' de '+esc(p.name);
  return '<span class="stp"><button class="sb" type="button" data-step="-1" aria-label="Diminuir '+l+'">−</button><input class="ed" type="number" inputmode="decimal" min="1" aria-label="'+l+'" '+a+' value="'+v+'"><button class="sb" type="button" data-step="1" aria-label="Aumentar '+l+'">+</button></span>';
}
function editDims(inp){
  var v=parseFloat(String(inp.value).replace(',','.'));
  if(!(v>0)){toast('Medida inválida');renderPlan();return}
  var pid=inp.dataset.pid,ow=+inp.dataset.ow,oh=+inp.dataset.oh,k=inp.dataset.k;
  var nOw=k==='ow'?v:ow,nOh=k==='oh'?v:oh;
  if(nOw===ow&&nOh===oh){renderPlan();return}
  var snap=JSON.stringify(plan),list=[];
  plan.sheets.forEach(function(sh){sh.placed.forEach(function(p){
    if(p.pid===pid&&p.ow===ow&&p.oh===oh){
      var rot=p.w!==p.ow;p.ow=nOw;p.oh=nOh;p.w=rot?nOh:nOw;p.h=rot?nOw:nOh;list.push([sh,p])}})});
  var ok=list.every(function(a){return !collide(a[0],a[1],a[1].x,a[1].y,a[1].w,a[1].h)});
  if(!ok){setPlan(JSON.parse(snap));toast('Não cabe nesse lugar com a nova medida. Mova as peças vizinhas ou gere o plano de novo');renderPlan();return}
  hist.push(snap);
  var part=S.parts.find(function(q){return q.id===pid});if(part){part.w=nOw;part.h=nOh;renderParts()}
  save();savePlan();toast('Medida alterada');renderPlan();
}
function pushHist(){hist.push(JSON.stringify(plan));if(hist.length>40)hist.shift()}
function undo(){if(!hist.length){toast('Nada para desfazer');return}setPlan(JSON.parse(hist.pop()));renderPlan()}
function collide(sh,p,x,y,w,h){
  var T=S.cfg.trim,K=S.cfg.kerf,e=0.01;
  if(x<T-e||y<T-e||x+w>sh.w-T+e||y+h>sh.h-T+e)return true;
  return sh.placed.some(function(o){return o!==p&&x<o.x+o.w+K-e&&o.x<x+w+K-e&&y<o.y+o.h+K-e&&o.y<y+h+K-e});
}
function snap(sh,p,x,y,thr){
  var T=S.cfg.trim,K=S.cfg.kerf,cx=[T,sh.w-T-p.w],cy=[T,sh.h-T-p.h];
  sh.placed.forEach(function(o){if(o===p)return;
    cx.push(o.x+o.w+K,o.x-p.w-K,o.x,o.x+o.w-p.w);cy.push(o.y+o.h+K,o.y-p.h-K,o.y,o.y+o.h-p.h)});
  function near(v,c){var b=v,d=thr;c.forEach(function(k){var dd=Math.abs(k-v);if(dd<d){d=dd;b=k}});return b}
  var nx=near(x,cx),ny=near(y,cy);
  if(!collide(sh,p,nx,ny,p.w,p.h))return {x:nx,y:ny};
  if(!collide(sh,p,nx,y,p.w,p.h))return {x:nx,y:y};
  if(!collide(sh,p,x,ny,p.w,p.h))return {x:x,y:ny};
  return {x:x,y:y};
}
function move(f,x,y){
  if(collide(f.sh,f.p,x,y,f.p.w,f.p.h)){toast('Posição inválida: sobrepõe outra peça ou sai da chapa');renderSel();return}
  pushHist();f.p.x=Math.round(x*10)/10;f.p.y=Math.round(y*10)/10;renderPlan();
}
function rotate(f){
  var p=f.p;
  if(collide(f.sh,p,p.x,p.y,p.h,p.w)){toast('Não há espaço para girar aqui');return}
  pushHist();var t=p.w;p.w=p.h;p.h=t;renderPlan();
}
function copyList(){
  var t=plan.sheets.map(function(sh){return sh.label+' ('+sh.w+'x'+sh.h+')\n'+groupPieces(sh.placed).map(function(p){return '  '+p.name+' - '+p.w+'x'+p.h+(p.rot?' (girada)':'')+' - '+p.qty+' un.'}).join('\n')}).join('\n\n');
  try{navigator.clipboard.writeText(t).then(function(){toast('Lista copiada')},function(){toast('Não foi possível copiar')})}catch(e){toast('Não foi possível copiar')}
}

/* ---------- zoom, girar a vista e marcar cortes ---------- */
var pan=null,pts={},pinch=null,tap=null;
function applyZoom(i,z,cx,cy){
  var vp=document.querySelector('#sheets .vp[data-i="'+i+'"]');if(!vp)return;var svg=vp.firstElementChild;
  z=Math.max(0.3,Math.min(6,z));if(Math.abs(z-1)<0.04)z=1;var v=V[i]||(V[i]={z:1,rot:0});
  if(cx==null){cx=vp.clientWidth/2;cy=vp.clientHeight/2}
  var fx=(vp.scrollLeft+cx)/vp.scrollWidth,fy=(vp.scrollTop+cy)/vp.scrollHeight;
  v.z=z;svg.style.width=z!==1?(z*100)+'%':'100%';svg.style.maxHeight=z>1?'none':'76vh';svg.style.margin=z<1?'0 auto':'';svg.style.display=z<1?'block':'';
  if(z<=1){vp.scrollLeft=0;vp.scrollTop=0}else{vp.scrollLeft=fx*vp.scrollWidth-cx;vp.scrollTop=fy*vp.scrollHeight-cy}
}
function viewAct(i,a){
  var v=V[i]||(V[i]={z:1,rot:0});
  if(a==='in')applyZoom(i,v.z*1.5);else if(a==='out')applyZoom(i,v.z/1.5);else if(a==='fit')applyZoom(i,1);
  else if(a==='rot'){v.rot=(v.rot+90)%360;renderPlan()}
}
function toggleDone(id){
  for(var i=0;i<plan.sheets.length;i++){
    var p=plan.sheets[i].placed.find(function(q){return q.id===id});
    if(p){var nv=!p.done;if(nv)p.done=true;else delete p.done;
      Object.keys(alts).forEach(function(k){alts[k].sheets.forEach(function(sh){sh.placed.forEach(function(q){if(q.pid===p.pid&&q.n===p.n){if(nv)q.done=true;else delete q.done}})})});
      savePlan();renderPlan();return}
  }
}
$('#sheets').addEventListener('pointerdown',function(e){
  var svg=e.target.closest('svg.sheet');if(!svg)return;
  pts[e.pointerId]={x:e.clientX,y:e.clientY};
  var ids=Object.keys(pts),i=+svg.dataset.i;
  if(ids.length===2){
    pan=null;tap=null;var a=pts[ids[0]],b=pts[ids[1]];
    pinch={i:i,d0:Math.hypot(a.x-b.x,a.y-b.y)||1,z0:(V[i]||{z:1}).z};svg.setPointerCapture(e.pointerId);return;
  }
  /* No celular o dedo rola a página e a vista normalmente; só o mouse arrasta a vista com zoom. */
  if(e.pointerType==='mouse')e.preventDefault();
  var g=e.target.closest('.pc');
  tap={id:g?g.dataset.id:null,x:e.clientX,y:e.clientY,moved:false};
  if(e.pointerType==='mouse'&&(V[i]||{z:1}).z>1){var vp=svg.parentElement;pan={vp:vp,sx:e.clientX,sy:e.clientY,l:vp.scrollLeft,t:vp.scrollTop}}
  if(e.pointerType==='mouse')svg.setPointerCapture(e.pointerId);
});
$('#sheets').addEventListener('pointermove',function(e){
  if(pts[e.pointerId]){pts[e.pointerId].x=e.clientX;pts[e.pointerId].y=e.clientY}
  if(pinch){
    var ids=Object.keys(pts);if(ids.length<2)return;var a=pts[ids[0]],b=pts[ids[1]];
    var d=Math.hypot(a.x-b.x,a.y-b.y),vp=document.querySelector('#sheets .vp[data-i="'+pinch.i+'"]'),r=vp.getBoundingClientRect();
    applyZoom(pinch.i,pinch.z0*d/pinch.d0,(a.x+b.x)/2-r.left,(a.y+b.y)/2-r.top);return;
  }
  if(tap&&Math.hypot(e.clientX-tap.x,e.clientY-tap.y)>8)tap.moved=true;
  if(pan&&tap&&tap.moved){pan.vp.scrollLeft=pan.l-(e.clientX-pan.sx);pan.vp.scrollTop=pan.t-(e.clientY-pan.sy)}
});
function endPtr(e){
  delete pts[e.pointerId];
  if(pinch){if(Object.keys(pts).length<2)pinch=null;return}
  var t=tap;tap=null;pan=null;
  if(t&&t.id&&!t.moved&&e.type==='pointerup')toggleDone(t.id);
}
$('#sheets').addEventListener('pointerup',endPtr);
$('#sheets').addEventListener('pointercancel',endPtr);
$('#sheets').addEventListener('wheel',function(e){
  if(!e.ctrlKey)return;var vp=e.target.closest('.vp');if(!vp)return;e.preventDefault();
  var r=vp.getBoundingClientRect(),i=+vp.dataset.i;applyZoom(i,(V[i]||{z:1}).z*(e.deltaY<0?1.15:1/1.15),e.clientX-r.left,e.clientY-r.top);
},{passive:false});

function renderSel(){var el=$('#selBar');if(el)el.innerHTML=''}
/* ---------- exportar imagem e PDF ---------- */
var dl=null,db=null,uidv=null,colPath=null,fbAuth=null;
function baseName(){var n=((S.proj&&S.proj.name)||'Plano de corte').replace(/[^\p{L}\p{N} ._-]/gu,'').trim();return n||'Plano de corte'}
function fitText(x,t,maxW,start,minS,wt){
  var s=Math.floor(start);
  while(s>=minS){x.font=wt+' '+s+'px Arial, sans-serif';if(x.measureText(t).width<=maxW)return s;s-=2}
  return 0;
}
function sheetCanvas(sh,idx,total,W){
  var m=60,dw=W-2*m,sc=dw/sh.w,dh=sh.h*sc,head=140,cols=3,rowH=40,gl=groupPieces(sh.placed),n=gl.length,rows=Math.ceil(n/cols);
  var H=Math.round(head+dh+50+rows*rowH+40);
  var c=document.createElement('canvas');c.width=W;c.height=H;var x=c.getContext('2d');
  x.fillStyle='#ffffff';x.fillRect(0,0,W,H);
  x.textBaseline='alphabetic';x.textAlign='left';
  x.fillStyle='#1d2427';x.font='700 44px Arial, sans-serif';
  x.fillText((S.proj&&S.proj.name)||'Plano de corte MDF',m,70,dw);
  var pct=Math.round(sheetUsed(sh)/(sh.w*sh.h)*100);
  x.fillStyle='#667176';x.font='500 28px Arial, sans-serif';
  x.fillText(sh.label+'  ·  '+sh.w+' × '+sh.h+' mm  ·  '+pct+'% aproveitado  ·  chapa '+(idx+1)+' de '+total,m,115,dw);
  var oy=head;
  x.fillStyle='#e9e3d6';x.fillRect(m,oy,dw,dh);x.strokeStyle='#667176';x.lineWidth=3;x.strokeRect(m,oy,dw,dh);
  var T=S.cfg.trim*sc;x.setLineDash([12,8]);x.lineWidth=1.5;x.strokeRect(m+T,oy+T,dw-2*T,dh-2*T);x.setLineDash([]);
  sh.placed.forEach(function(p){
    var px=m+p.x*sc,py=oy+p.y*sc,pw=p.w*sc,ph=p.h*sc;
    x.fillStyle=pieceFill(p);x.fillRect(px,py,pw,ph);x.strokeStyle='rgba(255,255,255,.85)';x.lineWidth=2;x.strokeRect(px,py,pw,ph);
    if(p.done){var cz=Math.min(Math.min(ph,pw)*0.3,56);if(cz>=12){var cr=cz*0.62,ccx=px+pw-cr*1.35,ccy=py+cr*1.35;
      x.beginPath();x.arc(ccx,ccy,cr,0,Math.PI*2);x.fillStyle='#00c853';x.fill();x.lineWidth=Math.max(2,cr*0.12);x.strokeStyle='#ffffff';x.stroke();
      x.font='700 '+Math.round(cz*0.95)+'px Arial, sans-serif';x.fillStyle='#ffffff';x.textAlign='center';x.fillText('✓',ccx,ccy+cz*0.32);x.textAlign='left'}}
    var cmeas=function(t,f){x.font='700 '+f+'px Arial, sans-serif';return x.measureText(t).width};
    var L=layoutLabel(p.name,p.w+' × '+p.h,pw,ph,64*labScale(),11,cmeas);
    if(!L)return;
    x.textAlign='center';x.lineJoin='round';
    function put(t,xx,yy,font){x.font=font;x.lineWidth=4;x.strokeStyle='rgba(0,0,0,.45)';x.strokeText(t,xx,yy);x.fillStyle='#ffffff';x.fillText(t,xx,yy)}
    x.save();x.translate(px+pw/2,py+ph/2);if(L.vert)x.rotate(-Math.PI/2);
    var top=-L.h/2;
    L.lines.forEach(function(t,i){put(t,0,top+i*L.lh+L.f*0.82,'700 '+L.f+'px Arial, sans-serif')});
    if(L.dims)put(L.dims,0,top+L.lines.length*L.lh+L.fd*0.95,'500 '+L.fd+'px Arial, sans-serif');
    x.restore();
    x.textAlign='left';
  });
  topHoles(plan,curOri()).forEach(function(hh,rank){
    if(hh.sheet!==idx||hh.w<40||hh.h<40)return;
    var hx=m+hh.x*sc,hy=oy+hh.y*sc,hw=hh.w*sc,hg=hh.h*sc;
    x.fillStyle='rgba(255,255,255,.35)';x.fillRect(hx,hy,hw,hg);
    x.setLineDash([16,10]);x.strokeStyle='#d9822b';x.lineWidth=3;x.strokeRect(hx,hy,hw,hg);x.setLineDash([]);
    var hm=function(t,f){x.font='700 '+f+'px Arial, sans-serif';return x.measureText(t).width};
    var L=layoutLabel('Sobra '+(rank+1),Math.round(hh.w)+' × '+Math.round(hh.h),hw,hg,48*labScale(),12,hm);
    if(!L)return;
    x.save();x.fillStyle='#1d2427';x.textAlign='center';x.translate(hx+hw/2,hy+hg/2);if(L.vert)x.rotate(-Math.PI/2);
    var top=-L.h/2;
    L.lines.forEach(function(t,i){x.font='700 '+L.f+'px Arial, sans-serif';x.fillText(t,0,top+i*L.lh+L.f*0.82)});
    if(L.dims){x.font='500 '+L.fd+'px Arial, sans-serif';x.fillText(L.dims,0,top+L.lines.length*L.lh+L.fd*0.95)}
    x.restore();
  });
  var ly=oy+dh+50,cw=dw/cols;
  gl.forEach(function(p,i){
    var cx=m+(i%cols)*cw,cy=ly+Math.floor(i/cols)*rowH;
    x.fillStyle=p.color;x.fillRect(cx,cy-20,22,22);
    x.fillStyle='#1d2427';x.font='500 24px Arial, sans-serif';
    x.fillText(p.name+'   '+p.w+'×'+p.h+'   ×'+p.qty,cx+32,cy,cw-44);
  });
  return c;
}
function toBlob(c,type,q){return new Promise(function(res){c.toBlob(res,type,q)})}
function browserDownload(name,data){
  var url=URL.createObjectURL(data),a=document.createElement('a');
  a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();
  setTimeout(function(){URL.revokeObjectURL(url)},4000);
}
async function saveFile(name,data){
  if(!dl){try{browserDownload(name,data);toast('Arquivo baixado')}catch(e){toast('Não foi possível baixar o arquivo')}return}
  try{await dl.save({filename:name,data:data});toast('Arquivo salvo')}
  catch(e){var c=e&&e.code;if(c==='declined'){toast('Download cancelado');return}try{browserDownload(name,data);toast('Arquivo baixado')}catch(x){toast('Não foi possível salvar o arquivo')}}
}
async function exportPng(idx){
  if(!plan||!plan.sheets.length){toast('Gere o plano antes de salvar');return}
  var list=idx==null?plan.sheets:[plan.sheets[idx]],W=plan.sheets.length>3?1200:1800;
  var cs=list.map(function(sh){var i=plan.sheets.indexOf(sh);return sheetCanvas(sh,i,plan.sheets.length,W)});
  var out=cs[0];
  if(cs.length>1){
    var H=cs.reduce(function(a,c){return a+c.height},0);out=document.createElement('canvas');out.width=W;out.height=H;
    var x=out.getContext('2d'),y=0;cs.forEach(function(c){x.drawImage(c,0,y);y+=c.height});
  }
  var blob=await toBlob(out,'image/png');
  if(!blob){toast('Não foi possível gerar a imagem');return}
  await saveFile(baseName()+(idx==null?' - plano de corte':' - chapa '+(idx+1))+'.png',blob);
}
async function exportPdf(){
  if(!plan||!plan.sheets.length){toast('Gere o plano antes de baixar');return}
  if(!window.jspdf){toast('PDF indisponível agora. Use a imagem PNG.');return}
  var pdf=new window.jspdf.jsPDF({orientation:'portrait',unit:'mm',format:'a4'});
  plan.sheets.forEach(function(sh,i){
    var c=sheetCanvas(sh,i,plan.sheets.length,1600),w=190,h=w*c.height/c.width;
    if(h>277){h=277;w=h*c.width/c.height}
    if(i>0)pdf.addPage();
    pdf.addImage(c.toDataURL('image/jpeg',0.92),'JPEG',(210-w)/2,10,w,h);
  });
  await saveFile(baseName()+' - plano de corte.pdf',pdf.output('blob'));
}

/* ---------- projetos na conta ---------- */
function renderAll(){renderStock();renderParts();renderCfg();renderQMat();projSum();$('#projName').value=(S.proj&&S.proj.name)||''}
function clone(o){return JSON.parse(JSON.stringify(o))}
function ready(){return !!(db&&uidv)}
function col(){return db.collection(colPath)}
function arm(btn,txt,fn){
  if(btn.dataset.armed){clearTimeout(btn._t);delete btn.dataset.armed;btn.textContent=btn._old;fn();return}
  btn.dataset.armed='1';btn._old=btn.textContent;btn.textContent=txt;
  btn._t=setTimeout(function(){delete btn.dataset.armed;btn.textContent=btn._old},4000);
}
$('#projName').oninput=function(){S.proj.name=this.value;save();projSum()};
function projSum(){$('#projSum').textContent=(S.proj&&S.proj.name)||'sem nome'}
(function(){if(window.innerWidth>=700)$('#projBar').open=true})();
$('#projSave').onclick=async function(){
  if(!ready()){toast('Entre na sua conta para salvar projetos');return}
  var name=($('#projName').value||'').trim()||'Projeto sem nome';S.proj.name=name;$('#projName').value=name;
  if(!S.proj.id)S.proj.id='p'+uid()+Date.now().toString(36);
  var data={materials:clone(S.materials),stock:clone(S.stock),parts:clone(S.parts),cfg:clone(S.cfg),plan:(plan&&!dirty)?clone({alts:alts,act:act}):null};
  try{await col().doc(S.proj.id).set({name:name,updated:Date.now(),data:data});save();toast('Projeto salvo: '+name)}
  catch(e){toast('Não foi possível salvar o projeto agora')}
};
$('#projOpen').onclick=async function(){
  var el=$('#projList');
  if(el.innerHTML){el.innerHTML='';return}
  if(!ready()){toast('Entre na sua conta para ver seus projetos');return}
  el.innerHTML='<div class="note" style="margin-top:10px">Carregando…</div>';
  try{
    var snap=await col().get(),rows=snap.docs.filter(function(d){return d.id.indexOf('mc-')!==0}).map(function(d){var o=d.data()||{};return {id:d.id,name:o.name||'Sem nome',updated:o.updated||0}}).sort(function(a,b){return b.updated-a.updated});
    el.innerHTML=rows.length?'<div class="plist">'+rows.map(function(r){return '<div class="pr"><div><b>'+esc(r.name)+'</b><small>Salvo em '+esc(new Date(r.updated).toLocaleString('pt-BR'))+'</small></div><div class="acts"><button class="btn sm" data-open="'+esc(r.id)+'">Abrir</button><button class="btn del sm" data-delp="'+esc(r.id)+'">Excluir</button></div></div>'}).join('')+'</div>':'<div class="note" style="margin-top:10px">Você ainda não salvou nenhum projeto.</div>';
  }catch(e){el.innerHTML='<div class="warn" style="margin-top:10px">Não foi possível carregar seus projetos.</div>'}
};
$('#projList').addEventListener('click',async function(e){
  var o=e.target.dataset.open,d=e.target.dataset.delp;
  if(o){
    try{var s=await col().doc(o).get();if(!s.exists){toast('Projeto não encontrado');return}
      var v=clone(s.data()),dt=v.data||{};
      var md=migrateMat({materials:dt.materials,stock:dt.stock||[],parts:dt.parts||[]});S.materials=md.materials;S.stock=md.stock;S.parts=md.parts;S.cfg=dt.cfg||S.cfg;if(!S.cfg.sobra)S.cfg.sobra='auto';S.proj={id:o,name:v.name||''};
      if(dt.plan&&dt.plan.alts){alts=dt.plan.alts;act=dt.plan.act||'H';plan=alts[act]||null}else if(dt.plan&&dt.plan.sheets){alts={H:dt.plan};act='H';plan=dt.plan}else{alts={};plan=null}
      dirty=!plan;sel=null;hist=[];save();savePlan();renderAll();$('#projList').innerHTML='';toast('Projeto aberto: '+(v.name||''));go(plan?'plano':'estoque');
    }catch(err){toast('Não foi possível abrir o projeto')}
  }else if(d){
    arm(e.target,'Confirmar exclusão',async function(){
      try{await col().doc(d).delete();if(S.proj.id===d){S.proj.id=null;save()}toast('Projeto excluído');$('#projList').innerHTML='';$('#projOpen').click()}
      catch(err){toast('Não foi possível excluir')}
    });
  }
});
$('#projNew').onclick=function(){
  arm($('#projNew'),'Descartar e começar novo?',function(){
    S={materials:[],stock:[],parts:[],cfg:S.cfg,proj:{id:null,name:''}};plan=null;alts={};dirty=true;sel=null;hist=[];save();savePlan();renderAll();go('estoque');toast('Projeto novo em branco');
  });
};
function setAcctUi(){
  var on=ready();$('#projSave').disabled=!on;$('#projOpen').disabled=!on;$('#bkImport').disabled=!on;$('#bkExport').disabled=!on;
}
/* Backup: exporta todos os projetos da conta num arquivo .json e importa de volta (ex.: projetos salvos em outra conta). */
$('#bkExport').onclick=async function(){
  if(!ready()){toast('Entre na sua conta para exportar');return}
  try{var snap=await col().get(),list=snap.docs.filter(function(d){return d.id.indexOf('mc-')!==0}).map(function(d){var o=d.data()||{};return {id:d.id,name:o.name||'',updated:o.updated||0,data:o.data||{}}});
    var blob=new Blob([JSON.stringify({app:'plano-corte-mdf',versao:1,projetos:list})],{type:'application/json'});
    await saveFile('Plano de corte - backup.json',blob);
  }catch(e){toast('Não foi possível exportar')}
};
$('#bkImport').onclick=function(){if(!ready()){toast('Entre na sua conta para importar');return}$('#bkFile').value='';$('#bkFile').click()};
$('#bkFile').onchange=async function(){
  var f=this.files&&this.files[0];if(!f)return;
  try{
    var j=JSON.parse(await f.text()),list=(j&&j.projetos)||[];
    if(!Array.isArray(list)||!list.length){toast('Arquivo sem projetos');return}
    var n=0;
    for(var i=0;i<list.length;i++){var p=list[i];if(!p||!p.data)continue;
      var id=String(p.id||('p'+uid()+Date.now().toString(36))).replace(/[^A-Za-z0-9_-]/g,'');
      await col().doc(id).set({name:String(p.name||'Projeto importado'),updated:+p.updated||Date.now(),data:JSON.parse(JSON.stringify(p.data))});n++}
    toast(n+' projeto(s) importado(s) para a sua conta');$('#projList').innerHTML='';$('#projOpen').click();
  }catch(e){toast('Não foi possível importar este arquivo')}
};
function loadScript(src){return new Promise(function(res,rej){var s=document.createElement('script');s.src=src;s.onload=res;s.onerror=rej;document.head.appendChild(s)})}
/* Login com Google (Firebase). Ativo quando firebase-config.js tem a configuração do projeto. */
async function initFirebase(acct){
  var cfg=window.FIREBASE_CONFIG;
  if(!cfg||!cfg.apiKey)return false;
  var V='10.12.2',base='https://www.gstatic.com/firebasejs/'+V+'/';
  await loadScript(base+'firebase-app-compat.js');
  await Promise.all([loadScript(base+'firebase-auth-compat.js'),loadScript(base+'firebase-firestore-compat.js')]);
  if(!firebase.apps.length)firebase.initializeApp(cfg);
  fbAuth=firebase.auth();var fdb=firebase.firestore();
  var lb=$('#loginBtn'),lo=$('#logoutBtn');
  lb.onclick=async function(){
    var prov=new firebase.auth.GoogleAuthProvider();prov.setCustomParameters({prompt:'select_account'});
    try{await fbAuth.signInWithPopup(prov)}
    catch(e){
      if(e&&(e.code==='auth/popup-blocked'||e.code==='auth/operation-not-supported-in-this-environment'))fbAuth.signInWithRedirect(prov);
      else if(e&&e.code!=='auth/popup-closed-by-user'&&e.code!=='auth/cancelled-popup-request')toast('Não foi possível entrar com o Google');
    }
  };
  lo.onclick=async function(){await fbAuth.signOut();toast('Você saiu da conta')};
  fbAuth.getRedirectResult().catch(function(){});
  fbAuth.onAuthStateChanged(function(u){
    $('#projList').innerHTML='';
    if(u){
      var allow=window.ALLOWED_EMAILS;
      if(Array.isArray(allow)&&allow.length&&allow.map(function(x){return String(x).toLowerCase()}).indexOf(String(u.email||'').toLowerCase())<0){
        db=null;uidv=null;acct.textContent='A conta '+(u.email||'')+' não tem acesso a este app.';lb.hidden=true;lo.hidden=false;setAcctUi();return;
      }
      db=fdb;uidv=u.uid;colPath='usuarios/'+u.uid+'/projetos';
      acct.textContent='Conectado como '+(u.email||u.displayName||'sua conta Google')+'. Os projetos ficam na sua conta e só você os vê.';
      lb.hidden=true;lo.hidden=false;
    }else{
      db=null;uidv=null;
      acct.textContent='Entre com sua conta Google para salvar e abrir projetos. Enquanto isso, seu trabalho fica guardado neste navegador.';
      lb.hidden=false;lo.hidden=true;
    }
    setAcctUi();
  });
  return true;
}
async function initCaps(){
  var acct=$('#acct');
  try{
    var c=window.claude;if(!c||!c.use)throw new Error('sem runtime');
    var u=await c.use('user');dl=await c.use('downloads');db=await c.use('db');
    if(u){var me=await u.me();uidv=me.id;
      if(uidv&&db){colPath='data/users/'+uidv;acct.textContent='Conectado como '+(me.email||me.name||'sua conta')+'. Os projetos ficam na sua conta e só você os vê.'}}
  }catch(e){}
  if(ready()){setAcctUi();return}
  db=null;uidv=null;
  try{if(await initFirebase(acct))return}catch(e){}
  acct.textContent='Salvar projetos na conta ainda não está ativado neste endereço. Seu trabalho fica guardado neste navegador.';
  setAcctUi();
}

renderAll();
initCaps();

/* ---------- aparência: tamanho do texto, fonte, tema ---------- */
(function(){
  var FK=KEY+'-ui',ui={fz:1,font:'inter',theme:'auto'};
  try{var r=JSON.parse(localStorage.getItem(FK)||'null');if(r)ui=Object.assign(ui,r)}catch(e){}
  var FONTS={inter:["'Inter'","'Space Grotesk','Inter'"],roboto:["'Roboto'","'Roboto'"],atk:["'Atkinson Hyperlegible'","'Atkinson Hyperlegible'"],lora:["'Lora',Georgia,serif","'Lora',Georgia,serif"],mono:["'JetBrains Mono',ui-monospace,monospace","'JetBrains Mono',ui-monospace,monospace"],sys:["system-ui,-apple-system,'Segoe UI',sans-serif","system-ui,-apple-system,'Segoe UI',sans-serif"]};
  var root=document.documentElement,wrap=document.querySelector('.wrap');
  function apply(){
    ui.fz=Math.max(0.8,Math.min(1.6,ui.fz));
    wrap.style.zoom=ui.fz===1?'':ui.fz;
    var f=FONTS[ui.font]||FONTS.inter;
    root.style.setProperty('--f-body',f[0]+',system-ui,sans-serif');root.style.setProperty('--f-head',f[1]+',system-ui,sans-serif');
    if(ui.theme==='auto')root.removeAttribute('data-theme');else root.setAttribute('data-theme',ui.theme);
    document.getElementById('fontSel').value=ui.font;
    var dark=ui.theme==='dark'||(ui.theme==='auto'&&matchMedia('(prefers-color-scheme:dark)').matches);
    document.getElementById('themeBtn').textContent=(dark?'☾ Escuro':'☀ Claro');
    try{localStorage.setItem(FK,JSON.stringify(ui))}catch(e){}
  }
  document.getElementById('fzUp').onclick=function(){ui.fz=Math.round((ui.fz+0.1)*10)/10;apply()};
  document.getElementById('fzDn').onclick=function(){ui.fz=Math.round((ui.fz-0.1)*10)/10;apply()};
  document.getElementById('fontSel').onchange=function(){ui.font=this.value;apply()};
  document.getElementById('themeBtn').onclick=function(){
    var dark=ui.theme==='dark'||(ui.theme==='auto'&&matchMedia('(prefers-color-scheme:dark)').matches);
    ui.theme=dark?'light':'dark';apply()};
  apply();
})();
})();

/* ---------- tela inteira (some onde o navegador não permite, como no iPhone) ---------- */
(function(){
  var b=document.getElementById('fsBtn'),d=document,r=d.documentElement;
  var req=r.requestFullscreen||r.webkitRequestFullscreen,ex=d.exitFullscreen||d.webkitExitFullscreen;
  if(!b||!req||!ex||!(d.fullscreenEnabled||d.webkitFullscreenEnabled))return;
  function on(){return !!(d.fullscreenElement||d.webkitFullscreenElement)}
  function lab(){b.textContent=on()?'✕ Sair da tela inteira':'⛶ Tela inteira'}
  b.hidden=false;lab();
  b.onclick=function(){var p=on()?ex.call(d):req.call(r);if(p&&p.catch)p.catch(function(){})};
  d.addEventListener('fullscreenchange',lab);d.addEventListener('webkitfullscreenchange',lab);
})();
