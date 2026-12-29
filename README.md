# Cobrefy

Sistema de cobrança automática por e-mail e SMS, com mensagens humanas da Sofy, chave Pix pelo celular da empresa e integração Mercado Pago (Pix, boleto e cartão) com baixa automática.

## Arquitetura real
- Site: Netlify
- Login e banco: Supabase (Auth + Postgres + RLS)
- Pagamentos: Mercado Pago OAuth por empresa + Checkout + Webhook
- E-mail: Resend
- SMS: Zenvia ou Twilio
- Agendador: Netlify Scheduled Functions / cron chamando /api/dispatch

## Variáveis de ambiente (Netlify, nunca no código)
SUPABASE_URL
SUPABASE_SERVICE_ROLE_KEY
MERCADOPAGO_CLIENT_ID
MERCADOPAGO_CLIENT_SECRET
MERCADOPAGO_REDIRECT_URI
RESEND_API_KEY
EMAIL_FROM
ZENVIA_API_TOKEN
SMS_FROM
CRON_SECRET
APP_URL

<!-- deploy env -->
