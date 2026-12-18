/* Login com Google e cópia dos dados na conta (Firebase). Usa a mesma configuração do plano de corte
   (firebase-config.js) e grava um único documento "mc-dados" na coleção usuarios/{uid}/projetos,
   que as regras do Firestore já permitem. Sem login, tudo continua funcionando no navegador. */
(function () {
  var MC = window.MC, C = MC.cloud = { on: false };
  var auth = null, db = null, user = null, timer = null, hooks = null, pushing = false;

  function loadScript(src) {
    return new Promise(function (res, rej) {
      var s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = rej; document.head.appendChild(s);
    });
  }
  function ui(txt, logged) {
    var t = document.getElementById('acctTxt'); if (t) t.textContent = txt;
    var a = document.getElementById('loginBtn'), b = document.getElementById('logoutBtn');
    if (a) a.hidden = !!logged; if (b) b.hidden = !logged;
  }
  function ref() { return db.collection('usuarios/' + user.uid + '/projetos').doc('mc-dados'); }

  function push() {
    if (!user || !db || pushing) return Promise.resolve();
    pushing = true;
    return ref().set({ name: 'Marcenaria 3D (dados do app)', app: 'marcenaria-3d', updated: Date.now(), data: JSON.stringify(hooks.get()) })
      .then(function () { ui('Conectado como ' + (user.email || user.displayName) + '. Dados salvos na sua conta.', true); })
      .catch(function () { ui('Não consegui salvar na conta agora. Seus dados continuam neste aparelho.', true); })
      .then(function () { pushing = false; });
  }
  function pull() {
    return ref().get().then(function (snap) {
      if (snap.exists) {
        try { hooks.merge(JSON.parse(snap.data().data)); } catch (e) {}
      }
      return push();
    }).catch(function () { ui('Não consegui ler seus dados da conta agora.', true); });
  }

  /* chamado pelo app a cada alteração salva */
  C.changed = function () {
    if (!user) return;
    clearTimeout(timer); timer = setTimeout(push, 1500);
  };

  C.init = function (h) {
    hooks = h;
    var cfg = window.FIREBASE_CONFIG;
    if (!cfg || !cfg.apiKey) { var box = document.getElementById('acct'); if (box) box.hidden = true; return; }
    var base = 'https://www.gstatic.com/firebasejs/10.12.2/';
    loadScript(base + 'firebase-app-compat.js')
      .then(function () { return Promise.all([loadScript(base + 'firebase-auth-compat.js'), loadScript(base + 'firebase-firestore-compat.js')]); })
      .then(function () {
        if (!firebase.apps.length) firebase.initializeApp(cfg);
        auth = firebase.auth(); db = firebase.firestore();
        document.getElementById('loginBtn').onclick = function () {
          var prov = new firebase.auth.GoogleAuthProvider(); prov.setCustomParameters({ prompt: 'select_account' });
          auth.signInWithPopup(prov).catch(function (e) {
            if (e && (e.code === 'auth/popup-blocked' || e.code === 'auth/operation-not-supported-in-this-environment')) auth.signInWithRedirect(prov);
            else if (e && e.code !== 'auth/popup-closed-by-user' && e.code !== 'auth/cancelled-popup-request') MC.toast('Não foi possível entrar com o Google');
          });
        };
        document.getElementById('logoutBtn').onclick = function () { auth.signOut().then(function () { MC.toast('Você saiu da conta'); }); };
        auth.getRedirectResult().catch(function () {});
        auth.onAuthStateChanged(function (u) {
          if (u) {
            var allow = window.ALLOWED_EMAILS;
            if (Array.isArray(allow) && allow.length && allow.map(function (x) { return String(x).toLowerCase(); }).indexOf(String(u.email || '').toLowerCase()) < 0) {
              user = null; ui('A conta ' + (u.email || '') + ' não tem acesso a este app.', true); return;
            }
            user = u; C.on = true; ui('Conectado como ' + (u.email || u.displayName) + '. Sincronizando…', true); pull();
          } else {
            user = null; C.on = false;
            ui('Entre com o Google para guardar seus dados na conta e abrir em outro aparelho. Sem entrar, tudo fica neste navegador.', false);
          }
        });
      })
      .catch(function () { ui('Login indisponível agora. Seus dados ficam neste navegador.', false); });
  };
})();
