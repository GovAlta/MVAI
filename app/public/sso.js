// sso.js — Microsoft Entra ID silent single sign-on for MVAI (STUB until the app is registered).
// The SHELL gateway signs people in today (X-Forwarded-Email). When the service has MV_ENTRA_TENANT_ID and MV_ENTRA_CLIENT_ID, this script:
//   1. loads MSAL (pinned), 2. signs the person in silently (ssoSilent with their existing Microsoft session, no prompt),
//   3. adds Authorization: Bearer <ID token> to the app's own /api calls (the gateway passes it on as X-Original-Authorization;
//      the server verifies it). If anything fails it falls back quietly to the gateway sign-in.
// Registration needs: a single-page app platform with redirect URI <MV_APP_URL>/blank.html, ID tokens enabled.
(async () => {
  let cfg; try { cfg = await (await fetch('/api/v1/sso/config', { credentials: 'same-origin' })).json(); } catch { return; }
  if (!cfg || !cfg.enabled) return;   // not configured yet: nothing to do
  try {
    await new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'https://cdn.jsdelivr.net/npm/@azure/msal-browser@3.27.0/lib/msal-browser.min.js'; s.onload = ok; s.onerror = no; document.head.append(s); });
    const msal = new window.msal.PublicClientApplication({ auth: { clientId: cfg.client_id, authority: cfg.authority, redirectUri: location.origin + '/blank.html' }, cache: { cacheLocation: 'sessionStorage' } });
    await msal.initialize();
    const hint = window.__me?.user && window.__me.user.includes('@') ? window.__me.user : undefined;
    const res = await msal.ssoSilent({ scopes: cfg.scopes || ['openid', 'profile', 'email'], loginHint: hint });
    let token = res.idToken, exp = (res.idTokenClaims?.exp || 0) * 1000;
    const refresh = async () => { try { const r = await msal.ssoSilent({ scopes: cfg.scopes, loginHint: res.account?.username }); token = r.idToken; exp = (r.idTokenClaims?.exp || 0) * 1000; } catch {} };
    const orig = window.fetch.bind(window);
    window.fetch = async (input, init = {}) => {
      const url = typeof input === 'string' ? input : input.url;
      if (url && (url.startsWith('/api/') || url.startsWith(location.origin + '/api/'))) {
        if (Date.now() > exp - 120000) await refresh();
        const h = new Headers(init.headers || (typeof input !== 'string' ? input.headers : undefined)); if (!h.has('Authorization') && token) h.set('Authorization', 'Bearer ' + token);
        init = { ...init, headers: h };
      }
      return orig(input, init);
    };
    window.__sso = { provider: 'entra', account: res.account?.username || null };
  } catch (e) { console.info('MVAI SSO: silent sign-in not available, using the gateway sign-in', e?.message || e); }
})();
