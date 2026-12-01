// Zoofi – Edge Function 'onedrive-terug': hier stuurt Microsoft de beheerder naar terug na het inloggen (koppelen).
// Plaatsen via Supabase: Edge Functions -> Deploy a new function -> Via editor, naam 'onedrive-terug', deze code plakken.
// Zet 'Verify JWT' UIT voor deze functie: Microsoft stuurt geen Supabase-sessie mee. De beveiliging zit in de eenmalige
// 'state' (10 minuten geldig, gemaakt door de Edge Function 'onedrive' voor een ingelogde bedrijfsbeheerder).
// Dit adres staat als Redirect URI in de app-registratie bij Microsoft (Azure).
import { createClient } from 'npm:@supabase/supabase-js@2';

const SB_URL = Deno.env.get('SUPABASE_URL')!;
// nieuwe sleutels (sb_secret_/sb_publishable_) als die er zijn, anders de oude (legacy) sleutels
const sleutel = (nieuw: string, oud: string) => { try { const v = JSON.parse(Deno.env.get(nieuw) || '{}'); if (v && v.default) return v.default as string; } catch { /* geen JSON */ } return Deno.env.get(oud) || ''; };
const SB_SERVICE = sleutel('SUPABASE_SECRET_KEYS', 'SUPABASE_SERVICE_ROLE_KEY');
const MS_ID = Deno.env.get('MS_CLIENT_ID') || '';
const MS_SECRET = Deno.env.get('MS_CLIENT_SECRET') || '';
const APP = (Deno.env.get('ZOOFI_URL') || 'https://zoofi.nl/').replace(/\/?$/, '/') + 'account.html';
const SCOPE = 'offline_access User.Read Files.ReadWrite.All Sites.ReadWrite.All';
const REDIRECT = SB_URL + '/functions/v1/onedrive-terug';
const admin = createClient(SB_URL, SB_SERVICE, { auth: { persistSession: false } });

const terug = (uitslag: string) => new Response(null, { status: 302, headers: { Location: APP + '?onedrive=' + uitslag } });

Deno.serve(async (req) => {
  const q = new URL(req.url).searchParams;
  const state = q.get('state') || '', code = q.get('code') || '';
  if (q.get('error')) {
    if (state) await admin.from('onedrive_state').delete().eq('state', state);
    return terug(q.get('error') === 'access_denied' ? 'geweigerd' : 'fout');
  }
  if (!state || !code) return terug('fout');
  // state eenmalig: ophalen en meteen weggooien
  const { data: s } = await admin.from('onedrive_state').delete().eq('state', state).select().maybeSingle();
  if (!s || Date.now() - new Date(s.gemaakt).getTime() > 10 * 60000) return terug('verlopen');
  const r = await fetch('https://login.microsoftonline.com/common/oauth2/v2.0/token', {
    method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ client_id: MS_ID, client_secret: MS_SECRET, grant_type: 'authorization_code', code, redirect_uri: REDIRECT, scope: SCOPE }),
  });
  const t = await r.json().catch(() => ({}));
  if (!r.ok || !t.refresh_token) { console.error('token', r.status, t.error, t.error_description); return terug(t.error === 'invalid_grant' ? 'verlopen' : 'fout'); }
  let account = '';
  try {
    const me = await (await fetch('https://graph.microsoft.com/v1.0/me?$select=displayName,mail,userPrincipalName', { headers: { Authorization: 'Bearer ' + t.access_token } })).json();
    account = [me.displayName, me.mail || me.userPrincipalName].filter(Boolean).join(' · ');
  } catch { /* alleen ter info */ }
  // bestaande koppeling: mappen alleen bewaren als het hetzelfde account is
  const { data: oud } = await admin.from('onedrive_koppeling').select('account,mappen').eq('bedrijf_id', s.bedrijf_id).maybeSingle();
  const { error } = await admin.from('onedrive_koppeling').upsert({
    bedrijf_id: s.bedrijf_id, account, refresh_token: t.refresh_token, access_token: t.access_token,
    verloopt: new Date(Date.now() + (t.expires_in || 3600) * 1000).toISOString(),
    mappen: oud && oud.account === account ? oud.mappen : {}, gekoppeld_door: s.user_id,
    gekoppeld: new Date().toISOString(), bijgewerkt: new Date().toISOString(),
  });
  if (error) { console.error(error); return terug('fout'); }
  return terug('ok');
});
