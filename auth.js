/* Shared Google OAuth (GIS) & per-user localStorage isolation for Abtal */
(function(global){
  // Paste your Google OAuth 2.0 Web Client ID from Google Cloud Console here:
  // Authorized JavaScript origins: https://mafia3001.github.io
  const GOOGLE_CLIENT_ID = '';

  const USER_KEY = 'abtal-active-user-v1';

  function decodeJwt(token){
    try{
      const part = token.split('.')[1].replace(/-/g,'+').replace(/_/g,'/');
      const bin = atob(part);
      const bytes = Uint8Array.from(bin, c => c.charCodeAt(0));
      const json = new TextDecoder('utf-8').decode(bytes);
      return JSON.parse(json);
    }catch(e){ return null; }
  }

  function getUser(){
    try{
      const raw = localStorage.getItem(USER_KEY);
      if(!raw) return null;
      const u = JSON.parse(raw);
      return (u && u.email) ? u : null;
    }catch(e){ return null; }
  }

  function setUser(u){
    if(!u || !u.email) return null;
    const clean = {
      email: String(u.email).trim().toLowerCase(),
      name: String(u.name || u.email.split('@')[0]).trim(),
      picture: u.picture || '',
      sub: u.sub || '',
      provider: u.provider || 'google'
    };
    try{ localStorage.setItem(USER_KEY, JSON.stringify(clean)); }catch(e){}
    return clean;
  }

  function signOut(){
    try{ localStorage.removeItem(USER_KEY); }catch(e){}
    try{
      if(global.google && global.google.accounts && global.google.accounts.id){
        global.google.accounts.id.disableAutoSelect();
      }
    }catch(e){}
  }

  function userKey(baseKey){
    const u = getUser();
    if(!u || !u.email) return baseKey;
    return baseKey + '::' + u.email.toLowerCase();
  }

  function isGoogleConfigured(){
    return !!(GOOGLE_CLIENT_ID && GOOGLE_CLIENT_ID.includes('.apps.googleusercontent.com'));
  }

  function initGoogleButton(containerEl, onSignIn){
    if(!isGoogleConfigured() || !containerEl) return false;
    function render(){
      if(!(global.google && global.google.accounts && global.google.accounts.id)) return false;
      global.google.accounts.id.initialize({
        client_id: GOOGLE_CLIENT_ID,
        callback: function(resp){
          const p = decodeJwt(resp && resp.credential);
          if(!p || !p.email) return;
          const u = setUser({
            email: p.email,
            name: p.name || p.given_name || p.email.split('@')[0],
            picture: p.picture || '',
            sub: p.sub || '',
            provider: 'google'
          });
          if(onSignIn) onSignIn(u);
        },
        auto_select: false,
        cancel_on_tap_outside: true
      });
      containerEl.innerHTML = '';
      global.google.accounts.id.renderButton(containerEl, {
        theme: 'outline',
        size: 'large',
        shape: 'pill',
        text: 'signin_with',
        locale: 'ar',
        width: 280
      });
      return true;
    }
    if(!render()){
      let tries = 0;
      const iv = setInterval(function(){
        tries++;
        if(render() || tries > 40) clearInterval(iv);
      }, 150);
    }
    return true;
  }

  function requireUser(redirectUrl){
    const u = getUser();
    if(!u && redirectUrl){
      try{ global.location.replace(redirectUrl); }catch(e){}
      return null;
    }
    return u;
  }

  global.AbtalAuth = {
    GOOGLE_CLIENT_ID,
    isGoogleConfigured,
    getUser,
    setUser,
    signOut,
    userKey,
    initGoogleButton,
    requireUser
  };
})(window);
