import test from 'node:test';
import assert from 'node:assert/strict';
import {agendaOrdered,queueEvent,ordered,recoverQueueAppointments} from '../src/core.js';
import {enforceQueuePresence,projectPresenceQueue} from '../src/features.js';
const day='2026-12-01';
const staff=[{id:'alana',name:'Alana',active:true},{id:'camila',name:'Camila',active:true}];
const base=()=>({people:staff.map(p=>({name:p.name,status:'absent',presenceDate:day})),nextUp:'Camila',agendaNextUp:'Camila',counts:{},future:[]});
const schedule=q=>queueEvent(q,{type:'schedule',id:'new',professional:'Alana',client:'Cliente',at:'2026-12-02T12:00:00-03:00',createdAt:day+'T15:00:00Z',day});
test('agendar para Alana ausente avança Agenda para Camila após projetar presença',()=>{
 const q=schedule(base());
 const projected=enforceQueuePresence(projectPresenceQueue(q,[],staff,day),staff,[],day);
 assert.deepEqual(agendaOrdered(projected).map(p=>p.name),['Camila','Alana']);
 assert.deepEqual(ordered(projected,false,day),[]);
 assert.equal(projected.future[0].professional,'Alana');
 assert.equal(projected.nextUp,'Camila');
});
test('vez devolvida não repete Alana quando ela já é a primeira da rotação normal',()=>{
 const q=base();q.agendaReturns=[{appointmentId:'cancelled',professional:'Alana'}];
 const next=schedule(q);
 assert.deepEqual(agendaOrdered(next).map(p=>p.name),['Camila','Alana']);
 assert.equal(next.nextUp,'Camila');assert.deepEqual(next.counts,{});
});

test('leitura recupera avanço perdido somente com evidência do último agendamento',()=>{
 const q=base();q.future=[{id:'saved',professional:'Alana',client:'Cliente',at:'2026-12-02T12:00:00-03:00',status:'scheduled'}];
 const events=[{kind:'queue_event',data:{service:'nails',at:day+'T15:00:00Z',event:{type:'schedule',id:'saved',professional:'Alana',client:'Cliente',at:q.future[0].at}}}];
 const next=recoverQueueAppointments(q,'nails',events);
 assert.deepEqual(agendaOrdered(next).map(p=>p.name),['Camila','Alana']);
 assert.equal(next.nextUp,'Camila');assert.equal(next.future.length,1);
 assert.deepEqual(recoverQueueAppointments(next,'nails',events),next);
 const later=[...events,{kind:'queue_event',data:{service:'nails',at:day+'T16:00:00Z',event:{type:'pass',mode:'agenda',name:'Camila'}}}];
 assert.equal(agendaOrdered(recoverQueueAppointments(q,'nails',later))[0].name,'Alana');
 assert.equal(agendaOrdered(recoverQueueAppointments(q,'nails',[]))[0].name,'Alana');
});
