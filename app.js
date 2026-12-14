let M=[];
const DEFAULT_STAGE_SVG="data:image/svg+xml;utf8,"+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 520"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#1e1b4b"/><stop offset="50%" stop-color="#3b0764"/><stop offset="100%" stop-color="#090a12"/></linearGradient></defs><rect width="400" height="520" fill="url(#g)"/><circle cx="200" cy="210" r="64" fill="rgba(236,72,153,0.18)" stroke="rgba(236,72,153,0.45)" stroke-width="2"/><text x="200" y="226" font-size="48" text-anchor="middle" fill="#f472b6">🎥</text><text x="200" y="315" font-size="18" font-family="sans-serif" font-weight="bold" text-anchor="middle" fill="#e2e8f0">CamChat LIVE</text></svg>');

const $=(id)=>document.getElementById(id);
const fConfig={apiKey:"AIzaSyDZvXxOL8Klbg_Q2CfEZjukWbx9DCZcXkQ",authDomain:"camchat-900d6.firebaseapp.com",databaseURL:"https://camchat-900d6-default-rtdb.firebaseio.com",projectId:"camchat-900d6",storageBucket:"camchat-900d6.firebasestorage.app",messagingSenderId:"434447301379",appId:"1:434447301379:web:a5571e06a1c69530cb0736"};
let auth,db,user=null,curShow=null,mediaStream=null,studioInterval=null,liveRealModels=[],streamTimerSecs=600,streamTimerInterval=null,deferredPrompt=null;
const BEP20="0x29f0f1edd5258ee3b7553bff665df4d1dd811af0";
try{if(!firebase.apps.length)firebase.initializeApp(fConfig);auth=firebase.auth();db=firebase.firestore();}catch(e){}

const ADMIN="kervinjose022@gmail.com";
const isAdmin=(em,rol)=>em&&(em.toLowerCase()===ADMIN.toLowerCase()||(rol&&rol.toLowerCase().includes("admin")));
const isModel=(rol)=>rol&&(rol.toLowerCase().includes("modelo")||rol.toLowerCase().includes("streamer"));

// SINTETIZADOR DE AUDIO PARA REGALOS (Web Audio API)
function reproducirSonidoRegalo(){
  try{
    const ctx=new (window.AudioContext||window.webkitAudioContext)();
    const osc=ctx.createOscillator(),gain=ctx.createGain();
    osc.type="sine";
    osc.frequency.setValueAtTime(587.33,ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(880,ctx.currentTime+0.15);
    osc.frequency.exponentialRampToValueAtTime(1174.66,ctx.currentTime+0.35);
    gain.gain.setValueAtTime(0.25,ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01,ctx.currentTime+0.6);
    osc.connect(gain);gain.connect(ctx.destination);
    osc.start();osc.stop(ctx.currentTime+0.6);
  }catch(e){}
}

let subTabDesc="descubrir",catFilter="all",subTabFiesta="fiesta",subTabParaTi="parati",reelIdx=0,curPerfilIdx=0,curParty=null,selectedPartySeat=0,curDMId=null;
let partyRooms=[];
let pendingVipTarget=null,pendingUnlockVideo=null,activePlayerVideo=null,pendingCallTarget=null;
const CALL_PRICE_2500=2500;
const AI_IDS=["vanessa","camila","nicole","scarlet"];
let socialState=JSON.parse(localStorage.getItem("cam_social")||"null")||{following:[],unlockedRooms:[],unlockedVideos:[],raceChipsByUid:{},raceHistory:[],missions:{checkin:false,visit:false,gift:false},xp:0,country:"Venezuela",flag:"🇻🇪",lang:"Español",dms:{}};
socialState.following=(socialState.following||[]).filter(id=>!AI_IDS.includes(id));
socialState.unlockedRooms=Array.isArray(socialState.unlockedRooms)?socialState.unlockedRooms:[];
socialState.unlockedVideos=Array.isArray(socialState.unlockedVideos)?socialState.unlockedVideos:[];
socialState.raceChipsByUid=(socialState.raceChipsByUid&&typeof socialState.raceChipsByUid==="object")?socialState.raceChipsByUid:{};
socialState.raceHistory=Array.isArray(socialState.raceHistory)?socialState.raceHistory:[];
AI_IDS.forEach(id=>{if(socialState.dms)delete socialState.dms[id];});
function saveSocial(){localStorage.setItem("cam_social",JSON.stringify(socialState));syncPerfilUI();}

function hasRoomAccess(m){
  if(!m||m.categoria!=="18+")return true;
  if(user&&(isAdmin(user.email,user.rol)||user.uid===m.id))return true;
  return (socialState.unlockedRooms||[]).includes(m.id);
}
function hasVideoAccess(modelId,videoId){
  if(user&&(isAdmin(user.email,user.rol)||user.uid===modelId))return true;
  return (socialState.unlockedVideos||[]).includes(videoId);
}

function renderModelos(){
  const g=$("grid-modelos"),gv=$("grid-videos-vip");if(!g)return;
  if(subTabDesc==="videos"){
    g.classList.add("hidden");
    if(gv){gv.classList.remove("hidden");renderVideosVIPGrid();}
    return;
  }
  g.classList.remove("hidden");
  if(gv)gv.classList.add("hidden");
  const fLang=($("filtro-idioma")?$("filtro-idioma").value:"all");
  const fPais=($("filtro-pais")?$("filtro-pais").value:"all");
  const list=M.map((m,i)=>({...m,idx:i})).filter(m=>{
    if(catFilter!=="all"&&m.categoria!==catFilter)return false;
    if(fLang!=="all"&&m.lang!==fLang)return false;
    if(fPais!=="all"&&m.country!==fPais)return false;
    if(subTabDesc==="amigos"&&!socialState.following.includes(m.id))return false;
    if(subTabDesc==="cerca"&&m.country!=="Venezuela"&&m.country!=="Colombia")return false;
    return true;
  });
  if(list.length===0){
    const hasFilters=(fLang!=="all"||fPais!=="all"||catFilter!=="all"||subTabDesc!=="descubrir");
    const isAdmOrMod=user&&(isModel(user.rol)||isAdmin(user.email,user.rol));
    const actionBtns=user
      ?(isAdmOrMod
        ?'<button onclick="abrirStudioModelo()" class="btn-p px-4 py-2 text-xs shadow">🔴 Activar mi Cámara en Vivo</button>'
        :'<button onclick="emparejamientoAleatorio()" class="btn-p px-4 py-2 text-xs shadow">⚡ Emparejamiento Gratis</button>')
      :'<button onclick="mostrarModalAuth(\'reg\')" class="btn-p px-4 py-2 text-xs shadow">✨ Registro (Espectador o Modelo)</button>'+
       '<button onclick="mostrarModalAuth(\'login\')" class="bg-zinc-900 border border-pink-500/40 text-pink-300 font-bold px-3.5 py-2 rounded-xl text-xs">🔑 ¿Ya tienes cuenta? Inicia sesión</button>';
    g.innerHTML='<div class="col-span-2 md:col-span-4 text-center py-10 px-4 bg-[#111320] rounded-2xl border border-pink-500/30 space-y-3">'+
      '<div class="w-12 h-12 rounded-2xl bg-pink-500/15 border border-pink-500/40 text-pink-400 mx-auto flex items-center justify-center text-xl"><i class="fa-solid fa-video"></i></div>'+
      '<div><h3 class="text-sm font-black text-white">'+(hasFilters?'No hay modelos en esta categoría o filtro':'Aún no hay modelos conectadas en vivo')+'</h3>'+
      '<p class="text-[11px] text-zinc-400 mt-1 max-w-sm mx-auto">'+(hasFilters?'Prueba cambiando entre Salas Normal, +18 VIP, idioma o país.':'Regístrate gratis y elige si quieres entrar como Espectador o Modelo.')+'</p></div>'+
      '<div class="flex flex-wrap justify-center gap-2">'+
        (hasFilters?'<button onclick="$(\'filtro-idioma\').value=\'all\';$(\'filtro-pais\').value=\'all\';cambiarFiltroCategoria(\'all\');cambiarSubTabDescubrir(\'descubrir\')" class="bg-zinc-800 text-white font-bold px-3 py-1.5 rounded-xl text-xs">Ver todas</button>':'')+
        actionBtns+
      '</div></div>';
  }else{
    g.innerHTML=list.map(m=>{
      const statusBadge=m.en_vivo
        ?'<span class="bg-red-600 text-white font-black text-[8px] px-1.5 py-0.5 rounded-full flex items-center gap-1 shrink-0"><span class="w-1 h-1 rounded-full bg-white ldot"></span> EN VIVO</span>'
        :'<span class="bg-zinc-800/90 text-zinc-200 font-bold text-[8px] px-1.5 py-0.5 rounded-full shrink-0">💄 MODELO</span>';
      const is18=(m.categoria==="18+");
      const catBadge=is18
        ?'<span class="bg-rose-600/95 text-white text-[8px] font-black px-1.5 py-0.5 rounded-full shrink-0">🔞 +18 VIP · 💎 '+formatCompactGems(m.precio_vip)+'</span>'
        :'<span class="bg-emerald-500/90 text-zinc-950 text-[8px] font-black px-1.5 py-0.5 rounded-full shrink-0">🌟 NORMAL</span>';
      const ctaText=(is18&&!hasRoomAccess(m))?('🔞 ENTRAR · 💎 '+m.precio_vip.toLocaleString()):(m.en_vivo?'ENTRAR AL SHOW':'VER SALA');
      return '<div class="mcard '+(is18?'border-rose-500/70 shadow-lg shadow-rose-950/30':(m.en_vivo?'border-pink-500 shadow-lg shadow-pink-900/30':''))+'"><div onclick="abrirPerfilCreadora('+m.idx+')" class="cursor-pointer relative aspect-[3/4] bg-zinc-950 overflow-hidden"><img src="'+m.img+'" onerror="this.onerror=null;this.src=DEFAULT_STAGE_SVG" class="w-full h-full object-cover '+(m.en_vivo?'live-motion':'')+'"><div class="absolute inset-0 bg-gradient-to-t from-[#111320] via-transparent to-black/30"></div><div class="absolute top-1.5 left-1.5 right-1.5 flex items-center justify-between gap-1">'+statusBadge+'<span class="bg-zinc-900/90 border border-amber-500/50 text-amber-300 text-[8px] font-bold px-1.5 py-0.5 rounded-full shrink-0">💎 '+m.c+'/m</span></div><div class="absolute bottom-1.5 left-1.5 right-1.5 flex items-center justify-between gap-1">'+catBadge+'<span class="bg-black/75 text-white text-[8px] font-bold px-1.5 py-0.5 rounded-full truncate">'+m.flag+' '+m.lv+'</span></div></div><div class="p-2 space-y-1.5 flex-1 flex flex-col justify-between"><div onclick="abrirPerfilCreadora('+m.idx+')" class="cursor-pointer"><div class="flex justify-between items-center"><h3 class="font-bold text-xs text-white truncate">'+m.n+'</h3><span class="text-[9px] text-amber-400 font-bold shrink-0">⭐ '+m.s+'</span></div><p class="text-[9px] text-zinc-400 line-clamp-1">'+m.d+'</p></div><button onclick="abrirShow('+m.idx+')" class="w-full '+(is18?'bg-gradient-to-r from-rose-600 to-pink-600 text-white font-black rounded-[10px]':'btn-p')+' py-1.5 text-[11px] shadow active:scale-95 flex items-center justify-center gap-1"><i class="fa-solid fa-video text-[9px]"></i> '+ctaText+'</button></div></div>';
    }).join("");
  }
  renderPanelSalas();
}

let unsubSelf=null,unsubAdminUsers=null,unsubAdminGifts=null,unsubAdminRecharges=null,unsubModelGifts=null,unsubMyUnlocks=null,unsubMyRecharges=null;
let userRechargeStatus={approvedCount:0,pendingCount:0,loaded:false};

function escHtml(s){return String(s||"").replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}

function updateUI(u){
  user=u;
  $("active-user-name").textContent=u?(u.nombre||u.email.split("@")[0]):"Invitado";
  $("auth-buttons").classList.toggle("hidden",!!u);
  $("btn-logout").classList.toggle("hidden",!u);
  const pill=$("user-token-pill");
  pill.classList.toggle("hidden",!u);
  const mBanner=$("model-top-banner");
  const aBanner=$("admin-top-banner");
  const pBtn=$("btn-panel-control");
  const badge=$("active-user-badge");
  if(u){
    pill.classList.add("flex");
    $("header-tokens-val").textContent=u.tokens_balance??0;
    const isAdm=isAdmin(u.email,u.rol);
    const isM=isModel(u.rol);
    if(pBtn){pBtn.classList.toggle("hidden",!isAdm);if(isAdm)pBtn.classList.add("flex");else pBtn.classList.remove("flex");}
    badge.classList.remove("hidden");
    if(isAdm){
      badge.textContent="👑 MASTER";badge.className="px-1 py-0.2 rounded text-[8px] font-black bg-amber-500 text-zinc-950";
      aBanner.classList.remove("hidden");mBanner.classList.add("hidden");
      $("admin-badge-email").textContent=u.email;iniciarEscuchaUsuariosAdmin();
    }else if(isM){
      badge.textContent="💄 MODELO";badge.className="px-1 py-0.2 rounded text-[8px] font-black bg-rose-500 text-white shadow";
      mBanner.classList.remove("hidden");aBanner.classList.add("hidden");
      $("model-badge-name").textContent=u.nombre||u.email.split("@")[0];
      const tokG=u.tokens_ganados||0;
      $("model-badge-tokens").textContent=tokG;
      $("model-badge-usd").textContent="$"+(tokG*0.1).toFixed(1)+" USD";
      iniciarEscuchaPropinasModelo();
    }else{
      badge.textContent="VIP";badge.className="px-1 py-0.2 rounded text-[8px] font-bold bg-pink-900/60 text-pink-300";
      aBanner.classList.add("hidden");mBanner.classList.add("hidden");
    }
  }else{
    if(badge){badge.classList.add("hidden");badge.textContent="";}
    if(pBtn){pBtn.classList.add("hidden");pBtn.classList.remove("flex");}
    aBanner.classList.add("hidden");mBanner.classList.add("hidden");
    if(unsubSelf){unsubSelf();unsubSelf=null;}
    if(unsubAdminUsers){unsubAdminUsers();unsubAdminUsers=null;}
    if(unsubAdminGifts){unsubAdminGifts();unsubAdminGifts=null;}
    if(unsubAdminRecharges){unsubAdminRecharges();unsubAdminRecharges=null;}
    if(unsubModelGifts){unsubModelGifts();unsubModelGifts=null;}
    if(unsubMyUnlocks){unsubMyUnlocks();unsubMyUnlocks=null;}
    if(unsubMyRecharges){unsubMyRecharges();unsubMyRecharges=null;}
    userRechargeStatus={approvedCount:0,pendingCount:0,loaded:false};
  }
  renderModelos();
  syncPerfilUI();
  if($("modal-lucky-race")&&!$("modal-lucky-race").classList.contains("hidden"))renderLuckyRaceUI();
}

function cerrarSesion(){if(mediaStream)detenerCamaraWeb();if(auth)auth.signOut().catch(()=>{});localStorage.removeItem("cam_u");socialState.unlockedRooms=[];socialState.unlockedVideos=[];saveSocial();updateUI(null);cambiarVista("modelos");alertar("Sesión cerrada.");}
function cambiarVista(v){
  const views={modelos:$("vista-modelos"),fiesta:$("vista-fiesta"),parati:$("vista-parati"),perfil:$("vista-perfil"),admin:$("vista-admin")};
  Object.keys(views).forEach(k=>{if(views[k])views[k].classList.toggle("hidden",k!==v);});
  ['modelos','fiesta','parati','perfil'].forEach(k=>{
    const b=$("bnav-"+k);
    if(b)b.className=(k===v)?"relative flex flex-col items-center gap-0.5 text-sky-400":"relative flex flex-col items-center gap-0.5 text-zinc-400 hover:text-white";
  });
  if(v==="admin")iniciarEscuchaUsuariosAdmin();
  if(v==="fiesta")renderSalasFiesta();
  if(v==="parati")renderParaTi();
  if(v==="perfil")syncPerfilUI();
}

function cambiarSubTabPanel(t){
  const tabs=['salas','espectadores','modelos','regalos','finanzas'];
  tabs.forEach(tab=>{
    const b=$("tab-panel-"+tab),sec=$("subseccion-"+tab);
    if(b&&sec){
      const isAct=(tab===t);
      sec.classList.toggle("hidden",!isAct);
      b.className=isAct?"px-3 py-1.5 rounded-lg text-xs font-black bg-pink-600 text-white flex items-center gap-1.5 shrink-0":"px-3 py-1.5 rounded-lg text-xs font-bold bg-zinc-900 text-zinc-300 flex items-center gap-1.5 shrink-0";
    }
  });
}

function renderPanelSalas(){
  const g=$("panel-grid-salas");if(!g)return;
  if(M.length===0){
    g.innerHTML='<div class="col-span-full text-center py-6 bg-[#121422] border border-zinc-800 rounded-xl text-xs text-zinc-400">No hay modelos registradas o transmitiendo en este momento.</div>';
    return;
  }
  g.innerHTML=M.map((m,i)=>'<div class="bg-[#121422] border '+(m.en_vivo?'border-rose-500/60':'border-pink-500/30')+' rounded-xl overflow-hidden p-2.5 flex flex-col justify-between"><div class="relative aspect-video rounded-lg overflow-hidden bg-black mb-2"><img src="'+m.img+'" onerror="this.src=DEFAULT_STAGE_SVG" class="w-full h-full object-cover">'+(m.en_vivo?'<span class="absolute top-1.5 left-1.5 bg-red-600 text-white text-[8px] font-black px-1.5 py-0.5 rounded-full flex items-center gap-1"><span class="w-1.5 h-1.5 rounded-full bg-white ldot"></span> EN VIVO</span>':'<span class="absolute top-1.5 left-1.5 bg-zinc-800 text-zinc-200 text-[8px] font-bold px-1.5 py-0.5 rounded-full">Offline</span>')+'<span class="absolute bottom-1.5 right-1.5 bg-black/70 text-amber-300 font-mono text-[9px] px-1 rounded">🪙 '+m.c+'/m</span></div><div class="mb-2"><div class="font-black text-xs text-white">'+m.n+'</div><div class="text-[10px] text-zinc-400">'+m.flag+' '+m.country+'</div></div><button onclick="abrirShow('+i+')" class="w-full '+(m.en_vivo?'bg-gradient-to-r from-red-600 to-rose-600 text-white font-black':'btn-p')+' py-1.5 rounded-lg text-xs shadow flex items-center justify-center gap-1.5 active:scale-95"><i class="fa-solid fa-eye"></i> VER SALA</button></div>').join("");
}

function mostrarModalAuth(tab){$("auth-err").classList.add("hidden");$("modal-auth").classList.remove("hidden");$("modal-auth").classList.add("flex");tabAuth(tab);}
function tabAuth(t){
  $("auth-err").classList.add("hidden");const isL=(t==="login");
  $("tab-login").className=isL?"flex-1 pb-1.5 text-xs font-bold text-pink-400 border-b-2 border-pink-500":"flex-1 pb-1.5 text-xs font-bold text-zinc-400";
  $("tab-registro").className=!isL?"flex-1 pb-1.5 text-xs font-bold text-pink-400 border-b-2 border-pink-500":"flex-1 pb-1.5 text-xs font-bold text-zinc-400";
  $("f-login").classList.toggle("hidden",!isL);$("f-reg").classList.toggle("hidden",isL);
}

function seleccionarRolReg(rol){
  const isM=(rol==="Modelo");
  if($("reg-rol"))$("reg-rol").value=isM?"Modelo":"Usuario";
  const bU=$("btn-rol-usuario"),bM=$("btn-rol-modelo");
  if(bU)bU.className=!isM?"p-2 rounded-xl border-2 border-pink-500 bg-pink-500/15 text-left transition":"p-2 rounded-xl border border-zinc-700 bg-zinc-900/90 text-left transition";
  if(bM)bM.className=isM?"p-2 rounded-xl border-2 border-pink-500 bg-pink-500/15 text-left transition":"p-2 rounded-xl border border-zinc-700 bg-zinc-900/90 text-left transition";
}

function authErrMsg(e){
  const code=(e&&e.code)||"";
  if(code==="auth/wrong-password"||code==="auth/invalid-credential")return "Correo o contraseña incorrectos.";
  if(code==="auth/user-not-found")return "No existe cuenta con este correo. Pulsa Crear Cuenta.";
  if(code==="auth/email-already-in-use")return "Este correo ya está registrado. Inicia sesión con tu contraseña.";
  if(code==="auth/weak-password")return "La contraseña debe tener al menos 6 caracteres.";
  if(code==="auth/invalid-email")return "Escribe un correo electrónico válido.";
  if(code==="auth/too-many-requests")return "Demasiados intentos. Espera unos minutos e intenta de nuevo.";
  return (e&&e.message)||"Error de autenticación.";
}

async function recuperarPassword(){
  const err=$("auth-err");err.classList.add("hidden");
  const em=($("login-email").value||"").trim().toLowerCase();
  if(!em){err.textContent="Escribe tu correo arriba para enviarte el enlace.";err.classList.remove("hidden");return;}
  try{
    await auth.sendPasswordResetEmail(em);
    alertar("📧 Te enviamos un correo para restablecer tu contraseña.");
  }catch(e){err.textContent=authErrMsg(e);err.classList.remove("hidden");}
}

function procesarLogin(e){e.preventDefault();ejecutarLogin(($("login-email").value||"").trim().toLowerCase(),$("login-pass").value);}

async function ejecutarLogin(em,pw){
  const err=$("auth-err");err.classList.add("hidden");
  if(!pw||pw.length<6){err.textContent="Ingresa tu contraseña (mínimo 6 caracteres).";err.classList.remove("hidden");return;}
  if(!auth){err.textContent="Servicio de autenticación no disponible.";err.classList.remove("hidden");return;}
  try{
    const cred=await auth.signInWithEmailAndPassword(em,pw);
    const fbUser=cred.user;
    const uid=fbUser.uid;
    const isAdm=(em===ADMIN.toLowerCase());
    let uData=null;
    if(db){
      const d=await db.collection("Usuarios").doc(uid).get();
      if(d.exists)uData=d.data();
      if(!uData){
        const fallbackDoc={
          nombre:isAdm?"Kervin Admin":(fbUser.displayName||em.split("@")[0]),
          correo:em,
          rol:isAdm?"Administrador":"Usuario",
          tokens_balance:isAdm?99999:100,
          tokens_ganados:0,
          en_vivo:false,
          costo_minuto:60,
          creado_en:new Date().toISOString()
        };
        await db.collection("Usuarios").doc(uid).set(fallbackDoc);
        uData=fallbackDoc;
      }
    }
    const s={uid,email:em,nombre:(uData&&uData.nombre)||em.split("@")[0],rol:isAdm?"Administrador":((uData&&uData.rol)||"Usuario"),tokens_balance:isAdm?99999:((uData&&uData.tokens_balance)??100),tokens_ganados:(uData&&uData.tokens_ganados)||0};
    updateUI(s);
    escucharMiPerfil(uid);
    $("modal-auth").classList.add("hidden");
    alertar("¡Bienvenido "+s.nombre+"!");
  }catch(e){
    err.textContent=authErrMsg(e);
    err.classList.remove("hidden");
  }
}

async function procesarReg(e){
  e.preventDefault();
  const err=$("auth-err");err.classList.add("hidden");
  const nom=$("reg-nom").value.trim(),em=$("reg-mail").value.trim().toLowerCase(),pw=$("reg-pw").value;
  const rolSelected=$("reg-rol").value==="Modelo"?"Modelo":"Usuario";
  if(!nom||nom.length<2){err.textContent="Escribe un nombre o alias válido.";err.classList.remove("hidden");return;}
  if(!pw||pw.length<6){err.textContent="La contraseña debe tener al menos 6 caracteres.";err.classList.remove("hidden");return;}
  if(!auth){err.textContent="Servicio de autenticación no disponible.";err.classList.remove("hidden");return;}
  try{
    const cred=await auth.createUserWithEmailAndPassword(em,pw);
    const uid=cred.user.uid;
    const isAdm=(em===ADMIN.toLowerCase());
    const finalRol=isAdm?"Administrador":rolSelected;
    const doc={nombre:nom,correo:em,rol:finalRol,tokens_balance:isAdm?99999:100,tokens_ganados:0,en_vivo:false,costo_minuto:60,creado_en:new Date().toISOString()};
    if(db){
      await db.collection("Usuarios").doc(uid).set(doc);
      if(finalRol==="Modelo"){
        await db.collection("Modelos").doc(uid).set({uid,nombre:nom,costo_minuto:60,en_vivo:false,country:socialState.country,flag:socialState.flag,lang:socialState.lang,likes:0,bio:"Hola, me encanta conversar, compartir buena vibra y conocer gente genial en vivo 😊"},{merge:true});
      }
    }
    const s={uid,email:em,nombre:nom,rol:finalRol,tokens_balance:doc.tokens_balance,tokens_ganados:0};
    updateUI(s);
    escucharMiPerfil(uid);
    $("modal-auth").classList.add("hidden");
    alertar("¡Cuenta de "+finalRol+" creada de forma segura!");
  }catch(e){
    err.textContent=authErrMsg(e);
    err.classList.remove("hidden");
  }
}

function escucharMiPerfil(uid){
  if(!db||!uid)return;
  if(unsubSelf)unsubSelf();
  unsubSelf=db.collection("Usuarios").doc(uid).onSnapshot(snap=>{
    if(!snap.exists)return;
    const d=snap.data();
    const isAdm=isAdmin(d.correo,d.rol);
    updateUI({uid,email:d.correo||(user&&user.email)||"",nombre:d.nombre||"Usuario",rol:isAdm?"Administrador":(d.rol||"Usuario"),tokens_balance:d.tokens_balance??0,tokens_ganados:d.tokens_ganados||0});
  },()=>{});
}

/* STUDIO MODELO REAL */
function abrirStudioModelo(){
  if(!user||!auth||!auth.currentUser){mostrarModalAuth("login");return;}
  cargarConfigStudioModelo();
  $("modal-streamer-studio").classList.remove("hidden");
  $("modal-streamer-studio").classList.add("flex");
}
function cerrarStudioModelo(){
  $("modal-streamer-studio").classList.add("hidden");
  $("modal-streamer-studio").classList.remove("flex");
}
function cambiarTabStudio(t){
  ['sala','videos','propinas'].forEach(k=>{
    const b=$("studio-tab-"+k),p=$("studio-pane-"+k);
    if(b)b.className=(k===t)?"flex-1 py-1.5 rounded-lg bg-pink-600 text-white":"flex-1 py-1.5 rounded-lg bg-zinc-900 text-zinc-300";
    if(p)p.classList.toggle("hidden",k!==t);
  });
  if(t==="videos")renderMisVideosStudio();
}
function seleccionarCatStudio(cat){
  const is18=(cat==="18+");
  if($("studio-cat"))$("studio-cat").value=is18?"18+":"normal";
  if($("studio-cat-normal"))$("studio-cat-normal").className=!is18?"p-2 rounded-xl border-2 border-emerald-500 bg-emerald-500/15 text-left":"p-2 rounded-xl border border-zinc-700 bg-zinc-900 text-left";
  if($("studio-cat-18+"))$("studio-cat-18+").className=is18?"p-2 rounded-xl border-2 border-rose-500 bg-rose-500/15 text-left":"p-2 rounded-xl border border-zinc-700 bg-zinc-900 text-left";
  if($("studio-vip-precio-wrap"))$("studio-vip-precio-wrap").classList.toggle("hidden",!is18);
}
function cargarConfigStudioModelo(){
  if(!auth||!auth.currentUser)return;
  const mine=M.find(x=>x.id===auth.currentUser.uid);
  if(mine){
    seleccionarCatStudio(mine.categoria||"normal");
    if($("studio-vip-precio"))$("studio-vip-precio").value=mine.precio_vip||500;
    if($("studio-costo-min"))$("studio-costo-min").value=mine.c||60;
    if($("studio-goal-title"))$("studio-goal-title").value=mine.objetivo_titulo||"";
    if($("studio-goal-target"))$("studio-goal-target").value=mine.objetivo_meta||5000;
  }
  renderMisVideosStudio();
}
async function guardarConfigSalaModelo(){
  if(!user||!db||!auth||!auth.currentUser){mostrarModalAuth("login");return;}
  const uid=auth.currentUser.uid;
  const categoria=($("studio-cat")&&$("studio-cat").value==="18+")?"18+":"normal";
  const precio_vip=Math.max(50,parseInt(($("studio-vip-precio")&&$("studio-vip-precio").value)||"500",10)||500);
  const costo_minuto=Math.max(10,parseInt(($("studio-costo-min")&&$("studio-costo-min").value)||"60",10)||60);
  const objetivo_titulo=(($("studio-goal-title")&&$("studio-goal-title").value)||"Objetivo en sala").trim();
  const objetivo_meta=Math.max(100,parseInt(($("studio-goal-target")&&$("studio-goal-target").value)||"5000",10)||5000);
  const safeName=(user.nombre||"Modelo").slice(0,60);
  try{
    await db.collection("Usuarios").doc(uid).set({costo_minuto},{merge:true});
    await db.collection("Modelos").doc(uid).set({uid,nombre:safeName,categoria,precio_vip,costo_minuto,objetivo_titulo,objetivo_meta,country:socialState.country,flag:socialState.flag,lang:socialState.lang},{merge:true});
    alertar(categoria==="18+"?"🔞 Sala configurada como +18 VIP (Entrada: 💎 "+precio_vip+")":"🌟 Sala configurada como Normal (Entrada gratuita)");
  }catch(e){alertar("Error guardando configuración: "+e.message);}
}
async function publicarVideoVIPModelo(e){
  e.preventDefault();
  if(!user||!db||!auth||!auth.currentUser){mostrarModalAuth("login");return;}
  const uid=auth.currentUser.uid;
  const title=($("vid-title").value||"").trim();
  const url=($("vid-url").value||"").trim();
  const categoria=($("vid-cat").value==="18+")?"18+":"normal";
  const precio=Math.max(50,parseInt($("vid-price").value||"500",10)||500);
  const duracion=($("vid-dur").value||"00:30").trim();
  if(!title){alertar("Escribe un título para tu video.");return;}
  const mine=M.find(x=>x.id===uid);
  const currentList=mine&&Array.isArray(mine.videos_vip)?[...mine.videos_vip]:[];
  const newVid={id:"v_"+Date.now(),title,url,thumb:(mine&&mine.img)||DEFAULT_STAGE_SVG,categoria,precio,duracion,likes:0,fecha:new Date().toISOString()};
  currentList.unshift(newVid);
  const safeName=(user.nombre||"Modelo").slice(0,60);
  try{
    await db.collection("Modelos").doc(uid).set({uid,nombre:safeName,videos_vip:currentList},{merge:true});
    $("vid-title").value="";$("vid-url").value="";
    alertar("🎬 Video VIP publicado por 💎 "+precio.toLocaleString()+".");
    renderMisVideosStudio();
  }catch(err){alertar("No se pudo publicar el video: "+err.message);}
}
async function eliminarVideoVIP(vidId){
  if(!db||!auth||!auth.currentUser)return;
  const uid=auth.currentUser.uid;
  const mine=M.find(x=>x.id===uid);
  const nextList=(mine&&Array.isArray(mine.videos_vip)?mine.videos_vip:[]).filter(v=>v.id!==vidId);
  try{
    await db.collection("Modelos").doc(uid).set({videos_vip:nextList},{merge:true});
    alertar("Video eliminado.");
    renderMisVideosStudio();
  }catch(e){}
}
function renderMisVideosStudio(){
  const box=$("studio-my-videos-list");if(!box||!auth||!auth.currentUser)return;
  const mine=M.find(x=>x.id===auth.currentUser.uid);
  const vids=(mine&&Array.isArray(mine.videos_vip))?mine.videos_vip:[];
  if(vids.length===0){
    box.innerHTML='<div class="text-center text-zinc-500 py-3">Aún no has publicado videos VIP de pago.</div>';
    return;
  }
  box.innerHTML=vids.map(v=>'<div class="bg-zinc-900 border border-zinc-800 rounded-xl p-2 flex items-center justify-between gap-2"><div class="min-w-0"><div class="font-bold text-white truncate">'+(v.categoria==="18+"?"🔞 ":"🌟 ")+escHtml(v.title)+'</div><div class="text-[10px] text-amber-300">💎 '+Number(v.precio||0).toLocaleString()+' · '+escHtml(v.duracion||"00:30")+'</div></div><button type="button" onclick="eliminarVideoVIP(\''+v.id+'\')" class="text-rose-400 hover:text-rose-300 px-2 py-1 text-xs shrink-0"><i class="fa-solid fa-trash"></i></button></div>').join("");
}
async function iniciarCamaraWeb(){
  if(!user||!auth||!auth.currentUser){cerrarStudioModelo();mostrarModalAuth("login");return;}
  try{
    mediaStream=await navigator.mediaDevices.getUserMedia({video:{facingMode:"user",width:{ideal:1280}},audio:true});
    const vid=$("webcam-video");
    vid.srcObject=mediaStream;
    $("webcam-placeholder").classList.add("hidden");
    $("studio-live-hud").classList.remove("hidden");
    $("studio-controls").classList.remove("hidden");
    const categoria=($("studio-cat")&&$("studio-cat").value==="18+")?"18+":"normal";
    const precio_vip=Math.max(50,parseInt(($("studio-vip-precio")&&$("studio-vip-precio").value)||"500",10)||500);
    const costo_minuto=Math.max(10,parseInt(($("studio-costo-min")&&$("studio-costo-min").value)||"60",10)||60);
    const objetivo_titulo=(($("studio-goal-title")&&$("studio-goal-title").value)||"Objetivo en sala").trim();
    const objetivo_meta=Math.max(100,parseInt(($("studio-goal-target")&&$("studio-goal-target").value)||"5000",10)||5000);
    const updateLiveDoc=(fotoData)=>{
      if(!user||!db||!auth.currentUser)return;
      const uid=auth.currentUser.uid;
      const uPayload={en_vivo:true,nombre:user.nombre,costo_minuto,country:socialState.country,flag:socialState.flag,lang:socialState.lang,ultima_transmision:new Date().toISOString()};
      const mPayload={uid,nombre:user.nombre,en_vivo:true,categoria,precio_vip,costo_minuto,objetivo_titulo,objetivo_meta,country:socialState.country,flag:socialState.flag,lang:socialState.lang,ultima_transmision:new Date().toISOString()};
      if(fotoData){uPayload.foto=fotoData;mPayload.foto=fotoData;}
      db.collection("Usuarios").doc(uid).set(uPayload,{merge:true}).catch(()=>{});
      db.collection("Modelos").doc(uid).set(mPayload,{merge:true}).catch(()=>{});
    };
    updateLiveDoc(null);
    setTimeout(()=>{
      try{
        if(!vid||!vid.videoWidth)return;
        const c=document.createElement("canvas");c.width=360;c.height=480;
        c.getContext("2d").drawImage(vid,0,0,c.width,c.height);
        updateLiveDoc(c.toDataURL("image/jpeg",0.55));
      }catch(e){}
    },1200);
    alertar("🔴 ¡Cámara activada! Tu sala ("+(categoria==="18+"?"+18 VIP":"Normal")+") está EN VIVO.");
    studioInterval=setInterval(()=>{
      const v=Math.floor(1+Math.random()*4);
      $("studio-viewers-count").textContent=v;
    },5000);
  }catch(err){alertar("Error al activar cámara: "+err.message);}
}
function detenerCamaraWeb(){
  if(mediaStream){mediaStream.getTracks().forEach(t=>t.stop());mediaStream=null;}
  if(studioInterval)clearInterval(studioInterval);
  $("webcam-placeholder").classList.remove("hidden");
  $("studio-live-hud").classList.add("hidden");
  $("studio-controls").classList.add("hidden");
  if(user&&db&&auth&&auth.currentUser){
    const uid=auth.currentUser.uid;
    db.collection("Usuarios").doc(uid).set({en_vivo:false},{merge:true}).catch(()=>{});
    db.collection("Modelos").doc(uid).set({en_vivo:false},{merge:true}).catch(()=>{});
  }
  alertar("Transmisión finalizada.");
}

function escucharModelosEnVivo(){
  if(!db){renderModelos();return;}
  db.collection("Modelos").onSnapshot(snap=>{
    const models=[];const lives=[];
    snap.forEach(d=>{
      const dt=d.data();
      const pic=dt.foto||DEFAULT_STAGE_SVG;
      const obj={
        id:d.id,
        n:escHtml(dt.nombre||"Streamer"),
        c:dt.costo_minuto||60,
        categoria:dt.categoria==="18+"?"18+":"normal",
        precio_vip:Math.max(50,parseInt(dt.precio_vip||500,10)||500),
        objetivo_titulo:escHtml(dt.objetivo_titulo||"Objetivo musical en vivo"),
        objetivo_meta:Math.max(100,parseInt(dt.objetivo_meta||5000,10)||5000),
        objetivo_actual:parseInt(dt.objetivo_actual||0,10)||0,
        videos_vip:Array.isArray(dt.videos_vip)?dt.videos_vip:[],
        tag:dt.en_vivo?"🔴 EN VIVO":"💄 STREAMER",
        v:dt.en_vivo?"En vivo":"Offline",
        s:"5.0",
        country:dt.country||"Venezuela",
        flag:dt.flag||"🇻🇪",
        city:dt.city||"En línea",
        lang:dt.lang||"Español",
        lv:dt.lv||"Lv1",
        age:dt.age||22,
        likes:dt.likes||0,
        en_vivo:!!dt.en_vivo,
        img:pic,
        alt:pic,
        album:[pic],
        msg:"¡Hola! Qué gusto saludarte 😊 ¿Cómo va tu día? Pasa a mi sala cuando quieras conversar.",
        d:dt.en_vivo?"Transmitiendo en vivo ahora":"Disponible en CamChat",
        bio:escHtml(dt.bio||"Hola, me encanta conversar, escuchar música y pasar un buen rato en vivo con buena energía ✨")
      };
      models.push(obj);
      if(dt.en_vivo)lives.push({id:d.id,nombre:obj.n,costo:obj.c,foto:pic});
    });
    models.sort((a,b)=>(b.en_vivo?1:0)-(a.en_vivo?1:0));
    M=models;
    liveRealModels=lives;
    if($("stat-salas-activas"))$("stat-salas-activas").textContent=liveRealModels.length;
    renderModelos();
    renderParaTi();
    if($("modal-streamer-studio")&&!$("modal-streamer-studio").classList.contains("hidden"))renderMisVideosStudio();
  },()=>{renderModelos();});
  db.collection("SalasFiesta").onSnapshot(snap=>{
    const rooms=[];
    snap.forEach(d=>rooms.push({id:d.id,...d.data()}));
    partyRooms=rooms;
    renderSalasFiesta();
    if(curParty&&$("modal-party-room")&&!$("modal-party-room").classList.contains("hidden")){
      const updated=rooms.find(r=>r.id===curParty.id);
      if(updated){
        curParty=updated;
        ensurePartySeats(curParty);
        renderPartyRoomUI();
      }
    }
  },()=>{});
}

function entrarShowReal(id,nom,costo,foto,skipGate){
  if(!user){mostrarModalAuth("login");return;}
  const found=M.find(x=>x.id===id);
  if(found&&found.categoria==="18+"&&!skipGate&&!hasRoomAccess(found)){
    pendingVipTarget={id:found.id,n:found.n,c:found.c,img:found.img,precio_vip:found.precio_vip};
    if($("vg-avatar"))$("vg-avatar").src=found.img||DEFAULT_STAGE_SVG;
    if($("vg-name"))$("vg-name").textContent=found.n;
    if($("vg-price"))$("vg-price").textContent="💎 "+found.precio_vip.toLocaleString();
    if($("vg-age-check"))$("vg-age-check").checked=false;
    $("modal-vip-gate").classList.remove("hidden");
    $("modal-vip-gate").classList.add("flex");
    return;
  }
  const pic=foto||(found&&found.img)||DEFAULT_STAGE_SVG;
  curShow={
    id:id,
    n:nom,
    c:costo,
    categoria:(found&&found.categoria)||"normal",
    precio_vip:(found&&found.precio_vip)||500,
    objetivo_titulo:(found&&found.objetivo_titulo)||"Nuevo objetivo en sala",
    objetivo_meta:(found&&found.objetivo_meta)||5000,
    objetivo_actual:(found&&found.objetivo_actual)||0,
    videos_vip:(found&&found.videos_vip)||[],
    tag:"🔴 TRANSMISIÓN EN DIRECTO",
    v:"En vivo",
    s:5.0,
    img:pic,
    alt:pic,
    isReal:true
  };
  const simg=$("stream-img");simg.onerror=()=>{simg.src=DEFAULT_STAGE_SVG;};simg.src=curShow.img;
  const sav=$("stream-model-avatar");if(sav){sav.onerror=()=>{sav.src=DEFAULT_STAGE_SVG;};sav.src=curShow.img;}
  $("stream-model-name").textContent=nom;
  $("stream-model-tag").textContent=(curShow.categoria==="18+"?"🔞 +18 VIP":"🌟 Sala Normal")+" · 📞 Toca foto (💎 2,500)";
  const catBadge=$("stream-cat-badge");
  if(catBadge){
    catBadge.textContent=curShow.categoria==="18+"?"🔞 SALA +18 VIP":"🌟 SALA NORMAL";
    catBadge.className=curShow.categoria==="18+"?"bg-rose-600 text-white text-[8px] font-black px-2 py-0.5 rounded-full":"bg-emerald-500/90 text-zinc-950 text-[8px] font-black px-2 py-0.5 rounded-full";
  }
  if($("stream-videos-count"))$("stream-videos-count").textContent=(curShow.videos_vip||[]).length;
  if($("stream-goal-text"))$("stream-goal-text").textContent=curShow.objetivo_titulo;
  if($("stream-goal-progress"))$("stream-goal-progress").textContent=(curShow.objetivo_actual||0).toLocaleString()+" / "+(curShow.objetivo_meta||5000).toLocaleString()+" 💎";
  $("chat-tokens-val").textContent=user.tokens_balance||0;
  $("stream-chat-messages").innerHTML='<div class="bg-rose-950/70 border border-rose-500/40 p-2 rounded-xl text-rose-100"><div class="font-bold text-rose-400 text-[10px]">🔴 '+escHtml(nom)+'</div><div>¡Hola! Qué alegría verte por aquí 😊 Gracias por acompañarme en vivo.</div></div>';
  $("stream-time-expired").classList.add("hidden");
  $("modal-showroom").classList.remove("hidden");$("modal-showroom").classList.add("flex");
  iniciarTemporizadorShow();
}

async function confirmarEntradaVIP18(){
  if(!pendingVipTarget)return;
  if(!$("vg-age-check")||!$("vg-age-check").checked){
    alertar("Debes confirmar que eres mayor de 18 años para entrar.");
    return;
  }
  if(!user||!auth||!auth.currentUser){mostrarModalAuth("login");return;}
  const price=Math.max(50,Math.round(Number(pendingVipTarget.precio_vip)||500));
  const isAdm=isAdmin(user.email,user.rol);
  if(!isAdm&&(user.tokens_balance||0)<price){
    $("modal-vip-gate").classList.add("hidden");
    alertar("Saldo insuficiente para entrar a la sala +18 VIP (💎 "+price.toLocaleString()+"). Recarga con BEP-20.");
    mostrarModalBEP20();
    return;
  }
  if(!isAdm){
    const nb=Math.max(0,(user.tokens_balance||0)-price);
    try{
      if(db)await db.collection("Usuarios").doc(auth.currentUser.uid).update({tokens_balance:nb});
      user.tokens_balance=nb;updateUI(user);
    }catch(e){alertar("No se pudo procesar el pase VIP.");return;}
  }
  if(db){
    db.collection("Regalos").add({
      emisorUid:auth.currentUser.uid,
      emisor:user.nombre||user.email,
      modeloId:pendingVipTarget.id,
      modelo:pendingVipTarget.n,
      regalo:"🔞 Entrada Sala +18 VIP",
      tipo:"entrada_vip_18",
      tokens:price,
      usd:Number(Math.max(0.01,price/4000).toFixed(4)),
      fecha:new Date().toISOString()
    }).catch(()=>{});
  }
  if(!socialState.unlockedRooms.includes(pendingVipTarget.id))socialState.unlockedRooms.push(pendingVipTarget.id);
  saveSocial();
  const target=pendingVipTarget;
  pendingVipTarget=null;
  $("modal-vip-gate").classList.add("hidden");
  reproducirSonidoRegalo();
  renderModelos();
  alertar("🔓 Entrada +18 VIP desbloqueada con éxito.");
  entrarShowReal(target.id,target.n,target.c,target.img,true);
}

function abrirPerfilDesdeShowroom(){
  if(!curShow)return;
  const idx=M.findIndex(x=>x.id===curShow.id);
  if(idx>=0){
    cerrarShow();
    abrirPerfilCreadora(idx);
  }
}

function abrirModalVideosCreadoraShow(){
  if(!curShow)return;
  const idx=M.findIndex(x=>x.id===curShow.id);
  if(idx>=0){
    cerrarShow();
    abrirPerfilCreadora(idx);
  }
}

/* SHOWROOM & TEMPORIZADOR 10 MINUTOS */
function abrirShow(i){
  const m=M[i];if(!m){alertar("Esta sala ya no está disponible.");return;}
  if(!user){mostrarModalAuth("login");return;}
  entrarShowReal(m.id,m.n,m.c,m.img);
}

function cerrarShow(){
  if(streamTimerInterval)clearInterval(streamTimerInterval);
  $("modal-showroom").classList.add("hidden");
}

function iniciarTemporizadorShow(){
  if(streamTimerInterval)clearInterval(streamTimerInterval);
  const isAdm=user&&isAdmin(user.email,user.rol);
  if(isAdm){$("stream-timer-val").textContent="VIP ∞";return;}
  streamTimerInterval=setInterval(()=>{
    if(streamTimerSecs>0){
      streamTimerSecs--;
      const min=Math.floor(streamTimerSecs/60),sec=streamTimerSecs%60;
      $("stream-timer-val").textContent=(min<10?"0":"")+min+":"+(sec<10?"0":"")+sec;
      if(streamTimerSecs===60)alertar("⚠️ Te queda 1 minuto de transmisión gratis. Recarga con BEP-20.");
    }else{
      clearInterval(streamTimerInterval);
      $("stream-time-expired").classList.remove("hidden");
    }
  },1000);
}

/* MODAL BEP-20 & VIP PLUS */
function mostrarModalBEP20(){
  if($("bep20-balance-val"))$("bep20-balance-val").textContent=((user&&user.tokens_balance)||0).toLocaleString();
  $("modal-bep20").classList.remove("hidden");
  $("modal-bep20").classList.add("flex");
}
function cerrarModalBEP20(){
  $("modal-bep20").classList.add("hidden");
  $("modal-bep20").classList.remove("flex");
}
function abrirModalVIPPlus(){
  cerrarModalBEP20();
  if($("modal-vip-plus")){$("modal-vip-plus").classList.remove("hidden");$("modal-vip-plus").classList.add("flex");}
}
function cerrarModalVIPPlus(){
  if($("modal-vip-plus")){$("modal-vip-plus").classList.add("hidden");$("modal-vip-plus").classList.remove("flex");}
}
async function solicitarVIPPlus(){
  cerrarModalVIPPlus();
  await recargarPaqueteBEP20(10,57000,"VIP Plus (57,000 💎 + Álbum Privado)");
}
function copiarBilleteraBEP20(){
  if(navigator.clipboard&&navigator.clipboard.writeText){
    navigator.clipboard.writeText(BEP20).then(()=>{
      alertar("✅ Dirección BEP-20 copiada: "+BEP20);
    }).catch(()=>{
      alertar("📋 Copia manual BEP-20: "+BEP20);
    });
  }else{
    alertar("📋 Copia manual BEP-20: "+BEP20);
  }
}

async function recargarPaqueteBEP20(usd,tokens,etiqueta){
  if(!user||!auth||!auth.currentUser){cerrarModalBEP20();mostrarModalAuth("login");return;}
  const txHash=($("bep20-txid")?$("bep20-txid").value.trim():"")||(etiqueta?"VIP Plus - Pendiente":"Pendiente por confirmar");
  try{
    if(db){
      await db.collection("Recargas").add({
        uid:auth.currentUser.uid,
        correo:user.email,
        nombre:user.nombre||user.email,
        usd:usd,
        tokens:tokens,
        txHash:txHash,
        estado:"pendiente",
        fecha:new Date().toISOString()
      });
    }
    if($("bep20-txid"))$("bep20-txid").value="";
    cerrarModalBEP20();
    alertar("📩 Solicitud de $"+usd+" USD ("+tokens.toLocaleString()+" 💎) enviada. Se acreditará al verificar tu pago BEP-20.");
  }catch(e){
    alertar("No se pudo enviar la solicitud: "+e.message);
  }
}

/* MODAL DESCARGAR APK */
function mostrarModalDescargarAPK(){
  const m=$("modal-apk");if(!m)return;
  m.classList.remove("hidden");m.classList.add("flex");
}
function cerrarModalDescargarAPK(){
  const m=$("modal-apk");if(!m)return;
  m.classList.add("hidden");m.classList.remove("flex");
}
async function instalarAppAndroid(){
  if(deferredPrompt){
    deferredPrompt.prompt();
    try{await deferredPrompt.userChoice;}catch(e){}
    deferredPrompt=null;
    cerrarModalDescargarAPK();
    return;
  }
  cerrarModalDescargarAPK();
  alertar("📱 En Chrome Android toca el menú (⋮) y elige 'Agregar a la pantalla principal' para instalar CamChat LIVE.");
}

/* GESTOS Y CAJÓN DE REGALOS CATEGORIZADO */
function animarGesto(t){
  const img=$("stream-img"),badge=$("model-gesture-badge"),layer=$("floating-layer");
  if(!img)return;
  img.classList.remove("kiss-anim","wink-anim","dance-anim","zoom-anim","vibe-anim");
  void img.offsetWidth;
  let txt="",anim="",sym="";
  const mN=(curShow?curShow.n:"La modelo");
  if(t==="saludo"){anim="wink-anim";txt="👋 "+mN+" te saluda con una sonrisa...";sym="👋";}
  else if(t==="beso"){anim="kiss-anim";txt="💋 "+mN+" te envía un saludo especial...";sym="💋";}
  else if(t==="guiño"){anim="wink-anim";txt="😊 "+mN+" te sonríe en vivo...";sym="😊";}
  else if(t==="baile"){anim="dance-anim";txt="💃 "+mN+" baila al ritmo de la música...";sym="✨";}
  else{anim="dance-anim";txt="🎁 "+mN+" agradece tu detalle...";sym="💖";}
  img.classList.add(anim);
  if(badge){badge.textContent=txt;badge.classList.remove("hidden");setTimeout(()=>badge.classList.add("hidden"),2500);}
  if(layer&&sym){
    for(let k=0;k<4;k++){
      setTimeout(()=>{
        const f=document.createElement("div");f.className="fheart absolute text-2xl font-bold drop-shadow";
        f.style.left=(20+Math.random()*60)+"%";f.style.bottom=(25+Math.random()*30)+"%";f.textContent=sym;
        layer.appendChild(f);setTimeout(()=>f.remove(),1200);
      },k*160);
    }
  }
}

const GIFT_CATALOG={
  Hot:[
    {id:"beso_afortunado",icon:"💋",name:"Beso Afortunado",cost:177},
    {id:"pulgar_afortunado",icon:"👍",name:"Pulgar Afortunado",cost:377},
    {id:"lucky_cat",icon:"🐱",name:"Lucky Cat",cost:577},
    {id:"candado_afortunado",icon:"🔐",name:"Candado Afortunado",cost:1777},
    {id:"piruleta",icon:"🍭",name:"Piruleta",cost:5999},
    {id:"beso_vip",icon:"💋",name:"Beso",cost:19999},
    {id:"rosa_gala",icon:"🌹",name:"Rosa",cost:29999},
    {id:"alas_amor",icon:"🪽",name:"Alas de Amor",cost:99999}
  ],
  Lucky:[
    {id:"donut_afortunado",icon:"🍩",name:"Donut Afortunado",cost:177},
    {id:"beso_lucky",icon:"💋",name:"Beso Afortunado",cost:177},
    {id:"aplauso_afortunado",icon:"👏",name:"Aplauso Afortunado",cost:377},
    {id:"pulgar_lucky",icon:"👍",name:"Pulgar Afortunado",cost:377},
    {id:"corazoncito",icon:"💖",name:"Corazoncito",cost:388},
    {id:"pato_afortunado",icon:"🐤",name:"Pato Afortunado",cost:577},
    {id:"lucky_cat_2",icon:"🐱",name:"Lucky Cat",cost:577},
    {id:"lucky_cheer",icon:"🥳",name:"Lucky Cheer",cost:588}
  ],
  DIY:[
    {id:"royal_ride",icon:"🏎️",name:"Royal Ride",cost:999999},
    {id:"love_locket",icon:"💖",name:"Love Locket",cost:999999}
  ],
  Luxury:[
    {id:"rose_bear",icon:"🧸",name:"Rose Bear",cost:99999},
    {id:"alas_amor_lux",icon:"🪽",name:"Alas de Amor",cost:99999},
    {id:"golden_watch",icon:"⌚",name:"Golden Watch",cost:199999},
    {id:"te_amo",icon:"💘",name:"Te Amo",cost:199999},
    {id:"neon_rider",icon:"🏍️",name:"Neon Rider",cost:199999},
    {id:"flor_amor",icon:"💐",name:"Flor del Amor",cost:299999},
    {id:"gold_rain",icon:"🪙",name:"Gold Rain",cost:399999},
    {id:"supercar",icon:"🏎️",name:"Supercar",cost:399999}
  ],
  Privilege:[
    {id:"jardin_celeste",icon:"🏝️",name:"Jardín celeste",cost:999999,lv:"Lv10"},
    {id:"diosa_mar",icon:"🧜‍♀️",name:"Diosa del Mar",cost:1999999,lv:"Lv20"},
    {id:"diamante_tiempo",icon:"💎",name:"Diamante del Tiempo",cost:3999999,lv:"Lv30"},
    {id:"immortal_tower",icon:"🗼",name:"Immortal Tower",cost:4999999,lv:"Lv30"}
  ]
};
let giftDrawerCat="Hot",giftDrawerSel=GIFT_CATALOG.Hot[0],giftDrawerQty=17,giftTargetObj=null;

function abrirDrawerRegalos(targetObj,initialCat){
  if(!user||!auth||!auth.currentUser){mostrarModalAuth("login");return;}
  if(initialCat&&GIFT_CATALOG[initialCat]){
    giftDrawerCat=initialCat;
    giftDrawerSel=GIFT_CATALOG[initialCat][0];
  }
  giftTargetObj=targetObj||curShow||(M[curPerfilIdx]?{id:M[curPerfilIdx].id,n:M[curPerfilIdx].n}:null);
  if($("gift-target-name"))$("gift-target-name").textContent=(giftTargetObj&&giftTargetObj.n)||"la modelo";
  if($("gift-balance-val"))$("gift-balance-val").textContent=((user&&user.tokens_balance)||0).toLocaleString();
  renderGiftDrawer();
  const m=$("modal-regalos-drawer");
  if(m){m.classList.remove("hidden");m.classList.add("flex");}
}
function cerrarDrawerRegalos(){
  const m=$("modal-regalos-drawer");
  if(m){m.classList.add("hidden");m.classList.remove("flex");}
}
function seleccionarGiftCat(cat){
  giftDrawerCat=cat;
  giftDrawerSel=(GIFT_CATALOG[cat]||GIFT_CATALOG.Hot)[0];
  renderGiftDrawer();
}
function seleccionarGiftItem(id){
  const list=GIFT_CATALOG[giftDrawerCat]||[];
  const found=list.find(x=>x.id===id);
  if(found){giftDrawerSel=found;renderGiftDrawer();}
}
function seleccionarGiftQty(q){giftDrawerQty=q;renderGiftDrawer();}
function renderGiftDrawer(){
  const tabs=$("gift-cat-tabs"),grid=$("gift-drawer-grid"),qbar=$("gift-qty-bar"),lbl=$("gift-selected-label"),btn=$("btn-send-gift-drawer");
  if(tabs){
    tabs.innerHTML=Object.keys(GIFT_CATALOG).map(c=>'<button type="button" onclick="seleccionarGiftCat(\''+c+'\')" class="pb-1.5 whitespace-nowrap transition '+(c===giftDrawerCat?'text-white border-b-2 border-amber-400 font-black':'text-zinc-400 hover:text-zinc-200')+'">'+c+'</button>').join("");
  }
  const items=GIFT_CATALOG[giftDrawerCat]||[];
  if(grid){
    grid.innerHTML=items.map(it=>{
      const sel=(giftDrawerSel&&giftDrawerSel.id===it.id);
      const qtyTxt=(sel&&giftDrawerQty>1)?(it.cost.toLocaleString()+"×"+giftDrawerQty):it.cost.toLocaleString();
      const topBadge=sel
        ?'<span class="absolute top-1 left-1 bg-amber-500 text-zinc-950 text-[9px] font-black px-1.5 py-0.2 rounded-full leading-tight">×'+giftDrawerQty+'</span>'
        :(it.lv?'<span class="absolute top-1 left-1 bg-indigo-500/80 text-white text-[8px] font-black px-1.5 py-0.2 rounded-full leading-tight">👑'+it.lv+'</span>':'');
      return '<button type="button" onclick="seleccionarGiftItem(\''+it.id+'\')" class="relative pt-4 pb-2 px-1.5 rounded-2xl border flex flex-col items-center justify-between gap-1 text-center transition '+(sel?'border-amber-400 bg-gradient-to-b from-amber-500/20 to-[#181520] shadow-lg shadow-amber-900/20':'border-transparent bg-[#191722] hover:border-zinc-700')+'">'+
        topBadge+
        '<div class="text-2xl leading-none drop-shadow">'+it.icon+'</div>'+
        '<div class="text-[10px] font-bold text-zinc-100 leading-tight truncate w-full mt-0.5">'+it.name+'</div>'+
        '<div class="text-[9px] font-mono text-sky-300 font-bold tabular-nums">💎 '+qtyTxt+'</div>'+
      '</button>';
    }).join("");
  }
  if(qbar){
    qbar.innerHTML=[1,17,37,77].map(q=>'<button type="button" onclick="seleccionarGiftQty('+q+')" class="w-8 h-8 rounded-full flex items-center justify-center transition tabular-nums '+(q===giftDrawerQty?'bg-gradient-to-tr from-amber-400 to-orange-400 text-zinc-950 font-black shadow':'text-zinc-300 hover:text-white bg-zinc-900/80')+'">'+q+'</button>').join("");
  }
  const total=(giftDrawerSel?giftDrawerSel.cost:177)*giftDrawerQty;
  if(lbl&&giftDrawerSel)lbl.textContent="💎 "+total.toLocaleString();
  if(btn)btn.innerHTML='<i class="fa-solid fa-gift"></i><span>'+total.toLocaleString()+'</span>';
}
async function confirmarEnvioRegaloDrawer(){
  if(!giftDrawerSel)return;
  const qty=giftDrawerQty||1;
  const total=giftDrawerSel.cost*qty;
  const icon=giftDrawerSel.icon;
  const label=icon+" "+giftDrawerSel.name+(qty>1?" ×"+qty:"");
  cerrarDrawerRegalos();
  await enviarRegaloTokens(giftDrawerSel.id,total,label,giftTargetObj,qty,icon);
}

function mostrarToastRegalo(emisor,modelo,regalo,tokens){
  const cont=$("gift-toast-container");if(!cont)return;
  const el=document.createElement("div");
  el.className="toast-gift bg-gradient-to-r from-pink-950/95 via-[#181226]/95 to-amber-950/95 border border-amber-400/60 text-white px-3 py-2 rounded-xl shadow-2xl flex items-center justify-between text-xs";
  el.innerHTML='<div><span class="font-black text-amber-300">'+escHtml(emisor)+'</span> envió <span class="font-bold text-pink-300">'+escHtml(regalo)+'</span> a <b>'+escHtml(modelo)+'</b></div><span class="font-mono font-black text-amber-400 ml-2">💎 '+tokens.toLocaleString()+'</span>';
  cont.appendChild(el);
  setTimeout(()=>el.remove(),4000);
}

/* ENVIAR REGALOS CON DIAMANTES VERIFICADOS */
async function enviarRegaloTokens(tipo,tokensCosto,nombreRegalo,target,qtyOverride,iconOverride){
  if(!user||!auth||!auth.currentUser){mostrarModalAuth("login");return;}
  const isAdm=isAdmin(user.email,user.rol);
  if(!isAdm&&(user.tokens_balance||0)<tokensCosto){
    alertar("Saldo insuficiente para "+nombreRegalo+" (💎 "+tokensCosto.toLocaleString()+"). Recarga con BEP-20.");
    mostrarModalBEP20();
    return;
  }
  const newBalance=isAdm?(user.tokens_balance||0):Math.max(0,(user.tokens_balance||0)-tokensCosto);
  if(!isAdm){
    try{
      if(db)await db.collection("Usuarios").doc(auth.currentUser.uid).update({tokens_balance:newBalance});
      user.tokens_balance=newBalance;
      updateUI(user);
    }catch(e){
      alertar("No se pudo procesar el saldo. Verifica tu sesión.");
      return;
    }
  }
  if($("chat-tokens-val"))$("chat-tokens-val").textContent=user.tokens_balance||0;
  reproducirSonidoRegalo();
  animarGesto("beso");

  const tObj=target||curShow;
  const modeloNombre=(tObj&&tObj.n)||"Modelo VIP";
  const usdVal=Number(Math.max(0.01,tokensCosto/4000).toFixed(4));
  mostrarToastRegalo(user.nombre||"VIP",modeloNombre,nombreRegalo,tokensCosto);

  if(db){
    db.collection("Regalos").add({
      emisorUid:auth.currentUser.uid,
      emisor:user.nombre||user.email,
      modeloId:(tObj&&tObj.id)||"",
      modelo:modeloNombre,
      regalo:nombreRegalo,
      tokens:tokensCosto,
      usd:usdVal,
      fecha:new Date().toISOString()
    }).catch(()=>{});
  }
  const feed=$("panel-feed-regalos");
  if(feed){
    if(feed.textContent.includes("aparecerán aquí"))feed.innerHTML="";
    feed.insertAdjacentHTML("afterbegin",'<div class="bg-zinc-900/90 border border-pink-500/30 p-2 rounded-xl flex justify-between items-center"><div><span class="font-bold text-pink-300">'+escHtml(user.nombre||"Usuario")+'</span> → <span class="font-bold text-white">'+escHtml(modeloNombre)+'</span> <span class="text-amber-300">('+escHtml(nombreRegalo)+')</span></div><span class="font-mono font-black text-amber-400">💎 '+tokensCosto.toLocaleString()+'</span></div>');
  }

  const chat=$("stream-chat-messages");
  if(chat&&!$("modal-showroom").classList.contains("hidden")){
    if(curShow){
      curShow.objetivo_actual=(curShow.objetivo_actual||0)+tokensCosto;
      if($("stream-goal-progress"))$("stream-goal-progress").textContent=curShow.objetivo_actual.toLocaleString()+" / "+(curShow.objetivo_meta||5000).toLocaleString()+" 💎";
    }
    chat.innerHTML+='<div class="bg-amber-950/70 border border-amber-500/40 p-2 rounded-xl text-amber-200 text-[11px]"><div class="font-bold text-amber-400 text-[10px]">🎁 Regalo Enviado</div>'+escHtml(nombreRegalo)+' • 💎 '+tokensCosto.toLocaleString()+'</div>';
    chat.scrollTop=chat.scrollHeight;
    setTimeout(()=>{
      chat.innerHTML+='<div class="bg-pink-950/70 border border-pink-500/40 p-2 rounded-xl text-pink-100"><div class="font-bold text-pink-400 text-[10px]">💖 '+escHtml(modeloNombre)+'</div><div>¡Muchísimas gracias por ese detalle tan bonito! 😊✨</div></div>';
      chat.scrollTop=chat.scrollHeight;
    },800);
  }
  if(curParty&&$("modal-party-room")&&!$("modal-party-room").classList.contains("hidden")&&tObj&&typeof tObj.partySeatIdx==="number"){
    ensurePartySeats(curParty);
    const s=curParty.seats[tObj.partySeatIdx];
    if(s)s.gems=(s.gems||0)+tokensCosto;
    curParty.totalGems=(curParty.totalGems||0)+tokensCosto;
    if(db)db.collection("SalasFiesta").doc(curParty.id).set({seats:curParty.seats,totalGems:curParty.totalGems},{merge:true}).catch(()=>{});
    renderPartyRoomUI();
    mostrarPartyGiftBurst(user.nombre||"VIP",modeloNombre,nombreRegalo,qtyOverride||1,iconOverride||"🎁");
    const pChat=$("party-chat-messages");
    if(pChat){
      pChat.innerHTML+='<div class="bg-amber-500/15 border border-amber-400/40 px-2.5 py-1.5 rounded-2xl text-[11px] text-amber-100 backdrop-blur-sm"><span class="font-black text-amber-300">'+escHtml(user.nombre||"VIP")+'</span> envió <span class="font-bold text-pink-300">'+escHtml(nombreRegalo)+'</span> a <b class="text-white">'+escHtml(modeloNombre)+'</b></div>';
      pChat.scrollTop=pChat.scrollHeight;
    }
  }
  if(curDMId&&!$("modal-mensajes").classList.contains("hidden")){
    if(!socialState.dms[curDMId])socialState.dms[curDMId]=[];
    socialState.dms[curDMId].push({from:"me",text:"🎁 Envió "+nombreRegalo+" (💎 "+tokensCosto.toLocaleString()+")",time:new Date().toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"})});
    saveSocial();renderHiloDM();
  }
}

function responderChatInteligente(raw){
  const t=raw.toLowerCase(),nom=(user?(user.nombre||"amigo"):"amigo"),mN=(curShow?curShow.n:"la modelo");
  const has=(k)=>t.includes(k);
  if(has("beso")||has("saludo")){animarGesto("beso");return "¡Gracias por el saludo "+nom+"! 😊 Te mando la mejor energía.";}
  if(has("sonr")||has("guiñ")){animarGesto("guiño");return "¡Aquí tienes una gran sonrisa para alegrar tu día! 😊🌟";}
  if(has("baila")||has("baile")||has("música")||has("musica")){animarGesto("baile");return "¡Me encanta la música! Aquí va un poco de baile para animar la sala 🎶💃";}
  if(has("hola")||has("buenas")||has("hey")||has("saludos")){return "¡Hola "+nom+"! Qué gusto tenerte en mi sala hoy. ¿Cómo te va? 😊";}
  if(has("hermosa")||has("linda")||has("bella")||has("guapa")){animarGesto("guiño");return "¡Muchas gracias por tus palabras "+nom+"! Qué amable eres 😊✨";}
  if(has("gracias")||has("genial")||has("bien")){return "¡Qué alegría! Gracias por acompañarnos en la transmisión 💕";}
  if(has("donde")||has("edad")||has("haces")||has("nombre")){return "Soy "+mN+" y transmito en vivo desde CamChat LIVE 😊 ¿Desde qué ciudad nos visitas?";}
  const v=["¡Qué buen mensaje "+nom+"! Gracias por acompañarme en la sala 😊","¡Pasémosla genial en vivo! ✨","¡Gracias por estar aquí "+nom+"! Puedes enviar un regalo o pedir una canción 🎵"];
  return v[Math.floor(Math.random()*v.length)];
}

function enviarMensajeChat(e){
  e.preventDefault();const inp=$("stream-chat-input");const txt=inp.value.trim();if(!txt)return;
  const chat=$("stream-chat-messages");
  chat.innerHTML+='<div class="bg-zinc-900 border border-zinc-800 p-2 rounded-xl text-zinc-200"><div class="font-bold text-zinc-400 text-[10px]">'+escHtml(user?user.nombre:"Tú")+'</div><div>'+escHtml(txt)+'</div></div>';
  inp.value="";chat.scrollTop=chat.scrollHeight;
  setTimeout(()=>{
    const rep=responderChatInteligente(txt);
    chat.innerHTML+='<div class="bg-pink-950/70 border border-pink-500/40 p-2 rounded-xl text-pink-100"><div class="font-bold text-pink-400 text-[10px]">💖 '+escHtml(curShow?curShow.n:"Host")+'</div><div>'+escHtml(rep)+'</div></div>';
    chat.scrollTop=chat.scrollHeight;
  },1000);
}

function recargarBonoGratis(){
  if(!user){mostrarModalAuth("login");return;}
  abrirModalMisiones();
  alertar("🎁 Cada cuenta nueva recibe 100 Tokens de bienvenida. Completa misiones para subir de nivel VIP.");
}

function iniciarEscuchaPropinasModelo(){
  if(!db||!user||!auth||!auth.currentUser)return;
  if(unsubModelGifts)unsubModelGifts();
  unsubModelGifts=db.collection("Regalos").where("modeloId","==",auth.currentUser.uid).onSnapshot(snap=>{
    let total=0;const list=[];
    snap.forEach(d=>{const r=d.data();total+=(r.tokens||0);list.push(r);});
    if($("studio-tokens-earned"))$("studio-tokens-earned").textContent=total;
    if($("model-badge-tokens"))$("model-badge-tokens").textContent=total;
    if($("model-badge-usd"))$("model-badge-usd").textContent="$"+(total*0.1).toFixed(1)+" USD";
    const box=$("studio-tips-list");
    if(box&&list.length){
      box.innerHTML=list.map(r=>'<div class="bg-zinc-900 border border-pink-500/30 p-2 rounded-xl flex justify-between"><span><b class="text-pink-300">'+escHtml(r.emisor)+'</b> • '+escHtml(r.regalo)+'</span><b class="text-amber-300 font-mono">🪙 '+r.tokens+'</b></div>').join("");
    }
  },()=>{});
}

function iniciarEscuchaUsuariosAdmin(){
  renderPanelSalas();
  if(!db||!user||!isAdmin(user.email,user.rol)||!auth||!auth.currentUser)return;
  if(unsubAdminUsers)unsubAdminUsers();
  unsubAdminUsers=db.collection("Usuarios").onSnapshot(snap=>{
    let docs=[];snap.forEach(d=>docs.push({id:d.id,...d.data()}));
    let tok=0,espec=[],mods=[];
    docs.forEach(u=>{
      tok+=parseInt(u.tokens_balance||0,10);
      if(isModel(u.rol))mods.push(u);else espec.push(u);
    });
    if($("stat-total-usuarios"))$("stat-total-usuarios").textContent=docs.length;
    if($("stat-usuarios-reg"))$("stat-usuarios-reg").textContent=espec.length;
    if($("stat-modelos-reg"))$("stat-modelos-reg").textContent=mods.length;
    if($("stat-total-tokens"))$("stat-total-tokens").textContent=tok.toLocaleString();
    if($("count-tab-espectadores"))$("count-tab-espectadores").textContent=espec.length;
    if($("count-tab-modelos"))$("count-tab-modelos").textContent=mods.length;

    const tbE=$("panel-espectadores-tbody");
    if(tbE){
      tbE.innerHTML=espec.length?espec.map(u=>{
        const isK=isAdmin(u.correo,u.rol);
        return '<tr class="hover:bg-zinc-800/40"><td class="py-2 px-2 font-bold text-white">'+escHtml(u.nombre||"Espectador")+'</td><td class="py-2 px-2 text-[10px] text-zinc-400 font-mono">'+escHtml(u.correo||"-")+'</td><td class="py-2 px-2 text-amber-400 font-mono font-bold">🪙 '+(u.tokens_balance||0)+'</td><td class="py-2 px-2 text-[10px] font-bold '+(isK?"text-amber-400":"text-emerald-400")+'">'+(isK?"👑 Master":"Activo")+'</td><td class="py-2 px-2 text-right"><button onclick="sumarTokensUsuario(\''+u.id+'\',50)" class="bg-amber-500/20 text-amber-300 border border-amber-500/40 px-2 py-0.5 rounded text-[10px] font-bold">+50</button></td></tr>';
      }).join(""):'<tr><td colspan="5" class="py-4 text-center text-zinc-500">No hay espectadores registrados aún.</td></tr>';
    }

    const tbM=$("panel-modelos-tbody");
    if(tbM){
      tbM.innerHTML=mods.length?mods.map(u=>{
        const tg=u.tokens_ganados||0;
        const usd=(tg*0.1).toFixed(2);
        return '<tr class="hover:bg-zinc-800/40"><td class="py-2 px-2 font-bold text-white">'+escHtml(u.nombre||"Modelo")+'</td><td class="py-2 px-2 text-[10px] text-zinc-400 font-mono">'+escHtml(u.correo||"-")+'</td><td class="py-2 px-2 text-[10px] font-bold '+(u.en_vivo?"text-red-400":"text-zinc-400")+'">'+(u.en_vivo?"🔴 EN VIVO":"Offline")+'</td><td class="py-2 px-2 text-amber-400 font-mono font-bold">🪙 '+tg+'</td><td class="py-2 px-2 text-emerald-400 font-mono font-bold">$'+usd+'</td><td class="py-2 px-2 text-right"><button onclick="entrarShowReal(\''+u.id+'\',\''+escHtml(u.nombre||"Modelo")+'\','+(u.costo_minuto||60)+')" class="bg-pink-600 text-white px-2 py-0.5 rounded text-[10px] font-bold">VER SALA</button></td></tr>';
      }).join(""):'<tr><td colspan="6" class="py-4 text-center text-zinc-500">No hay modelos registradas aún.</td></tr>';
    }
  },err=>{
    const msg=err&&err.code==="permission-denied"?"Inicia sesión con tu cuenta de administrador ("+ADMIN+") para ver usuarios.":"Error cargando usuarios: "+((err&&err.message)||"");
    if($("panel-espectadores-tbody"))$("panel-espectadores-tbody").innerHTML='<tr><td colspan="5" class="py-4 text-center text-red-400">'+escHtml(msg)+'</td></tr>';
    if($("panel-modelos-tbody"))$("panel-modelos-tbody").innerHTML='<tr><td colspan="6" class="py-4 text-center text-red-400">'+escHtml(msg)+'</td></tr>';
  });

  if(unsubAdminRecharges)unsubAdminRecharges();
  unsubAdminRecharges=db.collection("Recargas").where("estado","==","pendiente").onSnapshot(snap=>{
    const box=$("panel-recargas-pendientes");if(!box)return;
    const reqs=[];snap.forEach(d=>reqs.push({id:d.id,...d.data()}));
    box.innerHTML=reqs.length?reqs.map(r=>'<div class="bg-zinc-900 border border-amber-500/40 p-2.5 rounded-xl flex items-center justify-between gap-2"><div><div class="font-bold text-white">'+escHtml(r.nombre||r.correo)+' • $'+r.usd+' USDT (+'+r.tokens+' 🪙)</div><div class="text-[10px] text-zinc-400 font-mono truncate max-w-[200px]">Tx: '+escHtml(r.txHash||"Pendiente")+'</div></div><button onclick="aprobarRecargaBEP20(\''+r.id+'\',\''+r.uid+'\','+r.tokens+')" class="bg-emerald-500 text-zinc-950 font-black px-2.5 py-1 rounded-lg text-[10px] shrink-0">Aprobar</button></div>').join(""):'<div class="text-center text-zinc-500 py-3">Sin solicitudes pendientes.</div>';
  },()=>{});

  if(unsubAdminGifts)unsubAdminGifts();
  unsubAdminGifts=db.collection("Regalos").onSnapshot(snap=>{
    const feed=$("panel-feed-regalos");if(!feed)return;
    const rows=[];snap.forEach(d=>rows.push(d.data()));
    feed.innerHTML=rows.length?rows.map(r=>'<div class="bg-zinc-900/90 border border-pink-500/30 p-2 rounded-xl flex justify-between items-center"><div><span class="font-bold text-pink-300">'+escHtml(r.emisor||"Usuario")+'</span> → <span class="font-bold text-white">'+escHtml(r.modelo||"Modelo")+'</span> <span class="text-amber-300">('+escHtml(r.regalo||"Regalo")+')</span></div><span class="font-mono font-black text-amber-400">🪙 '+(r.tokens||0)+'</span></div>').join(""):'<div class="text-center text-zinc-500 py-6">Los regalos enviados por los espectadores a las modelos aparecerán aquí en vivo.</div>';
  },()=>{});
}

async function aprobarRecargaBEP20(recId,uid,tokens){
  if(!db)return;
  try{
    await sumarTokensUsuario(uid,tokens);
    await db.collection("Recargas").doc(recId).update({estado:"aprobada",aprobado_en:new Date().toISOString()});
    alertar("✅ Recarga BEP-20 aprobada y acreditada.");
  }catch(e){alertar("Error al aprobar recarga: "+e.message);}
}

async function sumarTokensUsuario(uid,c){
  if(!db)return;
  try{
    const r=db.collection("Usuarios").doc(uid);const s=await r.get();
    const cur=(s.exists&&s.data().tokens_balance)||0;
    await r.update({tokens_balance:cur+c});alertar("+"+c+" tokens asignados.");
  }catch(e){}
}

function alertar(m){
  const al=$("global-alert");
  $("global-alert-text").textContent=m;
  al.className="mb-3 p-2.5 rounded-xl border bg-pink-950 border-pink-500/60 text-pink-200 text-xs flex justify-between shadow";
  al.classList.remove("hidden");setTimeout(()=>al.classList.add("hidden"),3500);
}

window.addEventListener("beforeinstallprompt",(e)=>{
  e.preventDefault();
  deferredPrompt=e;
});

/* ================= FUNCIONES SOCIALES: DESCUBRIR, FIESTA, PARA TI, PERFIL & DMs ================= */
function cambiarSubTabDescubrir(t){
  subTabDesc=t;
  ['cerca','descubrir','amigos','videos'].forEach(k=>{
    const el=$("subtab-desc-"+k);
    if(el)el.className=(k===t)?"text-sky-400 border-b-2 border-sky-400 pb-0.5":"text-zinc-400 hover:text-white transition";
  });
  renderModelos();
}
function cambiarFiltroCategoria(cat){
  catFilter=cat;
  ['all','normal','18+'].forEach(k=>{
    const el=$("cat-pill-"+k);
    if(!el)return;
    if(k===cat){
      el.className=k==="18+"?"flex-1 py-1.5 rounded-lg bg-rose-600 text-white font-black transition whitespace-nowrap":(k==="normal"?"flex-1 py-1.5 rounded-lg bg-emerald-500 text-zinc-950 font-black transition whitespace-nowrap":"flex-1 py-1.5 rounded-lg bg-pink-600 text-white font-black transition whitespace-nowrap");
    }else{
      el.className="flex-1 py-1.5 rounded-lg "+(k==="18+"?"text-rose-300":"text-zinc-300")+" hover:text-white transition whitespace-nowrap";
    }
  });
  renderModelos();
}
function renderVideosVIPGrid(){
  const gv=$("grid-videos-vip");if(!gv)return;
  const fLang=($("filtro-idioma")?$("filtro-idioma").value:"all");
  const fPais=($("filtro-pais")?$("filtro-pais").value:"all");
  const allVids=[];
  M.forEach(m=>{
    if(fLang!=="all"&&m.lang!==fLang)return;
    if(fPais!=="all"&&m.country!==fPais)return;
    (m.videos_vip||[]).forEach(v=>{
      const vCat=v.categoria==="18+"?"18+":"normal";
      if(catFilter!=="all"&&vCat!==catFilter)return;
      allVids.push({m,v,vCat});
    });
  });
  if(allVids.length===0){
    const isAdmOrMod=user&&(isModel(user.rol)||isAdmin(user.email,user.rol));
    gv.innerHTML='<div class="col-span-2 md:col-span-4 text-center py-10 px-4 bg-[#111320] rounded-2xl border border-pink-500/30 space-y-3">'+
      '<div class="text-3xl">🎬</div>'+
      '<h3 class="text-sm font-black text-white">Aún no hay videos VIP publicados</h3>'+
      '<p class="text-[11px] text-zinc-400 max-w-sm mx-auto">Las modelos registradas pueden subir sus videos exclusivos (Normal o +18 VIP) y cobrar diamantes por desbloquearlos.</p>'+
      (isAdmOrMod?'<button onclick="abrirStudioModelo();cambiarTabStudio(\'videos\')" class="btn-p px-4 py-2 text-xs shadow">🎬 Subir mi Primer Video VIP</button>':'<button onclick="cambiarSubTabDescubrir(\'descubrir\')" class="bg-zinc-800 text-white font-bold px-4 py-2 rounded-xl text-xs">Ver Salas en Vivo</button>')+
    '</div>';
    return;
  }
  gv.innerHTML=allVids.map(({m,v,vCat})=>{
    const unlocked=hasVideoAccess(m.id,v.id);
    const badge=vCat==="18+"?'<span class="bg-rose-600 text-white text-[8px] font-black px-1.5 py-0.5 rounded-full">🔞 +18</span>':'<span class="bg-emerald-500 text-zinc-950 text-[8px] font-black px-1.5 py-0.5 rounded-full">🌟 NORMAL</span>';
    return '<div onclick="abrirVideoVIP(\''+m.id+'\',\''+v.id+'\')" class="cursor-pointer bg-[#111320] border border-zinc-800 hover:border-pink-500/50 rounded-2xl overflow-hidden shadow flex flex-col">'+
      '<div class="relative aspect-video bg-black overflow-hidden">'+
        '<img src="'+(v.thumb||m.img||DEFAULT_STAGE_SVG)+'" onerror="this.src=DEFAULT_STAGE_SVG" class="w-full h-full object-cover '+(unlocked?'':'blur-md brightness-50 scale-105')+'">'+
        '<div class="absolute top-1.5 left-1.5 flex items-center gap-1">'+badge+'</div>'+
        '<span class="absolute bottom-1.5 right-1.5 bg-black/75 text-white text-[9px] font-mono px-1.5 py-0.5 rounded">'+escHtml(v.duracion||"00:30")+'</span>'+
        (unlocked
          ?'<div class="absolute inset-0 flex items-center justify-center"><span class="w-10 h-10 rounded-full bg-pink-600/90 text-white flex items-center justify-center text-sm shadow-lg"><i class="fa-solid fa-play"></i></span></div>'
          :'<div class="absolute inset-0 flex flex-col items-center justify-center text-white bg-black/25"><span class="text-[10px] font-black">Club VIP</span><i class="fa-solid fa-lock text-base text-amber-300 my-0.5"></i><span class="text-[10px] font-mono font-black text-amber-300">💎 '+formatCompactGems(v.precio||500)+'</span></div>')+
      '</div>'+
      '<div class="p-2.5 space-y-1">'+
        '<div class="text-xs font-bold text-white truncate">'+escHtml(v.title)+'</div>'+
        '<div class="flex items-center justify-between text-[10px] text-zinc-400"><span class="truncate">'+m.n+'</span><span>♡ '+(v.likes||0)+'</span></div>'+
      '</div>'+
    '</div>';
  }).join("");
}
function abrirVideoVIP(modelId,videoId){
  if(!user){mostrarModalAuth("login");return;}
  const m=M.find(x=>x.id===modelId);if(!m)return;
  const v=(m.videos_vip||[]).find(x=>x.id===videoId);if(!v)return;
  if(hasVideoAccess(modelId,videoId)){
    abrirReproductorVideo(m,v);
    return;
  }
  pendingUnlockVideo={m,v};
  if($("uv-thumb"))$("uv-thumb").src=v.thumb||m.img||DEFAULT_STAGE_SVG;
  if($("uv-cat-badge")){
    const is18=v.categoria==="18+";
    $("uv-cat-badge").textContent=is18?"🔞 VIDEO +18 VIP":"🌟 VIDEO NORMAL VIP";
    $("uv-cat-badge").className=is18?"inline-block bg-rose-600 text-white text-[9px] font-black px-2 py-0.5 rounded-full mb-1":"inline-block bg-emerald-500 text-zinc-950 text-[9px] font-black px-2 py-0.5 rounded-full mb-1";
  }
  if($("uv-title"))$("uv-title").textContent=v.title;
  if($("uv-model"))$("uv-model").textContent="Creadora: "+m.n+" · ⏱️ "+(v.duracion||"00:30");
  if($("uv-price"))$("uv-price").textContent="💎 "+Number(v.precio||500).toLocaleString();
  $("modal-unlock-video").classList.remove("hidden");
  $("modal-unlock-video").classList.add("flex");
}
async function confirmarDesbloqueoVideo(){
  if(!pendingUnlockVideo)return;
  if(!user||!auth||!auth.currentUser){mostrarModalAuth("login");return;}
  const {m,v}=pendingUnlockVideo;
  const price=Math.max(50,parseInt(v.precio||500,10)||500);
  const isAdm=isAdmin(user.email,user.rol);
  if(!isAdm&&(user.tokens_balance||0)<price){
    $("modal-unlock-video").classList.add("hidden");
    alertar("Saldo insuficiente para desbloquear este video (💎 "+price.toLocaleString()+"). Recarga con BEP-20.");
    mostrarModalBEP20();
    return;
  }
  if(!isAdm){
    const nb=Math.max(0,(user.tokens_balance||0)-price);
    try{
      if(db)await db.collection("Usuarios").doc(auth.currentUser.uid).update({tokens_balance:nb});
      user.tokens_balance=nb;updateUI(user);
    }catch(e){alertar("Error al procesar pago del video.");return;}
  }
  if(db){
    db.collection("Regalos").add({
      emisorUid:auth.currentUser.uid,
      emisor:user.nombre||user.email,
      modeloId:m.id,
      modelo:m.n,
      regalo:"🎬 Video VIP: "+v.title,
      tipo:"video_vip",
      videoId:v.id,
      tokens:price,
      usd:Number(Math.max(0.01,price/4000).toFixed(4)),
      fecha:new Date().toISOString()
    }).catch(()=>{});
  }
  if(!socialState.unlockedVideos.includes(v.id))socialState.unlockedVideos.push(v.id);
  saveSocial();
  pendingUnlockVideo=null;
  $("modal-unlock-video").classList.add("hidden");
  reproducirSonidoRegalo();
  renderVideosVIPGrid();
  if(!$("modal-perfil-creadora").classList.contains("hidden"))abrirPerfilCreadora(curPerfilIdx);
  abrirReproductorVideo(m,v);
}
function abrirReproductorVideo(m,v){
  activePlayerVideo={m,v};
  const vidEl=$("vp-video-el"),fb=$("vp-fallback"),fbImg=$("vp-fallback-img");
  if(v.url){
    vidEl.src=v.url;
    vidEl.classList.remove("hidden");
    fb.classList.add("hidden");
  }else{
    vidEl.pause();vidEl.removeAttribute("src");
    vidEl.classList.add("hidden");
    fb.classList.remove("hidden");
    if(fbImg)fbImg.src=v.thumb||m.img||DEFAULT_STAGE_SVG;
  }
  if($("vp-title"))$("vp-title").textContent=v.title;
  if($("vp-meta"))$("vp-meta").textContent=m.n+" · "+(v.categoria==="18+"?"🔞 +18 VIP":"🌟 Normal")+" · ⏱️ "+(v.duracion||"00:30");
  if($("vp-likes"))$("vp-likes").textContent=v.likes||0;
  $("modal-video-player").classList.remove("hidden");
  $("modal-video-player").classList.add("flex");
}
function cerrarReproductorVideo(){
  const vidEl=$("vp-video-el");
  if(vidEl){vidEl.pause();vidEl.removeAttribute("src");}
  $("modal-video-player").classList.add("hidden");
  $("modal-video-player").classList.remove("flex");
}
function darLikeVideoVIP(){
  if(!activePlayerVideo)return;
  activePlayerVideo.v.likes=(activePlayerVideo.v.likes||0)+1;
  if($("vp-likes"))$("vp-likes").textContent=activePlayerVideo.v.likes;
  reproducirSonidoRegalo();
}
function propinaDesdeReproductorVideo(){
  const target=activePlayerVideo&&activePlayerVideo.m?{id:activePlayerVideo.m.id,n:activePlayerVideo.m.n}:null;
  cerrarReproductorVideo();
  abrirDrawerRegalos(target);
}
function aplicarFiltrosDescubrir(){renderModelos();}
function emparejamientoAleatorio(){
  if(M.length===0){alertar("Aún no hay modelos conectadas para emparejar.");return;}
  const idx=Math.floor(Math.random()*M.length);
  alertar("🎲 Conectando emparejamiento gratis con "+M[idx].n+"...");
  setTimeout(()=>abrirShow(idx),500);
}

/* SALA DE FIESTA */
function cambiarSubTabFiesta(t){
  subTabFiesta=t;
  ['cerca','fiesta','seguir'].forEach(k=>{
    const el=$("subtab-fiesta-"+k);
    if(el)el.className=(k===t)?"text-sky-400 border-b-2 border-sky-400 pb-0.5":"text-zinc-400 hover:text-white";
  });
  renderSalasFiesta();
}
function formatCompactGems(n){
  const v=Number(n||0);
  if(v>=1000000)return (v/1000000).toFixed(2).replace(/\.00$/,"")+"M";
  if(v>=1000)return (v/1000).toFixed(1).replace(/\.0$/,"")+"k";
  return v.toLocaleString();
}
function ensurePartySeats(room){
  if(!room)return;
  if(!Array.isArray(room.seats)||room.seats.length!==12){
    const arr=new Array(12).fill(null);
    const avs=Array.isArray(room.avatars)?room.avatars:[DEFAULT_STAGE_SVG];
    for(let i=0;i<Math.min(12,avs.length);i++){
      arr[i]={
        uid:i===0?(room.hostUid||""):"",
        name:i===0?(room.host||"Anfitrión"):("Invitado "+(i+1)),
        avatar:avs[i]||DEFAULT_STAGE_SVG,
        gems:0,
        muted:false
      };
    }
    room.seats=arr;
  }
}
function renderSalasFiesta(){
  const g=$("grid-fiesta");if(!g)return;
  const fL=($("fiesta-filtro-idioma")?$("fiesta-filtro-idioma").value:"all");
  const fP=($("fiesta-filtro-pais")?$("fiesta-filtro-pais").value:"all");
  const filtered=partyRooms.filter(r=>(fL==="all"||r.lang===fL)&&(fP==="all"||r.country===fP));
  if(filtered.length===0){
    g.innerHTML='<div class="col-span-2 md:col-span-4 text-center py-8 px-4 bg-[#111320] rounded-2xl border border-purple-500/30 space-y-2.5">'+
      '<div class="text-2xl">🎉</div>'+
      '<div class="text-xs font-black text-white">No hay salas de fiesta activas todavía</div>'+
      '<p class="text-[11px] text-zinc-400">Crea la primera sala grupal en vivo con 12 asientos de voz y regalos interactivos.</p>'+
      '<button onclick="abrirCrearSalaFiesta()" class="btn-p px-4 py-2 text-xs shadow">+ Crear Sala de Fiesta</button></div>';
    return;
  }
  g.innerHTML=filtered.map(r=>'<div onclick="abrirPartyRoom(\''+r.id+'\')" class="cursor-pointer rounded-2xl overflow-hidden bg-[#111320] border border-purple-500/30 hover:border-pink-500/60 shadow-lg flex flex-col active:scale-[0.98] transition"><div class="relative aspect-[3/4] bg-black overflow-hidden"><img src="'+(r.img||DEFAULT_STAGE_SVG)+'" onerror="this.src=DEFAULT_STAGE_SVG" class="w-full h-full object-cover"><div class="absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-black/30"></div><span class="absolute top-2 left-2 bg-amber-500/90 text-zinc-950 text-[9px] font-black px-2 py-0.5 rounded-full">💎 '+formatCompactGems(r.totalGems||0)+'</span><span class="absolute top-2 right-2 bg-black/70 text-white text-[9px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1"><i class="fa-solid fa-users text-sky-400"></i> '+(r.count||1)+'</span><div class="absolute bottom-2 left-2 right-2 space-y-1"><div class="flex -space-x-2">'+(r.avatars||[]).slice(0,4).map(a=>'<img src="'+a+'" onerror="this.src=DEFAULT_STAGE_SVG" class="w-6 h-6 rounded-full border border-pink-400 object-cover">').join("")+'</div><div class="font-black text-xs text-white truncate">'+escHtml(r.title)+'</div><div class="flex items-center gap-1 text-[9px] font-bold"><span class="bg-black/70 px-1.5 py-0.5 rounded-full text-zinc-200">'+(r.flag||"🌎")+' '+(r.lang||"Español")+'</span><span class="bg-purple-600 px-1.5 py-0.5 rounded-full text-white">'+(r.lv||"Lv1")+'</span></div></div></div></div>').join("");
}
function abrirCrearSalaFiesta(){
  if(!user){mostrarModalAuth("login");return;}
  const m=$("modal-crear-fiesta");m.classList.remove("hidden");m.classList.add("flex");
}
function crearSalaFiestaSubmit(e){
  e.preventDefault();
  if(!user||!auth||!auth.currentUser){mostrarModalAuth("login");return;}
  const title=$("new-party-title").value.trim()||"Sala Musical VIP";
  const country=$("new-party-country").value;
  const flags={Venezuela:"🇻🇪",Colombia:"🇨🇴",Argentina:"🇦🇷",Brasil:"🇧🇷"};
  const hostName=user?user.nombre:"Anfitrión";
  const seats=new Array(12).fill(null);
  seats[0]={uid:auth.currentUser.uid,name:hostName,avatar:DEFAULT_STAGE_SVG,gems:0,muted:false};
  const newR={id:"p_"+Date.now(),hostUid:auth.currentUser.uid,title,host:hostName,flag:flags[country]||"🌎",country,lang:country==="Brasil"?"Português":"Español",lv:"Lv1",count:1,totalGems:0,img:DEFAULT_STAGE_SVG,avatars:[DEFAULT_STAGE_SVG],seats};
  partyRooms.unshift(newR);
  if(db)db.collection("SalasFiesta").doc(newR.id).set(newR).catch(()=>{});
  $("modal-crear-fiesta").classList.add("hidden");
  cambiarVista("fiesta");
  abrirPartyRoom(newR.id);
}
function renderPartyRoomUI(){
  if(!curParty)return;
  ensurePartySeats(curParty);
  if($("party-host-avatar"))$("party-host-avatar").src=curParty.img||DEFAULT_STAGE_SVG;
  if($("party-room-title"))$("party-room-title").textContent=curParty.title||"Sala de fiesta";
  if($("party-total-gems"))$("party-total-gems").textContent=(curParty.totalGems||0).toLocaleString();
  if($("party-room-meta"))$("party-room-meta").textContent=(curParty.flag||"🌎")+" "+(curParty.lang||"Español");
  if($("party-viewers-count"))$("party-viewers-count").textContent=curParty.count||1;
  const hostKey=curParty.hostUid||curParty.id;
  const isF=socialState.following.includes(hostKey);
  const fBtn=$("party-follow-btn");
  if(fBtn){
    fBtn.innerHTML=isF?'<i class="fa-solid fa-check"></i>':'<i class="fa-solid fa-plus"></i>';
    fBtn.className="w-7 h-7 rounded-full "+(isF?"bg-emerald-500 text-zinc-950":"bg-sky-500 hover:bg-sky-400 text-white")+" flex items-center justify-center text-xs font-black shrink-0 active:scale-95";
  }
  const myUid=(auth&&auth.currentUser)?auth.currentUser.uid:null;
  const mySeatIdx=myUid?curParty.seats.findIndex(s=>s&&s.uid===myUid):-1;
  const micBtn=$("party-mic-btn");
  if(micBtn){
    if(mySeatIdx>=0){
      const muted=curParty.seats[mySeatIdx].muted;
      micBtn.innerHTML=muted?'<i class="fa-solid fa-microphone-slash text-rose-400"></i>':'<i class="fa-solid fa-microphone text-emerald-400"></i>';
    }else{
      micBtn.innerHTML='<i class="fa-solid fa-microphone text-zinc-300"></i>';
    }
  }
  const seats=$("party-seats-grid");
  if(!seats)return;
  let seatHtml="";
  for(let i=0;i<12;i++){
    const s=curParty.seats[i];
    const isSelected=(selectedPartySeat===i);
    if(s){
      const ringCls=isSelected
        ?"border-rose-500 bg-rose-500/15 shadow-lg shadow-rose-900/40"
        :(i===0?"border-amber-400/70 bg-amber-500/10":"border-white/10 bg-black/35");
      seatHtml+='<button type="button" onclick="seleccionarAsientoParty('+i+')" class="rounded-2xl border '+ringCls+' p-1.5 flex flex-col items-center gap-1 transition active:scale-95 relative min-w-0">'+
        '<div class="w-full flex items-center justify-between text-[9px] font-bold px-0.5 tabular-nums">'+
          '<span class="text-zinc-300">'+(i+1)+'</span>'+
          '<span class="text-amber-300 truncate">💎 '+formatCompactGems(s.gems||0)+'</span>'+
        '</div>'+
        '<div class="relative w-11 h-11 rounded-full p-[2px] '+(i===0?'bg-gradient-to-tr from-amber-400 to-yellow-300':'bg-gradient-to-tr from-pink-500 to-purple-500')+'">'+
          '<img src="'+(s.avatar||DEFAULT_STAGE_SVG)+'" onerror="this.src=DEFAULT_STAGE_SVG" class="w-full h-full rounded-full object-cover">'+
          '<span class="absolute -bottom-0.5 -right-0.5 w-4 h-4 rounded-full '+(s.muted?'bg-rose-600':'bg-emerald-500')+' text-white text-[8px] flex items-center justify-center border border-[#0b0d17]"><i class="fa-solid '+(s.muted?'fa-microphone-slash':'fa-microphone')+'"></i></span>'+
        '</div>'+
        '<div class="text-[10px] font-bold text-white truncate w-full text-center">'+escHtml(s.name||("Asiento "+(i+1)))+'</div>'+
      '</button>';
    }else{
      seatHtml+='<button type="button" onclick="tomarAsientoParty('+i+')" class="rounded-2xl border border-white/10 bg-black/25 hover:border-sky-400/60 p-1.5 flex flex-col items-center justify-between gap-1 transition active:scale-95 min-w-0">'+
        '<div class="w-full flex items-center justify-between text-[9px] font-bold text-zinc-400 px-0.5"><span>'+(i+1)+'</span><span></span></div>'+
        '<div class="w-11 h-11 rounded-full bg-zinc-900/80 border border-white/15 flex items-center justify-center text-zinc-400 text-sm"><i class="fa-solid fa-microphone"></i></div>'+
        '<div class="text-[10px] text-zinc-400 font-semibold truncate w-full text-center">Libre</div>'+
      '</button>';
    }
  }
  seats.innerHTML=seatHtml;
}
function abrirPartyRoom(id){
  curParty=partyRooms.find(r=>r.id===id)||partyRooms[0];
  if(!curParty)return;
  selectedPartySeat=0;
  ensurePartySeats(curParty);
  renderPartyRoomUI();
  const joinName=user?(user.nombre||"Visitante"):"Visitante";
  $("party-chat-messages").innerHTML=
    '<div class="bg-black/45 border border-amber-400/30 px-2.5 py-1.5 rounded-2xl text-amber-100 backdrop-blur-sm"><b class="text-amber-300">'+escHtml(curParty.host||"Anfitrión")+':</b> ¡Bienvenidos a '+escHtml(curParty.title)+'! Toca cualquier asiento libre para hablar o envía un regalo 🎁</div>'+
    '<div class="bg-black/35 px-2.5 py-1 rounded-2xl text-zinc-200 text-[11px]"><b class="text-sky-300">'+escHtml(joinName)+'</b> se ha unido a la sala</div>';
  $("modal-party-room").classList.remove("hidden");$("modal-party-room").classList.add("flex");
}
function cerrarPartyRoom(){$("modal-party-room").classList.add("hidden");$("modal-party-room").classList.remove("flex");}
function seleccionarAsientoParty(idx){
  if(!curParty)return;
  ensurePartySeats(curParty);
  const s=curParty.seats[idx];if(!s)return;
  selectedPartySeat=idx;
  const myUid=(auth&&auth.currentUser)?auth.currentUser.uid:null;
  if(myUid&&s.uid===myUid){
    s.muted=!s.muted;
    if(db)db.collection("SalasFiesta").doc(curParty.id).set({seats:curParty.seats},{merge:true}).catch(()=>{});
    alertar(s.muted?"🔇 Micrófono silenciado":"🎙️ Micrófono activado");
  }else{
    alertar("🎁 Seleccionaste a "+s.name+" (Asiento #"+(idx+1)+") para enviar regalo.");
  }
  renderPartyRoomUI();
}
function tomarAsientoParty(seatIdx){
  if(!user||!auth||!auth.currentUser){mostrarModalAuth("login");return;}
  if(!curParty)return;
  ensurePartySeats(curParty);
  const myUid=auth.currentUser.uid;
  const prevIdx=curParty.seats.findIndex(s=>s&&s.uid===myUid);
  if(prevIdx>=0)curParty.seats[prevIdx]=null;
  let targetIdx=(typeof seatIdx==="number")?seatIdx:curParty.seats.findIndex(s=>!s);
  if(targetIdx<0){alertar("Todos los 12 asientos están ocupados.");return;}
  curParty.seats[targetIdx]={uid:myUid,name:user.nombre||"VIP",avatar:DEFAULT_STAGE_SVG,gems:0,muted:false};
  curParty.avatars=curParty.seats.filter(Boolean).map(s=>s.avatar||DEFAULT_STAGE_SVG);
  curParty.count=Math.max(1,curParty.avatars.length);
  selectedPartySeat=targetIdx;
  if(db)db.collection("SalasFiesta").doc(curParty.id).set({seats:curParty.seats,avatars:curParty.avatars,count:curParty.count},{merge:true}).catch(()=>{});
  renderPartyRoomUI();
  alertar("🎙️ Subiste al asiento #"+(targetIdx+1)+" de la sala.");
}
function alternarMiMicParty(){
  if(!user||!auth||!auth.currentUser){mostrarModalAuth("login");return;}
  if(!curParty)return;
  ensurePartySeats(curParty);
  const myUid=auth.currentUser.uid;
  const idx=curParty.seats.findIndex(s=>s&&s.uid===myUid);
  if(idx<0){tomarAsientoParty();return;}
  curParty.seats[idx].muted=!curParty.seats[idx].muted;
  if(db)db.collection("SalasFiesta").doc(curParty.id).set({seats:curParty.seats},{merge:true}).catch(()=>{});
  renderPartyRoomUI();
}
function toggleSeguirHostParty(){
  if(!curParty)return;
  const key=curParty.hostUid||curParty.id;
  const idx=socialState.following.indexOf(key);
  if(idx>=0){socialState.following.splice(idx,1);alertar("Dejaste de seguir a "+(curParty.host||"este anfitrión"));}
  else{socialState.following.push(key);alertar("💖 Ahora sigues a "+(curParty.host||"este anfitrión"));}
  saveSocial();renderPartyRoomUI();
}
function enviarReaccionParty(){
  const box=$("party-chat-messages");
  const nom=user?(user.nombre||"VIP"):"Visitante";
  if(box){
    box.innerHTML+='<div class="bg-black/40 px-2.5 py-1 rounded-2xl text-zinc-100 text-[11px]"><b class="text-amber-300">'+escHtml(nom)+'</b> envió aplausos 👏✨</div>';
    box.scrollTop=box.scrollHeight;
  }
  mostrarPartyGiftBurst(nom,curParty?(curParty.host||"Sala"):"Sala","Aplauso VIP",1,"👏");
}
function abrirRegaloDesdeParty(cat){
  if(!curParty)return;
  ensurePartySeats(curParty);
  const s=curParty.seats[selectedPartySeat]||curParty.seats[0];
  const targetName=(s&&s.name)||curParty.host||"Anfitrión";
  const targetUid=(s&&s.uid)||curParty.hostUid||"";
  abrirDrawerRegalos({id:targetUid,n:targetName,partySeatIdx:s?selectedPartySeat:0},cat||"Hot");
}
function mostrarPartyGiftBurst(emisor,receptor,regalo,qty,icon){
  const layer=$("party-gift-fx-layer");if(!layer)return;
  const pop=document.createElement("div");
  pop.className="party-gift-pop bg-gradient-to-r from-amber-500/95 via-pink-600/95 to-purple-700/95 border border-amber-200/70 rounded-full px-4 py-2 shadow-2xl flex items-center gap-2.5 text-white";
  pop.innerHTML='<span class="text-2xl leading-none">'+escHtml(icon||"🎁")+'</span><div class="leading-tight"><div class="text-[11px] font-black text-amber-200">'+escHtml(emisor)+' → '+escHtml(receptor)+'</div><div class="text-[10px] font-bold text-white">'+escHtml(regalo)+'</div></div><span class="text-lg font-black italic text-yellow-200 drop-shadow">×'+(qty||1)+'</span>';
  layer.appendChild(pop);
  setTimeout(()=>pop.remove(),2400);
}
function enviarMensajeParty(e){
  e.preventDefault();
  if(!user){mostrarModalAuth("login");return;}
  const inp=$("party-chat-input"),txt=inp.value.trim();if(!txt)return;
  const box=$("party-chat-messages");
  box.innerHTML+='<div class="bg-black/45 border border-white/10 px-2.5 py-1.5 rounded-2xl text-zinc-100 backdrop-blur-sm"><b class="text-sky-400">'+escHtml(user.nombre||"Tú")+':</b> '+escHtml(txt)+'</div>';
  inp.value="";box.scrollTop=box.scrollHeight;
}

/* PARA TI (REELS VERTICALES DE MODELOS REALES) */
function cambiarSubTabParaTi(t){
  subTabParaTi=t;
  ['parati','estados','seguir'].forEach(k=>{
    const el=$("subtab-pt-"+k);
    if(el)el.className=(k===t)?"text-white border-b-2 border-pink-500 pb-0.5":"text-zinc-400 hover:text-white";
  });
  reelIdx=0;renderParaTi();
}
function navegarReel(d){if(M.length===0)return;reelIdx=(reelIdx+d+M.length)%M.length;renderParaTi();}
function darLikeReel(i){if(!M[i])return;M[i].likes=(M[i].likes||0)+1;reproducirSonidoRegalo();renderParaTi();}
function renderParaTi(){
  const st=$("parati-stage");if(!st)return;
  if(M.length===0){
    st.innerHTML='<div class="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-gradient-to-b from-[#151226] to-[#0a0c14] space-y-3">'+
      '<div class="w-16 h-16 rounded-full bg-pink-500/15 border border-pink-500/40 text-pink-400 flex items-center justify-center text-2xl"><i class="fa-solid fa-circle-play"></i></div>'+
      '<h3 class="text-sm font-black text-white">Aún no hay transmisiones o estados en Para ti</h3>'+
      '<p class="text-[11px] text-zinc-400 max-w-xs">Cuando una modelo real se registre o active su cámara en vivo, sus transmisiones aparecerán aquí.</p>'+
      '<div class="flex gap-2"><button onclick="abrirStudioModelo()" class="btn-p px-4 py-2 text-xs shadow">🎥 Iniciar Live</button><button onclick="cambiarVista(\'modelos\')" class="bg-zinc-800 text-white font-bold px-4 py-2 rounded-xl text-xs">Descubrir</button></div>'+
    '</div>';
    return;
  }
  const idx=reelIdx%M.length;
  const m=M[idx];
  const isF=socialState.following.includes(m.id);
  st.innerHTML='<img src="'+m.img+'" onerror="this.src=DEFAULT_STAGE_SVG" class="w-full h-full object-cover '+(m.en_vivo?'live-motion':'')+'"><div class="absolute inset-0 bg-gradient-to-t from-black/90 via-transparent to-black/30"></div>'+
  '<div class="absolute right-3 bottom-16 flex flex-col items-center gap-4 z-20">'+
    '<div class="relative"><img onclick="abrirPerfilCreadora('+idx+')" src="'+m.alt+'" onerror="this.src=DEFAULT_STAGE_SVG" class="cursor-pointer w-11 h-11 rounded-full object-cover border-2 border-pink-500"><button onclick="curPerfilIdx='+idx+';toggleSeguirCreadora();renderParaTi()" class="absolute -bottom-1.5 left-1/2 -translate-x-1/2 w-5 h-5 rounded-full '+(isF?'bg-emerald-500':'bg-pink-600')+' text-white text-[10px] font-black flex items-center justify-center">'+(isF?'✓':'+')+'</button></div>'+
    '<button onclick="darLikeReel('+idx+')" class="flex flex-col items-center text-white active:scale-125 transition"><i class="fa-solid fa-thumbs-up text-2xl drop-shadow"></i><span class="text-[10px] font-bold mt-0.5">'+m.likes+'</span></button>'+
    '<button onclick="curPerfilIdx='+idx+';abrirChatDesdePerfil()" class="flex flex-col items-center text-white"><i class="fa-solid fa-comment-dots text-2xl drop-shadow"></i><span class="text-[10px] font-bold mt-0.5">DM</span></button>'+
    '<button onclick="abrirShow('+idx+')" class="w-11 h-11 rounded-full bg-gradient-to-r from-pink-500 to-rose-500 text-white shadow-lg flex items-center justify-center animate-pulse"><i class="fa-solid fa-phone text-base"></i></button>'+
  '</div>'+
  '<div class="absolute bottom-3 left-3 right-20 z-20 space-y-1.5">'+
    '<div onclick="abrirPerfilCreadora('+idx+')" class="cursor-pointer flex items-center gap-2"><span class="text-base font-black text-white drop-shadow">'+m.n+'</span><span class="bg-purple-600 text-white text-[9px] font-black px-1.5 py-0.5 rounded-full">'+m.lv+'</span></div>'+
    '<p class="text-[11px] text-zinc-200 line-clamp-2">'+m.bio+'</p>'+
    '<div class="flex items-center justify-between text-[10px] font-bold"><span class="bg-black/60 text-zinc-200 px-2 py-0.5 rounded-full border border-white/10">'+m.flag+' '+m.lang+'</span><span class="text-sky-300 font-mono">📞 💎 2,500</span></div>'+
  '</div>';
}

/* SHEET CENTRAL (+) */
function abrirSheetCrear(){const m=$("modal-crear-sheet");m.classList.remove("hidden");m.classList.add("flex");}
function cerrarSheetCrear(){$("modal-crear-sheet").classList.add("hidden");$("modal-crear-sheet").classList.remove("flex");}

/* PERFIL DE CREADORA (ESTILO BOTTOM SHEET) */
function abrirPerfilCreadora(i){
  const m=M[i];if(!m)return;
  curPerfilIdx=i;
  $("cp-cover").src=m.img;
  $("cp-pip").src=m.alt;
  $("cp-avatar").src=m.img;
  $("cp-name").textContent=m.n;
  $("cp-lv").textContent=m.lv;
  if($("cp-live-dot"))$("cp-live-dot").classList.toggle("hidden",!m.en_vivo);
  $("cp-bio").textContent=m.bio;
  $("cp-country").textContent=m.flag+" "+m.country;
  $("cp-city").textContent="📍 "+m.city;
  $("cp-lang").textContent="💬 "+m.lang;
  if($("cp-cat-label")){
    const is18=m.categoria==="18+";
    $("cp-cat-label").textContent=is18?"🔞 +18 VIP · Entrada 💎 "+m.precio_vip:"🌟 Sala Normal";
    $("cp-cat-label").className=is18?"font-bold text-rose-400":"font-bold text-emerald-300";
  }
  if($("cp-enter-label"))$("cp-enter-label").textContent=(m.categoria==="18+"&&!hasRoomAccess(m))?("Sala 💎 "+m.precio_vip):"Ver Sala";
  $("cp-rate").textContent="💎 2,500 / llamada";
  const vids=Array.isArray(m.videos_vip)?m.videos_vip:[];
  $("cp-album-counter").textContent="Videos ("+vids.length+")";
  const isF=socialState.following.includes(m.id);
  $("cp-follow-btn").textContent=isF?"✓ Siguiendo":"+ Seguir";
  $("cp-follow-btn").className=isF?"bg-zinc-800 border border-zinc-600 text-zinc-200 text-xs font-black px-3 py-1 rounded-full shrink-0":"bg-sky-500 hover:bg-sky-400 text-white text-xs font-black px-3 py-1 rounded-full shadow shrink-0";
  if(vids.length>0){
    $("cp-album-grid").innerHTML=vids.map(v=>{
      const unlocked=hasVideoAccess(m.id,v.id);
      return '<button type="button" onclick="abrirVideoVIP(\''+m.id+'\',\''+v.id+'\')" class="relative aspect-video rounded-2xl overflow-hidden border '+(unlocked?'border-emerald-500/60':'border-zinc-700')+' bg-zinc-900 text-left group">'+
        '<img src="'+(v.thumb||m.img||DEFAULT_STAGE_SVG)+'" onerror="this.src=DEFAULT_STAGE_SVG" class="w-full h-full object-cover '+(unlocked?'':'blur-sm brightness-50')+'">'+
        '<div class="absolute inset-0 flex flex-col items-center justify-center text-amber-300 p-1 text-center">'+
          (unlocked?'<i class="fa-solid fa-play text-base text-white"></i>':'<i class="fa-solid fa-lock text-sm"></i><span class="text-[9px] font-black text-white mt-0.5">💎 '+formatCompactGems(v.precio||500)+'</span>')+
        '</div>'+
        '<div class="absolute bottom-0 inset-x-0 bg-black/75 px-1.5 py-0.5 text-[9px] text-zinc-200 truncate">'+escHtml(v.title)+'</div>'+
      '</button>';
    }).join("");
  }else{
    $("cp-album-grid").innerHTML='<button type="button" onclick="abrirModalVIPPlus()" class="aspect-video rounded-2xl border border-zinc-800 bg-zinc-900/80 flex flex-col items-center justify-center text-zinc-400 hover:border-amber-400/50 col-span-2 py-4"><i class="fa-solid fa-lock text-sm text-amber-300"></i><span class="text-[10px] mt-1 font-bold text-white">Club VIP · Sin videos aún</span></button>';
  }
  $("modal-perfil-creadora").classList.remove("hidden");$("modal-perfil-creadora").classList.add("flex");
}
function cerrarPerfilCreadora(){$("modal-perfil-creadora").classList.add("hidden");$("modal-perfil-creadora").classList.remove("flex");}
function seleccionarFotoAlbum(src,num,tot){$("cp-cover").src=src;$("cp-album-counter").textContent=num+"/"+tot;}
function toggleSeguirCreadora(){
  const m=M[curPerfilIdx];if(!m)return;
  const idx=socialState.following.indexOf(m.id);
  if(idx>=0){socialState.following.splice(idx,1);alertar("Dejaste de seguir a "+m.n);}
  else{socialState.following.push(m.id);alertar("💖 Ahora sigues a "+m.n);}
  saveSocial();
  if(!$("modal-perfil-creadora").classList.contains("hidden"))abrirPerfilCreadora(curPerfilIdx);
}
function abrirRegaloDesdePerfil(){
  const m=M[curPerfilIdx];if(!m)return;
  abrirDrawerRegalos({id:m.id,n:m.n});
}
function abrirShowDesdePerfil(){cerrarPerfilCreadora();abrirShow(curPerfilIdx);}
function abrirChatDesdePerfil(){if(!M[curPerfilIdx])return;cerrarPerfilCreadora();abrirModalMensajes(M[curPerfilIdx].id);}
function abrirSolicitudLlamada2500(){
  const m=M[curPerfilIdx];if(!m)return;
  if(!user||!auth||!auth.currentUser){cerrarPerfilCreadora();mostrarModalAuth("login");return;}
  pendingCallTarget=m;
  if($("call-req-avatar"))$("call-req-avatar").src=m.img||DEFAULT_STAGE_SVG;
  if($("call-req-name"))$("call-req-name").textContent=m.n;
  const mod=$("modal-call-request");
  if(mod){mod.classList.remove("hidden");mod.classList.add("flex");}
}
async function confirmarLlamada2500(){
  if(!pendingCallTarget)return;
  if(!user||!auth||!auth.currentUser){mostrarModalAuth("login");return;}
  const m=pendingCallTarget;
  const price=CALL_PRICE_2500;
  const isAdm=isAdmin(user.email,user.rol);
  if(!isAdm&&(user.tokens_balance||0)<price){
    $("modal-call-request").classList.add("hidden");
    alertar("Saldo insuficiente para pedir videollamada (💎 2,500). Recarga con BEP-20.");
    mostrarModalBEP20();
    return;
  }
  if(!isAdm){
    const nb=Math.max(0,(user.tokens_balance||0)-price);
    try{
      if(db)await db.collection("Usuarios").doc(auth.currentUser.uid).update({tokens_balance:nb});
      user.tokens_balance=nb;updateUI(user);
    }catch(e){alertar("No se pudo procesar la solicitud de llamada.");return;}
  }
  if(db){
    db.collection("Regalos").add({
      emisorUid:auth.currentUser.uid,
      emisor:user.nombre||user.email,
      modeloId:m.id,
      modelo:m.n,
      regalo:"📞 Solicitud de Videollamada (💎 2,500)",
      tipo:"llamada_2500",
      tokens:price,
      usd:Number((price/4000).toFixed(4)),
      fecha:new Date().toISOString()
    }).catch(()=>{});
  }
  pendingCallTarget=null;
  $("modal-call-request").classList.add("hidden");
  cerrarPerfilCreadora();
  reproducirSonidoRegalo();
  alertar("📞 Solicitud de videollamada enviada a "+m.n+" (💎 2,500).");
  entrarShowReal(m.id,m.n,m.c,m.img,true);
  const chat=$("stream-chat-messages");
  if(chat){
    chat.innerHTML+='<div class="bg-pink-500/20 border border-pink-400/50 p-2 rounded-xl text-pink-100 text-[11px]"><div class="font-black text-pink-300">📞 Videollamada Privada Solicitada</div><div>Pagaste <b>💎 2,500</b> · Conectando con <b>'+escHtml(m.n)+'</b>...</div></div>';
    chat.scrollTop=chat.scrollHeight;
  }
}

/* MENSAJES DIRECTOS + PIP EN VIVO */
function abrirModalMensajes(directId){
  $("modal-mensajes").classList.remove("hidden");$("modal-mensajes").classList.add("flex");
  if(directId){abrirHiloDM(directId);return;}
  volverBandejaDM();
}
function volverBandejaDM(){
  curDMId=null;
  $("dm-back-btn").classList.add("hidden");
  if($("dm-profile-btn"))$("dm-profile-btn").classList.add("hidden");
  $("dm-header-title").innerHTML='<i class="fa-regular fa-comment-dots text-sky-400 mr-1"></i> Mensajes Directos';
  $("dm-inbox-list").classList.remove("hidden");
  $("dm-thread-box").classList.add("hidden");
  if(M.length===0){
    $("dm-inbox-list").innerHTML='<div class="text-center py-8 text-xs text-zinc-400">Aún no hay modelos reales registradas para chatear.</div>';
    return;
  }
  $("dm-inbox-list").innerHTML=M.map(m=>{
    const msgs=socialState.dms[m.id]||[{text:m.msg,time:m.en_vivo?"En vivo":"Disponible"}];
    const last=msgs[msgs.length-1];
    return '<button onclick="abrirHiloDM(\''+m.id+'\')" class="w-full p-2.5 rounded-2xl hover:bg-zinc-900 flex items-center gap-3 text-left"><img src="'+m.img+'" onerror="this.src=DEFAULT_STAGE_SVG" class="w-11 h-11 rounded-full object-cover border border-pink-500/40 shrink-0"><div class="flex-1 min-w-0"><div class="flex justify-between items-center"><span class="font-bold text-xs text-white">'+m.n+' '+m.flag+'</span><span class="text-[9px] text-zinc-400">'+(last.time||"")+'</span></div><div class="text-[11px] text-zinc-400 truncate">'+escHtml(last.text)+'</div></div></button>';
  }).join("");
}
function abrirHiloDM(id){
  curDMId=id;const m=M.find(x=>x.id===id)||M[0];if(!m)return;
  $("dm-back-btn").classList.remove("hidden");
  if($("dm-profile-btn"))$("dm-profile-btn").classList.remove("hidden");
  $("dm-header-title").textContent=m.n+" "+m.flag;
  if($("dm-model-meta"))$("dm-model-meta").textContent=m.flag+" "+m.country+" · "+m.lv+" · 💬 "+m.lang;
  if($("dm-pip-img"))$("dm-pip-img").src=m.img||DEFAULT_STAGE_SVG;
  $("dm-inbox-list").classList.add("hidden");
  $("dm-thread-box").classList.remove("hidden");
  if(!socialState.dms[id])socialState.dms[id]=[{from:"model",text:m.msg,time:new Date().toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"})}];
  renderHiloDM();
}
function abrirPerfilDesdeDM(){
  const idx=M.findIndex(x=>x.id===curDMId);
  if(idx>=0){$("modal-mensajes").classList.add("hidden");abrirPerfilCreadora(idx);}
}
function abrirRegaloDesdeDM(){
  const m=M.find(x=>x.id===curDMId)||M[0];
  if(m)abrirDrawerRegalos({id:m.id,n:m.n});
}
function abrirVideollamadaDesdeDM(){
  const idx=M.findIndex(x=>x.id===curDMId);
  if(idx>=0){$("modal-mensajes").classList.add("hidden");abrirShow(idx);}
}
function renderHiloDM(){
  const list=socialState.dms[curDMId]||[];
  const m=M.find(x=>x.id===curDMId)||M[0];
  const av=(m&&m.img)||DEFAULT_STAGE_SVG;
  const box=$("dm-thread-messages");
  box.innerHTML=list.map(it=>{
    const timeHtml='<div class="text-[9px] text-zinc-500 mt-0.5">'+(it.time||"")+'</div>';
    if(it.from==="me"){
      return '<div class="flex flex-col items-end"><div class="max-w-[78%] px-3 py-2 rounded-2xl bg-sky-600 text-white">'+escHtml(it.text)+'</div>'+timeHtml+'</div>';
    }
    return '<div class="flex items-start gap-2"><img src="'+av+'" onerror="this.src=DEFAULT_STAGE_SVG" class="w-7 h-7 rounded-full object-cover shrink-0 mt-0.5"><div><div class="max-w-[85%] px-3 py-2 rounded-2xl bg-zinc-900 border border-zinc-800 text-zinc-200">'+escHtml(it.text)+'</div>'+timeHtml+'</div></div>';
  }).join("");
  box.scrollTop=box.scrollHeight;
}
function enviarMensajeDM(e){
  e.preventDefault();
  const inp=$("dm-input"),txt=inp.value.trim();if(!txt||!curDMId)return;
  const now=new Date().toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"});
  socialState.dms[curDMId].push({from:"me",text:txt,time:now});
  inp.value="";saveSocial();renderHiloDM();
  const m=M.find(x=>x.id===curDMId)||M[0];
  setTimeout(()=>{
    socialState.dms[curDMId].push({from:"model",text:"¡Gracias por tu mensaje! 😊 Estoy conectada por aquí, si quieres podemos conversar en videollamada.",time:new Date().toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"})});
    saveSocial();if(curDMId===m.id)renderHiloDM();
  },900);
}

/* MISIONES, INVITACIONES, NIVEL, VIAJE, RANKING, CONFIG */
function abrirModalMisiones(){
  const items=[
    {k:"checkin",t:"Check-in Diario VIP",r:50,d:"Reclama tu bono diario de diamantes"},
    {k:"visit",t:"Explora 1 Sala en Vivo",r:30,d:"Ingresa a cualquier show o sala de fiesta"},
    {k:"gift",t:"Envía tu primer saludo o regalo",r:100,d:"Interactúa con una modelo en vivo"}
  ];
  $("misiones-list").innerHTML=items.map(it=>{
    const done=socialState.missions[it.k];
    return '<div class="bg-zinc-900 border border-zinc-800 p-3 rounded-xl flex items-center justify-between gap-2"><div><div class="font-bold text-white">'+it.t+'</div><div class="text-[10px] text-zinc-400">'+it.d+'</div></div><button '+(done?'disabled':'onclick="reclamarMision(\''+it.k+'\','+it.r+')"')+' class="px-3 py-1.5 rounded-xl font-black text-[11px] shrink-0 '+(done?'bg-zinc-800 text-emerald-400':'bg-emerald-500 text-zinc-950 active:scale-95')+'">'+(done?'✓ Listo':'+'+it.r+' 💎')+'</button></div>';
  }).join("");
  $("modal-misiones").classList.remove("hidden");$("modal-misiones").classList.add("flex");
}
function reclamarMision(k,pts){
  if(!user){$("modal-misiones").classList.add("hidden");mostrarModalAuth("login");return;}
  socialState.missions[k]=true;socialState.xp+=pts;
  saveSocial();updateUI(user);abrirModalMisiones();
  alertar("🎉 Misión completada: +"+pts+" XP VIP sumados a tu nivel.");
}
function abrirModalInvitaciones(){
  const code=user?user.uid.slice(0,6).toUpperCase():"VIP";
  $("invite-link-box").textContent="https://cam-chat-five.vercel.app/?ref="+code;
  $("modal-invitaciones").classList.remove("hidden");$("modal-invitaciones").classList.add("flex");
}
function copiarEnlaceInvitacion(){
  const txt=$("invite-link-box").textContent;
  if(navigator.clipboard)navigator.clipboard.writeText(txt).catch(()=>{});
  alertar("🔗 Enlace de invitación copiado.");
}
function reclamarBonoInvitacion(){
  if(!user){$("modal-invitaciones").classList.add("hidden");mostrarModalAuth("login");return;}
  copiarEnlaceInvitacion();
  $("modal-invitaciones").classList.add("hidden");
  alertar("🎁 Comparte tu enlace; al validarse tus invitados el administrador acreditará tus bonos.");
}
function showExtraModal(title,html){
  $("extra-modal-title").innerHTML=title;
  $("extra-modal-body").innerHTML=html;
  $("modal-info-extra").classList.remove("hidden");$("modal-info-extra").classList.add("flex");
}
function abrirModalNivel(){
  const lv=Math.max(1,Math.floor(socialState.xp/100)+1);
  showExtraModal('<i class="fa-solid fa-shield-halved text-purple-400 mr-1"></i> Mi Nivel VIP',
    '<div class="bg-zinc-900 p-3 rounded-xl border border-purple-500/40 text-center"><div class="text-2xl font-black text-purple-300">Nivel '+lv+'</div><div class="text-[11px] text-zinc-400 mt-1">Experiencia acumulada: <b>'+socialState.xp+' XP</b></div><div class="w-full h-2 bg-zinc-800 rounded-full mt-2 overflow-hidden"><div class="h-full bg-gradient-to-r from-pink-500 to-purple-500" style="width:'+Math.min(100,(socialState.xp%100))+'%"></div></div></div><p class="text-[11px] text-zinc-400">Sube de nivel enviando regalos, completando misiones y entrando a salas en vivo.</p>');
}
function abrirModalViaje(){
  showExtraModal('<i class="fa-solid fa-suitcase-rolling text-amber-400 mr-1"></i> Mi Viaje Internacional',
    '<div class="grid grid-cols-2 gap-2"><div class="bg-zinc-900 p-2.5 rounded-xl border border-zinc-800">🇻🇪 Venezuela<div class="text-[10px] text-emerald-400 font-bold">Desbloqueado</div></div><div class="bg-zinc-900 p-2.5 rounded-xl border border-zinc-800">🇨🇴 Colombia<div class="text-[10px] text-emerald-400 font-bold">Desbloqueado</div></div><div class="bg-zinc-900 p-2.5 rounded-xl border border-zinc-800">🇦🇷 Argentina<div class="text-[10px] text-emerald-400 font-bold">Desbloqueado</div></div><div class="bg-zinc-900 p-2.5 rounded-xl border border-zinc-800">🇧🇷 Brasil<div class="text-[10px] text-zinc-400">Conecta en vivo</div></div></div>');
}
function abrirModalRanking(){
  if(M.length===0){
    showExtraModal('<i class="fa-solid fa-trophy text-amber-400 mr-1"></i> Top Ranking Semanal','<div class="text-center py-4 text-xs text-zinc-400">Aún no hay modelos registradas en el ranking semanal.</div>');
    return;
  }
  const sorted=[...M].sort((a,b)=>b.likes-a.likes);
  showExtraModal('<i class="fa-solid fa-trophy text-amber-400 mr-1"></i> Top Ranking Semanal',
    sorted.map((m,i)=>'<div onclick="$(\'modal-info-extra\').classList.add(\'hidden\');abrirPerfilCreadora('+M.indexOf(m)+')" class="cursor-pointer bg-zinc-900 hover:bg-zinc-800 p-2.5 rounded-xl border border-zinc-800 flex items-center justify-between"><div class="flex items-center gap-2.5"><span class="font-black text-amber-400 w-4">#'+(i+1)+'</span><img src="'+m.img+'" onerror="this.src=DEFAULT_STAGE_SVG" class="w-9 h-9 rounded-full object-cover"><div><div class="font-bold text-white">'+m.n+' '+m.flag+'</div><div class="text-[10px] text-zinc-400">'+m.lv+' • '+m.likes+' likes</div></div></div><span class="text-pink-400 font-bold text-[11px]">Ver</span></div>').join(""));
}
function mostrarModalFrijoles(){
  const g=(user&&user.tokens_ganados)||0;
  showExtraModal('🫘 Mis Frijoles (Ganancias)',
    '<div class="bg-zinc-900 p-3 rounded-xl border border-amber-500/40 text-center"><div class="text-2xl font-black text-amber-300 font-mono">🫘 '+g+'</div><div class="text-xs text-emerald-400 font-bold mt-1">Equivalente: $'+(g*0.1).toFixed(2)+' USD</div></div><p class="text-[11px] text-zinc-400">Ganas frijoles automáticamente cada vez que recibes regalos y propinas transmitiendo en vivo.</p>');
}
function abrirModalConfig(){
  showExtraModal('<i class="fa-solid fa-gear text-zinc-300 mr-1"></i> Configuración de Perfil',
    '<div class="space-y-2.5"><div><label class="block text-[10px] text-zinc-400 mb-0.5">País</label><select id="cfg-pais" class="inpt"><option value="Venezuela">🇻🇪 Venezuela</option><option value="Colombia">🇨🇴 Colombia</option><option value="Argentina">🇦🇷 Argentina</option><option value="Brasil">🇧🇷 Brasil</option></select></div><div><label class="block text-[10px] text-zinc-400 mb-0.5">Idioma</label><select id="cfg-lang" class="inpt"><option value="Español">Español</option><option value="Português">Português</option><option value="English">English</option></select></div><button onclick="guardarConfigPerfil()" class="w-full btn-p py-2 text-xs">Guardar Cambios</button><button onclick="$(\'modal-info-extra\').classList.add(\'hidden\');cambiarVista(\'admin\')" class="w-full bg-zinc-900 border border-zinc-700 text-zinc-200 py-2 rounded-xl text-xs font-bold">Ir a Panel de Control</button></div>');
  $("cfg-pais").value=socialState.country;
  $("cfg-lang").value=socialState.lang;
}
function guardarConfigPerfil(){
  const c=$("cfg-pais").value,l=$("cfg-lang").value;
  const flags={Venezuela:"🇻🇪",Colombia:"🇨🇴",Argentina:"🇦🇷",Brasil:"🇧🇷"};
  socialState.country=c;socialState.flag=flags[c]||"🌐";socialState.lang=l;
  saveSocial();$("modal-info-extra").classList.add("hidden");
  alertar("✅ Perfil actualizado.");
}
function syncPerfilUI(){
  if($("perfil-nombre"))$("perfil-nombre").textContent=user?(user.nombre||user.email.split("@")[0]):"Invitado VIP";
  if($("perfil-pais-pill"))$("perfil-pais-pill").textContent=socialState.flag+" "+socialState.country;
  if($("perfil-idioma-pill"))$("perfil-idioma-pill").textContent="💬 "+socialState.lang;
  if($("perfil-stat-siguiendo"))$("perfil-stat-siguiendo").textContent=socialState.following.length;
  const bal=user?(user.tokens_balance||0):0;
  const earn=user?(user.tokens_ganados||0):0;
  if($("perfil-diamantes-val"))$("perfil-diamantes-val").textContent=bal.toLocaleString();
  if($("perfil-frijoles-val"))$("perfil-frijoles-val").textContent=earn.toLocaleString();
  if($("perfil-frijoles-usd"))$("perfil-frijoles-usd").textContent="$"+(earn*0.1).toFixed(2)+" USD";
  const lv=Math.max(1,Math.floor(socialState.xp/100)+1);
  if($("perfil-nivel-badge"))$("perfil-nivel-badge").textContent="Lv"+lv;
  if($("perfil-misiones-pts"))$("perfil-misiones-pts").textContent=socialState.xp;
  const unread=Object.keys(socialState.dms||{}).length;
  if($("perfil-msg-badge")){$("perfil-msg-badge").textContent=unread;$("perfil-msg-badge").classList.toggle("hidden",unread===0);}
  if($("nav-msg-badge")){$("nav-msg-badge").textContent=unread;$("nav-msg-badge").classList.toggle("hidden",unread===0);}
}

function escucharMisDesbloqueos(uid){
  if(!db||!uid)return;
  if(unsubMyUnlocks)unsubMyUnlocks();
  if(socialState.lastUid&&socialState.lastUid!==uid){
    socialState.unlockedRooms=[];
    socialState.unlockedVideos=[];
  }
  socialState.lastUid=uid;
  saveSocial();
  unsubMyUnlocks=db.collection("Regalos").where("emisorUid","==",uid).onSnapshot(snap=>{
    let changed=false;
    snap.forEach(doc=>{
      const d=doc.data();
      if(d.tipo==="entrada_vip_18"&&d.modeloId&&!socialState.unlockedRooms.includes(d.modeloId)){
        socialState.unlockedRooms.push(d.modeloId);changed=true;
      }
      if(d.tipo==="video_vip"&&d.videoId&&!socialState.unlockedVideos.includes(d.videoId)){
        socialState.unlockedVideos.push(d.videoId);changed=true;
      }
    });
    if(changed){saveSocial();renderModelos();}
  },()=>{});
}

function escucharMisRecargas(uid){
  if(!db||!uid)return;
  if(unsubMyRecharges)unsubMyRecharges();
  unsubMyRecharges=db.collection("Recargas").where("uid","==",uid).onSnapshot(snap=>{
    let approvedCount=0,pendingCount=0;
    snap.forEach(doc=>{
      const d=doc.data();
      if(d.estado==="aprobada")approvedCount++;
      else if(d.estado==="pendiente")pendingCount++;
    });
    userRechargeStatus={approvedCount,pendingCount,loaded:true};
    if($("modal-lucky-race")&&!$("modal-lucky-race").classList.contains("hidden"))renderLuckyRaceUI();
  },()=>{userRechargeStatus={approvedCount:0,pendingCount:0,loaded:true};});
}

/* ================= LUCKY RACE (APUESTAS DE CARRERAS EN SALAS · SOLO RECARGADOS) ================= */
const RACE_VEHICLES=[
  {
    id:"suv",
    name:"SUV",
    baseOdd:2.7,
    accent:"#c084fc",
    svg:`<svg viewBox="0 0 120 64" class="w-full h-full"><rect x="10" y="24" width="96" height="24" rx="8" fill="#9333ea" stroke="#e9d5ff" stroke-width="2"/><path d="M24 24 L36 10 H78 L92 24 Z" fill="#a855f7" stroke="#e9d5ff" stroke-width="2"/><path d="M38 13 H56 V23 H28 Z" fill="#1e1b4b"/><path d="M60 13 H76 L87 23 H60 Z" fill="#1e1b4b"/><rect x="100" y="29" width="8" height="6" rx="2" fill="#fde047"/><rect x="8" y="29" width="6" height="7" rx="2" fill="#f43f5e"/><circle cx="32" cy="49" r="10" fill="#18181b" stroke="#cbd5e1" stroke-width="2.5"/><circle cx="32" cy="49" r="4" fill="#94a3b8"/><circle cx="86" cy="49" r="10" fill="#18181b" stroke="#cbd5e1" stroke-width="2.5"/><circle cx="86" cy="49" r="4" fill="#94a3b8"/></svg>`
  },
  {
    id:"moto",
    name:"Motocicleta",
    baseOdd:3.6,
    accent:"#4ade80",
    svg:`<svg viewBox="0 0 120 64" class="w-full h-full"><circle cx="28" cy="47" r="11" fill="#18181b" stroke="#cbd5e1" stroke-width="2.5"/><circle cx="28" cy="47" r="4" fill="#94a3b8"/><circle cx="92" cy="47" r="11" fill="#18181b" stroke="#cbd5e1" stroke-width="2.5"/><circle cx="92" cy="47" r="4" fill="#94a3b8"/><path d="M28 47 L46 28 L74 26 L92 47" fill="none" stroke="#22c55e" stroke-width="6" stroke-linecap="round"/><path d="M40 28 C52 17, 74 16, 86 27 L68 35 L42 36 Z" fill="#16a34a" stroke="#bbf7d0" stroke-width="2"/><path d="M67 16 L80 12 L84 18 Z" fill="#38bdf8"/><circle cx="56" cy="14" r="6" fill="#e2e8f0"/></svg>`
  },
  {
    id:"monster",
    name:"Camión monstruo",
    baseOdd:2.5,
    accent:"#22c55e",
    svg:`<svg viewBox="0 0 120 64" class="w-full h-full"><rect x="18" y="18" width="84" height="20" rx="5" fill="#16a34a" stroke="#bbf7d0" stroke-width="2"/><path d="M30 18 L39 7 H72 L82 18 Z" fill="#15803d" stroke="#bbf7d0" stroke-width="2"/><rect x="41" y="10" width="28" height="8" rx="1.5" fill="#0f172a"/><path d="M26 38 L40 46 M94 38 L80 46" stroke="#ef4444" stroke-width="4" stroke-linecap="round"/><circle cx="33" cy="47" r="13" fill="#09090b" stroke="#94a3b8" stroke-width="3"/><circle cx="33" cy="47" r="5" fill="#ef4444"/><circle cx="87" cy="47" r="13" fill="#09090b" stroke="#94a3b8" stroke-width="3"/><circle cx="87" cy="47" r="5" fill="#ef4444"/></svg>`
  }
];
const RACE_OBSTACLES=[
  {id:"baches",label:"🚧 Baches",favored:"monster"},
  {id:"turbo",label:"⚡ Turbo Recta",favored:"moto"},
  {id:"curva",label:"🌀 Curva Técnica",favored:"suv"},
  {id:"seca",label:"🏁 Pista Seca",favored:null}
];
const RACE_STAKES=[15,50,150,500,1000,2500];

let raceState={
  phase:"betting",
  countdown:20,
  podiumSecs:6,
  stake:15,
  selected:"monster",
  obstacle:RACE_OBSTACLES[0],
  odds:{suv:2.7,moto:3.6,monster:2.5},
  bets:{suv:0,moto:0,monster:0},
  pot:0,
  winnerId:null,
  lastPayout:0,
  subpanel:"none",
  timerId:null,
  rafId:null
};

function hasUserRecharged(){
  if(!user)return false;
  if(isAdmin(user.email,user.rol))return true;
  return userRechargeStatus.approvedCount>0;
}
function getMyRaceChips(){
  if(!user||!user.uid)return 0;
  return Math.max(0,parseInt((socialState.raceChipsByUid&&socialState.raceChipsByUid[user.uid])||0,10)||0);
}
function setMyRaceChips(val){
  if(!user||!user.uid)return;
  if(!socialState.raceChipsByUid)socialState.raceChipsByUid={};
  socialState.raceChipsByUid[user.uid]=Math.max(0,Math.round(val));
  saveSocial();
}
function getPlayableRaceBalance(){
  return (user?(user.tokens_balance||0):0)+getMyRaceChips();
}
function rollRoundOdds(){
  const jitter=()=>Number((Math.random()*0.5-0.2).toFixed(1));
  raceState.odds={
    suv:Math.max(2.1,Number((2.7+jitter()).toFixed(1))),
    moto:Math.max(2.4,Number((3.6+jitter()).toFixed(1))),
    monster:Math.max(2.0,Number((2.5+jitter()).toFixed(1)))
  };
  raceState.obstacle=RACE_OBSTACLES[Math.floor(Math.random()*RACE_OBSTACLES.length)];
}
function stopRaceTimers(){
  if(raceState.timerId){clearInterval(raceState.timerId);raceState.timerId=null;}
  if(raceState.rafId){cancelAnimationFrame(raceState.rafId);raceState.rafId=null;}
}
function abrirLuckyRace(){
  if(!user||!auth||!auth.currentUser){mostrarModalAuth("login");return;}
  if(raceState.phase!=="racing"){
    prepararNuevaRondaLuckyRace();
  }
  const m=$("modal-lucky-race");
  if(m){m.classList.remove("hidden");m.classList.add("flex");}
  renderLuckyRaceUI();
}
function cerrarLuckyRace(){
  const m=$("modal-lucky-race");
  if(m){m.classList.add("hidden");m.classList.remove("flex");}
  if(raceState.phase==="racing"){
    stopRaceTimers();
    const totalBet=(raceState.bets.suv||0)+(raceState.bets.moto||0)+(raceState.bets.monster||0);
    if(totalBet>0){finalizarCarreraLuckyRace(raceState.pendingWinnerId||pickWeightedRaceWinner());}
    else{raceState.phase="betting";}
  }else{
    stopRaceTimers();
  }
}
function toggleRaceSubpanel(which){
  raceState.subpanel=(raceState.subpanel===which)?"none":which;
  renderLuckyRaceUI();
}
function selectRaceVehicle(id){
  if(raceState.phase!=="betting")return;
  raceState.selected=id;
  renderLuckyRaceUI();
}
function setRaceStake(val){
  raceState.stake=Math.max(15,Math.min(5000,parseInt(val||15,10)||15));
  renderLuckyRaceUI();
}
function stepRaceStake(dir){
  const idx=RACE_STAKES.indexOf(raceState.stake);
  if(idx>=0){
    const next=Math.max(0,Math.min(RACE_STAKES.length-1,idx+dir));
    raceState.stake=RACE_STAKES[next];
  }else{
    raceState.stake=Math.max(15,raceState.stake+(dir*15));
  }
  renderLuckyRaceUI();
}
function prepararNuevaRondaLuckyRace(){
  stopRaceTimers();
  raceState.phase="betting";
  raceState.countdown=20;
  raceState.bets={suv:0,moto:0,monster:0};
  raceState.pot=0;
  raceState.winnerId=null;
  raceState.lastPayout=0;
  rollRoundOdds();
  raceState.timerId=setInterval(()=>{
    const modalOpen=$("modal-lucky-race")&&!$("modal-lucky-race").classList.contains("hidden");
    if(!modalOpen||raceState.phase!=="betting")return;
    if(raceState.countdown>1){
      raceState.countdown--;
      if($("race-timer-val"))$("race-timer-val").textContent=raceState.countdown+"s";
    }else{
      const totalBet=(raceState.bets.suv||0)+(raceState.bets.moto||0)+(raceState.bets.monster||0);
      if(totalBet>0&&hasUserRecharged()){iniciarAnimacionCarrera();}
      else{raceState.countdown=20;rollRoundOdds();renderLuckyRaceUI();}
    }
  },1000);
}
function reiniciarRondaLuckyRace(){
  prepararNuevaRondaLuckyRace();
  renderLuckyRaceUI();
}
function pickWeightedRaceWinner(){
  const weights=RACE_VEHICLES.map(v=>{
    let w=1/(raceState.odds[v.id]||2.8);
    if(raceState.obstacle&&raceState.obstacle.favored===v.id)w*=1.18;
    return {id:v.id,w};
  });
  const sum=weights.reduce((a,b)=>a+b.w,0);
  let r=Math.random()*sum;
  for(const item of weights){
    r-=item.w;
    if(r<=0)return item.id;
  }
  return weights[0].id;
}
async function apostarYCorrerLuckyRace(){
  if(!user||!auth||!auth.currentUser){cerrarLuckyRace();mostrarModalAuth("login");return;}
  if(!hasUserRecharged()){
    alertar("🔒 Solo los usuarios que hayan recargado diamantes BEP-20 pueden apostar.");
    renderLuckyRaceUI();
    return;
  }
  if(raceState.phase!=="betting")return;
  const stake=Math.max(15,Math.round(Number(raceState.stake)||15));
  const totalAvail=getPlayableRaceBalance();
  if(totalAvail<stake){
    alertar("Saldo insuficiente para apostar 💎 "+stake.toLocaleString()+". Recarga con BEP-20.");
    cerrarLuckyRace();
    mostrarModalBEP20();
    return;
  }
  const chipsAvail=getMyRaceChips();
  const fromChips=Math.min(chipsAvail,stake);
  const fromDb=stake-fromChips;
  const uid=auth.currentUser.uid;
  const isAdm=isAdmin(user.email,user.rol);
  if(fromDb>0&&!isAdm){
    const nextDbBal=Math.max(0,(user.tokens_balance||0)-fromDb);
    try{
      if(db)await db.collection("Usuarios").doc(uid).update({tokens_balance:nextDbBal});
      user.tokens_balance=nextDbBal;
      updateUI(user);
    }catch(e){
      alertar("No se pudo descontar la apuesta de tu billetera.");
      return;
    }
  }
  if(fromChips>0){setMyRaceChips(chipsAvail-fromChips);}

  const v=RACE_VEHICLES.find(x=>x.id===raceState.selected)||RACE_VEHICLES[2];
  raceState.bets[v.id]=(raceState.bets[v.id]||0)+stake;
  raceState.pot=(raceState.pot||0)+stake;
  reproducirSonidoRegalo();

  if(db){
    const targetId=(curParty&&curParty.hostUid)||(curShow&&curShow.id)||uid;
    const targetName=(curParty&&curParty.title)||(curShow&&curShow.n)||"Lucky Race";
    db.collection("Regalos").add({
      emisorUid:uid,
      emisor:user.nombre||user.email,
      modeloId:targetId,
      modelo:targetName,
      regalo:"🏁 Apuesta Lucky Race: "+v.name,
      tipo:"lucky_race_bet",
      tokens:stake,
      usd:Number(Math.max(0.01,stake/4000).toFixed(4)),
      fecha:new Date().toISOString()
    }).catch(()=>{});
  }
  iniciarAnimacionCarrera();
}
function iniciarAnimacionCarrera(){
  stopRaceTimers();
  raceState.phase="racing";
  raceState.pendingWinnerId=pickWeightedRaceWinner();
  renderLuckyRaceUI();

  const box=$("race-lanes-box");if(!box)return;
  const obsAt=42+Math.round(Math.random()*24);
  box.innerHTML=RACE_VEHICLES.map(v=>{
    const myBet=raceState.bets[v.id]||0;
    return '<div class="relative h-14 bg-zinc-800/95 flex items-center px-2 overflow-hidden">'+
      '<div class="absolute right-3 inset-y-0 w-2 bg-gradient-to-b from-white via-zinc-900 to-white opacity-60"></div>'+
      '<div class="absolute top-1.5 text-[10px] opacity-80" style="left:'+obsAt+'%">'+(raceState.obstacle.id==="turbo"?"⚡":"🚧")+'</div>'+
      '<div id="race-car-'+v.id+'" class="relative z-10 w-14 h-9 transition-none will-change-transform flex items-center">'+v.svg+'</div>'+
      (myBet>0?'<span class="absolute top-1 left-2 text-[9px] font-black bg-amber-400 text-zinc-950 px-1.5 rounded-full z-20">💎 '+myBet+'</span>':'')+
    '</div>';
  }).join("");

  const tlR=$("tl-red"),tlY=$("tl-yellow"),tlG=$("tl-green");
  if(tlR)tlR.className="w-3 h-3 rounded-full bg-red-500";
  if(tlY)tlY.className="w-3 h-3 rounded-full bg-zinc-700";
  if(tlG)tlG.className="w-3 h-3 rounded-full bg-zinc-700";

  setTimeout(()=>{if(raceState.phase==="racing"&&tlY)tlY.className="w-3 h-3 rounded-full bg-amber-400";},350);
  setTimeout(()=>{
    if(raceState.phase!=="racing")return;
    if(tlR)tlR.className="w-3 h-3 rounded-full bg-zinc-700";
    if(tlY)tlY.className="w-3 h-3 rounded-full bg-zinc-700";
    if(tlG)tlG.className="w-3 h-3 rounded-full bg-emerald-400";
    const start=performance.now();
    const duration=4600;
    const trackWidth=Math.max(180,(box.clientWidth||300)-72);
    const profiles={};
    RACE_VEHICLES.forEach(v=>{
      const isWin=(v.id===raceState.pendingWinnerId);
      profiles[v.id]={
        target:isWin?1:(0.76+Math.random()*0.17),
        wobbleFreq:2+Math.random()*2.5,
        surge:Math.random()*0.12
      };
    });
    const tick=(now)=>{
      if(raceState.phase!=="racing")return;
      const t=Math.min(1,(now-start)/duration);
      const speed=Math.round(80+Math.sin(t*Math.PI)*115+(t>0.6?35:0));
      if($("race-speed-val"))$("race-speed-val").textContent=speed;
      RACE_VEHICLES.forEach(v=>{
        const p=profiles[v.id];
        const ease=1-Math.pow(1-t,2.1);
        const midBump=Math.sin(t*Math.PI*p.wobbleFreq)*0.045*(1-t);
        const pct=Math.max(0,Math.min(1.02,(ease*p.target)+midBump));
        const el=$("race-car-"+v.id);
        if(el)el.style.transform="translateX("+Math.round(pct*trackWidth)+"px)";
      });
      if(t<1){raceState.rafId=requestAnimationFrame(tick);}
      else{finalizarCarreraLuckyRace(raceState.pendingWinnerId);}
    };
    raceState.rafId=requestAnimationFrame(tick);
  },750);
}
async function finalizarCarreraLuckyRace(winnerId){
  stopRaceTimers();
  raceState.phase="podium";
  raceState.winnerId=winnerId;
  const winVeh=RACE_VEHICLES.find(x=>x.id===winnerId)||RACE_VEHICLES[0];
  const betOnWinner=raceState.bets[winnerId]||0;
  const odd=raceState.odds[winnerId]||2.5;
  const payout=betOnWinner>0?Math.round(betOnWinner*odd):0;
  raceState.lastPayout=payout;

  socialState.raceHistory.unshift({id:winVeh.id,name:winVeh.name,odd,time:new Date().toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"})});
  socialState.raceHistory=socialState.raceHistory.slice(0,12);
  saveSocial();

  if(payout>0&&user&&auth&&auth.currentUser){
    reproducirSonidoRegalo();
    const uid=auth.currentUser.uid;
    const isAdm=isAdmin(user.email,user.rol);
    let dbCredited=false;
    if(isAdm&&db){
      try{
        const nb=(user.tokens_balance||0)+payout;
        await db.collection("Usuarios").doc(uid).update({tokens_balance:nb});
        user.tokens_balance=nb;updateUI(user);dbCredited=true;
      }catch(e){}
    }
    if(!dbCredited){setMyRaceChips(getMyRaceChips()+payout);}
    if(db){
      db.collection("Regalos").add({
        emisorUid:uid,
        emisor:user.nombre||user.email,
        modeloId:(curParty&&curParty.hostUid)||(curShow&&curShow.id)||uid,
        modelo:(curParty&&curParty.title)||(curShow&&curShow.n)||"Lucky Race",
        regalo:"🏆 Premio Lucky Race: "+winVeh.name,
        tipo:"lucky_race_win",
        tokens:payout,
        usd:Number(Math.max(0.01,payout/4000).toFixed(4)),
        fecha:new Date().toISOString()
      }).catch(()=>{});
    }
    const winMsg='<div class="bg-emerald-500/20 border border-emerald-400/50 px-2.5 py-1.5 rounded-2xl text-[11px] text-emerald-100"><b class="text-amber-300">🏁 '+escHtml(user.nombre||"VIP")+'</b> ganó <b class="text-emerald-300">💎 '+payout.toLocaleString()+'</b> en Lucky Race ('+escHtml(winVeh.name)+')!</div>';
    if($("party-chat-messages")&&!$("modal-party-room").classList.contains("hidden")){
      $("party-chat-messages").innerHTML+=winMsg;$("party-chat-messages").scrollTop=$("party-chat-messages").scrollHeight;
    }
    if($("stream-chat-messages")&&!$("modal-showroom").classList.contains("hidden")){
      $("stream-chat-messages").innerHTML+=winMsg;$("stream-chat-messages").scrollTop=$("stream-chat-messages").scrollHeight;
    }
  }

  raceState.podiumSecs=6;
  renderLuckyRaceUI();
  raceState.timerId=setInterval(()=>{
    const modalOpen=$("modal-lucky-race")&&!$("modal-lucky-race").classList.contains("hidden");
    if(!modalOpen||raceState.phase!=="podium"){stopRaceTimers();return;}
    if(raceState.podiumSecs>1){
      raceState.podiumSecs--;
      if($("race-timer-val"))$("race-timer-val").textContent="Siguiente "+raceState.podiumSecs+"s";
    }else{
      reiniciarRondaLuckyRace();
    }
  },1000);
}
async function solicitarAcreditacionPremioRace(){
  if(!user||!auth||!auth.currentUser)return;
  const chips=getMyRaceChips();
  if(chips<=0)return;
  try{
    if(db){
      await db.collection("Recargas").add({
        uid:auth.currentUser.uid,
        correo:user.email,
        nombre:user.nombre||user.email,
        usd:Number(Math.max(0.01,chips/4000).toFixed(2)),
        tokens:Math.round(chips),
        txHash:"🏆 Premio Lucky Race ("+chips+" 💎)",
        estado:"pendiente",
        fecha:new Date().toISOString()
      });
    }
    setMyRaceChips(0);
    renderLuckyRaceUI();
    alertar("🏆 Solicitud de "+chips.toLocaleString()+" 💎 enviada al administrador para acreditarlos en tu billetera principal.");
  }catch(e){alertar("No se pudo enviar la solicitud: "+e.message);}
}
function renderLuckyRaceUI(){
  const recharged=hasUserRecharged();
  const gate=$("race-recharge-gate"),body=$("race-game-body");
  if(gate)gate.classList.toggle("hidden",recharged);
  if(body)body.classList.toggle("hidden",!recharged);
  if(!recharged&&$("race-gate-desc")){
    $("race-gate-desc").textContent=userRechargeStatus.pendingCount>0
      ?"Tienes una recarga BEP-20 pendiente de aprobación. En cuanto el administrador la apruebe podrás apostar en Lucky Race."
      :"Para participar en las apuestas de carreras Lucky Race debes tener al menos una recarga de diamantes BEP-20 aprobada.";
  }

  const chips=getMyRaceChips();
  const chipsBanner=$("race-chips-banner");
  if(chipsBanner){
    chipsBanner.classList.toggle("hidden",chips<=0);
    if($("race-chips-val"))$("race-chips-val").textContent=chips.toLocaleString();
  }

  if($("race-balance-val"))$("race-balance-val").textContent=getPlayableRaceBalance().toLocaleString();
  if($("race-pot-val"))$("race-pot-val").textContent=(raceState.pot||0).toLocaleString();
  if($("race-stake-val"))$("race-stake-val").textContent=raceState.stake.toLocaleString();
  if($("race-obstacle-label"))$("race-obstacle-label").textContent=raceState.obstacle?raceState.obstacle.label:"🚧 Baches";

  const tEl=$("race-timer-val");
  if(tEl){
    if(raceState.phase==="betting")tEl.textContent=raceState.countdown+"s";
    else if(raceState.phase==="racing")tEl.textContent="En curso";
    else tEl.textContent="Siguiente "+raceState.podiumSecs+"s";
  }

  if($("race-history-panel"))$("race-history-panel").classList.toggle("hidden",raceState.subpanel!=="history");
  if($("race-help-panel"))$("race-help-panel").classList.toggle("hidden",raceState.subpanel!=="help");
  const histBox=$("race-history-list");
  if(histBox){
    const list=socialState.raceHistory||[];
    histBox.innerHTML=list.length?list.map(h=>{
      const v=RACE_VEHICLES.find(x=>x.id===h.id)||RACE_VEHICLES[0];
      return '<div class="bg-indigo-950/90 border border-white/15 rounded-xl px-2 py-1 shrink-0 text-center"><div class="w-8 h-5 mx-auto">'+v.svg+'</div><div class="font-black text-amber-300">×'+h.odd+'</div></div>';
    }).join(""):'<span class="text-zinc-400">Sin carreras registradas todavía.</span>';
  }

  if($("race-bet-view"))$("race-bet-view").classList.toggle("hidden",raceState.phase!=="betting");
  if($("race-track-view"))$("race-track-view").classList.toggle("hidden",raceState.phase!=="racing");
  if($("race-podium-view"))$("race-podium-view").classList.toggle("hidden",raceState.phase!=="podium");

  [15,50,150,500].forEach(amt=>{
    const ch=$("race-chip-"+amt);
    if(ch)ch.className=raceState.stake===amt?"flex-1 py-1 rounded-lg bg-amber-400 text-zinc-950 font-black shadow":"flex-1 py-1 rounded-lg bg-indigo-950 border border-indigo-400/40 text-zinc-200";
  });

  const grid=$("race-cards-grid");
  if(grid){
    grid.innerHTML=RACE_VEHICLES.map(v=>{
      const sel=(raceState.selected===v.id);
      const odd=raceState.odds[v.id]||v.baseOdd;
      const myBet=raceState.bets[v.id]||0;
      return '<button type="button" onclick="selectRaceVehicle(\''+v.id+'\')" class="relative rounded-2xl p-2 flex flex-col items-center justify-between gap-1 text-center transition '+(sel?'bg-gradient-to-b from-indigo-600/80 to-indigo-950 border-2 border-amber-400 shadow-lg shadow-amber-500/20':'bg-indigo-950/75 border border-indigo-400/30 hover:border-indigo-300/60')+'">'+
        '<span class="bg-indigo-900/90 border border-sky-400/40 text-sky-200 text-[10px] font-black px-2 py-0.5 rounded-full tabular-nums">×'+odd+'</span>'+
        '<div class="w-16 h-10 mx-auto my-0.5">'+v.svg+'</div>'+
        '<div class="text-[11px] font-black text-white leading-tight truncate w-full">'+v.name+'</div>'+
        '<div class="text-[10px] font-mono font-bold text-amber-300 tabular-nums">💎 '+myBet+'</div>'+
      '</button>';
    }).join("");
  }

  const totalBet=(raceState.bets.suv||0)+(raceState.bets.moto||0)+(raceState.bets.monster||0);
  if($("race-my-bet-badge"))$("race-my-bet-badge").textContent="💎 "+totalBet;

  if(raceState.phase==="podium"){
    const winVeh=RACE_VEHICLES.find(x=>x.id===raceState.winnerId)||RACE_VEHICLES[0];
    if($("race-winner-svg"))$("race-winner-svg").innerHTML=winVeh.svg;
    if($("race-winner-label"))$("race-winner-label").textContent=winVeh.name+" ganó (×"+(raceState.odds[winVeh.id]||winVeh.baseOdd)+")";
    const resEl=$("race-result-banner"),payEl=$("race-payout-label");
    if(raceState.lastPayout>0){
      if(resEl){resEl.textContent="¡GANASTE!";resEl.className="text-2xl font-black italic text-amber-300 drop-shadow";}
      if(payEl)payEl.textContent="+💎 "+raceState.lastPayout.toLocaleString()+" añadidos a tu saldo de carreras";
    }else if(totalBet>0){
      if(resEl){resEl.textContent="YOU LOSE";resEl.className="text-2xl font-black italic text-rose-400 drop-shadow";}
      if(payEl)payEl.textContent="Suerte en la próxima ronda";
    }else{
      if(resEl){resEl.textContent="🏁 RESULTADO";resEl.className="text-xl font-black italic text-sky-300";}
      if(payEl)payEl.textContent="Carrera finalizada";
    }
  }
}

window.addEventListener("DOMContentLoaded",()=>{
  localStorage.removeItem("cam_u");
  renderModelos();
  renderSalasFiesta();
  syncPerfilUI();
  escucharModelosEnVivo();
  if(auth){
    auth.onAuthStateChanged(async fbUser=>{
      if(!fbUser){updateUI(null);return;}
      const uid=fbUser.uid,em=(fbUser.email||"").toLowerCase(),isAdm=(em===ADMIN.toLowerCase());
      let d={};
      if(db){
        try{
          const snap=await db.collection("Usuarios").doc(uid).get();
          if(snap.exists){d=snap.data();}
          else if(em){
            const baseNom=(fbUser.displayName||em.split("@")[0]||"Usuario").trim();
            const safeNom=isAdm?"Kervin Admin":(baseNom.length>=2?baseNom.slice(0,40):(baseNom+" VIP").slice(0,40));
            const newDoc={nombre:safeNom,correo:em,rol:isAdm?"Administrador":"Usuario",tokens_balance:isAdm?99999:100,tokens_ganados:0,en_vivo:false,costo_minuto:60,creado_en:new Date().toISOString()};
            await db.collection("Usuarios").doc(uid).set(newDoc);
            d=newDoc;
          }
        }catch(e){}
      }
      updateUI({uid,email:em,nombre:d.nombre||fbUser.displayName||em.split("@")[0],rol:isAdm?"Administrador":(d.rol||"Usuario"),tokens_balance:isAdm?99999:(d.tokens_balance??100),tokens_ganados:d.tokens_ganados||0});
      escucharMiPerfil(uid);
      escucharMisDesbloqueos(uid);
      escucharMisRecargas(uid);
    });
  }
});
