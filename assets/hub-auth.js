(()=>{
 const SUPABASE_URL='https://yrmsnykdxxqomkvxqnki.supabase.co';
 const PUBLIC_KEY='sb_publishable_nviD65C5Y-mgrj04dwEheQ_x17AjVfL';
 const API='https://elab.dazzlingbegonia2.chatgpt.site';
 const RECOVERY_URL='https://brgxbrasil.github.io/E.Lab/?recovery=1';
 const OWNER_EMAIL='dieggo.borges@gmail.com';
 const app=document.querySelector('#app');
 const client=window.supabase?.createClient(SUPABASE_URL,PUBLIC_KEY,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true,storageKey:'elab-hub-auth'}});
 let resolveReady,authenticatedId=null,recovering=/[?&]recovery=1(?:&|$)/.test(location.search||'')||/(?:^#|&)type=recovery(?:&|$)/.test(location.hash||'');
 const ready=new Promise(resolve=>{resolveReady=resolve});
 const escape=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 function showLogin(message=''){
  app.innerHTML=`<main class="login-page"><section class="card login-card"><div class="wordmark">BRGX<span>HUB</span></div><h1>Entrar</h1><p class="sub">Entre com seu e-mail e a senha do BRGX. No primeiro acesso, defina sua senha pelo link enviado ao e-mail.</p><form id="hub-login"><label><span class="field-label">E-mail</span><input class="field" name="username" type="email" autocomplete="username" value="dieggo.borges@gmail.com" readonly required></label><label><span class="field-label">Senha</span><input class="field" name="password" type="password" autocomplete="current-password" maxlength="200" required></label><p id="login-feedback" role="status" aria-live="polite">${escape(message)}</p><button class="btn primary" type="submit">Entrar</button></form><button class="btn" id="open-recovery" type="button">Primeiro acesso / Esqueci minha senha</button></section></main>`;
  const recoveryButton=document.querySelector('#open-recovery');if(recoveryButton)recoveryButton.onclick=()=>showRecoveryRequest();
  const form=document.querySelector('#hub-login');
  form.addEventListener('submit',async event=>{
   event.preventDefault();const button=form.querySelector('button'),feedback=document.querySelector('#login-feedback');button.disabled=true;feedback.textContent='Entrando…';
   try{
    if(!client)throw Error('Não foi possível carregar o login. Atualize a página.');
    const username=form.elements.username.value.trim(),password=form.elements.password.value;if(username.toLowerCase()!==OWNER_EMAIL)throw Error('Acesso exclusivo do proprietário.');
    if(username.includes('@')){const {error}=await client.auth.signInWithPassword({email:username,password});if(error)throw Error('Usuário ou senha inválidos.');}
    else{
     const response=await fetch(SUPABASE_URL+'/functions/v1/elab-login',{method:'POST',headers:{'Content-Type':'application/json',apikey:PUBLIC_KEY},body:JSON.stringify({username,password})});
     const data=await response.json();if(!response.ok||!data.access_token||!data.refresh_token)throw Error(response.status===401?'Usuário ou senha inválidos.':'Não foi possível entrar. Tente novamente.');
     const {error}=await client.auth.setSession({access_token:data.access_token,refresh_token:data.refresh_token});if(error)throw Error('Não foi possível iniciar a sessão.');
    }
    form.elements.password.value='';
    // Check membership before displaying any operational screen.
    const response=await apiFetch('/api/bootstrap');
    if(!response.ok){const data=await response.json();await client.auth.signOut({scope:'local'});throw Error(data.error||'Seu acesso precisa ser autorizado pela gestão.');}
    location.reload();
   }catch(error){feedback.textContent=error.message||'Não foi possível entrar. Tente novamente.';button.disabled=false;}
  });
 }
 function loginFrame(title,subtitle,content){return `<main class="login-page"><section class="card login-card"><div class="wordmark">BRGX<span>HUB</span></div><h1>${escape(title)}</h1><p class="sub">${escape(subtitle)}</p>${content}</section></main>`}
 function showRecoveryRequest(message=''){
  app.innerHTML=loginFrame('Definir minha senha','Receba um link no e-mail cadastrado para criar ou recuperar sua senha.',`<form id="hub-recovery"><label><span class="field-label">Seu e-mail</span><input class="field" name="email" type="email" autocomplete="email" value="dieggo.borges@gmail.com" readonly required></label><p id="recovery-feedback" role="status" aria-live="polite">${escape(message)}</p><button class="btn primary" type="submit">Enviar link</button></form><button class="btn" id="back-to-login" type="button">Voltar para entrar</button>`);
  document.querySelector('#back-to-login').onclick=()=>showLogin();
  const form=document.querySelector('#hub-recovery');form.addEventListener('submit',async event=>{
   event.preventDefault();const button=form.querySelector('button'),feedback=document.querySelector('#recovery-feedback');button.disabled=true;
   try{const {error}=await client.auth.resetPasswordForEmail(form.elements.email.value.trim(),{redirectTo:RECOVERY_URL});if(error)throw Error('Não foi possível enviar o link. Aguarde alguns minutos e tente novamente.');feedback.textContent='Se o e-mail estiver cadastrado, você receberá um link para definir a senha. Confira também o spam.';}catch(error){feedback.textContent=error.message||'Não foi possível enviar o link.';}finally{button.disabled=false;}
  });
 }
 function showPasswordForm(){
  app.innerHTML=loginFrame('Crie sua senha do BRGX','Escolha uma senha e confirme abaixo.',`<form id="hub-password"><label><span class="field-label">Nova senha</span><input class="field" name="password" type="password" autocomplete="new-password" minlength="8" maxlength="200" required></label><label><span class="field-label">Repita a nova senha</span><input class="field" name="confirmation" type="password" autocomplete="new-password" minlength="8" maxlength="200" required></label><p class="help">Use pelo menos 8 caracteres.</p><p id="password-feedback" role="status" aria-live="polite"></p><button class="btn primary" type="submit">Salvar minha senha</button></form>`);
  const form=document.querySelector('#hub-password');form.addEventListener('submit',async event=>{
   event.preventDefault();const button=form.querySelector('button'),feedback=document.querySelector('#password-feedback');
   if(form.elements.password.value!==form.elements.confirmation.value){feedback.textContent='As senhas precisam ser iguais.';return;}
   if(form.elements.password.value.length<8){feedback.textContent='Use pelo menos 8 caracteres.';return;}button.disabled=true;
   try{const {error}=await client.auth.updateUser({password:form.elements.password.value});if(error)throw Error('Não foi possível salvar. O link pode ter expirado; solicite um novo link.');form.elements.password.value='';form.elements.confirmation.value='';recovering=false;authenticatedId=null;window.history?.replaceState(null,'',location.pathname||'/E.Lab/');await client.auth.signOut({scope:'local'});showLogin('Senha definida. Entre com seu e-mail e a nova senha.');}catch(error){feedback.textContent=error.message;button.disabled=false;}
  });
 }

 async function apiFetch(path,options={}){
  if(!/^\/(api\/|catalog\.json(?:$|\?))/.test(path))throw Error('Endereço de operação inválido.');
  const {data,error}=await client.auth.getSession();
  if(error||!data.session?.access_token)throw Object.assign(Error('Entre com seu acesso.'),{status:401});
  const headers=new Headers(options.headers);headers.set('Authorization','Bearer '+data.session.access_token);
  try{return await fetch(API+path,{...options,headers,credentials:'omit',signal:options.signal||AbortSignal.timeout(30000)})}catch(error){if(['TimeoutError','AbortError'].includes(error.name))throw Error('O servidor demorou para responder. Tente novamente.');throw Error('Não foi possível conectar ao servidor. Verifique sua conexão e tente novamente.');}
 }
 window.elabAuth={ready,fetch:apiFetch,showError:showLogin,async signOut(){await client?.auth.signOut({scope:'local'});location.reload()}};
 if(!client){showLogin('Não foi possível carregar o login. Atualize a página.');return;}
 client.auth.onAuthStateChange((event,session)=>{
  if(event==='PASSWORD_RECOVERY'){recovering=true;showPasswordForm();return;}
  if(recovering)return;
  if(event==='SIGNED_OUT'&&authenticatedId){location.reload();return}
  if(session&&authenticatedId&&session.user.id!==authenticatedId)location.reload();
 });
 client.auth.getSession().then(async({data,error})=>{
  if(data.session?.user?.email&&data.session.user.email.toLowerCase()!==OWNER_EMAIL){await client.auth.signOut({scope:'local'});showLogin('Entre com dieggo.borges@gmail.com e sua senha do BRGX.');return;}
  if(recovering){if(error||!data.session)showRecoveryRequest('Seu link expirou ou é inválido. Solicite um novo link.');else showPasswordForm();return;}
  if(error||!data.session){showLogin();return;}
  authenticatedId=data.session.user.id;resolveReady();
 }).catch(()=>showLogin('Não foi possível recuperar sua sessão. Entre novamente.'));
})();
