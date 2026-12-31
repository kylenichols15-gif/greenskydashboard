import { NextRequest } from 'next/server'
import { isConfigured, safeNext } from '@/lib/auth'

// Plain HTML on purpose: a React page would load the root layout's JS chunks, which contain the
// dashboard data. This page must work with zero /_next requests.

const esc = (s: string) =>
  s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!)

export function GET(req: NextRequest) {
  const next = safeNext(req.nextUrl.searchParams.get('next'))
  const error = !isConfigured('dashboard')
    ? 'Login is not set up for this site: DASHBOARD_PASSWORD is missing.'
    : req.nextUrl.searchParams.has('error') ? 'Incorrect password. Try again.' : ''

  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>Sign in · GreenSky Dental</title>
<style>
*{box-sizing:border-box}
body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;padding:16px;background:#dde6f2;color:#0f172a;font-family:Inter,system-ui,-apple-system,"Segoe UI",sans-serif}
main{width:100%;max-width:384px}
header{text-align:center;margin-bottom:32px}
.logo{width:56px;height:56px;margin:0 auto 16px;border-radius:12px;background:#2563eb;color:#fff;font-size:20px;font-weight:700;display:flex;align-items:center;justify-content:center}
h1{margin:0;font-size:24px}
header p,footer{color:#64748b;font-size:14px;margin:4px 0 0}
form{background:#fff;border:1px solid #d1dce9;border-radius:12px;padding:24px;display:flex;flex-direction:column;gap:16px}
label{color:#64748b;font-size:12px;font-weight:500;text-transform:uppercase;letter-spacing:.05em}
input{display:block;width:100%;margin-top:6px;padding:10px 16px;font-size:16px;color:#0f172a;background:#f1f5fb;border:1px solid #d1dce9;border-radius:8px}
input:focus-visible,button:focus-visible{outline:2px solid #2563eb;outline-offset:2px}
button{padding:10px;font-size:14px;font-weight:600;color:#fff;background:#2563eb;border:0;border-radius:8px;cursor:pointer}
button:hover{background:#1d4ed8}
.error{margin:0;padding:8px 12px;font-size:14px;color:#b91c1c;background:#fef2f2;border:1px solid #fecaca;border-radius:8px}
footer{text-align:center;font-size:12px;margin-top:24px}
</style>
</head>
<body>
<main>
<header><div class="logo">GS</div><h1>GreenSky Dental</h1><p>Operations Dashboard</p></header>
<form method="post" action="/api/auth">
<input type="hidden" name="next" value="${esc(next)}">
<label>Password<input type="password" name="password" autocomplete="current-password" autofocus required></label>
${error ? `<p class="error" role="alert">${esc(error)}</p>` : ''}
<button type="submit">Sign In</button>
</form>
<footer>GreenSky Dental DSO · Elizabethtown, KY</footer>
</main>
</body>
</html>`
  return new Response(html, {
    headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' },
  })
}
