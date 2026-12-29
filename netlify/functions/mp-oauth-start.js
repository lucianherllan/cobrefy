// Redireciona a empresa para autorizar o Cobrefy na conta Mercado Pago dela.
exports.handler = async (event) => {
  const empresaId = event.queryStringParameters?.empresa_id;
  if (!empresaId) return { statusCode: 400, body: "empresa_id obrigatorio" };
  const params = new URLSearchParams({
    client_id: process.env.MERCADOPAGO_CLIENT_ID,
    response_type: "code",
    platform_id: "mp",
    redirect_uri: process.env.MERCADOPAGO_REDIRECT_URI,
    state: empresaId,
  });
  return { statusCode: 302, headers: { Location: `https://auth.mercadopago.com.br/authorization?${params}` } };
};
