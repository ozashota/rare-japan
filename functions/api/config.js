/** Cloudflare Pages Function: only non-sensitive form configuration. */
export async function onRequestGet({ env }) {
  const enabled = Boolean(env.RESEND_API_KEY && env.RESEND_FROM && env.ENQUIRY_TO && env.TURNSTILE_SITE_KEY && env.TURNSTILE_SECRET_KEY);
  return new Response(JSON.stringify({ enabled, turnstileSiteKey: enabled ? env.TURNSTILE_SITE_KEY : null, ...(!enabled ? { missing: ['RESEND_API_KEY','RESEND_FROM','ENQUIRY_TO','TURNSTILE_SITE_KEY','TURNSTILE_SECRET_KEY'].filter(key => !env[key]) } : {}) }), {
    headers: {'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}
  });
}
