// Envia e-mails automaticos da Sofy conforme a regua, via Resend.
const { createClient } = require("@supabase/supabase-js");

function diasEntre(a, b) { return Math.round((b - a) / 86400000); }
function deveEnviar(diff) {
  if ([-3, -1, 0, 1, 3, 7, 15].includes(diff)) return true;
  if (diff > 15 && (diff - 15) % 7 === 0) return true;
  return false;
}
function fmtValor(c) { return (c / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" }); }
function fmtData(iso) { const [y, m, d] = iso.split("-"); return d + "/" + m; }

exports.handler = async () => {
  const agora = new Date(new Date().toLocaleString("en-US", { timeZone: "America/Sao_Paulo" }));
  const hora = agora.getHours(), diaSemana = agora.getDay();
  if (diaSemana === 0 || hora < 8 || hora >= 20) return { statusCode: 200, body: "fora do horario" };
  if (!process.env.RESEND_API_KEY) return { statusCode: 200, body: "sem RESEND_API_KEY" };

  const supa = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);
  const hoje = new Date(agora.getFullYear(), agora.getMonth(), agora.getDate());
  const { data: cobs } = await supa.from("cobrancas").select("*, empresas(nome, celular_pix)")
    .eq("status", "pendente").not("cliente_email", "is", null);
  let enviados = 0;
  for (const c of cobs || []) {
    if (!c.cliente_email || (c.canais && c.canais.email === false)) continue;
    const venc = new Date(c.vencimento + "T12:00:00");
    const diff = diasEntre(new Date(venc.getFullYear(), venc.getMonth(), venc.getDate()), hoje);
    if (!deveEnviar(diff)) continue;
    const inicioDia = hoje.toISOString();
    const { data: ja } = await supa.from("envios").select("id").eq("cobranca_id", c.id)
      .eq("canal", "email").gte("criado_em", inicioDia).limit(1);
    if (ja && ja.length) continue;
    const empresa = c.empresas ? c.empresas.nome : "empresa";
    const pix = c.empresas ? c.empresas.celular_pix : "";
    const primeiro = (c.cliente_nome || "").split(" ")[0];
    const quando = diff < 0 ? "que vence em " + fmtData(c.vencimento)
      : diff === 0 ? "que vence hoje, " + fmtData(c.vencimento)
      : "vencida em " + fmtData(c.vencimento);
    let texto = "Olá, " + primeiro + "! Tudo bem? 😊 Sou a Sofy, da Cobrefy. Passando para lembrar da sua cobrança de "
      + fmtValor(c.valor_centavos) + " referente à " + empresa + ", " + quando + ". Posso te ajudar a regularizar? Se já pagou, me avisa por aqui! 💚";
    if (pix) texto += "\n\nPara pagar, a chave Pix é o celular da " + empresa + ": " + pix + ".";
    if (c.link_pagamento) texto += "\n\nOu pague pelo link: " + c.link_pagamento;
    const r = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: "Bearer " + process.env.RESEND_API_KEY },
      body: JSON.stringify({
        from: process.env.EMAIL_FROM || "Sofy da Cobrefy <onboarding@resend.dev>",
        to: [c.cliente_email],
        subject: "Lembrete de cobrança da " + empresa,
        text: texto,
      }),
    });
    const resp = await r.json().catch(() => ({}));
    await supa.from("envios").insert({
      cobranca_id: c.id, canal: "email", destino: c.cliente_email, mensagem: texto,
      status: r.ok ? "enviado" : "erro", provedor_id: resp.id || null,
      erro: r.ok ? null : JSON.stringify(resp).slice(0, 300),
    });
    if (r.ok) enviados++;
  }
  return { statusCode: 200, body: "enviados: " + enviados };
};

exports.config = { schedule: "0 11-23 * * 1-6" };
