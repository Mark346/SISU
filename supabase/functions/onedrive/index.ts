// Zoofi – Edge Function 'onedrive' (plaatsen via Supabase: Edge Functions -> Deploy a new function -> Via editor,
// naam 'onedrive', deze code plakken; 'Verify JWT' AAN laten).
// Geheimen (Edge Functions -> Secrets): MS_CLIENT_ID, MS_CLIENT_SECRET. Optioneel ZOOFI_URL (standaard https://zoofi.nl/).
// SUPABASE_URL, SUPABASE_ANON_KEY en SUPABASE_SERVICE_ROLE_KEY zet Supabase zelf; de service role blijft hier op de server.
//
// Acties (POST, JSON {actie, bedrijf, ...}; de app roept dit aan met de sessie van de ingelogde gebruiker):
//   status                 iedereen van het bedrijf: {gekoppeld, account, mappen:{schouwen,paf: {pad}|null}}
//   start                  beheerder: {url} om bij Microsoft in te loggen (koppelen)
//   mappen {driveId,itemId} beheerder: submappen tonen (zonder driveId: beginpunten)
//   maakMap {driveId,itemId,naam} beheerder: nieuwe map
//   kies {soort,driveId,itemId,pad} beheerder: map vastleggen (soort: schouwen = documenten en foto's | paf)
//   ontkoppel              beheerder
//   pafLijst               iedereen: pdf's in de PAF-map
//   pafHaal {itemId}       iedereen: één pdf uit de PAF-map (bytes)
// Upload (POST met de foto/pdf als body; kop x-actie: upload, x-bedrijf, x-soort fotos|documenten, x-map, x-naam):
//   iedereen van het bedrijf. Per schouw een map in de schouwenmap:
//   documenten -> <schouwenmap>/<x-map>/<x-naam>,  foto's -> <schouwenmap>/<x-map>/Foto's/<x-naam>.
import { createClient } from 'npm:@supabase/supabase-js@2';

// nieuwe sleutels (sb_secret_/sb_publishable_) als die er zijn, anders de oude (legacy) sleutels
const sleutel = (nieuw: string, oud: string) => { try { const v = JSON.parse(Deno.env.get(nieuw) || '{}'); if (v && v.default) return v.default as string; } catch { /* geen JSON */ } return Deno.env.get(oud) || ''; };
const SB_URL = Deno.env.get('SUPABASE_URL')!;
const SB_ANON = sleutel('SUPABASE_PUBLISHABLE_KEYS', 'SUPABASE_ANON_KEY');
const SB_SERVICE = sleutel('SUPABASE_SECRET_KEYS', 'SUPABASE_SERVICE_ROLE_KEY');
const MS_ID = Deno.env.get('MS_CLIENT_ID') || '';
const MS_SECRET = Deno.env.get('MS_CLIENT_SECRET') || '';
const SCOPE = 'offline_access User.Read Files.ReadWrite.All Sites.ReadWrite.All';
const REDIRECT = SB_URL + '/functions/v1/onedrive-terug';
const GRAPH = 'https://graph.microsoft.com/v1.0';
const TOEGESTAAN = ['https://zoofi.nl', 'https://www.zoofi.nl', 'https://mark346.github.io', 'http://localhost:8765'];
const SOORTEN = ['schouwen', 'paf'];
// map voor documenten en foto's (oude koppelingen hadden nog aparte mappen 'fotos' en 'documenten')
const schouwenMap = (m: Record<string, any> | undefined) => m?.schouwen || m?.documenten || m?.fotos || null;

const admin = createClient(SB_URL, SB_SERVICE, { auth: { persistSession: false } });

function cors(req: Request) {
  const o = req.headers.get('origin') || '';
  return {
    'Access-Control-Allow-Origin': TOEGESTAAN.includes(o) ? o : 'https://zoofi.nl',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-actie, x-bedrijf, x-soort, x-map, x-naam',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Vary': 'Origin',
  };
}
class Fout extends Error { constructor(public status: number, msg: string) { super(msg); } }
const json = (req: Request, data: unknown, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { ...cors(req), 'Content-Type': 'application/json' } });

/* ---------- wie vraagt het, en mag dat? ---------- */
async function gebruiker(req: Request, bedrijf: string, beheer: boolean) {
  if (!/^[0-9a-f-]{36}$/i.test(bedrijf || '')) throw new Fout(400, 'Geen bedrijf opgegeven.');
  const auth = req.headers.get('authorization') || '';
  const u = createClient(SB_URL, SB_ANON, { global: { headers: { Authorization: auth } }, auth: { persistSession: false } });
  const { data, error } = await u.auth.getUser();
  if (error || !data.user) throw new Fout(401, 'Niet ingelogd.');
  const { data: ok } = await u.rpc(beheer ? 'is_bedrijfsbeheerder' : 'is_lid', { b: bedrijf });
  if (ok !== true) throw new Fout(403, beheer ? 'Alleen een bedrijfsbeheerder of de masterbeheerder kan dit.' : 'Je hoort niet bij dit bedrijf.');
  return data.user;
}

/* ---------- Microsoft-sleutel van het bedrijf (ververst zo nodig) ---------- */
async function koppeling(bedrijf: string) {
  const { data, error } = await admin.from('onedrive_koppeling').select('*').eq('bedrijf_id', bedrijf).maybeSingle();
  if (error) { console.error('koppeling lezen', error); throw new Fout(500, 'Database: ' + error.message); }
  return data;
}
async function token(bedrijf: string): Promise<string> {
  const k = await koppeling(bedrijf);
  if (!k) throw new Fout(409, 'Er is nog geen OneDrive gekoppeld.');
  if (k.access_token && k.verloopt && new Date(k.verloopt).getTime() > Date.now() + 60000) return k.access_token;
  const r = await fetch('https://login.microsoftonline.com/common/oauth2/v2.0/token', {
    method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ client_id: MS_ID, client_secret: MS_SECRET, grant_type: 'refresh_token', refresh_token: k.refresh_token, scope: SCOPE }),
  });
  const t = await r.json();
  if (!r.ok || !t.access_token) throw new Fout(409, 'De koppeling met OneDrive werkt niet meer. Laat een beheerder opnieuw koppelen.');
  await admin.from('onedrive_koppeling').update({
    access_token: t.access_token, refresh_token: t.refresh_token || k.refresh_token,
    verloopt: new Date(Date.now() + (t.expires_in || 3600) * 1000).toISOString(), bijgewerkt: new Date().toISOString(),
  }).eq('bedrijf_id', bedrijf);
  return t.access_token;
}
async function graph(tok: string, pad: string, init: RequestInit = {}) {
  const r = await fetch(pad.startsWith('http') ? pad : GRAPH + pad, { ...init, headers: { Authorization: 'Bearer ' + tok, ...(init.headers || {}) } });
  if (!r.ok) {
    let m = ''; try { m = (await r.json()).error?.message || ''; } catch { /* leeg */ }
    throw new Fout(r.status === 404 ? 404 : 502, 'OneDrive: ' + (m || r.status));
  }
  return r;
}
const enc = (s: string) => encodeURIComponent(s).replace(/'/g, '%27');
const id = (s: unknown) => { const v = String(s || ''); if (!/^[A-Za-z0-9!._\-]+$/.test(v)) throw new Fout(400, 'Ongeldige map.'); return v; };
const naamOk = (s: unknown) => String(s || '').replace(/[\\/:*?"<>|#%\u0000-\u001f]/g, ' ').replace(/\s+/g, ' ').trim().replace(/^\.+/, '').slice(0, 200);

/* map onder een ouder vinden of maken (nooit een bestaande map vervangen) */
async function submap(tok: string, driveId: string, ouder: string, naam: string): Promise<string> {
  const p = `/drives/${driveId}/items/${ouder}:/${enc(naam)}`;
  try { const r = await graph(tok, p); return (await r.json()).id; } catch (e) { if (!(e instanceof Fout) || e.status !== 404) throw e; }
  try {
    const r = await graph(tok, `/drives/${driveId}/items/${ouder}/children`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: naam, folder: {}, '@microsoft.graph.conflictBehavior': 'fail' }),
    });
    return (await r.json()).id;
  } catch { const r = await graph(tok, p); return (await r.json()).id; } // tegelijk gemaakt door een ander: opnieuw opzoeken
}

async function upload(req: Request) {
  const bedrijf = req.headers.get('x-bedrijf') || '';
  await gebruiker(req, bedrijf, false);
  const soort = req.headers.get('x-soort') || '';
  if (soort !== 'fotos' && soort !== 'documenten') throw new Fout(400, 'Onbekende soort.');
  const k = await koppeling(bedrijf);
  const doel = schouwenMap(k?.mappen);
  if (!doel) throw new Fout(409, "Er is nog geen map gekozen voor documenten en foto's.");
  const mapNaam = naamOk(decodeURIComponent(req.headers.get('x-map') || '')) || 'Schouw';
  const naam = naamOk(decodeURIComponent(req.headers.get('x-naam') || '')) || ('bestand-' + Date.now());
  const data = new Uint8Array(await req.arrayBuffer());
  if (!data.length) throw new Fout(400, 'Leeg bestand.');
  if (data.length > 60 * 1024 * 1024) throw new Fout(413, 'Bestand te groot.');
  const tok = await token(bedrijf);
  const driveId = id(doel.driveId), schouw = await submap(tok, driveId, id(doel.itemId), mapNaam);
  const map = soort === 'fotos' ? await submap(tok, driveId, schouw, "Foto's") : schouw;
  const type = req.headers.get('content-type') || 'application/octet-stream';
  let item;
  if (data.length <= 4 * 1024 * 1024) {
    const r = await graph(tok, `/drives/${driveId}/items/${map}:/${enc(naam)}:/content?@microsoft.graph.conflictBehavior=rename`,
      { method: 'PUT', headers: { 'Content-Type': type }, body: data });
    item = await r.json();
  } else { // groot bestand: in stukken (veelvoud van 320 KiB)
    const s = await graph(tok, `/drives/${driveId}/items/${map}:/${enc(naam)}:/createUploadSession`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ item: { '@microsoft.graph.conflictBehavior': 'rename' } }),
    });
    const url = (await s.json()).uploadUrl as string;
    const STUK = 320 * 1024 * 10;
    for (let i = 0; i < data.length; i += STUK) {
      const stuk = data.subarray(i, Math.min(i + STUK, data.length));
      const r = await fetch(url, { method: 'PUT', headers: { 'Content-Range': `bytes ${i}-${i + stuk.length - 1}/${data.length}` }, body: stuk });
      if (!r.ok && r.status !== 202) throw new Fout(502, 'OneDrive: uploaden mislukt (' + r.status + ')');
      if (r.status === 200 || r.status === 201) item = await r.json();
    }
  }
  return { ok: true, naam: item?.name || naam };
}

async function actie(req: Request, b: Record<string, unknown>) {
  const bedrijf = String(b.bedrijf || '');
  switch (b.actie) {
    case 'status': {
      await gebruiker(req, bedrijf, false);
      const k = await koppeling(bedrijf);
      const m = (k?.mappen || {}) as Record<string, { pad?: string }>;
      return { gekoppeld: !!k, account: k?.account || null,
        mappen: { schouwen: schouwenMap(m) ? { pad: (schouwenMap(m) as { pad?: string }).pad || '' } : null, paf: m.paf ? { pad: m.paf.pad || '' } : null } };
    }
    case 'start': {
      if (!MS_ID || !MS_SECRET) throw new Fout(500, 'MS_CLIENT_ID of MS_CLIENT_SECRET ontbreekt in de Secrets van Supabase.');
      const u = await gebruiker(req, bedrijf, true);
      const state = crypto.randomUUID() + crypto.randomUUID().replace(/-/g, '');
      await admin.from('onedrive_state').delete().lt('gemaakt', new Date(Date.now() - 3600000).toISOString());
      const { error } = await admin.from('onedrive_state').insert({ state, bedrijf_id: bedrijf, user_id: u.id });
      if (error) { console.error('state opslaan', error); throw new Fout(500, 'Kon het koppelen niet starten (database: ' + error.message + ').'); }
      const q = new URLSearchParams({ client_id: MS_ID, response_type: 'code', redirect_uri: REDIRECT, response_mode: 'query', scope: SCOPE, state, prompt: 'select_account' });
      return { url: 'https://login.microsoftonline.com/common/oauth2/v2.0/authorize?' + q };
    }
    case 'mappen': {
      await gebruiker(req, bedrijf, true);
      const tok = await token(bedrijf);
      if (!b.driveId) { // beginpunten: eigen OneDrive, gedeelde mappen, SharePoint-sites die je volgt
        const uit: { naam: string; driveId: string; itemId: string; soort: string }[] = [];
        const d = await (await graph(tok, '/me/drive?$select=id')).json();
        uit.push({ naam: 'Mijn OneDrive', driveId: d.id, itemId: 'root', soort: 'drive' });
        try {
          const s = await (await graph(tok, '/me/drive/sharedWithMe?$top=100')).json();
          for (const x of s.value || []) if (x.remoteItem?.folder) uit.push({ naam: x.name, driveId: x.remoteItem.parentReference.driveId, itemId: x.remoteItem.id, soort: 'gedeeld' });
        } catch { /* niet beschikbaar */ }
        try {
          const f = await (await graph(tok, '/me/followedSites?$select=id,displayName')).json();
          for (const site of (f.value || []).slice(0, 25)) {
            const dr = await (await graph(tok, `/sites/${site.id}/drives?$select=id,name`)).json();
            for (const x of dr.value || []) uit.push({ naam: `${site.displayName} › ${x.name}`, driveId: x.id, itemId: 'root', soort: 'sharepoint' });
          }
        } catch { /* persoonlijk account: geen SharePoint */ }
        return { items: uit };
      }
      const r = await graph(tok, `/drives/${id(b.driveId)}/items/${id(b.itemId)}/children?$select=id,name,folder&$top=500`);
      const items = ((await r.json()).value || []).filter((x: { folder?: unknown }) => x.folder)
        .map((x: { id: string; name: string }) => ({ naam: x.name, driveId: String(b.driveId), itemId: x.id, soort: 'map' }))
        .sort((x: { naam: string }, y: { naam: string }) => x.naam.localeCompare(y.naam, 'nl'));
      return { items };
    }
    case 'maakMap': {
      await gebruiker(req, bedrijf, true);
      const naam = naamOk(b.naam);
      if (!naam) throw new Fout(400, 'Geef de map een naam.');
      const tok = await token(bedrijf);
      const nieuw = await submap(tok, id(b.driveId), id(b.itemId), naam);
      return { naam, driveId: String(b.driveId), itemId: nieuw };
    }
    case 'kies': {
      await gebruiker(req, bedrijf, true);
      const soort = String(b.soort);
      if (!SOORTEN.includes(soort)) throw new Fout(400, 'Onbekende soort.');
      const k = await koppeling(bedrijf);
      if (!k) throw new Fout(409, 'Er is nog geen OneDrive gekoppeld.');
      const tok = await token(bedrijf); // controleren dat de map echt bestaat
      await graph(tok, `/drives/${id(b.driveId)}/items/${id(b.itemId)}?$select=id,folder`);
      const mappen: Record<string, unknown> = { ...(k.mappen || {}), [soort]: { driveId: String(b.driveId), itemId: String(b.itemId), pad: String(b.pad || '').slice(0, 300) } };
      if (soort === 'schouwen') { delete mappen.fotos; delete mappen.documenten; } // oude losse mappen opruimen
      await admin.from('onedrive_koppeling').update({ mappen, bijgewerkt: new Date().toISOString() }).eq('bedrijf_id', bedrijf);
      return { ok: true };
    }
    case 'ontkoppel': {
      await gebruiker(req, bedrijf, true);
      await admin.from('onedrive_koppeling').delete().eq('bedrijf_id', bedrijf);
      return { ok: true };
    }
    case 'pafLijst': {
      await gebruiker(req, bedrijf, false);
      const k = await koppeling(bedrijf);
      const m = k?.mappen?.paf;
      if (!m) return { items: [] };
      const tok = await token(bedrijf);
      const r = await graph(tok, `/drives/${id(m.driveId)}/items/${id(m.itemId)}/children?$select=id,name,file,lastModifiedDateTime,size&$top=500`);
      const items = ((await r.json()).value || [])
        .filter((x: { file?: unknown; name: string }) => x.file && /\.pdf$/i.test(x.name))
        .map((x: { id: string; name: string; lastModifiedDateTime: string; size: number }) => ({ naam: x.name, itemId: x.id, datum: x.lastModifiedDateTime, grootte: x.size }))
        .sort((x: { datum: string }, y: { datum: string }) => (y.datum || '').localeCompare(x.datum || ''));
      return { items };
    }
    default: throw new Fout(400, 'Onbekende actie.');
  }
}

async function pafHaal(req: Request, b: Record<string, unknown>) {
  const bedrijf = String(b.bedrijf || '');
  await gebruiker(req, bedrijf, false);
  const k = await koppeling(bedrijf);
  const m = k?.mappen?.paf;
  if (!m) throw new Fout(409, 'Er is geen PAF-map gekozen.');
  const tok = await token(bedrijf);
  const meta = await (await graph(tok, `/drives/${id(m.driveId)}/items/${id(b.itemId)}?$select=id,name,file,parentReference,size`)).json();
  // alleen pdf's die direct in de gekozen PAF-map staan
  if (!meta.file || meta.parentReference?.id !== m.itemId || !/\.pdf$/i.test(meta.name)) throw new Fout(403, 'Dit bestand staat niet in de PAF-map.');
  if (meta.size > 30 * 1024 * 1024) throw new Fout(413, 'Deze pdf is te groot.');
  const r = await graph(tok, `/drives/${id(m.driveId)}/items/${id(b.itemId)}/content`);
  return new Response(await r.arrayBuffer(), { headers: { ...cors(req), 'Content-Type': 'application/octet-stream', 'X-Naam': encodeURIComponent(meta.name), 'Access-Control-Expose-Headers': 'X-Naam' } });
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors(req) });
  if (req.method !== 'POST') return json(req, { fout: 'Alleen POST.' }, 405);
  try {
    if (req.headers.get('x-actie') === 'upload') return json(req, await upload(req));
    const b = await req.json().catch(() => ({}));
    if (b.actie === 'pafHaal') return await pafHaal(req, b);
    return json(req, await actie(req, b));
  } catch (e) {
    const status = e instanceof Fout ? e.status : 500;
    if (!(e instanceof Fout)) console.error(e);
    return json(req, { fout: e instanceof Fout ? e.message : 'Er ging iets mis bij OneDrive.' }, status);
  }
});
