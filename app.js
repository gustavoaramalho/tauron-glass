import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.95.0';
const db=createClient('https://tnusmsfjgkgjwxwqiyyh.supabase.co','sb_publishable_id7KlFjGiUg3ihRmuwN3JQ_7A9Oy7PY',{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:false}});
const el=id=>document.getElementById(id);
const money=n=>Number(n).toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
const show=(id,on)=>el(id).classList.toggle('hidden',!on);
const node=(tag,value,cls)=>{const x=document.createElement(tag);x.textContent=String(value??'');if(cls)x.className=cls;return x;};
const surfaces=['comp_frente','comp_traseira','comp_cameras'];
const packages=[['TG01','Frente',['comp_frente']],['TG02','Frente + traseira',['comp_frente','comp_traseira']],['TG03','Frente + câmeras',['comp_frente','comp_cameras']],['TG04','Completo',['comp_frente','comp_traseira','comp_cameras']]];
const fields=['fabricante','modelo','categoria','status',...surfaces,'TG01','TG02','TG03','TG04','area_frente','area_traseira','area_cameras','valor_mercado','fvc','versao_precificacao','observacoes','fonte'];
const importKeys=['FABRICANTE','MODELO','CATEGORIA','AREA_FRENTE','AREA_TRASEIRA','AREA_CAMERAS','COMP_FRENTE','COMP_TRASEIRA','COMP_CAMERAS','VALOR_MERCADO','FVC','TG01','TG02','TG03','TG04','STATUS','PRECIFICACAO','OBSERVACOES','FONTES'];
const state={models:[],brand:'Todas',query:'',selected:null,admin:false,editing:null,importTarget:null,pending:null,back:'editor',loading:false};
function error(id,message){el(id).textContent=message;show(id,true);}
function clear(id){el(id).textContent='';show(id,false);}
function section(target){for(const name of ['catalog','editor','import-panel','review-panel','history-panel'])show(name,name===target);window.scrollTo({top:0,behavior:'smooth'});}
function norm(v){return String(v??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toLowerCase();}
function packageState(m,p){if(p[2].some(s=>m[s]===false))return 'Bloqueado por incompatibilidade';if(!m.precos||m.precos[p[0]]==null)return 'Preço não informado';if(p[2].some(s=>m[s]===null))return 'Compatibilidade pendente';return 'Compatível';}
function packageLine(m,p){const row=node('div','','package');const left=node('div','');left.append(node('strong',p[0]+' — '+p[1]));const st=packageState(m,p);left.append(node('small',st,st.startsWith('Bloqueado')?'bad':'muted'));row.append(left);
const val=m.precos?.[p[0]];
const price=val==null?'—':money(val);
if(st.startsWith('Bloqueado'))row.append(node('span',val==null?'—':price+' (teórico)','muted'));else row.append(node('strong',price,'gold'));return row;}
function setActions(){show('admin-actions',state.admin);}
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
function openEditor(m=null){if(!state.admin)return;state.editing=m;state.importTarget=null;clearForm();if(m)fillForm(m);el('editor-title').textContent=m?'Editar — '+m.fabricante+' '+m.modelo:'Cadastrar aparelho';show('new-model-methods',!m);clear('form-error');section('editor');}
function editModel(m){openEditor(m);}
function openImport(target=null){if(!state.admin)return;state.importTarget=target;state.editing=target;el('import-title').textContent=target?'Atualizar por importação — '+target.fabricante+' '+target.modelo:'Importar precificação';el('import-text').value='';clear('import-error');section('import-panel');}
function numberInput(value,key,dp){const raw=String(value??'').trim();if(!raw)return null;const rx=dp===4?/^\d+(?:[.,]\d{1,4})?$/:/^\d+(?:[.,]\d{1,2})?$/;if(!rx.test(raw))throw Error('Número inválido em '+key+'. Use ponto ou vírgula, sem separador de milhares.');const n=Number(raw.replace(',','.'));if(!Number.isFinite(n)||n<=0)throw Error('Valor deve ser positivo: '+key);return n;}
function boolInput(s,key){const raw=String(s??'').trim().toUpperCase();if(!raw||raw==='PENDENTE')return null;if(raw==='SIM'||raw==='TRUE')return true;if(raw==='NAO'||raw==='NÃO'||raw==='FALSE')return false;throw Error('Compatibilidade inválida: '+key);}
function makeData(form){const v=name=>form.elements.namedItem(name)?.value??'';const d={fabricante:v('fabricante').trim(),modelo:v('modelo').trim(),categoria:v('categoria'),status:v('status'),observacoes:v('observacoes').trim(),fonte:v('fonte').trim(),versao_precificacao:v('versao_precificacao')||null,precos:{}};
for(const name of surfaces)d[name]=boolInput(v(name),name);
for(const name of ['area_frente','area_traseira','area_cameras'])d[name]=numberInput(v(name),name,4);
for(const name of ['valor_mercado','fvc'])d[name]=numberInput(v(name),name,2);
for(const name of ['TG01','TG02','TG03','TG04']){const n=numberInput(v(name),name,2);if(n!==null)d.precos[name]=n;}
return d;}
function validateData(d,target=null,origin='manual'){if(d.fabricante.length<2||d.modelo.length<2)throw Error('Informe fabricante e modelo.');if(!['Smartphone','Tablet','Relógio','Controle de drone'].includes(d.categoria))throw Error('Categoria inválida.');if(!['Validado','Provisório','Pendente'].includes(d.status))throw Error('Status inválido.');if(d.comp_frente===false)throw Error('Todos os pacotes exigem frente: modelo sem pacote aplicável.');for(const p of packages){const n=d.precos[p[0]];const blocked=p[2].some(s=>d[s]===false);if(!blocked&&n==null)throw Error('Informe o preço de '+p[0]+' ou marque a superfície incompatível.');if(n!=null&&(n<150||n>450))throw Error('Preço fora do intervalo permitido em '+p[0]+' (R$ 150 a R$ 450).');}
if(d.status==='Validado'&&surfaces.some(s=>d[s]===null))throw Error('Modelo validado não pode ter compatibilidade pendente.');if(d.fvc!==null&&![.4,.5,.6,.7,.8,.9,1,1.2,1.4].includes(d.fvc))throw Error('FVC fora das faixas aprovadas.');
if(state.models.some(m=>norm(m.fabricante)===norm(d.fabricante)&&norm(m.modelo)===norm(d.modelo)&&m.id!==(target?.id??null)))throw Error('Este aparelho já está cadastrado. Use a opção Editar.');
if(origin==='import'&&d.versao_precificacao==='V04'&&d.valor_mercado!==null){const urls=(d.fonte.match(/https?:\/\/\S+/g)||[]);if(urls.length<3)throw Error('V04 exige links de pelo menos três ofertas válidas.');}
}
function parseImport(text){const lines=text.trim().split(/\r?\n/).map(x=>x.trim()).filter(Boolean);if(lines[0]!=='TAURON_IMPORT_V1'||lines.at(-1)!=='FIM_TAURON_IMPORT')throw Error('Bloco TAURON_IMPORT_V1 inválido. Verifique início e fim.');if(lines.length!==importKeys.length+2)throw Error('O bloco deve conter exatamente as 19 chaves obrigatórias.');
const raw={};for(const line of lines.slice(1,-1)){const pos=line.indexOf('=');if(pos<1)throw Error('Linha sem CHAVE=VALOR.');const key=line.slice(0,pos).trim();if(!importKeys.includes(key)||Object.hasOwn(raw,key))throw Error('Chave desconhecida ou duplicada: '+key);raw[key]=line.slice(pos+1).trim();}
for(const key of importKeys)if(!Object.hasOwn(raw,key))throw Error('Campo ausente: '+key);
const categories=['Smartphone','Tablet','Relógio','Controle de drone'];const cat=categories.find(x=>norm(x)===norm(raw.CATEGORIA));const statuses={VALIDADO:'Validado',PROVISORIO:'Provisório',PENDENTE:'Pendente'};const st=statuses[norm(raw.STATUS).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase()];
const d={fabricante:raw.FABRICANTE,modelo:raw.MODELO,categoria:cat,status:st,comp_frente:boolInput(raw.COMP_FRENTE,'COMP_FRENTE'),comp_traseira:boolInput(raw.COMP_TRASEIRA,'COMP_TRASEIRA'),comp_cameras:boolInput(raw.COMP_CAMERAS,'COMP_CAMERAS'),area_frente:numberInput(raw.AREA_FRENTE,'AREA_FRENTE',4),area_traseira:numberInput(raw.AREA_TRASEIRA,'AREA_TRASEIRA',4),area_cameras:numberInput(raw.AREA_CAMERAS,'AREA_CAMERAS',4),valor_mercado:numberInput(raw.VALOR_MERCADO,'VALOR_MERCADO',2),fvc:numberInput(raw.FVC,'FVC',2),versao_precificacao:raw.PRECIFICACAO,observacoes:raw.OBSERVACOES,fonte:raw.FONTES,precos:{}};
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
el('history-list').append(node('h3',m.fabricante+' '+m.modelo));if(!data?.length)el('history-list').append(node('p','Sem alterações registradas após a implantação deste controle.','muted'));for(const x of data||[]){const card=node('div','','history-card');const time=new Date(x.registrado_em).toLocaleString('pt-BR');card.append(node('strong',(x.acao==='CRIAR'?'Cadastro':'Edição')+' · '+time));const before=x.antes||{},after=x.depois||{};const changed=Object.keys(after).filter(k=>JSON.stringify(before[k])!==JSON.stringify(after[k])).filter(k=>!['alterado_em','versao_registro'].includes(k));card.append(node('p','Campos: '+(changed.join(', ')||'nenhum'),'muted'));el('history-list').append(card);}section('history-panel');}
async function updateSession(){const {data,error:err}=await db.auth.getSession();if(err)error('login-error',err.message);const logged=!!data?.session;show('signin',!logged);show('workspace',logged);show('logout',logged);if(!logged){state.admin=false;return;}
const {data:profile,error:pErr}=await db.from('meu_perfil_tauron_app').select('perfil,ativo').maybeSingle();state.admin=!pErr&&profile?.ativo===true&&profile?.perfil==='administrador';setActions();if(!pErr&&!profile)error('data-error','Conta autenticada, mas ainda não autorizada para acessar o catálogo.');await loadCatalog();section('catalog');}
el('login-form').addEventListener('submit',async e=>{e.preventDefault();clear('login-error');el('login-submit').disabled=true;const {error:err}=await db.auth.signInWithPassword({email:el('email').value.trim(),password:el('password').value});el('login-submit').disabled=false;el('password').value='';if(err){error('login-error','Falha no login: '+err.message);return;}await updateSession();});
el('logout').addEventListener('click',async()=>{await db.auth.signOut();state.models=[];state.admin=false;await updateSession();});
el('refresh').addEventListener('click',async()=>{if(await loadCatalog())section('catalog');});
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
