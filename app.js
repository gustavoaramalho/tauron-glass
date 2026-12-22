import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.95.0';
import { certificateLogo } from './certificate-logo.js';
import { populateOfficialPdf, verifyOfficialTemplate, certificateFilename } from './certificate-template.js?v=06';
const db=createClient('https://tnusmsfjgkgjwxwqiyyh.supabase.co','sb_publishable_id7KlFjGiUg3ihRmuwN3JQ_7A9Oy7PY',{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:false}});
const el=id=>document.getElementById(id);
el('brand-logo').src=certificateLogo;
const money=n=>Number(n).toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
// Datas são armazenadas em ISO no Supabase e apresentadas em DD/MM/AAAA.
function formatDateBr(value){
 if(!value)return '—';
 const raw=String(value);
 const match=/^(\d{4})-(\d{2})-(\d{2})(?:$|[T ])/.exec(raw);
 return match?match[3]+'/'+match[2]+'/'+match[1]:raw;
}
function parseDateBr(value){
 const match=/^(\d{2})\/(\d{2})\/(\d{4})$/.exec(String(value||'').trim());
 if(!match)return null;
 const day=Number(match[1]),month=Number(match[2]),year=Number(match[3]);
 const date=new Date(Date.UTC(year,month-1,day));
 if(date.getUTCFullYear()!==year||date.getUTCMonth()+1!==month||date.getUTCDate()!==day)return null;
 return match[3]+'-'+match[2]+'-'+match[1];
}
const show=(id,on)=>el(id).classList.toggle('hidden',!on);
const node=(tag,value,cls)=>{const x=document.createElement(tag);x.textContent=String(value??'');if(cls)x.className=cls;return x;};
const surfaces=['comp_frente','comp_traseira','comp_cameras'];
const packages=[['TG01','Frente',['comp_frente']],['TG02','Frente + traseira',['comp_frente','comp_traseira']],['TG03','Frente + câmeras',['comp_frente','comp_cameras']],['TG04','Completo',['comp_frente','comp_traseira','comp_cameras']]];
const courtesyPackages=[['CT01','Frente',['comp_frente']],['CT02','Frente + traseira',['comp_frente','comp_traseira']],['CT03','Frente + câmeras',['comp_frente','comp_cameras']],['CT04','Completo',['comp_frente','comp_traseira','comp_cameras']]];
const isCourtesy=code=>courtesyPackages.some(p=>p[0]===code);
const servicePackageLabel=code=>{const p=courtesyPackages.find(x=>x[0]===code);return p?'Cortesia — '+p[1]:code;};
const fields=['fabricante','modelo','categoria','status',...surfaces,'TG01','TG02','TG03','TG04','area_frente','area_traseira','area_cameras','valor_mercado','fvc','observacoes','fonte'];
const importKeys=['FABRICANTE','MODELO','CATEGORIA','AREA_FRENTE','AREA_TRASEIRA','AREA_CAMERAS','COMP_FRENTE','COMP_TRASEIRA','COMP_CAMERAS','VALOR_MERCADO','FVC','TG01','TG02','TG03','TG04','STATUS','PRECIFICACAO','OBSERVACOES','FONTES'];
const state={models:[],brand:'Todas',query:'',selected:null,admin:false,editing:null,importTarget:null,pending:null,back:'editor',loading:false};
function error(id,message){el(id).textContent=message;show(id,true);}
function clear(id){el(id).textContent='';show(id,false);}
function section(target){for(const name of ['home','catalog','editor','import-panel','review-panel','history-panel','service','service-result','service-history','certificates-panel','management-dashboard','clients-panel','post-sale-panel'])show(name,name===target);window.scrollTo({top:0,behavior:'smooth'});}
function norm(v){return String(v??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toLowerCase();}
function packageState(m,p){if(p[2].some(s=>m[s]===false))return 'Bloqueado por incompatibilidade';if(!m.precos||m.precos[p[0]]==null)return 'Preço não informado';if(p[2].some(s=>m[s]===null))return 'Pendente — requer confirmação no atendimento';return 'Compatível';}
function packageLine(m,p){const row=node('div','','package');const left=node('div','');left.append(node('strong',p[0]+' — '+p[1]));const st=packageState(m,p);left.append(node('small',st,st.startsWith('Bloqueado')?'bad':'muted'));row.append(left);
const val=m.precos?.[p[0]];
const price=val==null?'—':money(val);
if(st.startsWith('Bloqueado'))row.append(node('span',val==null?'—':price+' (teórico)','muted'));else row.append(node('strong',price,'gold'));return row;}
function setActions(){show('admin-actions',state.admin);show('home-dashboard',state.admin);show('home-clients',state.admin);show('home-post-sale',state.admin);}
function renderFilters(){const parent=el('filters');parent.replaceChildren();for(const brand of ['Todas',...new Set(state.models.map(m=>m.fabricante).sort((a,b)=>a.localeCompare(b,'pt-BR')))]){const btn=node('button',brand);btn.type='button';btn.dataset.brand=brand;btn.classList.toggle('active',brand===state.brand);btn.addEventListener('click',()=>{state.brand=brand;state.selected=null;render();});parent.append(btn);}}
function details(){const box=el('details');box.replaceChildren();const m=state.selected;if(!m){show('details',false);return;}show('details',true);box.append(node('h2',m.fabricante+' '+m.modelo));box.append(node('p',m.categoria+' · '+m.status,'muted'));box.append(node('h3','Pacotes e preços'));for(const p of packages)box.append(packageLine(m,p));
if(state.admin){const actions=node('div','','admin-actions');const edit=node('button','Editar aparelho','gold-button');edit.type='button';edit.addEventListener('click',()=>editModel(m));const imp=node('button','Atualizar por importação','outline');imp.type='button';imp.addEventListener('click',()=>openImport(m));const hist=node('button','Histórico','outline');hist.type='button';hist.addEventListener('click',()=>openHistory(m));actions.append(edit,imp,hist);box.append(actions);}
box.scrollIntoView({block:'nearest',behavior:'smooth'});}
function render(){const q=norm(state.query);const result=state.models.filter(m=>(state.brand==='Todas'||m.fabricante===state.brand)&&norm(m.fabricante+' '+m.modelo).includes(q));el('count').textContent=state.models.length;const list=el('model-list');list.replaceChildren();
for(const m of result){const btn=node('button','','model');btn.type='button';btn.append(node('span',m.fabricante+' '+m.modelo),node('span','›','gold'));btn.addEventListener('click',()=>{state.selected=m;details();});list.append(btn);}
if(!result.length)list.append(node('p','Nenhum aparelho encontrado','muted'));details();renderFilters();}
async function loadCatalog(){clear('data-error');el('connection').textContent='Consultando Supabase…';const {data,error:err}=await db.from('catalogo_aparelhos_app').select('*').order('fabricante').order('modelo');
if(err){error('data-error','Falha ao consultar Supabase: '+err.message);el('connection').textContent='Erro de conexão';return false;}
state.models=data||[];state.models.sort((a,b)=>(a.fabricante+' '+a.modelo).localeCompare(b.fabricante+' '+b.modelo,'pt-BR',{numeric:true}));state.selected=null;el('connection').textContent='Consulta realizada no Supabase';render();return true;}
function clearForm(){el('model-form').reset();for(const name of fields){const x=el('model-form').elements.namedItem(name);if(x)x.value=x.tagName==='SELECT'?x.options[0].value:'';}}
function fillForm(m){const form=el('model-form');for(const name of fields){const item=form.elements.namedItem(name);if(!item)continue;let v=packages.some(p=>p[0]===name)?m.precos?.[name]:m[name];if(surfaces.includes(name))v=v===true?'true':v===false?'false':'';item.value=v??'';}}
function openEditor(m=null){if(!state.admin)return;state.editing=m;state.importTarget=null;clearForm();if(m)fillForm(m);else{const form=el('model-form');form.elements.namedItem('comp_frente').value='true';form.elements.namedItem('comp_cameras').value='true';form.elements.namedItem('comp_traseira').value='';}el('editor-title').textContent=m?'Editar — '+m.fabricante+' '+m.modelo:'Cadastrar aparelho';show('new-model-methods',!m);clear('form-error');section('editor');}
function editModel(m){openEditor(m);}
function openImport(target=null){if(!state.admin)return;state.importTarget=target;state.editing=target;el('import-title').textContent=target?'Atualizar por importação — '+target.fabricante+' '+target.modelo:'Importar precificação';el('import-text').value='';clear('import-error');section('import-panel');}
function numberInput(value,key,dp,zeroAllowed=false){const raw=String(value??'').trim();if(!raw)return null;const rx=dp===4?/^\d+(?:[.,]\d{1,4})?$/:/^\d+(?:[.,]\d{1,2})?$/;if(!rx.test(raw))throw Error('Número inválido em '+key+'. Use ponto ou vírgula, sem separador de milhares.');const n=Number(raw.replace(',','.'));if(!Number.isFinite(n)||n<0||(n===0&&!zeroAllowed))throw Error('Valor deve ser positivo: '+key);return n;}
function boolInput(s,key){const raw=String(s??'').trim().toUpperCase();if(!raw||raw==='PENDENTE')return null;if(raw==='SIM'||raw==='TRUE')return true;if(raw==='NAO'||raw==='NÃO'||raw==='FALSE')return false;throw Error('Compatibilidade inválida: '+key);}
function makeData(form){const v=name=>form.elements.namedItem(name)?.value??'';const d={fabricante:v('fabricante').trim(),modelo:v('modelo').trim(),categoria:v('categoria'),status:v('status'),observacoes:v('observacoes').trim(),fonte:v('fonte').trim(),versao_precificacao:state.editing?state.editing.versao_precificacao??null:'V04',precos:{}};
for(const name of surfaces)d[name]=boolInput(v(name),name);
for(const name of ['area_frente','area_traseira','area_cameras'])d[name]=numberInput(v(name),name,4,name==='area_cameras'&&d.comp_cameras===false);
for(const name of ['valor_mercado','fvc'])d[name]=numberInput(v(name),name,2);
for(const name of ['TG01','TG02','TG03','TG04']){const n=numberInput(v(name),name,2);if(n!==null)d.precos[name]=n;}
return d;}
const minimumPackagePrice=d=>d.categoria==='Relógio'&&d.fabricante.trim().toLowerCase()==='apple'&&['watch ultra 3','apple watch ultra 3'].includes(d.modelo.trim().toLowerCase())?120:150;
function validateData(d,target=null,origin='manual'){if(d.fabricante.length<2||d.modelo.length<2)throw Error('Informe fabricante e modelo.');if(!['Smartphone','Tablet','Relógio','Controle de drone'].includes(d.categoria))throw Error('Categoria inválida.');if(!['Validado','Provisório','Pendente'].includes(d.status))throw Error('Status inválido.');if(d.comp_frente===false)throw Error('Todos os pacotes exigem frente: modelo sem pacote aplicável.');for(const p of packages){const n=d.precos[p[0]];const blocked=p[2].some(s=>d[s]===false);if(!blocked&&n==null)throw Error('Informe o preço de '+p[0]+' ou marque a superfície incompatível.');if(n!=null&&(n<minimumPackagePrice(d)||n>450))throw Error('Preço fora do intervalo permitido em '+p[0]+' (R$ '+minimumPackagePrice(d)+' a R$ 450).');}
if(d.status==='Validado'&&surfaces.some(s=>d[s]===null))throw Error('Modelo validado não pode ter compatibilidade pendente.');if(d.fvc!==null&&![.4,.5,.6,.7,.8,.9,1,1.2,1.4].includes(d.fvc))throw Error('FVC fora das faixas aprovadas.');
if(state.models.some(m=>norm(m.fabricante)===norm(d.fabricante)&&norm(m.modelo)===norm(d.modelo)&&m.id!==(target?.id??null)))throw Error('Este aparelho já está cadastrado. Use a opção Editar.');
if(d.versao_precificacao==='V04'&&d.valor_mercado!==null&&(!target||d.valor_mercado!==Number(target.valor_mercado)||d.fvc!==Number(target.fvc)||['TG01','TG02','TG03','TG04'].some(k=>(d.precos[k]??null)!==(target.precos?.[k]==null?null:Number(target.precos[k]))))){
 const obs=d.observacoes||'';
 const met=obs.match(/(?:^|;\s*)CRITERIO_MERCADO=([A-Z_0-9]+)/)?.[1];
 const data=obs.match(/(?:^|;\s*)PESQUISA_DATA=(\d{4}-\d{2}-\d{2})/)?.[1];
 const urls=(d.fonte.match(/https?:\/\/[^\s;]+/g)||[]);
 if(!data)throw Error('V04 exige PESQUISA_DATA=AAAA-MM-DD em OBSERVACOES.');
 if(!met)throw Error('V04 exige CRITERIO_MERCADO em OBSERVACOES.');
 if(met==='MEDIANA_3'&&urls.length<3)throw Error('MEDIANA_3 exige ao menos três links de ofertas verificadas.');
 if(met==='MEDIA_AUTORIZADA_2'&&urls.length<2)throw Error('MEDIA_AUTORIZADA_2 exige ao menos dois links de ofertas verificadas.');
 if(!['MEDIANA_3','MEDIA_AUTORIZADA_2','VALOR_FIXADO_AUTORIZADO'].includes(met))throw Error('Critério de mercado V04 desconhecido.');
 if(met!=='MEDIANA_3'&&(!obs.includes('EXCECAO_AUTORIZADA=SIM')||!obs.includes('JUSTIFICATIVA=')))throw Error('Exceção exige aprovação expressa e justificativa em OBSERVACOES.');
}
}
function parseImport(text){const lines=text.trim().split(/\r?\n/).map(x=>x.trim()).filter(Boolean);if(lines[0]!=='TAURON_IMPORT_V1'||lines.at(-1)!=='FIM_TAURON_IMPORT')throw Error('Bloco TAURON_IMPORT_V1 inválido. Verifique início e fim.');if(lines.length!==importKeys.length+2)throw Error('O bloco deve conter exatamente as 19 chaves obrigatórias.');
const raw={};for(const line of lines.slice(1,-1)){const pos=line.indexOf('=');if(pos<1)throw Error('Linha sem CHAVE=VALOR.');const key=line.slice(0,pos).trim();if(!importKeys.includes(key)||Object.hasOwn(raw,key))throw Error('Chave desconhecida ou duplicada: '+key);raw[key]=line.slice(pos+1).trim();}
for(const key of importKeys)if(!Object.hasOwn(raw,key))throw Error('Campo ausente: '+key);
const categories=['Smartphone','Tablet','Relógio','Controle de drone'];const cat=categories.find(x=>norm(x)===norm(raw.CATEGORIA));const statuses={VALIDADO:'Validado',PROVISORIO:'Provisório',PENDENTE:'Pendente'};const st=statuses[norm(raw.STATUS).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase()];
const d={fabricante:raw.FABRICANTE,modelo:raw.MODELO,categoria:cat,status:st,comp_frente:boolInput(raw.COMP_FRENTE,'COMP_FRENTE'),comp_traseira:boolInput(raw.COMP_TRASEIRA,'COMP_TRASEIRA'),comp_cameras:boolInput(raw.COMP_CAMERAS,'COMP_CAMERAS'),area_frente:numberInput(raw.AREA_FRENTE,'AREA_FRENTE',4),area_traseira:numberInput(raw.AREA_TRASEIRA,'AREA_TRASEIRA',4),area_cameras:numberInput(raw.AREA_CAMERAS,'AREA_CAMERAS',4,raw.COMP_CAMERAS.trim().toUpperCase()==='NAO'||raw.COMP_CAMERAS.trim().toUpperCase()==='NÃO'||raw.COMP_CAMERAS.trim().toUpperCase()==='FALSE'),valor_mercado:numberInput(raw.VALOR_MERCADO,'VALOR_MERCADO',2),fvc:numberInput(raw.FVC,'FVC',2),versao_precificacao:raw.PRECIFICACAO,observacoes:raw.OBSERVACOES,fonte:raw.FONTES,precos:{}};
for(const k of ['TG01','TG02','TG03','TG04']){const n=numberInput(raw[k],k,2);if(n!==null)d.precos[k]=n;}
if(!['V03','V04'].includes(d.versao_precificacao))throw Error('Versão inválida. Use V03 ou V04.');if(!d.categoria||!d.status)throw Error('Categoria ou status inválido.');return d;}
function reviewData(d,target,origin){state.pending={d,target,origin};state.back=origin==='manual'?'editor':'import-panel';clear('save-error');el('confirm-save').checked=false;el('save-model').disabled=true;const box=el('review-data');box.replaceChildren();
const line=(key,value)=>{const row=node('div','','review-row');row.append(node('span',key,'muted'),node('strong',value));box.append(row);};
line('Operação',target?'EDITAR aparelho existente':'CADASTRAR novo aparelho');line('Aparelho',d.fabricante+' '+d.modelo);line('Categoria',d.categoria);line('Status',d.status);line('Regras',d.versao_precificacao??'Não informada');
for(const [key,name] of [['comp_frente','Frente'],['comp_traseira','Traseira'],['comp_cameras','Câmeras']])line('Compatibilidade '+name,d[key]===null?'Pendente':d[key]?'Compatível':'Incompatível');
for(const p of packages)line(p[0]+' — '+p[1],d.precos[p[0]]===undefined?'—':money(d.precos[p[0]])+(p[2].some(s=>d[s]===false)?' (teórico/bloqueado)':''));
for(const k of ['area_frente','area_traseira','area_cameras'])line(k,d[k]===null?'Não informada':d[k]+' cm²');
line('Valor de mercado',d.valor_mercado===null?'Não informado':money(d.valor_mercado));line('FVC',d.fvc===null?'Não informado':d.fvc);
if(target){line('Versão atual no banco',target.versao_registro);const changes=Object.keys(d).filter(k=>JSON.stringify(d[k]??null)!==JSON.stringify((k==='precos'?target.precos:target[k])??null));line('Campos alterados',changes.join(', ')||'Nenhum');}
if(d.observacoes)line('Observações',d.observacoes);if(d.fonte)line('Fontes',d.fonte);
section('review-panel');}
async function save(){if(state.loading||!state.pending||!el('confirm-save').checked)return;state.loading=true;el('save-model').disabled=true;clear('save-error');const {d,target}=state.pending;
const {data,error:err}=await db.rpc('salvar_modelo_tauron',{p_dados:d,p_id:target?.id??null,p_versao:target?.versao_registro??null});
state.loading=false;if(err){error('save-error','Gravação recusada: '+err.message);el('save-model').disabled=false;return;}
state.pending=null;state.editing=null;state.importTarget=null;const ok=await loadCatalog();if(ok){state.query='';el('search').value='';state.brand='Todas';state.selected=state.models.find(m=>m.id===data?.id)||null;render();section('catalog');el('connection').textContent='Salvo no Supabase: '+(data?.modelo??d.modelo);}}
async function openHistory(m){clear('data-error');el('history-list').replaceChildren();const {data,error:err}=await db.from('historico_modelos_app').select('acao,operador_id,antes,depois,registrado_em').eq('modelo_id',m.id).order('registrado_em',{ascending:false}).limit(40);
if(err){error('data-error','Histórico indisponível: '+err.message);return;}
el('history-list').append(node('h3',m.fabricante+' '+m.modelo));if(!data?.length)el('history-list').append(node('p','Sem alterações registradas após a implantação deste controle.','muted'));for(const x of data||[]){const card=node('div','','history-card');const time=new Date(x.registrado_em).toLocaleString('pt-BR');card.append(node('strong',(x.acao==='CRIAR'?'Cadastro':'Edição')+' · '+time));const before=x.antes||{},after=x.depois||{};const changed=Object.keys(after).filter(k=>JSON.stringify(before[k])!==JSON.stringify(after[k])).filter(k=>!['alterado_em','versao_registro'].includes(k));card.append(node('p','Campos: '+(changed.join(', ')||'nenhum'),'muted'));el('history-list').append(card);}const {data:precificacoes,error:historicoErro}=await db.rpc('listar_historico_precificacao_tauron',{p_modelo_id:m.id});
if(historicoErro){el('history-list').append(node('p','Histórico comercial: '+historicoErro.message,'muted'));}
else {el('history-list').append(node('h3','Histórico de precificações'));
 if(!precificacoes?.length)el('history-list').append(node('p','Nenhuma nova revisão de precificação registrada após a ativação deste controle. Os dados anteriores seguem no histórico de edições.','muted'));
 for(const h of precificacoes||[]){const card=node('div','','history-card');
 const dt=h.pesquisa_em?formatDateBr(h.pesquisa_em):'Não informada';
 card.append(node('strong',(h.tipo_evento==='CADASTRO'?'Cadastro':'Revisão')+' · '+new Date(h.registrado_em).toLocaleString('pt-BR')));
 card.append(node('p','Pesquisa: '+dt+' · Método: '+String(h.criterio_mercado||'NAO_INFORMADO').replaceAll('_',' ')+' · Valor de mercado: '+(h.valor_mercado==null?'Não informado':money(h.valor_mercado))+' · FVC: '+(h.fvc??'—')));
 const ps=h.precos||{};card.append(node('p',['TG01','TG02','TG03','TG04'].map(k=>k+' '+(ps[k]==null?'—':money(ps[k]))).join(' | ')));
 if(h.fontes)card.append(node('p','Fontes: '+h.fontes,'muted'));
 if(h.observacoes)card.append(node('p','Observações: '+h.observacoes,'muted'));
 el('history-list').append(card);
 }}
section('history-panel');}
async function updateSession(){const {data,error:err}=await db.auth.getSession();if(err)error('login-error',err.message);const logged=!!data?.session;show('signin',!logged);show('workspace',logged);show('logout',logged);if(!logged){state.admin=false;return;}
const {data:profile,error:pErr}=await db.from('meu_perfil_tauron_app').select('perfil,ativo').maybeSingle();state.admin=!pErr&&profile?.ativo===true&&profile?.perfil==='administrador';setActions();if(!pErr&&!profile)error('data-error','Conta autenticada, mas ainda não autorizada para acessar o catálogo.');await loadCatalog();section('home');}
el('login-form').addEventListener('submit',async e=>{e.preventDefault();clear('login-error');el('login-submit').disabled=true;const {error:err}=await db.auth.signInWithPassword({email:el('email').value.trim(),password:el('password').value});el('login-submit').disabled=false;el('password').value='';if(err){error('login-error','Falha no login: '+err.message);return;}await updateSession();});
el('logout').addEventListener('click',async()=>{await db.auth.signOut();state.models=[];state.admin=false;certShareCache.files.clear();certShareCache.pending.clear();certState.selected=null;certState.result=null;clientState.request++;clientState.selected=null;clientState.detail=null;clientState.pending=null;el('clients-list').replaceChildren();el('clients-search').value='';postSaleState.request++;postSaleState.data=null;postSaleState.selected=null;el('post-sale-list').replaceChildren();await updateSession();});
el('refresh').addEventListener('click',async()=>{await loadCatalog();section('home');});
el('search').addEventListener('input',e=>{state.query=e.target.value;state.selected=null;render();});
el('new-model').addEventListener('click',()=>openEditor());
el('import-model').addEventListener('click',()=>openImport());
el('manual-entry').addEventListener('click',()=>el('model-form').elements.namedItem('fabricante').focus());
el('editor-back').addEventListener('click',()=>section('catalog'));
el('import-back').addEventListener('click',()=>{if(state.importTarget)section('catalog');else openEditor();});
el('history-back').addEventListener('click',()=>section('catalog'));
el('model-form').addEventListener('submit',e=>{e.preventDefault();clear('form-error');try{const d=makeData(e.target);validateData(d,state.editing);reviewData(d,state.editing,'manual');}catch(x){error('form-error',x.message);}});
el('validate-import').addEventListener('click',()=>{clear('import-error');try{const d=parseImport(el('import-text').value);if(state.importTarget&&(norm(d.fabricante)!==norm(state.importTarget.fabricante)||norm(d.modelo)!==norm(state.importTarget.modelo)))throw Error('O bloco importado não corresponde ao aparelho selecionado para atualização.');validateData(d,state.importTarget,'import');reviewData(d,state.importTarget,'import');}catch(x){error('import-error',x.message);}});
el('review-back').addEventListener('click',()=>section(state.back));
el('confirm-save').addEventListener('change',e=>{el('save-model').disabled=!e.target.checked||state.loading;});
el('save-model').addEventListener('click',save);
updateSession().catch(e=>error('login-error',String(e?.message||e)));



/* V0.4 — Atendimento de homologação: confirmação explícita e gravação atômica */
const intake={step:1,model:null,package:null,table:0,final:0,cost:null,saving:false,brand:'Todas'};
const serviceElements={};
function currencyField(n){return Number(n).toFixed(2);}
function nvalue(raw){const v=String(raw??'').trim().replace(',','.');if(!/^\d+(?:\.\d{1,2})?$/.test(v))return NaN;return Number(v);}
function intakeError(msg){error('service-error',msg);el('service-error').scrollIntoView({block:'nearest'});}
function clearIntakeError(){clear('service-error');}
function selectedPackage(){return [...packages,...courtesyPackages].find(p=>p[0]===intake.package);}
function packageCost(m,p){if(!m||!p)return null;let sum=0;for(const surf of p[2]){const field={comp_frente:'area_frente',comp_traseira:'area_traseira',comp_cameras:'area_cameras'}[surf];const n=m[field]===null||m[field]===undefined?NaN:Number(m[field]);if(!Number.isFinite(n)||n<0)return null;sum+=n;}return Math.round((sum*15/197.1546+Number.EPSILON)*100)/100;}
function serviceDateBounds(){
 const today=new Date().toLocaleDateString('sv-SE',{timeZone:'America/Cuiaba'});
 const [year,month,day]=today.split('-').map(Number);
 const first=new Date(Date.UTC(year,month-1,1));first.setUTCMonth(first.getUTCMonth()-6);
 const lastDay=new Date(Date.UTC(first.getUTCFullYear(),first.getUTCMonth()+1,0)).getUTCDate();
 first.setUTCDate(Math.min(day,lastDay));
 return {min:first.toISOString().slice(0,10),max:today};
}
function intakeStart(){if(!state.admin){error('data-error','Somente administradores podem registrar atendimentos.');return;}
for(const id of ['service-search','service-final-price','service-discount-amount','service-discount-pct','service-customer','service-phone','service-email','service-id-value','service-color','service-characteristics','service-notes'])el(id).value='';
for(const id of ['service-id-verified','service-final-confirm'])el(id).checked=false;
el('service-id-type').value='';for(const r of document.querySelectorAll('input[name=service-consent]'))r.checked=false;
el('service-consent-origin').value='outro';const bounds=serviceDateBounds();el('service-date').value=formatDateBr(bounds.max);
intake.step=1;intake.model=null;intake.package=null;intake.table=0;intake.final=0;intake.cost=null;intake.saving=false;intake.brand='Todas';
show('service-identifier-row',false);show('service-verify-row',false);clearIntakeError();intakeSearch();intakeStep(1);}
function renderIntakeBrandFilters(){
 const group=el('service-brand-filters');group.replaceChildren();
 const brands=['Todas',...new Set(state.models.map(m=>m.fabricante).filter(Boolean).sort((a,b)=>a.localeCompare(b,'pt-BR')))];
 if(!brands.includes(intake.brand))intake.brand='Todas';
 for(const brand of brands){
  const btn=node('button',brand);
  btn.type='button';
  btn.classList.toggle('active',brand===intake.brand);
  btn.setAttribute('aria-pressed',String(brand===intake.brand));
  btn.addEventListener('click',()=>{intake.brand=brand;intakeSearch();});
  group.append(btn);
 }
}
function intakeSearch(){
 const box=el('service-models');box.replaceChildren();
 renderIntakeBrandFilters();
 const q=norm(el('service-search').value);
 const matching=state.models.filter(m=>(intake.brand==='Todas'||m.fabricante===intake.brand)&&norm(m.fabricante+' '+m.modelo).includes(q));
 el('service-model-count').textContent=matching.length===1?'1 aparelho encontrado':matching.length+' aparelhos encontrados';
 for(const m of matching){
  const btn=node('button',m.fabricante+' '+m.modelo,'service-option');
  btn.type='button';
  btn.addEventListener('click',()=>{intake.model=m;intake.package=null;intakeStep(2);});
  box.append(btn);
 }
 if(matching.length===0){
  box.append(node('p',q||intake.brand!=='Todas'?'Nenhum aparelho corresponde aos filtros selecionados.':'Nenhum aparelho cadastrado. Cadastre-o em Aparelhos e preços antes do atendimento.','muted'));
 }
}
function intakeSelectPackage(p,price){
 intake.package=p[0];intake.table=Number(price);intake.final=Number(price);intake.cost=packageCost(intake.model,p);
 el('service-final-price').value=currencyField(price);updateNegotiation('final');intakeStep(3);
}
function intakePackages(){
 const box=el('service-packages');box.replaceChildren();
 el('service-model-selected').textContent=intake.model.fabricante+' '+intake.model.modelo;
 for(const p of packages){
  const blocked=p[2].some(k=>intake.model[k]===false);
  const price=intake.model.precos?.[p[0]];const noPrice=price===null||price===undefined;
  const b=node('button','','service-option');b.type='button';b.disabled=blocked||noPrice;
  const desc=blocked?'Bloqueado por incompatibilidade':noPrice?'Preço não informado':p[2].some(k=>intake.model[k]===null)?'Compatibilidade pendente — exige confirmação técnica':'Compatível';
  b.append(node('strong',p[0]+' — '+p[1]),node('span',blocked?'Bloqueado'+(noPrice?'':' (teórico: '+money(price)+')'):noPrice?'Indisponível':money(price),'gold'),node('small',desc,'muted'));
  b.addEventListener('click',()=>intakeSelectPackage(p,price));box.append(b);
 }
 const free=node('button','','service-option');free.type='button';
 const first=courtesyPackages[0];
 const available=!first[2].some(k=>intake.model[k]===false);
 free.disabled=!available;
 free.append(node('strong','Cortesia'),node('span',money(0),'gold'),node('small','Gratuita — escolha a cobertura na etapa de Preço','muted'));
 free.addEventListener('click',()=>intakeSelectPackage(first,0));
 box.append(free);
}
function updateNegotiation(changed){if(!intake.package)return;const table=intake.table;if(isCourtesy(intake.package)){intake.final=0;el('service-final-price').value='0.00';el('service-discount-amount').value='0.00';el('service-discount-pct').value='0.00';return;}let final;
if(changed==='amount'){const discount=nvalue(el('service-discount-amount').value);if(!Number.isFinite(discount))return;final=Math.round((table-discount)*100)/100;}
else if(changed==='percent'){const pct=nvalue(el('service-discount-pct').value);if(!Number.isFinite(pct))return;final=Math.round((table*(1-pct/100))*100)/100;}
else {final=nvalue(el('service-final-price').value);if(!Number.isFinite(final))return;}
if(final<0||final>table)return;intake.final=final;el('service-final-price').value=currencyField(final);el('service-discount-amount').value=currencyField(table-final);el('service-discount-pct').value=currencyField(table?(table-final)*100/table:0);}
function intakeNegotiation(){
 const p=selectedPackage();
 const free=isCourtesy(intake.package);
 const group=el('service-courtesy-scope');
 show('service-courtesy-scope',free);
 if(free){
  const select=el('service-courtesy-select');select.replaceChildren();
  for(const option of courtesyPackages){
   const item=node('option',option[1]);item.value=option[0];item.disabled=option[2].some(k=>intake.model[k]===false);
   select.append(item);
  }
  select.value=intake.package;
 }
 el('service-package-selected').textContent=intake.model.fabricante+' '+intake.model.modelo+' · '+(free?'Cortesia — ':'')+p[1];
el('service-table-price').value=money(intake.table);el('service-final-price').value=currencyField(intake.final);
for(const id of ['service-final-price','service-discount-amount','service-discount-pct'])el(id).readOnly=free;
updateNegotiation('final');const pending=p[2].some(k=>intake.model[k]===null);show('service-compat-warning',pending);el('service-cost-estimate').textContent=intake.cost===null?'Custo dos insumos: pendente (faltam áreas deste pacote). Não será possível concluir o serviço até cadastrar as áreas.':'Custo estimado dos insumos: '+money(intake.cost)+' (o Supabase calculará novamente ao salvar).';}
function intakeId(){const entered=!!el('service-id-type').value;show('service-identifier-row',entered);show('service-verify-row',entered);if(!entered){el('service-id-value').value='';el('service-id-verified').checked=false;}}
function intakeConsent(){/* Consentimento explícito continua obrigatório; origem não é solicitada ao cliente. */}
function imeiValid(s){if(!/^\d{15}$/.test(s))return false;let sum=0;for(let i=0;i<15;i++){let x=Number(s[i]);if(i%2===1){x*=2;if(x>9)x-=9;}sum+=x;}return sum%10===0;}
function intakeValidate(step){clearIntakeError();
if(step===1&&!intake.model)throw Error('Selecione um modelo.');if(step===2&&!intake.package)throw Error('Selecione um pacote.');
if(step===3){const amt=nvalue(el('service-final-price').value);if(!Number.isFinite(amt)||(isCourtesy(intake.package)?amt!==0:amt<=0||amt>intake.table))throw Error(isCourtesy(intake.package)?'Cortesia deve ter valor R$ 0,00.':'Valor final deve ser maior que zero e não pode ultrapassar a tabela.');
intake.final=amt;
if(selectedPackage()[2].some(k=>intake.model[k]===false))throw Error('Pacote contém superfície incompatível.');
if(intake.cost===null)throw Error('Custo de insumos pendente: cadastre as áreas das superfícies para prosseguir.');}
if(step===4){const name=el('service-customer').value.trim(),phone=el('service-phone').value.trim();
if(name.length<3)throw Error('Informe o nome completo do cliente.');if(phone.replace(/\D/g,'').length<10)throw Error('Informe telefone válido.');
const email=el('service-email').value.trim();if(email&&(email.length>254||!/^[^\s@]+@[^\s@]+\.[a-zA-Z]{2,}$/.test(email)))throw Error('Informe um e-mail válido ou deixe o campo opcional vazio.');
const typ=el('service-id-type').value,v=el('service-id-value').value.trim();
if(typ&&(!v||!el('service-id-verified').checked))throw Error('Confira fisicamente o identificador informado.');if(typ==='IMEI'&&!imeiValid(v))throw Error('IMEI deve conter 15 dígitos e passar pela validação.');
if(!document.querySelector('input[name=service-consent]:checked'))throw Error('Registre SIM ou NÃO para a autorização de pós-venda.');}
}
function intakeReview(){const box=el('service-review');box.replaceChildren();const add=(k,v)=>{const row=node('div','','review-row');row.append(node('span',k,'muted'),node('strong',v));box.append(row);};
const consent=document.querySelector('input[name=service-consent]:checked')?.value==='true';
add('Aparelho',intake.model.fabricante+' '+intake.model.modelo);add('Pacote',isCourtesy(intake.package)?'Cortesia — '+selectedPackage()[1]:intake.package);add('Tabela',money(intake.table));add('Valor negociado',money(intake.final));add('Desconto',money(intake.table-intake.final));
add('Compatibilidade técnica',selectedPackage()[2].some(k=>intake.model[k]===null)?'Pendente no catálogo — confirmar tecnicamente ao concluir':'Compatível conforme cadastro');
add('Insumos',intake.cost===null?'Pendente':money(intake.cost));
add('Cliente',el('service-customer').value.trim());add('Telefone',el('service-phone').value.trim());add('E-mail',el('service-email').value.trim()||'Não informado');add('Identificador',el('service-id-type').value?(el('service-id-type').value+': '+el('service-id-value').value.trim()):'Não informado');
add('Cor',el('service-color').value.trim()||'Não informada');add('Características',el('service-characteristics').value.trim()||'Não informadas');add('Pós-venda',consent?'Autorizado':'Não autorizado');add('Data da aplicação',el('service-date').value.trim());add('Responsável técnico','Gustavo Ramalho');}
function intakeStep(n){intake.step=n;clearIntakeError();section('service');for(let i=1;i<=5;i++)show('service-step-'+i,i===n);
const steps=el('service-steps');steps.replaceChildren();const labels=['Aparelho','Pacote','Preço','Cliente','Conclusão'];for(let i=1;i<=5;i++){const pill=node('span',i+' '+labels[i-1],i===n?'current':i<n?'done':'');steps.append(pill);}
show('service-prev',n>1);show('service-next',n!==5&&n!==1&&n!==2);show('service-save',n===5);if(n===2)intakePackages();if(n===3)intakeNegotiation();if(n===5)intakeReview();}
function intakeNext(){try{intakeValidate(intake.step);if(intake.step===3)intakeStep(4);else if(intake.step===4)intakeStep(5);}catch(e){intakeError(e.message);}}
async function intakeSave(){if(intake.saving)return;try{intakeValidate(3);intakeValidate(4);if(!el('service-final-confirm').checked)throw Error('Marque a autorização final para gravar.');if(!el('service-date').value.trim())throw Error('Informe a data de aplicação.');
const isoServiceDate=parseDateBr(el('service-date').value);if(!isoServiceDate)throw Error('Data inválida. Utilize DD/MM/AAAA.');
const dateBounds=serviceDateBounds();if(isoServiceDate<dateBounds.min||isoServiceDate>dateBounds.max)throw Error('Data fora do prazo: informe uma aplicação entre '+formatDateBr(dateBounds.min)+' e '+formatDateBr(dateBounds.max)+' (últimos 6 meses).');
const t=el('service-id-type').value;const permission=document.querySelector('input[name=service-consent]:checked').value==='true';const dto={
modelo_id:intake.model.id,pacote:intake.package,data_aplicacao:isoServiceDate,valor_cobrado:intake.final,
nome:el('service-customer').value.trim(),telefone:el('service-phone').value.trim(),email:el('service-email').value.trim().toLowerCase()||null,tipo_identificador:t||null,identificador:t?el('service-id-value').value.trim():null,
identificador_verificado:!!t&&el('service-id-verified').checked,cor:el('service-color').value.trim()||null,
caracteristicas:el('service-characteristics').value.trim()||null,autoriza_pos_venda:permission,
origem_autorizacao:permission?el('service-consent-origin').value:null,execucao_confirmada:true,
// A confirmação final existente contempla explicitamente valor, desconto e compatibilidade técnica.
// Não presumir essas aprovações na etapa de negociação: somente registrar após o operador confirmar a etapa 5.
desconto_autorizado:intake.final<intake.table&&el('service-final-confirm').checked,
compatibilidade_confirmada:selectedPackage()[2].some(k=>intake.model[k]===null)&&el('service-final-confirm').checked,
complemento_confirmado:false,observacoes:el('service-notes').value.trim()
};intake.saving=true;el('service-save').disabled=true;clearIntakeError();
const {data,error:err}=await db.rpc('registrar_atendimento_tauron',{p:dto});
if(err)throw Error('Registro recusado pelo Supabase: '+err.message);
const box=el('service-result-data');box.replaceChildren();const add=(k,v)=>{const row=node('div','','review-row');row.append(node('span',k,'muted'),node('strong',v));box.append(row);};
add('Número do certificado',data.numero_certificado);add('Aparelho',intake.model.fabricante+' '+intake.model.modelo);add('Pacote',isCourtesy(intake.package)?'Cortesia — '+selectedPackage()[1]:intake.package);add('Valor',money(data.valor_cobrado));add('Insumos',data.custo_insumos==null?'Pendente':money(data.custo_insumos));add('Data da aplicação',formatDateBr(data.data_aplicacao));add('Garantia até',formatDateBr(data.garantia_ate));section('service-result');await fetchResultCertificate(data.servico_id);
}catch(e){intakeError(e.message);}finally{intake.saving=false;el('service-save').disabled=false;}}
el('new-service').addEventListener('click',intakeStart);
el('service-home').addEventListener('click',()=>{
  if(intake.saving){intakeError('O atendimento está sendo registrado. Aguarde a confirmação do resultado antes de sair.');return;}
  // Retorno direto ao menu; dados não confirmados não são gravados no Supabase.
  intake.step=1;intake.model=null;intake.package=null;clearIntakeError();
  section('home');
});
el('service-search').addEventListener('input',intakeSearch);
el('service-courtesy-select').addEventListener('change',()=>{
 const p=courtesyPackages.find(x=>x[0]===el('service-courtesy-select').value);
 if(!p||p[2].some(k=>intake.model[k]===false)){intakeError('Cobertura não compatível com o aparelho.');return;}
 intake.package=p[0];intake.table=0;intake.final=0;intake.cost=packageCost(intake.model,p);
 intakeNegotiation();
});
el('service-final-price').addEventListener('change',()=>updateNegotiation('final'));
el('service-discount-amount').addEventListener('change',()=>updateNegotiation('amount'));
el('service-discount-pct').addEventListener('change',()=>updateNegotiation('percent'));
el('service-id-type').addEventListener('change',intakeId);
for(const radio of document.querySelectorAll('input[name=service-consent]'))radio.addEventListener('change',intakeConsent);
el('service-prev').addEventListener('click',()=>intakeStep(intake.step-1));
el('service-next').addEventListener('click',intakeNext);
el('service-save').addEventListener('click',intakeSave);
el('service-result-home').addEventListener('click',()=>section('home'));
el('home-service').addEventListener('click',intakeStart);
el('home-catalog').addEventListener('click',()=>section('catalog'));
el('home-history').addEventListener('click',loadServiceHistory);
el('catalog-home').addEventListener('click',()=>section('home'));
el('history-home').addEventListener('click',()=>section('home'));
el('history-refresh').addEventListener('click',loadServiceHistory);



/* Historico: cancelamento logico, sem apagar certificados ou reutilizar numeros */
const serviceHistoryState={entries:[],selected:null,saving:false,cleanupTarget:null,cleanupPreview:null,cleaning:false};
const hNode=(tag,text,cls)=>node(tag,text,cls);
async function loadServiceHistory(){
  if(!state.admin){error('data-error','Somente administrador pode consultar historico.');return;}
  clear('history-message');clear('history-success');show('cancel-box',false);show('cleanup-box',false);section('service-history');
  const container=el('service-history-list');container.replaceChildren();
  container.append(hNode('p','Consultando atendimentos no Supabase…','muted'));
  const {data,error:err}=await db.from('historico_atendimentos_tauron').select('*').order('criado_em',{ascending:false}).limit(150);
  if(err){error('history-message','Não foi possível consultar o histórico: '+err.message);container.replaceChildren();return;}
  serviceHistoryState.entries=data||[];
  const {data:ind,error:ierr}=await db.from('indicadores_atendimentos_tauron').select('*').maybeSingle();
  const summary=el('history-summary');summary.replaceChildren();
  if(ierr){summary.append(hNode('span','Indicadores temporariamente indisponíveis','muted'));}
  else if(ind){summary.append(hNode('strong',String(ind.atendimentos_ativos)+' ativos'));
    summary.append(hNode('span',String(ind.atendimentos_cancelados)+' cancelados · Faturamento válido: '+money(ind.faturamento_ativo||0),'muted'));}
  container.replaceChildren();
  if(!serviceHistoryState.entries.length){container.append(hNode('p','Nenhum atendimento encontrado.','muted'));return;}
  for(const item of serviceHistoryState.entries){
    const card=hNode('div','','history-service-card');
    const top=hNode('div','','history-line');top.append(hNode('strong',item.certificado_numero||'Sem número'),hNode('span',item.situacao==='CANCELADO'?'Cancelado':'Ativo',item.situacao==='CANCELADO'?'cancelled-label':'active-label'));card.append(top);
    card.append(hNode('p',item.fabricante+' '+item.modelo+' · '+servicePackageLabel(item.pacote),'gold'));
    card.append(hNode('p',item.cliente_nome+' · '+formatDateBr(item.data_aplicacao),'muted'));
    card.append(hNode('p','Valor: '+money(item.valor_cobrado),'muted'));
    if(item.situacao==='CANCELADO'){
      card.append(hNode('p',item.certificado_excluido?'Certificado excluído do Supabase; número reservado.':'Certificado requer verificação.','muted'));
      card.append(hNode('p','Motivo: '+(item.motivo_cancelamento||'Não informado'),'muted'));
      if(false && item.certificado_excluido){
        const cleanBtn=hNode('button','Excluir dados fictícios definitivamente','danger-btn');
        cleanBtn.type='button';cleanBtn.addEventListener('click',()=>openCleanup(item));card.append(cleanBtn);
      }
    }else{
      const btn=hNode('button','Cancelar atendimento','danger-btn');
      btn.type='button';btn.addEventListener('click',()=>openCancellation(item));card.append(btn);
    }
    container.append(card);
  }
}

function showCancelInlineError(message){
 error('cancel-inline-error',message);
 el('cancel-inline-error').scrollIntoView({behavior:'smooth',block:'nearest'});
}
function openCancellation(item){
  serviceHistoryState.selected=item;el('cancel-target').textContent=item.certificado_numero+' — '+item.cliente_nome+' — '+item.fabricante+' '+item.modelo;
  el('cancel-reason').value='';el('cancel-confirm').checked=false;
  clear('history-message');clear('cancel-inline-error');
  show('cancel-box',true);el('cancel-box').scrollIntoView({behavior:'smooth',block:'nearest'});
}

/* Remoção automática do PDF no mesmo ato da exclusão administrativa.
   Sempre pela Storage API (nunca SQL DELETE em storage.objects). */
async function removerPdfArquivado(certificadoId){
 if(!certificadoId)return;
 if(!/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(certificadoId))
  throw Error('Identificador do arquivo PDF inválido.');
 const nome=certificadoId+'.pdf',bucket=db.storage.from('tauron-certificados');
 const pesquisar=async()=>{
  const {data,error:err}=await bucket.list('homologacao',{limit:100,search:nome});
  if(err)throw Error('Não foi possível verificar o PDF armazenado: '+(err.message||String(err.statusCode)));
  return (data||[]).some(arquivo=>arquivo.name===nome);
 };
 if(!await pesquisar())return;
 const {error:err}=await bucket.remove(['homologacao/'+nome]);
 if(err)throw Error('O PDF não pôde ser excluído: '+(err.message||String(err.statusCode)));
 if(await pesquisar())throw Error('A exclusão do PDF não foi confirmada no armazenamento.');
}
async function cancelSelected(){
 if(serviceHistoryState.saving||!serviceHistoryState.selected)return;
 const reason=el('cancel-reason').value.trim(),item=serviceHistoryState.selected;
 if(reason.length<10){showCancelInlineError('Informe pelo menos 10 caracteres no motivo. Você digitou '+reason.length+'.');el('cancel-reason').focus();return;}
 if(!el('cancel-confirm').checked){showCancelInlineError('Marque o checkbox para confirmar o cancelamento.');el('cancel-confirm').focus();return;}
 serviceHistoryState.saving=true;el('cancel-submit').disabled=true;clear('history-message');clear('cancel-inline-error');
 try{
  const {data,error:err}=await db.rpc('cancelar_atendimento_tauron',{p_servico_id:item.id,p_motivo:reason});
  if(err)throw Error('Supabase recusou o cancelamento: '+err.message);
  serviceHistoryState.selected=null;
  await loadServiceHistory();
  el('history-success').textContent='Atendimento cancelado. O certificado e o PDF original foram preservados para auditoria; número não reutilizável.';
  show('history-success',true);
 }catch(e){showCancelInlineError('Não foi possível cancelar: '+e.message);}
 finally{serviceHistoryState.saving=false;el('cancel-submit').disabled=false;}
}
el('cancel-reason').addEventListener('input',()=>clear('cancel-inline-error'));
el('cancel-confirm').addEventListener('change',()=>clear('cancel-inline-error'));
el('cancel-abort').addEventListener('click',()=>{serviceHistoryState.selected=null;clear('cancel-inline-error');show('cancel-box',false)});
el('cancel-submit').addEventListener('click',cancelSelected);


async function openCleanup(item){
  if(serviceHistoryState.cleaning)return;
  serviceHistoryState.cleanupTarget=item;serviceHistoryState.cleanupPreview=null;
  clear('history-message');clear('history-success');show('cancel-box',false);
  el('cleanup-target').textContent=(item.certificado_numero||'Sem número')+' — '+item.fabricante+' '+item.modelo;
  el('cleanup-check').checked=false;
  el('cleanup-required').textContent='Conferindo dependências no Supabase…';
  el('cleanup-preview').replaceChildren();el('cleanup-submit').disabled=true;
  show('cleanup-box',true);el('cleanup-box').scrollIntoView({block:'nearest',behavior:'smooth'});
  const {data,error:err}=await db.rpc('previa_limpeza_atendimento_tauron',{p_servico_id:item.id});
  if(err){error('history-message','Não foi possível preparar a limpeza: '+err.message);show('cleanup-box',false);return;}
  serviceHistoryState.cleanupPreview=data;
  if(!data.pode_excluir){
    el('cleanup-required').textContent='Limpeza bloqueada: este atendimento não está elegível ou ainda possui vínculos.';
    error('history-message','O Supabase não autorizou a limpeza. Verifique certificado ou renovação vinculados.');
    return;
  }
  const preview=el('cleanup-preview');
  const row=(label,value)=>{const line=hNode('div','','review-row');line.append(hNode('span',label,'muted'),hNode('strong',value));preview.append(line);};
  row('Atendimento cancelado','Será apagado');
  row('Controle de pós-venda','Será apagado');
  row('Aparelho do cliente',data.excluir_aparelho?'Será apagado (não compartilhado)':'Será mantido (compartilhado)');
  row('Cadastro do cliente',data.excluir_cliente?'Será apagado (não compartilhado)':'Será mantido (compartilhado)');
  row('Certificado','Já excluído no cancelamento');
  row('Sequencial',data.numero+' continuará reservado');
  el('cleanup-required').textContent='Marque o checkbox para autorizar a exclusão definitiva. O número '+data.numero+' permanecerá reservado.';
  validateCleanupConfirmation();
}
function validateCleanupConfirmation(){
  const p=serviceHistoryState.cleanupPreview;
  el('cleanup-submit').disabled=serviceHistoryState.cleaning||!p?.pode_excluir||!el('cleanup-check').checked;
}
async function cleanupSelected(){
  if(serviceHistoryState.cleaning||!serviceHistoryState.cleanupTarget||
     !serviceHistoryState.cleanupPreview?.pode_excluir||el('cleanup-submit').disabled)return;
  const item=serviceHistoryState.cleanupTarget;
  const confirm='EXCLUIR '+serviceHistoryState.cleanupPreview.numero;
  if(!el('cleanup-check').checked)return;
  serviceHistoryState.cleaning=true;el('cleanup-submit').disabled=true;clear('history-message');
  try{
    // Primeiro excluir o PDF, para não perder a referência após apagar o atendimento.
    await removerPdfArquivado(serviceHistoryState.cleanupPreview.certificado_id_cancelado);
    const {data,error:err}=await db.rpc('limpar_atendimento_homologacao_tauron',{
      p_servico_id:item.id,p_confirmacao:confirm
    });
    if(err)throw Error('O Supabase recusou a exclusão: '+err.message);
    serviceHistoryState.cleanupTarget=null;serviceHistoryState.cleanupPreview=null;
    await loadServiceHistory();
    if(data?.limpeza_concluida){
      el('history-success').textContent='Limpeza concluída: atendimento, pós-venda e PDF excluídos. '+
      data.aparelhos_clientes_excluidos+' aparelho(s) e '+data.clientes_excluidos+
      ' cliente(s) excluído(s). Número '+data.numero_reservado+' reservado.';
      show('history-success',true);
    }
  }catch(e){
    error('history-message','Não foi possível concluir a limpeza: '+e.message+
      ' O atendimento permanece disponível para nova tentativa.');
  }finally{
    serviceHistoryState.cleaning=false;
    validateCleanupConfirmation();
  }
}
el('cleanup-abort').addEventListener('click',()=>{
  serviceHistoryState.cleanupTarget=null;serviceHistoryState.cleanupPreview=null;show('cleanup-box',false);
});
el('cleanup-check').addEventListener('change',validateCleanupConfirmation);
el('cleanup-submit').addEventListener('click',cleanupSelected);



/* V0.7 — Certificados existentes: leitura segura, PDF, segunda via e compartilhamento */
const certState={items:[],selected:null,result:null,loading:false,masterBytes:null,masterPromise:null,masterChecked:false};
const certShareCache={files:new Map(),pending:new Map()};
function certificateText(row){return 'Certificado Tauron Glass '+row.numero+' — '+(row.fabricante||row.dados_emissao?.fabricante||'')+' '+(row.modelo||row.dados_emissao?.modelo||'')+'. Garantia de aplicação conforme termo do certificado.';}
function certificateAlert(id,msg,bad=false){const x=el(id);x.textContent=msg;x.classList.toggle('error',bad);show(id,!!msg);}
async function loadCertificates(){
 if(!state.admin){error('data-error','Operador sem permissão para consultar certificados.');return;}
 clear('certificates-error');certState.selected=null;show('certificate-actions',false);section('certificates-panel');void checkMasterStatus();
 const list=el('certificates-list');list.replaceChildren(node('p','Consultando certificados no Supabase…','muted'));
 const {data,error:err}=await db.from('certificados_tauron_app').select('*').order('emitido_em',{ascending:false}).limit(150);
 if(err){error('certificates-error','Falha ao consultar certificados: '+err.message);list.replaceChildren();return;}
 certState.items=data||[];renderCertificates();
}
function renderCertificates(){
 const q=norm(el('certificates-search').value),list=el('certificates-list');list.replaceChildren();
 const matching=certState.items.filter(c=>norm(c.numero+' '+c.cliente_nome+' '+c.fabricante+' '+c.modelo+' '+c.data_aplicacao).includes(q));
 if(!matching.length){list.append(node('p','Nenhum certificado ativo encontrado.','muted'));return;}
 for(const c of matching){
  const card=node('div','','history-service-card');
  const top=node('div','','history-line');top.append(node('strong',c.numero),node('span','Emitido no Supabase','active-label'));card.append(top);
  card.append(node('p',c.cliente_nome+' · '+c.fabricante+' '+c.modelo,'gold'));
  card.append(node('p','Aplicação: '+formatDateBr(c.data_aplicacao)+' · Garantia até: '+formatDateBr(c.garantia_ate),'muted'));
  const b=node('button','Abrir certificado / Segunda via','outline');b.type='button';b.addEventListener('click',()=>selectCertificate(c));card.append(b);
  list.append(card);
 }
}
function selectCertificate(row){
 certState.selected=row;certificateAlert('certificate-feedback','');
 el('certificate-selected-title').textContent=row.numero+' — PDF de garantia';
 el('certificate-selected-desc').textContent=row.cliente_nome+' · '+row.fabricante+' '+row.modelo+' · '+servicePackageLabel(row.pacote)+' · Emitido em '+String(row.emitido_em).slice(0,10);
 show('certificate-actions',true);el('certificate-actions').scrollIntoView({block:'nearest',behavior:'smooth'});
 prepareShareForScreen('selected',row);
}
async function fetchResultCertificate(serviceId){
 certState.result=null;certificateAlert('result-certificate-feedback','');
 const {data,error:err}=await db.from('certificados_tauron_app').select('*').eq('servico_id',serviceId).maybeSingle();
 const valid=!!data&&!err;
 for(const id of ['result-download','result-share'])el(id).disabled=!valid;
 for(const id of shareButtonIds('result'))el(id).disabled=true;
 if(valid){
  certState.result=data;
  try{
   await prepareShareFile(data);
   if(certState.result?.id===data.id){
    for(const id of shareButtonIds('result'))el(id).disabled=false;
    certificateAlert('result-certificate-feedback','PDF oficial arquivado e pronto para compartilhar como anexo. Toque em Compartilhar para escolher o aplicativo.');
   }
  }catch(e){
   certificateAlert('result-certificate-feedback','Atendimento e número preservados. Não foi possível preparar o PDF: '+e.message+'. Consulte Certificados de garantia para tentar novamente.',true);
  }
 }else certificateAlert('result-certificate-feedback','Atendimento salvo no Supabase, mas o PDF não foi carregado: '+(err?.message||'certificado não encontrado')+'. Acesse Certificados para tentar novamente.',true);
}
function certificateRow(scope){const row=scope==='result'?certState.result:certState.selected;if(!row)throw Error('Nenhum certificado selecionado.');return row;}
const CERT_BUCKET='tauron-certificados';
function archivePath(row){return 'producao/'+row.id+'.pdf';}
async function officialMasterBytes(){
 if(certState.masterBytes)return certState.masterBytes;
 if(!certState.masterPromise){
  certState.masterPromise=(async()=>{
   let bytes=null;
   // Preferir o PDF original aprovado já armazenado privadamente no Supabase.
   try{
    if(await archiveExists('homologacao/modelo-oficial.pdf')){
     const original=await fetchStoredCertificate('homologacao/modelo-oficial.pdf');
     const originalBytes=new Uint8Array(await original.arrayBuffer());
     await verifyOfficialTemplate(originalBytes);
     bytes=originalBytes;
    }
   }catch(e){console.warn('Modelo original no Supabase indisponível; usando cópia oficial incorporada.',e);}
   // O modelo oficial também está dentro do app: nenhuma ação manual necessária.
   if(!bytes){
    const {officialMasterBase64}=await import('./approved-master.js?v=01');
    const decoded=atob(officialMasterBase64);
    bytes=new Uint8Array(decoded.length);
    for(let i=0;i<decoded.length;i++)bytes[i]=decoded.charCodeAt(i);
    await verifyOfficialTemplate(bytes);
   }
   certState.masterBytes=bytes;
   return bytes;
  })().catch(e=>{certState.masterPromise=null;throw e;});
 }
 return certState.masterPromise;
}
async function checkMasterStatus(){
 try{
  await officialMasterBytes();
  certState.masterChecked=true;
  certificateAlert('certificate-archive-status','Modelo oficial aprovado já está incorporado ao aplicativo. Cada certificado é arquivado uma única vez no Supabase.');
 }catch(e){certificateAlert('certificate-archive-status','Falha de integridade do modelo oficial: '+e.message,true);}
}
async function archiveExists(path){
 const fileName=path.split('/').pop();
 const {data,error:err}=await db.storage.from(CERT_BUCKET).list(path.split('/')[0],{limit:100,search:fileName});
 if(err)throw Error('Falha ao consultar a lista de certificados: '+String(err.message||err.statusCode||err));
 return (data||[]).some(item=>item.name===fileName);
}
async function fetchStoredCertificate(path){
 const {data,error:err}=await db.storage.from(CERT_BUCKET).download(path);
 if(err)throw Error('Falha ao baixar PDF arquivado: '+String(err.message||err.statusCode||err));
 if(!data||data.size<1000)throw Error('O PDF arquivado está vazio ou incompleto.');
 if((data.type||'').includes('pdf')===false){
  const header=new TextDecoder().decode(await data.slice(0,5).arrayBuffer());
  if(header!=='%PDF-')throw Error('O arquivo armazenado não é um PDF válido.');
 }
 return data;
}
async function archiveCertificateOnce(row){
 if(row?.situacao!=='ATIVO'||!row?.id)throw Error('Certificado inválido ou cancelado.');
 const path=archivePath(row);
 if(await archiveExists(path))return fetchStoredCertificate(path);
 const bytes=await populateOfficialPdf(await officialMasterBytes(),row);
 const blob=new Blob([bytes],{type:'application/pdf'});
 if(blob.size<1000)throw Error('O gerador retornou um documento vazio.');
 const uploaded=await db.storage.from(CERT_BUCKET).upload(path,blob,{upsert:false,contentType:'application/pdf',cacheControl:'31536000'});
 if(uploaded.error){
  // Outro atendimento/dispositivo pode ter concluído o arquivamento simultaneamente.
  const duplicate=/already exists|already been taken|duplicate|asset already exists/i.test(uploaded.error.message||'');
  if(!duplicate)throw Error('Falha ao arquivar PDF no Supabase: '+String(uploaded.error.message||uploaded.error.statusCode||uploaded.error));
 }
 // A operação de upload concluída é a confirmação primária; baixar valida os bytes.
 // Em caso de duplicidade, recuperamos o arquivo imutável já persistido.
 return fetchStoredCertificate(path);
}
async function pdfFile(row){
 const blob=await archiveCertificateOnce(row);
 return new File([blob],certificateFilename(row),{type:'application/pdf'});
}
// Pré-carrega o PDF original ANTES do clique. navigator.share exige uma ação
// direta do operador; aguardar a rede no clique perde essa autorização no celular.
function prepareShareFile(row){
 if(!row?.id||row.situacao!=='ATIVO')return Promise.reject(Error('Certificado indisponível para compartilhamento.'));
 if(certShareCache.files.has(row.id))return Promise.resolve(certShareCache.files.get(row.id));
 if(certShareCache.pending.has(row.id))return certShareCache.pending.get(row.id);
 const task=pdfFile(row).then(file=>{
  if(file.size<1000)throw Error('PDF arquivado vazio.');
  certShareCache.files.set(row.id,file);
  return file;
 }).finally(()=>certShareCache.pending.delete(row.id));
 certShareCache.pending.set(row.id,task);
 return task;
}
function shareButtonIds(scope){
 return [scope==='result'?'result-share':'certificate-share'];
}
function prepareShareForScreen(scope,row){
 for(const id of shareButtonIds(scope))el(id).disabled=true;
 feedback(scope,'Preparando o PDF do certificado para envio, sem download manual…');
 prepareShareFile(row).then(()=>{
  if(certificateRowOrNull(scope)?.id!==row.id)return;
  for(const id of shareButtonIds(scope))el(id).disabled=false;
  feedback(scope,'PDF pronto para compartilhar. Toque em Compartilhar e escolha o aplicativo diretamente no sistema.');
 }).catch(e=>{
  if(certificateRowOrNull(scope)?.id!==row.id)return;
  feedback(scope,'Não foi possível preparar o arquivo para envio: '+e.message,true);
 });
}
function certificateRowOrNull(scope){return scope==='result'?certState.result:certState.selected;}
async function pdfDownload(row){
 const blob=await archiveCertificateOnce(row);
 const url=URL.createObjectURL(blob);
 try{
  const link=document.createElement('a');
  link.href=url;link.download=certificateFilename(row);
  document.body.append(link);link.click();link.remove();
 }finally{setTimeout(()=>URL.revokeObjectURL(url),60000);}
}
function feedback(scope,msg,bad=false){certificateAlert(scope==='result'?'result-certificate-feedback':'certificate-feedback',msg,bad);}
function performCertificateAction(scope,action){
 let row;
 try{row=certificateRow(scope);}catch(e){feedback(scope,e.message,true);return;}
 if(action==='download'){
  pdfDownload(row).then(()=>feedback(scope,'PDF recuperado do Supabase. O número '+row.numero+' permanece inalterado.'))
   .catch(e=>feedback(scope,'Não foi possível baixar o PDF: '+e.message,true));
  return;
 }
 if(action!=='share')return;
 const file=certShareCache.files.get(row.id);
 if(!file){
  feedback(scope,'O certificado ainda está sendo preparado. Aguarde a confirmação para compartilhar.',true);
  return;
 }
 // A escolha entre WhatsApp, e-mail e outros apps é do sistema operacional.
 // Não usar wa.me ou mailto: porque não anexam o PDF.
 if(typeof navigator.share!=='function'||typeof navigator.canShare!=='function'){
  feedback(scope,'Este navegador não permite compartilhar PDF como anexo. O WhatsApp Web não aceita anexos por um link comum; use o compartilhamento nativo do celular. Nenhuma mensagem sem anexo foi aberta.',true);
  return;
 }
 let compatible=false;
 try{compatible=navigator.canShare({files:[file]});}catch(e){compatible=false;}
 if(!compatible){
  feedback(scope,'O compartilhamento de PDF como anexo não está disponível neste dispositivo. Nenhuma mensagem sem arquivo foi aberta.',true);
  return;
 }
 try{
  // A chamada deve ocorrer diretamente no clique, sem await de rede.
  const pending=navigator.share({
   files:[file],
   title:'Certificado Tauron Glass '+row.numero,
   text:certificateText(row)
  });
  feedback(scope,'Certificado anexado. Escolha WhatsApp, E-mail ou outro aplicativo na janela do sistema.');
  pending.then(()=>{
   feedback(scope,'Compartilhamento concluído no dispositivo. Confirme o destinatário e o envio no aplicativo escolhido.');
  }).catch(e=>{
   if(e?.name==='AbortError'){
    feedback(scope,'Compartilhamento cancelado. O certificado permanece arquivado no Supabase.');
    return;
   }
   feedback(scope,'Não foi possível compartilhar o PDF: '+(e.message||e.name||'erro desconhecido'),true);
  });
 }catch(e){
  feedback(scope,'Não foi possível abrir o compartilhamento: '+(e.message||e.name||'erro desconhecido'),true);
 }
}
el('certificate-share').addEventListener('click',()=>performCertificateAction('selected','share'));
el('result-share').addEventListener('click',()=>performCertificateAction('result','share'));
el('home-certificates').addEventListener('click',loadCertificates);
el('certificates-home').addEventListener('click',()=>section('home'));
el('certificates-refresh').addEventListener('click',loadCertificates);
el('certificates-search').addEventListener('input',renderCertificates);
for(const [id,scope] of [
 ['certificate-download','selected'],
 ['result-download','result']
])el(id).addEventListener('click',()=>performCertificateAction(scope,'download'));


/* V0.7.19 — Painel gerencial. Agregados de receita e volume, SEM custos nem dados pessoais. */
const dashboardMonths=['Janeiro','Fevereiro','Março','Abril','Maio','Junho','Julho','Agosto','Setembro','Outubro','Novembro','Dezembro'];
const dashboardPackageNames={'TG01':'Frente','TG02':'Frente + traseira','TG03':'Frente + câmeras','TG04':'Completo','CT01':'Cortesia — Frente','CT02':'Cortesia — Frente + traseira','CT03':'Cortesia — Frente + câmeras','CT04':'Cortesia — Completo'};
const dashboardState={year:null,month:null,data:null,busy:false,request:0};
function dashboardToday(){
 const parts=new Date().toLocaleDateString('sv-SE',{timeZone:'America/Cuiaba'}).split('-').map(Number);
 return {year:parts[0],month:parts[1]};
}
function setupDashboardFilters(){
 const today=dashboardToday();
 if(!dashboardState.year)dashboardState.year=Math.max(2026,today.year);
 if(!dashboardState.month)dashboardState.month=today.month;
 const yearPicker=el('dashboard-year'),monthPicker=el('dashboard-month');
 yearPicker.replaceChildren();monthPicker.replaceChildren();
 for(let y=Math.max(2026,today.year);y>=2026;y--){
  const option=node('option',y);option.value=String(y);yearPicker.append(option);
 }
 for(let m=1;m<=12;m++){
  const option=node('option',dashboardMonths[m-1]);option.value=String(m);monthPicker.append(option);
 }
 yearPicker.value=String(dashboardState.year);
 monthPicker.value=String(dashboardState.month);
}
async function loadManagementDashboard(){
 if(!state.admin){error('data-error','Painel gerencial disponível somente para administradores.');return;}
 section('management-dashboard');
 if(!dashboardState.year)setupDashboardFilters();
 dashboardState.busy=true;
 const request=++dashboardState.request;
 el('dashboard-refresh').disabled=true;
 clear('dashboard-error');
 show('dashboard-content',false);
 el('dashboard-loading').textContent='Consultando os indicadores no Supabase…';
 show('dashboard-loading',true);
 try{
  const {data,error:err}=await db.rpc('painel_gerencial_tauron',{p_ano:dashboardState.year});
  if(request!==dashboardState.request)return;
  if(err)throw Error(err.message||'Falha ao consultar os indicadores');
  if(!data||!Array.isArray(data.meses)||data.meses.length!==12||!data.acumulado_ano){
   throw Error('A consulta gerencial retornou dados incompletos.');
  }
  dashboardState.data=data;
  renderManagementDashboard();
  show('dashboard-content',true);
  show('dashboard-loading',false);
 }catch(e){
  if(request!==dashboardState.request)return;
  dashboardState.data=null;
  error('dashboard-error','Não foi possível carregar o painel: '+e.message);
  el('dashboard-loading').textContent='Os dados não foram alterados. Tente atualizar novamente.';
 }finally{
  if(request===dashboardState.request){
   dashboardState.busy=false;
   el('dashboard-refresh').disabled=false;
  }
 }
}
function dashboardSummary(prefix,summary){
 el(prefix+'-revenue').textContent=money(summary.faturamento||0);
 el(prefix+'-ticket').textContent=money(summary.ticket_medio||0);
 el(prefix+'-count').textContent=String(summary.aplicacoes||0);
}
function dashboardDistribution(target,pacotes,total){
 const box=el(target);box.replaceChildren();
 const known=Array.isArray(pacotes)?pacotes:[];
 for(const p of known){
  const share=Math.min(100,Math.max(0,Number(p.percentual)||0));
  const item=node('div','','dashboard-dist-item');
  const label=node('div','','dashboard-dist-label');
  label.append(node('span',p.codigo+' · '+(dashboardPackageNames[p.codigo]||p.codigo)));
  label.append(node('strong',share.toLocaleString('pt-BR',{maximumFractionDigits:1})+'% · '+String(p.aplicacoes||0)));
  const track=node('div','','dashboard-dist-track');
  const fill=node('div','','dashboard-dist-fill '+('dashboard-dist-'+p.codigo.toLowerCase()));
  fill.style.width=share+'%';
  track.append(fill);item.append(label,track);box.append(item);
 }
 if(!Number(total))box.append(node('p','Sem serviços registrados neste período.','muted'));
}

function dashboardMonthlyAverages(months){
 const practiced=months.filter(m=>Number(m.aplicacoes)>0);
 if(!practiced.length)return {revenue:0,ticket:0,months:0};
 return {
  revenue:practiced.reduce((sum,m)=>sum+Number(m.faturamento||0),0)/practiced.length,
  ticket:practiced.reduce((sum,m)=>sum+Number(m.ticket_medio||0),0)/practiced.length,
  months:practiced.length
 };
}
function dashboardColumnValue(value,type){
 const number=Math.max(0,Number(value)||0);
 if(type==='count')return String(number);
 if(number>=1000000)return (number/1000000).toLocaleString('pt-BR',{maximumFractionDigits:1})+' mi';
 if(number>=10000)return (number/1000).toLocaleString('pt-BR',{maximumFractionDigits:1})+' mil';
 if(number>=1000)return (number/1000).toLocaleString('pt-BR',{maximumFractionDigits:1})+' mil';
 return number.toLocaleString('pt-BR',{maximumFractionDigits:0});
}
function dashboardRenderColumns(target,key,type){
 const box=el(target);box.replaceChildren();
 const months=dashboardState.data?.meses||[];
 const max=Math.max(1,...months.map(m=>Math.max(0,Number(m[key])||0)));
 const shortMonths=['Jan','Fev','Mar','Abr','Mai','Jun','Jul','Ago','Set','Out','Nov','Dez'];
 for(const m of months){
  const value=Math.max(0,Number(m[key])||0);
  const selected=m.mes===dashboardState.month;
  const column=node('button','','dashboard-column');
  column.type='button';
  column.classList.toggle('dashboard-column-selected',selected);
  column.setAttribute('aria-pressed',String(selected));
  const readable=type==='revenue'?money(value):String(value)+' aplicações';
  column.setAttribute('aria-label',dashboardMonths[m.mes-1]+': '+readable+'. Selecionar mês.');
  column.title=dashboardMonths[m.mes-1]+': '+readable;
  const valueLabel=node('span',dashboardColumnValue(value,type),'dashboard-column-value');
  const track=node('span','','dashboard-column-track');
  const bar=node('span','','dashboard-column-bar '+(type==='revenue'?'dashboard-column-revenue':'dashboard-column-applications'));
  bar.style.height=(value>0?(value/max*100):0)+'%';
  track.append(bar);
  const monthLabel=node('span',shortMonths[m.mes-1],'dashboard-column-month');
  column.append(valueLabel,track,monthLabel);
  column.addEventListener('click',()=>{
   dashboardState.month=m.mes;
   el('dashboard-month').value=String(m.mes);
   renderManagementDashboard();
   el('dashboard-month-title').scrollIntoView({behavior:'smooth',block:'start'});
  });
  box.append(column);
 }
}
function renderManagementDashboard(){
 const d=dashboardState.data;
 if(!d)return;
 const selected=d.meses.find(x=>x.mes===dashboardState.month);
 if(!selected)return;
 el('dashboard-month-title').textContent=dashboardMonths[dashboardState.month-1]+' de '+d.ano;
 el('dashboard-year-title').textContent='Acumulado de '+d.ano;
 dashboardSummary('dashboard-month',selected);
 dashboardSummary('dashboard-year',d.acumulado_ano);
 const averages=dashboardMonthlyAverages(d.meses);
 el('dashboard-year-average-revenue').textContent=money(averages.revenue);
 el('dashboard-year-average-ticket').textContent=money(averages.ticket);
 el('dashboard-average-note').textContent=averages.months
   ?'Médias de '+averages.months+' '+(averages.months===1?'mês com aplicações':'meses com aplicações')+' em '+d.ano+'. Meses sem atendimento não entram nas médias.'
   :'Nenhum mês com aplicações em '+d.ano+'. As médias mensais são zero.';
 dashboardRenderColumns('dashboard-revenue-columns','faturamento','revenue');
 dashboardRenderColumns('dashboard-count-columns','aplicacoes','count');
 el('dashboard-distribution-year-title').textContent='Acumulado de '+d.ano;
 el('dashboard-distribution-month-title').textContent=dashboardMonths[dashboardState.month-1]+' de '+d.ano;
 dashboardDistribution('dashboard-year-packages',d.acumulado_ano.pacotes,d.acumulado_ano.aplicacoes);
 dashboardDistribution('dashboard-month-packages',selected.pacotes,selected.aplicacoes);
}
el('home-dashboard').addEventListener('click',loadManagementDashboard);
el('dashboard-home').addEventListener('click',()=>{dashboardState.request++;section('home');});
el('dashboard-refresh').addEventListener('click',loadManagementDashboard);
el('dashboard-year').addEventListener('change',value=>{
 dashboardState.year=Number(el('dashboard-year').value);
 loadManagementDashboard();
});
el('dashboard-month').addEventListener('change',()=>{
 dashboardState.month=Number(el('dashboard-month').value);
 renderManagementDashboard();
});
setupDashboardFilters();


/* V0.7.21 — Clientes: consulta e edição restritas ao administrador da homologação. */
const clientState={rows:[],total:0,selected:null,detail:null,request:0,detailRequest:0,pending:null,saving:false,searchTimer:null};
const clientDate=iso=>iso?formatDateBr(iso):'Não informada';
function clientStatus(isActive){return isActive?'Autorizado':'Não autorizado';}
function clientResetPanels(){
 show('clients-selected',false);
 show('clients-history',false);
 show('clients-edit-box',false);
 show('clients-edit-review',false);
 clear('clients-edit-error');clear('clients-detail-error');clear('clients-success');
}
function clientRenderList(total){
 const box=el('clients-list');box.replaceChildren();
 const rows=clientState.rows;
 el('clients-count').textContent=total===0?'Nenhum cliente encontrado.':
  total===1?'1 cliente encontrado.':
  (total>rows.length?rows.length+' de '+total+' clientes exibidos — refine a pesquisa.':total+' clientes encontrados.');
 if(!rows.length){box.append(node('p','Nenhum cadastro corresponde à pesquisa.','muted'));return;}
 for(const row of rows){
  const btn=node('button','','client-row');
  btn.type='button';btn.setAttribute('aria-label','Abrir cliente '+row.nome);
  const left=node('span','','client-row-text');
  left.append(node('strong',row.nome));
  left.append(node('small',row.telefone+(row.email?' · '+row.email:'')));
  const right=node('span',String(row.quantidade_atendimentos||0)+' atendimento(s) ›','client-row-count');
  btn.append(left,right);
  if(clientState.selected===row.id)btn.classList.add('client-row-active');
  btn.addEventListener('click',()=>clientOpen(row.id));
  box.append(btn);
 }
}
async function clientSearch(keepSelection=false){
 if(!state.admin)return;
 const request=++clientState.request;
 if(!keepSelection){clientState.selected=null;clientState.detail=null;clientState.pending=null;clientResetPanels();}
 clear('clients-error');
 const box=el('clients-list');
 if(!keepSelection)box.replaceChildren(node('p','Consultando cadastros no Supabase…','muted'));
 el('clients-refresh').disabled=true;
 try{
  const {data,error:err}=await db.rpc('listar_clientes_tauron',{p_busca:el('clients-search').value.trim()});
  if(request!==clientState.request)return;
  if(err)throw Error(err.message||'Falha na consulta.');
  clientState.rows=Array.isArray(data?.clientes)?data.clientes:[];
  clientState.total=Number(data?.total)||0;
  clientRenderList(clientState.total);
 }catch(e){
  if(request!==clientState.request)return;
  clientState.rows=[];box.replaceChildren();
  error('clients-error','Não foi possível consultar clientes: '+e.message);
 }finally{if(request===clientState.request)el('clients-refresh').disabled=false;}
}
function clientOpenModule(){
 if(!state.admin){error('data-error','Consulta de clientes permitida somente para administradores.');return;}
 section('clients-panel');
 clear('clients-error');clientState.selected=null;clientState.detail=null;clientState.pending=null;
 el('clients-search').value='';
 clientResetPanels();
 clientSearch();
}
function clientRenderSelected(){
 const c=clientState.detail?.cliente;
 if(!c)return;
 el('clients-selected-name').textContent=c.nome;
 const box=el('clients-selected-data');box.replaceChildren();
 const add=(title,value)=>{
  const line=node('div','','review-row');
  line.append(node('span',title,'muted'),node('strong',String(value)));
  box.append(line);
 };
 add('Telefone',c.telefone||'Não informado');
 add('E-mail',c.email||'Não informado');
 add('Pós-venda',clientStatus(c.autoriza_pos_venda));
 add('Cadastro',clientDate(c.criado_em));
 add('Atendimentos',clientState.detail.historico?.length||0);
 show('clients-selected',true);show('clients-history',false);show('clients-edit-box',false);
 clientRenderList(clientState.total);
}
async function clientOpen(id){
 if(!state.admin)return;
 const request=++clientState.detailRequest;
 clientState.selected=id;clientState.detail=null;clientState.pending=null;
 clientResetPanels();clear('clients-error');
 try{
  const {data,error:err}=await db.rpc('detalhar_cliente_tauron',{p_cliente_id:id});
  if(request!==clientState.detailRequest)return;
  if(err)throw Error(err.message||'Não foi possível abrir o cliente.');
  if(!data?.cliente||!Array.isArray(data.historico))throw Error('Cadastro incompleto no Supabase.');
  clientState.detail=data;
  clientRenderSelected();
  el('clients-selected').scrollIntoView({block:'nearest',behavior:'smooth'});
 }catch(e){if(request===clientState.detailRequest)error('clients-error','Não foi possível carregar o cadastro: '+e.message);}
}
function clientShowHistory(){
 const hist=clientState.detail?.historico||[];
 show('clients-history',true);show('clients-edit-box',false);
 const box=el('clients-history-list');box.replaceChildren();
 if(!hist.length){box.append(node('p','Este cliente não possui atendimentos registrados.','muted'));return;}
 for(const s of hist){
  const item=node('div','','history-service-card');
  const top=node('div','','history-line');
  top.append(node('strong',s.numero_certificado||'Atendimento sem certificado'));
  top.append(node('span',s.situacao==='ATIVO'?'Ativo':'Cancelado',s.situacao==='ATIVO'?'active-label':'cancelled-label'));
  item.append(top);
  item.append(node('p',(s.fabricante||'')+' '+(s.modelo||'')+' · '+s.pacote,'gold'));
  item.append(node('p','Aplicação: '+clientDate(s.data_aplicacao)+' · Valor: '+money(s.valor_cobrado),'muted'));
  item.append(node('p','Garantia até: '+clientDate(s.garantia_ate),'muted'));
  if(s.situacao!=='ATIVO')item.append(node('p','Atendimento cancelado — certificado original indisponível.','muted'));
  box.append(item);
 }
 el('clients-history').scrollIntoView({block:'nearest',behavior:'smooth'});
}
function clientEditStart(){
 const c=clientState.detail?.cliente;
 if(!c)return;
 clientState.pending=null;
 el('clients-name').value=c.nome||'';
 el('clients-phone').value=c.telefone||'';
 el('clients-email').value=c.email||'';
 el('clients-edit-confirm').checked=false;el('clients-save').disabled=true;
 clear('clients-edit-error');clear('clients-success');
 show('clients-history',false);show('clients-edit-box',true);show('clients-edit-review',false);
 el('clients-edit-box').scrollIntoView({block:'nearest',behavior:'smooth'});
}
function clientEditDiff(c,next){
 const result=[];
 for(const [field,name] of [['nome','Nome completo'],['telefone','Telefone'],['email','E-mail']]){
  if((c[field]||'')!==(next[field]||'')){
   result.push({field,name,before:c[field]||'Não informado',after:next[field]||'Não informado'});
  }
 }
 return result;
}
function clientEditReview(){
 const c=clientState.detail?.cliente;if(!c)return;
 clear('clients-edit-error');
 const name=el('clients-name').value.trim();
 const phone=el('clients-phone').value.trim();
 const email=el('clients-email').value.trim().toLowerCase();
 if(name.length<3||name.length>180){error('clients-edit-error','O nome deve ter entre 3 e 180 caracteres.');return;}
 const phoneDigits=phone.replace(/\D/g,'');
 if(!/^[0-9()+ -]{10,24}$/.test(phone)||phoneDigits.length<10||phoneDigits.length>13){
  error('clients-edit-error','Informe telefone válido, com 10 a 13 dígitos.');return;
 }
 if(email&&(email.length>254||!/^[^\s@]+@[^\s@]+\.[a-zA-Z]{2,}$/.test(email))){
  error('clients-edit-error','Informe um e-mail válido ou deixe esse campo vazio.');return;
 }
 const next={nome:name,telefone:phone,email:email||null};
 const diff=clientEditDiff(c,next);
 if(!diff.length){error('clients-edit-error','Nenhuma alteração foi identificada.');return;}
 clientState.pending=next;
 const box=el('clients-edit-diff');box.replaceChildren();
 for(const d of diff){
  const line=node('div','','review-row');
  line.append(node('span',d.name,'muted'));
  const values=node('strong',d.before+' → '+d.after);
  line.append(values);box.append(line);
 }
 el('clients-edit-confirm').checked=false;el('clients-save').disabled=true;
 show('clients-edit-review',true);
 el('clients-edit-review').scrollIntoView({block:'nearest',behavior:'smooth'});
}
async function clientEditSave(){
 if(clientState.saving||!clientState.pending||!clientState.detail)return;
 if(!el('clients-edit-confirm').checked){error('clients-edit-error','Marque a confirmação para salvar.');return;}
 const c=clientState.detail.cliente,update=clientState.pending;
 clientState.saving=true;el('clients-save').disabled=true;
 clear('clients-edit-error');clear('clients-detail-error');
 try{
  const {data,error:err}=await db.rpc('atualizar_cliente_tauron',{
   p_cliente_id:c.id,p_nome:update.nome,p_telefone:update.telefone,p_email:update.email,p_versao:c.versao_cadastro
  });
  if(err)throw Error(err.message||'Alteração recusada pelo Supabase.');
  const changed=!!data?.alterado;
  await clientOpen(c.id);
  await clientSearch(true);
  clientState.pending=null;
  show('clients-edit-box',false);
  el('clients-success').textContent=changed
    ?'Dados cadastrais atualizados. O histórico de atendimentos e os certificados foram preservados.'
    :'Nenhuma alteração foi necessária.';
  show('clients-success',true);
  el('clients-success').scrollIntoView({block:'nearest',behavior:'smooth'});
 }catch(e){error('clients-edit-error','Não foi possível atualizar o cadastro: '+e.message);el('clients-edit-error').scrollIntoView({block:'nearest'});}
 finally{clientState.saving=false;el('clients-save').disabled=!el('clients-edit-confirm').checked;}
}
el('home-clients').addEventListener('click',clientOpenModule);
el('clients-home').addEventListener('click',()=>{
 if(clientState.saving){error('clients-detail-error','Aguarde o retorno da gravação antes de sair.');return;}
 clientState.request++;clientState.detailRequest++;
 clientState.selected=null;clientState.detail=null;clientState.pending=null;
 section('home');
});
el('clients-search').addEventListener('input',()=>{
 if(clientState.searchTimer)clearTimeout(clientState.searchTimer);
 clientState.searchTimer=setTimeout(()=>clientSearch(),250);
});
el('clients-refresh').addEventListener('click',()=>clientSearch());
el('clients-show-history').addEventListener('click',clientShowHistory);
el('clients-history-back').addEventListener('click',()=>show('clients-history',false));
el('clients-edit').addEventListener('click',clientEditStart);
el('clients-edit-form').addEventListener('submit',event=>{event.preventDefault();clientEditReview();});
el('clients-edit-cancel').addEventListener('click',()=>{
 clientState.pending=null;
 show('clients-edit-box',false);clear('clients-edit-error');
});
el('clients-back-edit').addEventListener('click',()=>{
 clientState.pending=null;show('clients-edit-review',false);clear('clients-edit-error');
});
el('clients-edit-confirm').addEventListener('change',()=>{el('clients-save').disabled=!el('clients-edit-confirm').checked||clientState.saving;});
el('clients-save').addEventListener('click',clientEditSave);


/* V0.7.23 — Pós-venda: visualização autorizada e registro MANUAL, nunca envio automático. */
const postSaleState={data:null,tab:'eligible',selected:null,busy:false,saving:false,request:0};
const postSaleResultLabels={
 mensagem_enviada:'Mensagem enviada',cliente_respondeu:'Cliente respondeu',
 sem_resposta:'Sem resposta',interessado:'Cliente interessado',nao_interessado:'Cliente não interessado'
};
const postSaleChannelLabels={whatsapp:'WhatsApp',telefone:'Telefone',email:'E-mail',outro:'Outro'};
function postSaleFormatDate(value){return formatDateBr(value);}
function postSalePhoneForWhatsApp(value){
 const digits=String(value||'').replace(/\D/g,'');
 if(/^55\d{10,11}$/.test(digits))return digits;
 if(/^\d{10,11}$/.test(digits))return '55'+digits;
 return null;
}
function postSaleMessage(item){
 const first=String(item.cliente_nome||'cliente').trim().split(/\s+/)[0];
 const phoneName=[item.fabricante,item.modelo].filter(Boolean).join(' ');
 return 'Olá, '+first+'! Aqui é da Tauron Glass. Estamos acompanhando sua experiência com a blindagem aplicada no '+phoneName+
  ' em '+postSaleFormatDate(item.data_aplicacao)+'. Gostaríamos de saber como foi sua experiência e se podemos ajudar com alguma dúvida ou nova aplicação. Obrigado!';
}
function postSaleOpenWhatsApp(item){
 if(!postSaleState.data || !postSaleState.data.elegiveis.some(x=>x.servico_id===item.servico_id)){
  error('post-sale-error','Atualize a lista para confirmar a elegibilidade antes do contato.');return;
 }
 const phone=postSalePhoneForWhatsApp(item.cliente_telefone);
 if(!phone){error('post-sale-error','Telefone inválido para WhatsApp. Atualize o cadastro em Clientes.');return;}
 const target='https://wa.me/'+phone+'?text='+encodeURIComponent(postSaleMessage(item));
 // Abre apenas texto pré-preenchido no WhatsApp. Não envia automaticamente nem grava contato.
 try{
  // A opção noopener pode retornar null mesmo quando a janela abre: não confundir com bloqueio.
  window.open(target,'_blank','noopener,noreferrer');
 }catch(e){
  error('post-sale-error','Não foi possível abrir o WhatsApp: '+e.message);
 }
}
function postSaleRender(){
 const d=postSaleState.data;if(!d)return;
 const count=d.totais||{};
 el('post-sale-count-eligible').textContent=String(count.elegiveis||0);
 el('post-sale-count-upcoming').textContent=String(count.proximos||0);
 el('post-sale-count-completed').textContent=String(count.contatados||0);
 el('post-sale-today').textContent='Consulta: '+postSaleFormatDate(d.data_consulta)+' · Contato elegível a partir de 30 dias antes do aniversário da aplicação.';
 for(const [tab,id] of [['eligible','post-sale-tab-eligible'],['upcoming','post-sale-tab-upcoming'],['completed','post-sale-tab-completed']]){
  const active=tab===postSaleState.tab;
  el(id).classList.toggle('post-sale-tab-active',active);
  el(id).setAttribute('aria-pressed',String(active));
 }
 const items=postSaleState.tab==='eligible'?d.elegiveis:postSaleState.tab==='upcoming'?d.proximos:d.contatados;
 const box=el('post-sale-list');box.replaceChildren();
 if(!Array.isArray(items)||!items.length){
  const message=postSaleState.tab==='eligible'?'Nenhum cliente elegível para contato nesta data.':
   postSaleState.tab==='upcoming'?'Nenhum contato futuro pendente com autorização válida.':
   'Ainda não existem contatos registrados nesta lista.';
  box.append(node('p',message,'muted'));
  return;
 }
 for(const item of items){
  const card=node('div','','history-service-card post-sale-card');
  card.append(node('h3',item.cliente_nome,'post-sale-client-name'));
  card.append(node('p',(item.fabricante||'')+' '+(item.modelo||'')+' · '+servicePackageLabel(item.pacote||''),'gold'));
  card.append(node('p','Certificado: '+(item.numero_certificado||'Não informado'),'muted'));
   card.append(node('p','Data da aplicação: '+postSaleFormatDate(item.data_aplicacao),'muted'));
   card.append(node('p','Vencimento da garantia: '+postSaleFormatDate(item.garantia_ate),'muted'));
   card.append(node('p','Renovação recomendada (12 meses): '+postSaleFormatDate(item.renovacao_recomendada),'muted'));
  if(postSaleState.tab==='upcoming'){
   card.append(node('p','Disponível para contato a partir de '+postSaleFormatDate(item.data_inicio_contato)+'.','post-sale-upcoming-date'));
  }else if(postSaleState.tab==='eligible'){
   card.append(node('p','Contato: '+item.cliente_telefone+' · Autorização válida.','muted'));
   const actions=node('div','','client-actions');
   const wa=node('button','Iniciar conversa no WhatsApp','outline');wa.type='button';
   wa.disabled=!postSalePhoneForWhatsApp(item.cliente_telefone);
    if(wa.disabled)wa.title='Telefone fictício ou inválido: não é possível abrir conversa no WhatsApp.';
   wa.addEventListener('click',()=>postSaleOpenWhatsApp(item));
   const log=node('button','Registrar contato realizado','gold-button');log.type='button';
   log.addEventListener('click',()=>postSaleOpenLog(item));
   actions.append(wa,log);card.append(actions);
  }else{
   card.append(node('p','Contato realizado: '+postSaleFormatDate(item.data_contato)+
    ' · '+(postSaleChannelLabels[item.canal_contato]||'Canal anterior não informado'),'muted'));
   card.append(node('p','Resultado: '+(postSaleResultLabels[item.resultado_contato]||item.resposta||'Não registrado'),'muted'));
   if(item.observacoes_contato)card.append(node('p','Observações: '+item.observacoes_contato,'muted'));
  }
  box.append(card);
 }
}
async function postSaleLoad(){
 if(!state.admin){error('data-error','Pós-venda disponível somente a administradores.');return;}
 section('post-sale-panel');
 const request=++postSaleState.request;
 postSaleState.selected=null;show('post-sale-log-box',false);
 postSaleState.busy=true;el('post-sale-refresh').disabled=true;
 clear('post-sale-error');
 el('post-sale-list').replaceChildren(node('p','Consultando rotina de pós-venda no Supabase…','muted'));
 try{
  const {data,error:err}=await db.rpc('listar_pos_venda_tauron',{p_data:null});
  if(request!==postSaleState.request)return;
  if(err)throw Error(err.message||'Não foi possível consultar o pós-venda.');
  if(!data||!Array.isArray(data.elegiveis)||!Array.isArray(data.proximos)||!Array.isArray(data.contatados)){
   throw Error('Consulta de pós-venda retornou informações incompletas.');
  }
  postSaleState.data=data;postSaleRender();
 }catch(e){
  if(request!==postSaleState.request)return;
  postSaleState.data=null;
  el('post-sale-list').replaceChildren();
  error('post-sale-error','Falha na consulta de pós-venda: '+e.message);
 }finally{
  if(request===postSaleState.request){postSaleState.busy=false;el('post-sale-refresh').disabled=false;}
 }
}
function postSaleOpenLog(item){
 if(postSaleState.saving)return;
 postSaleState.selected=item;
 el('post-sale-target').textContent=item.cliente_nome+' · '+item.fabricante+' '+item.modelo+
  ' · aplicação '+postSaleFormatDate(item.data_aplicacao);
 el('post-sale-channel').value='whatsapp';
 el('post-sale-result').value='';
 el('post-sale-notes').value='';
 el('post-sale-log-save').disabled=true;
 clear('post-sale-log-error');clear('post-sale-success');
 show('post-sale-log-box',true);
 el('post-sale-log-box').scrollIntoView({behavior:'smooth',block:'nearest'});
}
async function postSaleSave(){
 if(postSaleState.saving||!postSaleState.selected)return;
 if(!el('post-sale-channel').value||!['sem_resposta','interessado','nao_interessado'].includes(el('post-sale-result').value)){
  error('post-sale-log-error','Selecione o canal e um dos três resultados de contato.');return;
 }
 const row=postSaleState.selected;
 if(!postSaleState.data?.elegiveis.some(i=>i.servico_id===row.servico_id)){
  error('post-sale-log-error','O atendimento já não consta como elegível. Atualize o módulo.');return;
 }
 postSaleState.saving=true;el('post-sale-log-save').disabled=true;
 clear('post-sale-log-error');clear('post-sale-error');
 try{
  const {error:err}=await db.rpc('registrar_contato_pos_venda_tauron',{
   p_servico_id:row.servico_id,
   p_canal:el('post-sale-channel').value,
   p_resultado:el('post-sale-result').value,
   p_observacoes:el('post-sale-notes').value.trim()||null
  });
  if(err)throw Error(err.message||'Registro recusado pelo Supabase.');
  postSaleState.tab='completed';
  await postSaleLoad();
  el('post-sale-success').textContent='Contato registrado no pós-venda. Nenhuma mensagem foi enviada automaticamente.';
  show('post-sale-success',true);
  el('post-sale-success').scrollIntoView({behavior:'smooth',block:'nearest'});
 }catch(e){
  error('post-sale-log-error','Não foi possível registrar o contato: '+e.message);
  el('post-sale-log-error').scrollIntoView({behavior:'smooth',block:'nearest'});
 }finally{
  postSaleState.saving=false;
  el('post-sale-log-save').disabled=!postSaleState.selected||!el('post-sale-channel').value||!['sem_resposta','interessado','nao_interessado'].includes(el('post-sale-result').value);
 }
}
el('home-post-sale').addEventListener('click',postSaleLoad);
el('clients-post-sale').addEventListener('click',()=>{if(clientState.saving){error('clients-edit-error','Aguarde a conclusão da edição antes de abrir o pós-venda.');return;}postSaleLoad();});
el('post-sale-home').addEventListener('click',()=>{
 if(postSaleState.saving){error('post-sale-log-error','Aguarde a gravação do contato antes de sair.');return;}
 postSaleState.request++;postSaleState.selected=null;section('home');
});
el('post-sale-refresh').addEventListener('click',()=>{clear('post-sale-success');postSaleLoad();});
for(const [tab,id] of [['eligible','post-sale-tab-eligible'],['upcoming','post-sale-tab-upcoming'],['completed','post-sale-tab-completed']]){
 el(id).addEventListener('click',()=>{
  postSaleState.tab=tab;postSaleState.selected=null;show('post-sale-log-box',false);clear('post-sale-error');postSaleRender();
 });
}
function postSaleFormValidity(){
 el('post-sale-log-save').disabled=postSaleState.saving||!postSaleState.selected||!el('post-sale-channel').value||!['sem_resposta','interessado','nao_interessado'].includes(el('post-sale-result').value);
}
el('post-sale-channel').addEventListener('change',postSaleFormValidity);
el('post-sale-result').addEventListener('change',postSaleFormValidity);
el('post-sale-log-save').addEventListener('click',postSaleSave);
el('post-sale-log-cancel').addEventListener('click',()=>{postSaleState.selected=null;show('post-sale-log-box',false);clear('post-sale-log-error');});
