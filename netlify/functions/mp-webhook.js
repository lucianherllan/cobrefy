// Recebe aviso do Mercado Pago e baixa a cobranca quando aprovado.
const { createClient } = require("@supabase/supabase-js");
exports.handler = async (event) => {
  const body = JSON.parse(event.body || "{}");
  const paymentId = body?.data?.id;
  if (!paymentId) return { statusCode: 200, body: "ok" };
  const supa = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);
  const { data: integs } = await supa.from("integracoes_mercadopago").select("*");
  for (const integ of integs || []) {
    const r = await fetch(`https://api.mercadopago.com/v1/payments/${paymentId}`, {
      headers: { Authorization: `Bearer ${integ.access_token}` },
    });
    if (!r.ok) continue;
    const pay = await r.json();
    if (pay.status === "approved" && pay.external_reference) {
      await supa.from("cobrancas").update({ status: "paga", mp_payment_id: String(pay.id), pago_em: new Date().toISOString() })
        .eq("id", pay.external_reference).eq("empresa_id", integ.empresa_id);
    }
    break;
  }
  return { statusCode: 200, body: "ok" };
};
