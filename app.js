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

let subTabDesc="descubrir",subTabFiesta="fiesta",subTabParaTi="parati",reelIdx=0,curPerfilIdx=0,curParty=null,curDMId=null;
let partyRooms=[];
const AI_IDS=["vanessa","camila","nicole","scarlet"];
let socialState=JSON.parse(localStorage.getItem("cam_social")||"null")||{following:[],missions:{checkin:false,visit:false,gift:false},xp:0,country:"Venezuela",flag:"🇻🇪",lang:"Español",dms:{}};
socialState.following=(socialState.following||[]).filter(id=>!AI_IDS.includes(id));
AI_IDS.forEach(id=>{if(socialState.dms)delete socialState.dms[id];});
function saveSocial(){localStorage.setItem("cam_social",JSON.stringify(socialState));syncPerfilUI();}

function renderModelos(){
  const g=$("grid-modelos");if(!g)return;
  const fLang=($("filtro-idioma")?$("filtro-idioma").value:"all");
  const fPais=($("filtro-pais")?$("filtro-pais").value:"all");
  const list=M.map((m,i)=>({...m,idx:i})).filter(m=>{
    if(fLang!=="all"&&m.lang!==fLang)return false;
    if(fPais!=="all"&&m.country!==fPais)return false;
    if(subTabDesc==="amigos"&&!socialState.following.includes(m.id))return false;
    if(subTabDesc==="cerca"&&m.country!=="Venezuela"&&m.country!=="Colombia")return false;
    return true;
  });
  if(list.length===0){
    const hasFilters=(fLang!=="all"||fPais!=="all"||subTabDesc!=="descubrir");
    const isAdmOrMod=user&&(isModel(user.rol)||isAdmin(user.email,user.rol));
    const actionBtns=user
      ?(isAdmOrMod
        ?'<button onclick="abrirStudioModelo()" class="btn-p px-4 py-2 text-xs shadow">🔴 Activar mi Cámara en Vivo</button>'
        :'<button onclick="emparejarAlAzar()" class="btn-p px-4 py-2 text-xs shadow">⚡ Emparejamiento Gratis</button>')
      :'<button onclick="mostrarModalAuth(\'reg\')" class="btn-p px-4 py-2 text-xs shadow">✨ Registro (Espectador o Modelo)</button>'+
       '<button onclick="mostrarModalAuth(\'login\')" class="bg-zinc-900 border border-pink-500/40 text-pink-300 font-bold px-3.5 py-2 rounded-xl text-xs">🔑 ¿Ya tienes cuenta? Inicia sesión</button>';
    g.innerHTML='<div class="col-span-2 md:col-span-4 text-center py-10 px-4 bg-[#111320] rounded-2xl border border-pink-500/30 space-y-3">'+
      '<div class="w-12 h-12 rounded-2xl bg-pink-500/15 border border-pink-500/40 text-pink-400 mx-auto flex items-center justify-center text-xl"><i class="fa-solid fa-video"></i></div>'+
      '<div><h3 class="text-sm font-black text-white">'+(hasFilters?'No hay modelos con este filtro':'Aún no hay modelos conectadas en vivo')+'</h3>'+
      '<p class="text-[11px] text-zinc-400 mt-1 max-w-sm mx-auto">'+(hasFilters?'Prueba cambiando el idioma o país para ver a las streamers disponibles.':'Regístrate gratis y elige si quieres entrar como Espectador o Modelo.')+'</p></div>'+
      '<div class="flex flex-wrap justify-center gap-2">'+
        (hasFilters?'<button onclick="$(\'filtro-idioma\').value=\'all\';$(\'filtro-pais\').value=\'all\';cambiarSubTabDescubrir(\'descubrir\')" class="bg-zinc-800 text-white font-bold px-3 py-1.5 rounded-xl text-xs">Ver todas</button>':'')+
        actionBtns+
      '</div></div>';
  }else{
    g.innerHTML=list.map(m=>{
      const statusBadge=m.en_vivo
        ?'<span class="bg-red-600 text-white font-black text-[8px] px-1.5 py-0.5 rounded-full flex items-center gap-1 shrink-0"><span class="w-1 h-1 rounded-full bg-white ldot"></span> EN VIVO</span>'
        :'<span class="bg-zinc-800/90 text-zinc-200 font-bold text-[8px] px-1.5 py-0.5 rounded-full shrink-0">💄 MODELO</span>';
      return '<div class="mcard '+(m.en_vivo?'border-pink-500 shadow-lg shadow-pink-900/30':'')+'"><div onclick="abrirPerfilCreadora('+m.idx+')" class="cursor-pointer relative aspect-[3/4] bg-zinc-950 overflow-hidden"><img src="'+m.img+'" onerror="this.onerror=null;this.src=DEFAULT_STAGE_SVG" class="w-full h-full object-cover '+(m.en_vivo?'live-motion':'')+'"><div class="absolute inset-0 bg-gradient-to-t from-[#111320] via-transparent to-black/30"></div><div class="absolute top-1.5 left-1.5 right-1.5 flex items-center justify-between gap-1">'+statusBadge+'<span class="bg-zinc-900/90 border border-amber-500/50 text-amber-300 text-[8px] font-bold px-1.5 py-0.5 rounded-full shrink-0">💎 '+m.c+'/m</span></div><div class="absolute bottom-1.5 left-1.5 right-1.5 flex items-center justify-between gap-1"><span class="bg-black/75 text-white text-[8px] font-bold px-1.5 py-0.5 rounded-full truncate">'+m.flag+' '+m.lang+'</span><span class="bg-purple-600/90 text-white text-[8px] font-black px-1.5 py-0.5 rounded-full shrink-0">'+m.lv+'</span></div></div><div class="p-2 space-y-1.5 flex-1 flex flex-col justify-between"><div onclick="abrirPerfilCreadora('+m.idx+')" class="cursor-pointer"><div class="flex justify-between items-center"><h3 class="font-bold text-xs text-white truncate">'+m.n+'</h3><span class="text-[9px] text-amber-400 font-bold shrink-0">⭐ '+m.s+'</span></div><p class="text-[9px] text-zinc-400 line-clamp-1">'+m.d+'</p></div><button onclick="abrirShow('+m.idx+')" class="w-full btn-p py-1.5 text-[11px] shadow active:scale-95 flex items-center justify-center gap-1"><i class="fa-solid fa-video text-[9px]"></i> '+(m.en_vivo?'ENTRAR AL SHOW':'VER SALA')+'</button></div></div>';
    }).join("");
  }
  renderPanelSalas();
}

let unsubSelf=null,unsubAdminUsers=null,unsubAdminGifts=null,unsubAdminRecharges=null,unsubModelGifts=null;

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
  }
  renderModelos();
  syncPerfilUI();
}

function cerrarSesion(){if(mediaStream)detenerCamaraWeb();if(auth)auth.signOut().catch(()=>{});localStorage.removeItem("cam_u");updateUI(null);cambiarVista("modelos");alertar("Sesión cerrada.");}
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
        await db.collection("Modelos").doc(uid).set({uid,nombre:nom,costo_minuto:60,en_vivo:false,country:socialState.country,flag:socialState.flag,lang:socialState.lang,likes:0,bio:"Streamer oficial en CamChat LIVE."},{merge:true});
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
  $("modal-streamer-studio").classList.remove("hidden");
  $("modal-streamer-studio").classList.add("flex");
}
function cerrarStudioModelo(){
  $("modal-streamer-studio").classList.add("hidden");
  $("modal-streamer-studio").classList.remove("flex");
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
    const updateLiveDoc=(fotoData)=>{
      if(!user||!db||!auth.currentUser)return;
      const uid=auth.currentUser.uid;
      const uPayload={en_vivo:true,nombre:user.nombre,costo_minuto:60,country:socialState.country,flag:socialState.flag,lang:socialState.lang,ultima_transmision:new Date().toISOString()};
      const mPayload={uid,nombre:user.nombre,en_vivo:true,costo_minuto:60,country:socialState.country,flag:socialState.flag,lang:socialState.lang,ultima_transmision:new Date().toISOString()};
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
    alertar("🔴 ¡Cámara activada! Tu sala está EN VIVO en CamChat.");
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
        msg:"¡Hola! Bienvenido a mi sala en vivo en CamChat 💕",
        d:dt.en_vivo?"Transmisión en directo real":"Modelo registrada en CamChat",
        bio:escHtml(dt.bio||"Streamer oficial en CamChat LIVE. ¡Entra a mi sala o envíame un mensaje!")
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
  },()=>{renderModelos();});
  db.collection("SalasFiesta").onSnapshot(snap=>{
    const rooms=[];
    snap.forEach(d=>rooms.push({id:d.id,...d.data()}));
    partyRooms=rooms;
    renderSalasFiesta();
  },()=>{});
}

function entrarShowReal(id,nom,costo,foto){
  if(!user){mostrarModalAuth("login");return;}
  const found=M.find(x=>x.id===id);
  const pic=foto||(found&&found.img)||DEFAULT_STAGE_SVG;
  curShow={id:id,n:nom,c:costo,tag:"🔴 TRANSMISIÓN EN DIRECTO",v:"En vivo",s:5.0,img:pic,alt:pic,isReal:true};
  const simg=$("stream-img");simg.onerror=()=>{simg.src=DEFAULT_STAGE_SVG;};simg.src=curShow.img;
  $("stream-model-name").textContent=nom;
  $("stream-model-tag").textContent="🔴 TRANSMISIÓN REAL EN DIRECTO";
  $("chat-tokens-val").textContent=user.tokens_balance||0;
  $("stream-chat-messages").innerHTML='<div class="bg-rose-950/70 border border-rose-500/40 p-2 rounded-xl text-rose-100"><div class="font-bold text-rose-400 text-[10px]">🔴 '+nom+'</div><div>¡Hola! Gracias por entrar a mi sala en vivo. 💋</div></div>';
  $("stream-time-expired").classList.add("hidden");
  $("modal-showroom").classList.remove("hidden");$("modal-showroom").classList.add("flex");
  iniciarTemporizadorShow();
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

/* MODAL BEP-20 */
function mostrarModalBEP20(){
  $("modal-bep20").classList.remove("hidden");
  $("modal-bep20").classList.add("flex");
}
function cerrarModalBEP20(){
  $("modal-bep20").classList.add("hidden");
  $("modal-bep20").classList.remove("flex");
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

async function recargarPaqueteBEP20(usd,tokens){
  if(!user||!auth||!auth.currentUser){cerrarModalBEP20();mostrarModalAuth("login");return;}
  const txHash=($("bep20-txid")?$("bep20-txid").value.trim():"")||"Pendiente por confirmar";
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
    alertar("📩 Solicitud de $"+usd+" USDT ("+tokens+" Tokens) enviada. Se acreditará al verificar tu pago BEP-20.");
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

/* GESTOS Y MOVIMIENTOS EN VIVO */
function animarGesto(t){
  const img=$("stream-img"),badge=$("model-gesture-badge"),layer=$("floating-layer");
  if(!img)return;
  img.classList.remove("kiss-anim","wink-anim","dance-anim","zoom-anim","vibe-anim");
  void img.offsetWidth;
  let txt="",anim="",sym="";
  const mN=(curShow?curShow.n:"La modelo");
  if(t==="beso"){anim="kiss-anim";txt="💋 "+mN+" te lanza un beso ardiente...";sym="💋";}
  else if(t==="guiño"){anim="wink-anim";txt="😉 "+mN+" te guiña el ojo con picardía...";sym="😉";}
  else if(t==="baile"){anim="dance-anim";txt="💃 "+mN+" baila sensualmente para ti...";sym="✨";}
  else if(t==="acercar"){anim="zoom-anim";txt="🔥 "+mN+" se acerca a tu pantalla...";sym="🔥";}
  else if(t==="vibrador"){anim="vibe-anim";txt="⚡ "+mN+" enciende el vibrador VIP en vivo...";sym="⚡";}
  else if(t==="babydoll"){anim="zoom-anim";txt="👗 "+mN+" modela su baby doll sensual...";sym="👗";}
  else if(t==="latigo"){anim="kiss-anim";txt="🖤 "+mN+" juega con el látigo traviesa...";sym="🖤";}
  else if(t==="mascara"){anim="wink-anim";txt="🎭 "+mN+" se pone la máscara secreta VIP...";sym="🎭";}
  else{anim="dance-anim";txt="🎁 "+mN+" celebra tu regalo especial...";sym="💖";}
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

function pedirGesto(t){
  if(!curShow)return;
  const nom=(user?user.nombre:"Mi rey");animarGesto(t);
  const chat=$("stream-chat-messages");
  let uReq="",rep="";
  if(t==="beso"){uReq="💋 ¡Lánzame un beso mi amor!";rep="¡Muakkk para ti sólito "+nom+"! 💋 Te mando un beso bien apasionado...";}
  else if(t==="guiño"){uReq="😉 ¡Dame un guiño picarón!";rep="[Te mira fijamente, sonríe coqueta y te guiña el ojo] 😉 ¿Te gustó mi guiño mi rey?";}
  else if(t==="baile"){uReq="💃 ¡Baila sensual para mí!";rep="Mmm me encanta cómo me lo pides... [da una vuelta suave moviendo sus curvas] 🔥";}
  else if(t==="acercar"){uReq="🔥 ¡Acércate más a la pantalla!";rep="[Se acerca a la cámara mirándote fijamente a los ojos] Aquí estoy bien cerquita de ti "+nom+" 😏";}
  chat.innerHTML+='<div class="bg-zinc-900 border border-zinc-800 p-2 rounded-xl text-zinc-200"><div class="font-bold text-zinc-400 text-[10px]">'+nom+'</div><div>'+uReq+'</div></div>';
  chat.scrollTop=chat.scrollHeight;
  setTimeout(()=>{
    chat.innerHTML+='<div class="bg-pink-950/70 border border-pink-500/40 p-2 rounded-xl text-pink-100"><div class="font-bold text-pink-400 text-[10px]">💖 '+curShow.n+'</div><div>'+rep+'</div></div>';
    chat.scrollTop=chat.scrollHeight;
  },800);
}

function tabRegalos(t){
  const isT=(t==="tiernos");
  const bt=$("tab-reg-tiernos"),bs=$("tab-reg-sexual");
  const gt=$("grid-regalos-tiernos"),gs=$("grid-regalos-sexual");
  if(bt&&bs&&gt&&gs){
    bt.className=isT?"flex-1 py-0.5 rounded text-[9px] font-bold bg-pink-900/60 text-pink-200":"flex-1 py-0.5 rounded text-[9px] font-bold bg-zinc-800 text-zinc-400";
    bs.className=!isT?"flex-1 py-0.5 rounded text-[9px] font-bold bg-rose-900/70 text-rose-200":"flex-1 py-0.5 rounded text-[9px] font-bold bg-zinc-800 text-zinc-400";
    gt.classList.toggle("hidden",!isT);
    gs.classList.toggle("hidden",isT);
  }
}

function mostrarToastRegalo(emisor,modelo,regalo,tokens){
  const cont=$("gift-toast-container");if(!cont)return;
  const el=document.createElement("div");
  el.className="toast-gift bg-gradient-to-r from-pink-950/95 via-[#181226]/95 to-amber-950/95 border border-amber-400/60 text-white px-3 py-2 rounded-xl shadow-2xl flex items-center justify-between text-xs";
  el.innerHTML='<div><span class="font-black text-amber-300">'+emisor+'</span> envió <span class="font-bold text-pink-300">'+regalo+'</span> a <b>'+modelo+'</b></div><span class="font-mono font-black text-amber-400 ml-2">🪙 '+tokens+'</span>';
  cont.appendChild(el);
  setTimeout(()=>el.remove(),4000);
}

/* ENVIAR REGALOS TIERNOS & KIT SEXUAL */
async function enviarRegaloEspecial(tipo,precioUsd,nombreRegalo){
  if(!user||!auth||!auth.currentUser){mostrarModalAuth("login");return;}
  const tokensCosto=precioUsd*10;
  const isAdm=isAdmin(user.email,user.rol);
  if(!isAdm&&(user.tokens_balance||0)<tokensCosto){
    alertar("Saldo insuficiente para "+nombreRegalo+" ($"+precioUsd+"). Recarga con BEP-20.");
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
  $("chat-tokens-val").textContent=user.tokens_balance||0;
  reproducirSonidoRegalo();
  if(tipo==="vibrador")animarGesto("vibrador");
  else if(tipo==="latigo")animarGesto("latigo");
  else if(tipo==="babydoll")animarGesto("babydoll");
  else if(tipo==="mascara")animarGesto("mascara");
  else animarGesto("beso");

  const modeloNombre=curShow?curShow.n:"Modelo VIP";
  mostrarToastRegalo(user.nombre||"VIP",modeloNombre,nombreRegalo,tokensCosto);

  if(db){
    db.collection("Regalos").add({
      emisorUid:auth.currentUser.uid,
      emisor:user.nombre||user.email,
      modeloId:(curShow&&curShow.id)||"",
      modelo:modeloNombre,
      regalo:nombreRegalo,
      tokens:tokensCosto,
      usd:precioUsd,
      fecha:new Date().toISOString()
    }).catch(()=>{});
  }
  const feed=$("panel-feed-regalos");
  if(feed){
    if(feed.textContent.includes("aparecerán aquí"))feed.innerHTML="";
    feed.insertAdjacentHTML("afterbegin",'<div class="bg-zinc-900/90 border border-pink-500/30 p-2 rounded-xl flex justify-between items-center"><div><span class="font-bold text-pink-300">'+escHtml(user.nombre||"Usuario")+'</span> → <span class="font-bold text-white">'+escHtml(modeloNombre)+'</span> <span class="text-amber-300">('+escHtml(nombreRegalo)+')</span></div><span class="font-mono font-black text-amber-400">🪙 '+tokensCosto+'</span></div>');
  }

  const chat=$("stream-chat-messages");
  chat.innerHTML+='<div class="bg-amber-950/70 border border-amber-500/40 p-2 rounded-xl text-amber-200 text-[11px]"><div class="font-bold text-amber-400 text-[10px]">🎁 Regalo Enviado</div>'+escHtml(nombreRegalo)+' • 🪙 '+tokensCosto+' Tokens</div>';
  chat.scrollTop=chat.scrollHeight;
  setTimeout(()=>{
    let resp="¡Qué detalle tan hermoso mi rey! Me encantas 💕";
    if(tipo==="vibrador")resp="¡Ayyy mi amor! Encendiste el vibrador VIP... me vuelves loca ⚡🔥";
    else if(tipo==="babydoll")resp="¡Me encanta este baby doll! Voy a modelarlo solo para ti 😘👗";
    else if(tipo==="latigo")resp="Mmm qué travieso eres... vamos a jugar fuerte esta noche 🖤🔥";
    else if(tipo==="mascara")resp="¡Misterio y seducción total contigo mi rey! 🎭✨";
    chat.innerHTML+='<div class="bg-pink-950/70 border border-pink-500/40 p-2 rounded-xl text-pink-100"><div class="font-bold text-pink-400 text-[10px]">💖 '+escHtml(modeloNombre)+'</div><div>'+resp+'</div></div>';
    chat.scrollTop=chat.scrollHeight;
  },900);
}

function responderChatInteligente(raw){
  const t=raw.toLowerCase(),nom=(user?(user.nombre||"mi rey"):"mi amor"),mN=(curShow?curShow.n:"la modelo");
  const has=(k)=>t.includes(k);
  if(has("beso")||has("besito")||has("muak")||has("pico")){animarGesto("beso");return "¡Muakkk! 💋 Te mandé un beso apasionado a tus labios "+nom+"... ¿lo sentiste rico? 🥰";}
  if(has("guiñ")||has("ojo")||has("ojito")){animarGesto("guiño");return "[Te mira con picardía y te guiña el ojo] 😉 Ese guiño fue exclusivo para ti mi cielo...";}
  if(has("baila")||has("baile")||has("mueve")||has("vuelta")||has("cuerpo")){animarGesto("baile");return "Mmm me encanta bailar para ti... [gira sensualmente al ritmo] 🔥 ¿Te gusta cómo me muevo?";}
  if(has("cerca")||has("acerca")||has("ven")||has("mira")){animarGesto("acercar");return "[Se acerca a la cámara susurrándote] Aquí estoy bien cerquita de ti "+nom+"... 😏";}
  if(has("hola")||has("buenas")||has("hey")||has("saludos")){return "¡Hola "+nom+"! Qué delicia tenerte en mi sala hoy. ¿Cómo te trata la noche? Estoy lista para ti 💕";}
  if(has("hermosa")||has("linda")||has("bella")||has("rica")||has("guapa")||has("preciosa")||has("mamacita")||has("diosa")){animarGesto("guiño");return "Ayyy qué lindo eres "+nom+"... me haces sonrojar 🙈 Me fascinan tus piropos, quédate conmigo a solas 💋";}
  if(has("ropa")||has("lencer")||has("quitate")||has("desnud")||has("show")||has("sexy")){return "Mmm qué travieso... 🔥 Mándame un regalo del Kit Sexual o una recarga VIP y te doy un show privado ardiente.";}
  if(has("te amo")||has("te quiero")||has("amor")||has("bebe")||has("bb")||has("cariño")||has("gracias")){return "¡Tan tierno mi amor! Me encanta cuando me hablas así de dulce... me tienes fascinada 💕✨";}
  if(has("si")||has("sí")||has("claro")||has("dale")||has("ok")||has("vamos")||has("quiero")){animarGesto("beso");return "¡Esooo! Me fascinan los hombres decididos 😏 Pídeme un baile, un besito o un guiño mi cielo.";}
  if(has("donde")||has("edad")||has("haces")||has("nombre")){return "Soy "+mN+" y transmito en vivo para ti mi rey 🔥 ¿Desde qué ciudad me estás viendo hoy?";}
  const v=["¡Qué rico mensaje "+nom+"! Me fascina tu compañía en mi sala ❤️","¡Disfrutemos este show privado juntos mi amor! ✨","¡Gracias por estar aquí "+nom+"! Mándame un guiño o corazoncito para seguir jugando juntos 💋","¡Aquí estoy toda tuya cielo! Dime qué más quieres ver de mí... 😏"];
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
  ['cerca','descubrir','amigos'].forEach(k=>{
    const el=$("subtab-desc-"+k);
    if(el)el.className=(k===t)?"text-sky-400 border-b-2 border-sky-400 pb-0.5":"text-zinc-400 hover:text-white transition";
  });
  renderModelos();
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
function renderSalasFiesta(){
  const g=$("grid-fiesta");if(!g)return;
  const fL=($("fiesta-filtro-idioma")?$("fiesta-filtro-idioma").value:"all");
  const fP=($("fiesta-filtro-pais")?$("fiesta-filtro-pais").value:"all");
  const filtered=partyRooms.filter(r=>(fL==="all"||r.lang===fL)&&(fP==="all"||r.country===fP));
  if(filtered.length===0){
    g.innerHTML='<div class="col-span-2 md:col-span-4 text-center py-8 px-4 bg-[#111320] rounded-2xl border border-purple-500/30 space-y-2.5">'+
      '<div class="text-2xl">🎉</div>'+
      '<div class="text-xs font-black text-white">No hay salas de fiesta activas todavía</div>'+
      '<p class="text-[11px] text-zinc-400">Crea la primera sala de fiesta grupal en vivo con 8 asientos de voz.</p>'+
      '<button onclick="abrirCrearSalaFiesta()" class="btn-p px-4 py-2 text-xs shadow">+ Crear Sala de Fiesta</button></div>';
    return;
  }
  g.innerHTML=filtered.map(r=>'<div onclick="abrirPartyRoom(\''+r.id+'\')" class="cursor-pointer rounded-2xl overflow-hidden bg-[#111320] border border-purple-500/30 hover:border-pink-500/60 shadow-lg flex flex-col active:scale-[0.98] transition"><div class="relative aspect-[3/4] bg-black overflow-hidden"><img src="'+(r.img||DEFAULT_STAGE_SVG)+'" onerror="this.src=DEFAULT_STAGE_SVG" class="w-full h-full object-cover"><div class="absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-black/30"></div><span class="absolute top-2 right-2 bg-black/70 text-white text-[9px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1"><i class="fa-solid fa-users text-sky-400"></i> '+(r.count||1)+'</span><div class="absolute bottom-2 left-2 right-2 space-y-1"><div class="flex -space-x-2">'+(r.avatars||[]).map(a=>'<img src="'+a+'" class="w-6 h-6 rounded-full border border-pink-400 object-cover">').join("")+'</div><div class="font-black text-xs text-white truncate">'+r.title+'</div><div class="flex items-center gap-1 text-[9px] font-bold"><span class="bg-black/70 px-1.5 py-0.5 rounded-full text-zinc-200">'+(r.flag||"🌎")+' '+(r.lang||"Español")+'</span><span class="bg-purple-600 px-1.5 py-0.5 rounded-full text-white">'+(r.lv||"Lv1")+'</span></div></div></div></div>').join("");
}
function abrirCrearSalaFiesta(){
  if(!user){mostrarModalAuth("login");return;}
  const m=$("modal-crear-fiesta");m.classList.remove("hidden");m.classList.add("flex");
}
function crearSalaFiestaSubmit(e){
  e.preventDefault();
  if(!user||!auth||!auth.currentUser){mostrarModalAuth("login");return;}
  const title=$("new-party-title").value.trim()||"Fiesta VIP";
  const country=$("new-party-country").value;
  const flags={Venezuela:"🇻🇪",Colombia:"🇨🇴",Argentina:"🇦🇷",Brasil:"🇧🇷"};
  const newR={id:"p_"+Date.now(),hostUid:auth.currentUser.uid,title,host:user?user.nombre:"Anfitrión",flag:flags[country]||"🌎",country,lang:country==="Brasil"?"Português":"Español",lv:"Lv1",count:1,img:DEFAULT_STAGE_SVG,avatars:[DEFAULT_STAGE_SVG]};
  partyRooms.unshift(newR);
  if(db)db.collection("SalasFiesta").doc(newR.id).set(newR).catch(()=>{});
  $("modal-crear-fiesta").classList.add("hidden");
  cambiarVista("fiesta");
  abrirPartyRoom(newR.id);
}
function abrirPartyRoom(id){
  curParty=partyRooms.find(r=>r.id===id)||partyRooms[0];
  if(!curParty)return;
  $("party-room-title").textContent=curParty.title;
  $("party-room-meta").textContent=(curParty.flag||"🌎")+" "+(curParty.country||"")+" • 👥 "+(curParty.count||1)+" participantes";
  const seats=$("party-seats-grid");
  let seatHtml="";
  for(let i=0;i<8;i++){
    const av=(curParty.avatars||[])[i];
    if(av){
      seatHtml+='<div class="flex flex-col items-center gap-1"><div class="w-12 h-12 rounded-full p-[2px] bg-gradient-to-tr from-pink-500 to-amber-400 relative"><img src="'+av+'" class="w-full h-full rounded-full object-cover"><span class="absolute -bottom-1 right-0 bg-emerald-500 text-black text-[8px] font-black px-1 rounded-full">🎙️</span></div><span class="text-[9px] text-zinc-300 truncate max-w-[60px]">'+(i===0?curParty.host:"VIP "+(i+1))+'</span></div>';
    }else{
      seatHtml+='<button onclick="tomarAsientoParty()" class="flex flex-col items-center gap-1 opacity-75 hover:opacity-100"><div class="w-12 h-12 rounded-full bg-zinc-900 border border-dashed border-purple-500/50 flex items-center justify-center text-purple-400 text-sm"><i class="fa-solid fa-microphone"></i></div><span class="text-[9px] text-zinc-400">Libre</span></button>';
    }
  }
  seats.innerHTML=seatHtml;
  $("party-chat-messages").innerHTML='<div class="bg-purple-950/60 border border-purple-500/30 p-2 rounded-xl text-purple-100"><b class="text-pink-300">'+curParty.host+':</b> ¡Bienvenidos a '+curParty.title+'! Tomen asiento o envíen un brindis 🥂</div>';
  $("modal-party-room").classList.remove("hidden");$("modal-party-room").classList.add("flex");
}
function cerrarPartyRoom(){$("modal-party-room").classList.add("hidden");$("modal-party-room").classList.remove("flex");}
function tomarAsientoParty(){
  if(!user){mostrarModalAuth("login");return;}
  if(curParty&&(curParty.avatars||[]).length<8){
    curParty.avatars=curParty.avatars||[];
    curParty.avatars.push(DEFAULT_STAGE_SVG);
    curParty.count=(curParty.count||1)+1;
    if(db)db.collection("SalasFiesta").doc(curParty.id).set({avatars:curParty.avatars,count:curParty.count},{merge:true}).catch(()=>{});
    abrirPartyRoom(curParty.id);
  }
  alertar("🎙️ Subiste a un asiento de voz en la sala de fiesta.");
}
function enviarMensajeParty(e){
  e.preventDefault();
  if(!user){mostrarModalAuth("login");return;}
  const inp=$("party-chat-input"),txt=inp.value.trim();if(!txt)return;
  const box=$("party-chat-messages");
  box.innerHTML+='<div class="bg-zinc-900 border border-zinc-800 p-2 rounded-xl text-zinc-200"><b class="text-sky-400">'+(user.nombre||"Tú")+':</b> '+txt+'</div>';
  inp.value="";box.scrollTop=box.scrollHeight;
}
async function enviarRegaloParty(cost,label){
  if(!user||!auth||!auth.currentUser){mostrarModalAuth("login");return;}
  const isAdm=isAdmin(user.email,user.rol);
  if(!isAdm&&(user.tokens_balance||0)<cost){alertar("Saldo insuficiente. Recarga con BEP-20.");mostrarModalBEP20();return;}
  if(!isAdm){
    const nb=Math.max(0,(user.tokens_balance||0)-cost);
    try{
      if(db)await db.collection("Usuarios").doc(auth.currentUser.uid).update({tokens_balance:nb});
      user.tokens_balance=nb;updateUI(user);
    }catch(e){alertar("Error al descontar saldo.");return;}
  }
  reproducirSonidoRegalo();
  const box=$("party-chat-messages");
  box.innerHTML+='<div class="bg-amber-950/70 border border-amber-500/40 p-2 rounded-xl text-amber-200 font-bold">🎁 '+escHtml(user.nombre||"VIP")+' envió '+escHtml(label)+' (💎 '+cost+')</div>';
  box.scrollTop=box.scrollHeight;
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
    '<div class="flex items-center justify-between text-[10px] font-bold"><span class="bg-black/60 text-zinc-200 px-2 py-0.5 rounded-full border border-white/10">'+m.flag+' '+m.lang+'</span><span class="text-sky-300 font-mono">💎 '+m.c+'/min</span></div>'+
  '</div>';
}

/* SHEET CENTRAL (+) */
function abrirSheetCrear(){const m=$("modal-crear-sheet");m.classList.remove("hidden");m.classList.add("flex");}
function cerrarSheetCrear(){$("modal-crear-sheet").classList.add("hidden");$("modal-crear-sheet").classList.remove("flex");}

/* PERFIL DE CREADORA */
function abrirPerfilCreadora(i){
  const m=M[i];if(!m)return;
  curPerfilIdx=i;
  $("cp-cover").src=m.img;
  $("cp-pip").src=m.alt;
  $("cp-avatar").src=m.img;
  $("cp-name").textContent=m.n;
  $("cp-lv").textContent=m.lv;
  $("cp-age").textContent="♀ "+m.age;
  $("cp-bio").textContent=m.bio;
  $("cp-country").textContent=m.flag+" "+m.country;
  $("cp-city").textContent="📍 "+m.city;
  $("cp-lang").textContent="💬 "+m.lang;
  $("cp-rate").textContent="💎 "+m.c+"/min";
  $("cp-album-counter").textContent="1/"+m.album.length;
  const isF=socialState.following.includes(m.id);
  $("cp-follow-btn").textContent=isF?"✓ Siguiendo":"+ Seguir";
  $("cp-follow-btn").className=isF?"bg-zinc-800 border border-zinc-600 text-zinc-200 text-xs font-black px-3 py-1.5 rounded-full shrink-0":"bg-pink-600 hover:bg-pink-500 text-white text-xs font-black px-3 py-1.5 rounded-full shadow shrink-0";
  $("cp-album-grid").innerHTML=m.album.map((src,idx)=>'<img onclick="seleccionarFotoAlbum(\''+src+'\','+(idx+1)+','+m.album.length+')" src="'+src+'" class="cursor-pointer aspect-square w-full rounded-xl object-cover border border-pink-500/30 hover:border-pink-400">').join("");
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
function abrirShowDesdePerfil(){cerrarPerfilCreadora();abrirShow(curPerfilIdx);}
function abrirChatDesdePerfil(){if(!M[curPerfilIdx])return;cerrarPerfilCreadora();abrirModalMensajes(M[curPerfilIdx].id);}

/* MENSAJES DIRECTOS */
function abrirModalMensajes(directId){
  $("modal-mensajes").classList.remove("hidden");$("modal-mensajes").classList.add("flex");
  if(directId){abrirHiloDM(directId);return;}
  volverBandejaDM();
}
function volverBandejaDM(){
  curDMId=null;
  $("dm-back-btn").classList.add("hidden");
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
    return '<button onclick="abrirHiloDM(\''+m.id+'\')" class="w-full p-2.5 rounded-2xl hover:bg-zinc-900 flex items-center gap-3 text-left"><img src="'+m.img+'" onerror="this.src=DEFAULT_STAGE_SVG" class="w-11 h-11 rounded-full object-cover border border-pink-500/40 shrink-0"><div class="flex-1 min-w-0"><div class="flex justify-between items-center"><span class="font-bold text-xs text-white">'+m.n+' '+m.flag+'</span><span class="text-[9px] text-zinc-400">'+(last.time||"")+'</span></div><div class="text-[11px] text-zinc-400 truncate">'+last.text+'</div></div></button>';
  }).join("");
}
function abrirHiloDM(id){
  curDMId=id;const m=M.find(x=>x.id===id)||M[0];if(!m)return;
  $("dm-back-btn").classList.remove("hidden");
  $("dm-header-title").textContent=m.n+" "+m.flag;
  $("dm-inbox-list").classList.add("hidden");
  $("dm-thread-box").classList.remove("hidden");
  if(!socialState.dms[id])socialState.dms[id]=[{from:"model",text:m.msg,time:"Ahora"}];
  renderHiloDM();
}
function renderHiloDM(){
  const list=socialState.dms[curDMId]||[];
  const box=$("dm-thread-messages");
  box.innerHTML=list.map(it=>'<div class="flex '+(it.from==="me"?"justify-end":"justify-start")+'"><div class="max-w-[80%] px-3 py-2 rounded-2xl '+(it.from==="me"?"bg-sky-600 text-white":"bg-zinc-900 border border-zinc-800 text-zinc-200")+'">'+it.text+'</div></div>').join("");
  box.scrollTop=box.scrollHeight;
}
function enviarMensajeDM(e){
  e.preventDefault();
  const inp=$("dm-input"),txt=inp.value.trim();if(!txt||!curDMId)return;
  socialState.dms[curDMId].push({from:"me",text:txt,time:"Ahora"});
  inp.value="";saveSocial();renderHiloDM();
  const m=M.find(x=>x.id===curDMId)||M[0];
  setTimeout(()=>{
    socialState.dms[curDMId].push({from:"model",text:"¡Qué lindo mensaje cariño! 💋 Entra a mi videollamada y te consiento en vivo.",time:"Ahora"});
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
    });
  }
});
