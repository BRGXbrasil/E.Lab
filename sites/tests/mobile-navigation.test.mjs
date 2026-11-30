import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import vm from 'node:vm';
// Resolve the actual rules for the bottom nav, including global nav defaults,
// media conditions, specificity and source order. This catches inherited layout
// rules that a class-only assertion misses, without requiring an auth session.
function navStyle(css,width){const resolved={};let order=0;
 function visit(text){let i=0;while(i<text.length){const start=text.indexOf('{',i);if(start<0)break;let end=start+1,depth=1;for(;end<text.length&&depth;end++){if(text[end]==='{')depth++;if(text[end]==='}')depth--;}const selector=text.slice(i,start).trim(),body=text.slice(start+1,end-1);i=end;
  if(selector.startsWith('@media')){const fits=[...selector.matchAll(/(min|max)-width\s*:\s*(\d+)px/g)].every(([,type,n])=>type==='min'?width>=Number(n):width<=Number(n));if(fits&&!selector.includes('print'))visit(body);continue;}if(selector.startsWith('@'))continue;
  for(const rule of selector.split(',').map(x=>x.trim())){if(!['nav','.mobile-navigation'].includes(rule))continue;const score=rule==='nav'?1:10;order++;for(const declaration of body.split(';')){const colon=declaration.indexOf(':');if(colon<0)continue;const key=declaration.slice(0,colon).trim(),value=declaration.slice(colon+1).trim();if(!resolved[key]||score>resolved[key].score||score===resolved[key].score&&order>=resolved[key].order)resolved[key]={value,score,order};}}
 }}visit(css.replace(/\/\*[\s\S]*?\*\//g,''));return Object.fromEntries(Object.entries(resolved).map(([key,item])=>[key,item.value]));}
test('phone and tablet shortcuts stay in one compact horizontal row despite global nav styles',()=>{
 const css=fs.readFileSync('src/style.css','utf8');
 for(const width of [320,360,390,430,760,820,899]){const style=navStyle(css,width);assert.equal(style.display,'flex',String(width));assert.equal(style['flex-direction'],'row',String(width));assert.equal(style['flex-wrap'],'nowrap',String(width));assert.match(style.height,/68px/);}
 for(const width of [900,1024,1440])assert.equal(navStyle(css,width).display,'none',String(width));
});
test('both mobile menu controls share state and selecting a destination closes the overlay',()=>{
 const source=fs.readFileSync('src/client.js','utf8'),pick=name=>{const a=source.indexOf('function '+name+'('),b=source.indexOf('\nfunction ',a+10);return source.slice(a,b)};
 const state={sidebar:false,shell:false,focus:0},button=()=>({attrs:new Map([['aria-expanded','false']]),setAttribute(k,v){this.attrs.set(k,v)},getAttribute(k){return this.attrs.get(k)},focus(){state.focus++}}),top=button(),bottom=button();
 const app={querySelector(s){return s==='.menu-toggle'?top:s==='.sidebar'?{classList:{toggle(k,v){state.sidebar=v}}}:s==='.shell'?{classList:{toggle(k,v){state.shell=v}}}:null},querySelectorAll(){return [top,bottom]}};
 const context=vm.createContext({app,session:{role:'manager'},location:{hash:''},window:{scrollTo(){}},render(){},refresh:async()=>{},toast(){}});
 vm.runInContext("let view='panel',area='all',tab='today',search='';"+pick('setMenu')+'\n'+pick('navigate'),context);vm.runInContext('setMenu(true)',context);assert.equal(top.getAttribute('aria-expanded'),'true');assert.equal(bottom.getAttribute('aria-expanded'),'true');assert.ok(state.shell&&state.sidebar);
 vm.runInContext("navigate('history')",context);assert.equal(top.getAttribute('aria-expanded'),'false');assert.equal(bottom.getAttribute('aria-expanded'),'false');assert.equal(state.shell,false);assert.equal(state.sidebar,false);assert.equal(context.location.hash,'history');
});
