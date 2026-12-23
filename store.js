// Keeps the workout log on the phone, and syncs it to AWS when signed in.
// The person's first name is kept the same way, as the note of the made-up date 0000-00-00.
// One record per date: { ex: { exerciseId: [[amount, weight, unit], ...] }, note, u: lastChangedMs }
(() => {
  const C = window.CLOUD;
  const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
  const write = (k, v) => localStorage.setItem(k, JSON.stringify(v));
  let auth = C ? read('hw.auth', null) : null;       // { sub, email, id, access, refresh, exp }
  let days, dirty, timer, busy = null;
  const NAME = '0000-00-00';
  const listeners = [];
  const owner = () => auth ? auth.sub : 'local';
  const load = () => { days = read('hw.days.' + owner(), {}); dirty = read('hw.dirty.' + owner(), []); };
  const save = () => { write('hw.days.' + owner(), days); write('hw.dirty.' + owner(), dirty); };
  const tell = () => listeners.forEach(f => f());
  load();

  const S = window.Store = {
    cloud: !!C, status: auth ? 'saved' : 'local',
    get user() { return auth && auth.email; },
    get id() { return auth && auth.sub; },
    get name() { return auth && days[NAME]?.note || ''; },
    setName(n) { S.set(NAME, { ex: {}, note: n }); tell(); },
    get days() { return days; },
    onChange: f => listeners.push(f),
    day: d => days[d] || { ex: {}, note: '' },
    set(d, rec) {
      days[d] = { ex: rec.ex, note: rec.note || '', u: Date.now() };
      if (!dirty.includes(d)) dirty.push(d);
      save();
      if (auth) { S.status = 'saving'; clearTimeout(timer); timer = setTimeout(S.sync, 1200); }
    },
    localCount: () => auth ? Object.values(read('hw.days.local', {})).filter(hasWork).length : 0,
    adoptLocal() {
      const mine = read('hw.days.local', {});
      for (const [d, r] of Object.entries(mine)) {
        const cur = days[d];
        days[d] = cur ? { ex: { ...r.ex, ...cur.ex }, note: cur.note || r.note, u: Date.now() } : { ...r, u: Date.now() };
        if (!dirty.includes(d)) dirty.push(d);
      }
      localStorage.removeItem('hw.days.local'); localStorage.removeItem('hw.dirty.local');
      save(); tell(); return S.sync();
    },

    // ---- sign-in (Amazon Cognito) ----
    async signIn(email, password) {
      const r = await cognito('InitiateAuth', { AuthFlow: 'USER_PASSWORD_AUTH', ClientId: C.clientId, AuthParameters: { USERNAME: email, PASSWORD: password } });
      if (r.ChallengeName === 'NEW_PASSWORD_REQUIRED') return { session: r.Session };
      if (!r.AuthenticationResult) throw new Error('This account needs a sign-in step the page does not support.');
      return accept(r.AuthenticationResult, email);
    },
    async firstPassword(email, password, session) {
      const r = await cognito('RespondToAuthChallenge', { ChallengeName: 'NEW_PASSWORD_REQUIRED', ClientId: C.clientId, Session: session, ChallengeResponses: { USERNAME: email, NEW_PASSWORD: password } });
      return accept(r.AuthenticationResult, email);
    },
    forgot: email => cognito('ForgotPassword', { ClientId: C.clientId, Username: email }),
    reset: (email, code, password) => cognito('ConfirmForgotPassword', { ClientId: C.clientId, Username: email, ConfirmationCode: code, Password: password }),
    async signOut() {
      if (dirty.length) await S.sync();
      if (dirty.length && !confirmLoss()) return false;
      localStorage.removeItem('hw.days.' + auth.sub); localStorage.removeItem('hw.dirty.' + auth.sub); localStorage.removeItem('hw.auth');
      auth = null; S.status = 'local'; load(); tell(); return true;
    },

    // ---- sync ----
    sync() { return busy || (busy = run().finally(() => { busy = null; tell(); if (auth && dirty.length && S.status === 'saved') S.sync(); })); },
  };
  const hasWork = S.hasWork = r => !!r && (Object.keys(r.ex || {}).length > 0 || !!r.note);
  const confirmLoss = () => S.confirmLoss ? S.confirmLoss() : false;

  async function run() {
    if (!auth) return;
    S.status = 'saving'; tell();
    try {
      for (const d of [...dirty]) {
        const rec = days[d];
        await api('PUT', '/log/' + d, rec);
        if (days[d].u === rec.u) { dirty = dirty.filter(x => x !== d); save(); }
      }
      const got = await api('GET', '/log');
      for (const [d, r] of Object.entries(got.days)) if (!days[d] || (r.u > days[d].u && !dirty.includes(d))) days[d] = r;
      save(); S.status = 'saved';
    } catch (e) {
      S.status = e.signedOut ? 'signin' : 'offline';
    }
  }
  function accept(r, email) {
    const claims = JSON.parse(atob(r.AccessToken.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
    auth = { sub: claims.sub, email: email || auth.email, access: r.AccessToken, refresh: r.RefreshToken || auth.refresh, exp: Date.now() + r.ExpiresIn * 1000 };
    write('hw.auth', auth); load(); tell();
    return S.sync().then(() => ({ ok: true }));
  }
  async function token() {
    if (Date.now() < auth.exp - 60000) return auth.access;
    try {
      const r = (await cognito('InitiateAuth', { AuthFlow: 'REFRESH_TOKEN_AUTH', ClientId: C.clientId, AuthParameters: { REFRESH_TOKEN: auth.refresh } })).AuthenticationResult;
      auth = { ...auth, access: r.AccessToken, refresh: r.RefreshToken || auth.refresh, exp: Date.now() + r.ExpiresIn * 1000 };
      write('hw.auth', auth); return auth.access;
    } catch (e) { if (e.code === 'NotAuthorizedException') e.signedOut = true; throw e; }
  }
  async function api(method, path, body) {
    const r = await fetch(C.api + path, { method, headers: { authorization: 'Bearer ' + await token(), ...(body && { 'content-type': 'application/json' }) }, body: body && JSON.stringify(body) });
    if (r.status === 401) throw Object.assign(new Error('Signed out'), { signedOut: true });
    if (!r.ok) throw new Error('Server said ' + r.status);
    return r.json();
  }
  async function cognito(action, body) {
    let r;
    try {
      r = await fetch(C.idp || `https://cognito-idp.${C.region}.amazonaws.com/`, { method: 'POST', headers: { 'content-type': 'application/x-amz-json-1.1', 'x-amz-target': 'AWSCognitoIdentityProviderService.' + action }, body: JSON.stringify(body) });
    } catch { throw new Error('No connection. Check your internet and try again.'); }
    const j = await r.json().catch(() => ({}));
    if (!r.ok) {
      const code = String(j.__type || '').split('#').pop();
      const say = { NotAuthorizedException: 'That email and password do not match.', UserNotFoundException: 'That email and password do not match.', InvalidPasswordException: 'Use at least 10 characters, with a letter and a number.', CodeMismatchException: 'That code is not right. Check the email again.', ExpiredCodeException: 'That code has expired. Ask for a new one.', LimitExceededException: 'Too many tries. Wait a few minutes.' }[code];
      throw Object.assign(new Error(say || j.message || 'Sign-in failed.'), { code });
    }
    return j;
  }
  if (auth) S.sync();
  addEventListener('online', () => auth && S.sync());
  document.addEventListener('visibilitychange', () => { if (auth && !document.hidden) S.sync(); });
})();
