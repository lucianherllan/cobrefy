// Cria preferencia de pagamento (Pix, boleto, cartao) na conta MP da empresa.
const { createClient } = require("@supabase/supabase-js");
exports.handler = async (event) => {
  if (event.httpMethod !== "POST") return { statusCode: 405, body: "POST" };
  const { cobranca_id } = JSON.parse(event.body || "{}");
  const supa = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);
  const { data: cob } = await supa.from("cobrancas").select("*, empresas(nome)").eq("id", cobranca_id).single();
  if (!cob) return { statusCode: 404, body: JSON.stringify({error:"Cobranca nao encontrada na nuvem"}) };
  const { data: integ } = await supa.from("integracoes_mercadopago").select("*").eq("empresa_id", cob.empresa_id).single();
  if (!integ) return { statusCode: 409, body: JSON.stringify({error:"Empresa sem Mercado Pago conectado"}) };
  const r = await fetch("https://api.mercadopago.com/checkout/preferences", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${integ.access_token}` },
    body: JSON.stringify({
      items: [{ title: cob.descricao || `Cobranca ${cob.empresas.nome}`, quantity: 1, currency_id: "BRL", unit_price: cob.valor_centavos / 100 }],
      external_reference: cob.id,
      notification_url: `${process.env.APP_URL}/api/mp-webhook`,
      back_urls: { success: `${process.env.APP_URL}/?pago=1` },
      auto_return: "approved",
    }),
  });
  const pref = await r.json();
  if (!r.ok) return { statusCode: 502, body: JSON.stringify({error:"Falha Mercado Pago",detalhe:pref}) };
  await supa.from("cobrancas").update({ mp_preference_id: pref.id, link_pagamento: pref.init_point }).eq("id", cob.id);
  return { statusCode: 200, body: JSON.stringify({ link: pref.init_point }) };
};
