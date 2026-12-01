import test from 'node:test';
import assert from 'node:assert/strict';
import {profilePrintHtml,formatProfileAppointment} from '../src/profile-print.js';
const row={id:'6a8d2c0d-e595-40fe-a530-6f2903b38eaa',created_at:'2026-11-21T00:49:00Z',submission:{answers:{name:'Cliente exemplo',whatsapp:'(11) 99999-0000',ritual:'Chá',service:'Adoro conversar',hair:'Volume',care:'<img src=x onerror=alert(1)>',inspiration:'Referência da cliente'},consentContact:false,consentMarketing:true,consentImage:false,consentPrivacy:true,privacyVersion:'2026-11-16'}};
test('ficha reproduz modelo da recepção com agendamento separado do recebimento e autorizações explícitas',()=>{
 const html=profilePrintHtml(row,'2026-12-03');
 for(const value of ['Painel Recepção','Cliente exemplo','03/12/2026','20/11/2026','21:49','WhatsApp','Volume','Referência da cliente','NÃO — Mensagens de agendamento','SIM — Novidades e convites','NÃO — Uso de imagem','2026-11-16'])assert.ok(html.includes(value),value);
 assert.ok(html.includes('&lt;img src=x onerror=alert(1)&gt;'));assert.ok(!html.includes('<img src=x'));
 assert.ok(!html.includes('Isabella'));assert.ok(!html.includes('(21) 99776'));
});
test('datas ausentes ou inválidas não viram data atual nem aniversário',()=>{
 assert.equal(formatProfileAppointment('2026-12-03'),'03/12/2026');
 for(const date of ['',undefined,'2026-02-30','2026-13-01'])assert.equal(formatProfileAppointment(date),'Não informado');
});
test('respostas extensas permanecem completas na impressão',()=>{
 const text='Texto da cliente. '.repeat(450);const html=profilePrintHtml({...row,submission:{...row.submission,answers:{...row.submission.answers,care:text}}},'2026-12-03');
 assert.ok(html.includes(text.trim()));
});
