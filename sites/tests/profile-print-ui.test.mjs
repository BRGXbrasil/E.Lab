import test from 'node:test';import assert from 'node:assert/strict';import vm from 'node:vm';import {HTML} from '../src/ui.js';
const id='6a8d2c0d-e595-40fe-a530-6f2903b38eaa';
function ui(){
 let printed='',printCalls=0;
 const form={},el={innerHTML:'',style:{},dataset:{},addEventListener(){},querySelector(){return form},showModal(){this.open=true},close(){this.open=false}},popup={opener:{},document:{open(){},write(html){printed=html},close(){}},focus(){},print(){printCalls++}};
 const context=vm.createContext({document:{querySelector:()=>el,addEventListener(){}},location:{hash:''},window:{addEventListener(){},scrollTo(){},open(){return popup}},Date,Intl,URL,structuredClone,setTimeout(){},clearTimeout(){},console,crypto});
 const code=HTML.match(/<script type="module">([\s\S]*?)<\/script>/)[1].split("try{C=await request('/catalog.json')")[0];vm.runInContext(code,context);
 vm.runInContext(`session={role:'reception',name:'Recepção'};submittedProfiles=[{id:'${id}',created_at:'2026-12-01T13:00:00Z',submission:{answers:{name:'Cliente exemplo',ritual:'Chá'},consentContact:false}}];records=[{id:'profile-appointment/${id}',kind:'profile_appointment',revision:1,data:{profileId:'${id}',appointmentDate:'2026-12-05'}}];`,context);
 return {context,el,popup,get printed(){return printed},get printCalls(){return printCalls}};
}
test('perfil recebido exibe data salva e imprime somente a ficha selecionada',()=>{
 const state=ui();const html=vm.runInContext('uxProfileDetail(submittedProfiles[0])',state.context);
 assert.match(html,/05\/12\/2026/);assert.match(html,/data-action="profile-print"/);assert.match(html,/data-action="profile-appointment"/);
 vm.runInContext(`printSubmittedProfile('${id}')`,state.context);assert.equal(state.printCalls,1);assert.ok(state.printed.includes('Cliente exemplo'));assert.ok(state.printed.includes('05/12/2026'));assert.equal(state.popup.opener,null);
 vm.runInContext(`session=null`,state.context);assert.throws(()=>vm.runInContext(`printSubmittedProfile('${id}')`,state.context),/restrito/);
});
test('impressão sem data abre preenchimento e não inventa agendamento',()=>{
 const state=ui();vm.runInContext(`records=[];printSubmittedProfile('${id}')`,state.context);
 assert.equal(state.printCalls,0);assert.match(state.el.innerHTML,/type="date"/);assert.match(state.el.innerHTML,/name="appointmentDate"/);assert.match(state.el.innerHTML,/required/);
});
