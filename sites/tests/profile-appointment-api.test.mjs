import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {DatabaseSync} from 'node:sqlite';
import worker from '../dist/server/index.js';
const profileId='6a8d2c0d-e595-40fe-a530-6f2903b38eaa',id='profile-appointment/'+profileId;
test('recepção grava e altera data por perfil com histórico, validação e controle de revisão',async()=>{
 const sql=new DatabaseSync(':memory:');sql.exec(fs.readFileSync('drizzle/0000_operations.sql','utf8'));
 const db={prepare(query){let values=[];const p={bind(...v){values=v;return p},async first(){return sql.prepare(query).get(...values)||null},async all(){return {results:sql.prepare(query).all(...values)}},async run(){const r=sql.prepare(query).run(...values);return {meta:{changes:Number(r.changes)}}}};return p},async batch(items){sql.exec('BEGIN');try{const out=[];for(const item of items)out.push(await item.run());sql.exec('COMMIT');return out}catch(e){sql.exec('ROLLBACK');throw e}}};
 let role='reception';const oldFetch=globalThis.fetch;
 globalThis.fetch=async url=>{assert.ok(String(url).endsWith('/elab-hub-identity'));return Response.json({id:profileId,email:'fixture@example.test',name:'Recepção',role})};
 const call=async(body,path='/api/save')=>{const result=await worker.fetch(new Request('https://elab.test'+path,{method:body?'POST':'GET',headers:{authorization:'Bearer fixture',origin:'https://elab.test','content-type':'application/json'},body:body?JSON.stringify(body):undefined}),{DB:db});return {status:result.status,data:await result.json()}};
 const body={id,kind:'profile_appointment',data:{profileId,appointmentDate:'2026-12-03'},revision:0};
 try{
  const saved=await call(body);assert.equal(saved.status,200);assert.equal(saved.data.revision,1);
  let loaded=await call(null,'/api/bootstrap');assert.equal(loaded.data.records.find(r=>r.id===id).data.appointmentDate,'2026-12-03');
  assert.equal((await call({...body,revision:1,data:{profileId,appointmentDate:'2026-02-30'}})).status,400);
  assert.equal((await call({...body,id:'other'})).status,400);
  assert.equal((await call(body)).status,409);
  assert.equal((await call({...body,revision:1,data:{profileId,appointmentDate:'2026-12-05',consentPrivacy:false}})).status,200);
  loaded=await call(null,'/api/bootstrap');assert.deepEqual(loaded.data.records.find(r=>r.id===id).data,{profileId,appointmentDate:'2026-12-05'});
  assert.equal(sql.prepare('SELECT count(*) AS n FROM audit WHERE record_id=?').get(id).n,2);
  role='controls';assert.equal((await call({...body,revision:2})).status,403);
  loaded=await call(null,'/api/bootstrap');assert.ok(!loaded.data.records.some(r=>r.id===id));
 }finally{globalThis.fetch=oldFetch;sql.close()}
});
