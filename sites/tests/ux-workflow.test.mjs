import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import vm from 'node:vm';
const read=f=>fs.readFileSync(f,'utf8'),strip=s=>s.replace(/^import .*?;\n/gm,'').replace(/export /g,'');
function ui(role='manager'){
 const app={innerHTML:'',addEventListener(){},querySelector(){return null},querySelectorAll(){return []}},form={querySelector(){return null}},button={disabled:false},dialog={innerHTML:'',dataset:{},open:false,addEventListener(){},querySelector(s){return s==='form'?form:s==='[type=submit]'?button:null},showModal(){this.open=true},close(){this.open=false}};
 const context=vm.createContext({document:{querySelector:s=>s==='#app'?app:dialog,addEventListener(){}},location:{hash:'',origin:'https://elab.test'},window:{addEventListener(){},scrollTo(){}},Date,Intl,URL,structuredClone,setTimeout,clearTimeout,console,crypto,FormData:class extends Map{constructor(){super()}},fetch(){assert.fail('No backend request in presentation checks')}});
 vm.runInContext(strip(read('src/core.js'))+'\n'+strip(read('src/performance-report.js'))+'\n'+strip(read('src/profile-invitation.js'))+'\n'+strip(read('src/profile-print.js'))+'\n'+strip(read('src/stock-coverage.js'))+'\n'+read('src/client.js').replace('// __FEATURE_CLIENT__',read('src/feature-client.js')+'\n'+read('src/avec-client.js')).split("try{C=await request('/catalog.json')")[0],context);
 vm.runInContext(`C=${JSON.stringify({...JSON.parse(read('src/catalog.json')),questions:JSON.parse(read('src/profile-questions.json'))})};session={id:'person',name:'Pessoa',role:'${role}'};date='2026-11-28';presenceState={staff:[],shifts:[],events:[]};view='panel';render()`,context);return {context,app,dialog,form};
}
test('grouped navigation exposes routines/history, restricts administration and shares mobile destinations',()=>{
 for(const role of ['manager','reception','controls','professional']){const {app}=ui(role);const primary=app.innerHTML.split('</nav>')[0];assert.match(primary,/Operação/);assert.match(primary,/Conhecimento/);assert.match(primary,/data-id="routines"/);assert.match(primary,/data-id="history"/);assert.equal(primary.includes('data-id="manage"'),role==='manager');assert.match(app.innerHTML,/aria-label="Atalhos no celular"/);assert.ok(!app.innerHTML.includes('data-id="training"'));assert.ok(!app.innerHTML.includes('Quadro E.Lab'));}
});
test('each routine has one action while read-only routines do not create a write control',()=>{
 const {context}=ui('reception');const html=vm.runInContext("runRow({task:tasks().find(t=>t.area==='reception'),id:'run/example',date,status:'pending'})",context);assert.equal((html.match(/data-action="run"/g)||[]).length,1);assert.match(html,/<span class="check/);assert.ok(!html.includes('>Registrar</button>'));
 vm.runInContext('session.temporaryReadOnly=true',context);assert.ok(!vm.runInContext("runRow({task:tasks().find(t=>t.area==='reception'),id:'run/example',date,status:'pending'})",context).includes('data-action="run"'));
});
test('record details explain status and observation, with raw fields in a secondary disclosure',()=>{
 const {context,dialog}=ui();vm.runInContext(`records=[{id:'example',kind:'entry',data:{title:'Registro',status:'open',area:'reception',note:'<script>bad</script>'},updatedBy:'Pessoa',updatedAt:'2026-11-28T14:00:00Z'}];detailsModal('example')`,context);assert.match(dialog.innerHTML,/record-summary/);assert.match(dialog.innerHTML,/Aberta/);assert.match(dialog.innerHTML,/&lt;script&gt;bad&lt;\/script&gt;/);assert.match(dialog.innerHTML,/<details class="technical-details">/);assert.ok(!dialog.innerHTML.includes('<script>bad'));
});
test('changing a modal step keeps the replacement open instead of closing it as a completed save',async()=>{
 const {context,dialog,form}=ui();vm.runInContext("refresh=async()=>{};toast=()=>{};modal('Primeira','Conteúdo','Continuar',async()=>modal('Segunda','Conteúdo','Concluir',async()=>{}))",context);const submit=form.onsubmit;await submit({preventDefault(){},target:form});assert.ok(dialog.open);assert.match(dialog.innerHTML,/Segunda/);
});
test('global area search follows role restrictions and completion shows actual supplied import totals',()=>{
 const {context,dialog}=ui('reception');assert.equal(vm.runInContext("uxSearchItems('administração').length",context),0);vm.runInContext("importComplete({done:12,skipped:3})",context);assert.match(dialog.innerHTML,/aria-current="step"/);assert.match(dialog.innerHTML,/>12<\/strong>/);assert.match(dialog.innerHTML,/>3<\/strong>/);assert.match(dialog.innerHTML,/repetidos preservados/);
});
