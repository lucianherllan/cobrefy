// Troca o code por access_token da empresa e salva no Supabase (service role).
const { createClient } = require("@supabase/supabase-js");
exports.handler = async (event) => {
  const { code, state: empresaId } = event.queryStringParameters || {};
  if (!code || !empresaId) return { statusCode: 400, body: "code/state ausentes" };
  const r = await fetch("https://api.mercadopago.com/oauth/token", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      client_id: process.env.MERCADOPAGO_CLIENT_ID,
      client_secret: process.env.MERCADOPAGO_CLIENT_SECRET,
      grant_type: "authorization_code", code,
      redirect_uri: process.env.MERCADOPAGO_REDIRECT_URI,
    }),
  });
  const tok = await r.json();
  if (!r.ok) return { statusCode: 502, body: "Falha OAuth Mercado Pago" };
  const supa = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);
  await supa.from("integracoes_mercadopago").upsert({
    empresa_id: empresaId, mp_user_id: String(tok.user_id),
    access_token: tok.access_token, refresh_token: tok.refresh_token,
    expira_em: new Date(Date.now() + tok.expires_in * 1000).toISOString(),
  });
  return { statusCode: 302, headers: { Location: `${process.env.APP_URL}/?mp=conectado` } };
};
