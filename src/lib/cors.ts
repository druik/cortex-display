import { NextResponse } from 'next/server'

const ALLOWED_ORIGINS = new Set([
  'https://cortex-display.vercel.app',
  'https://prefrontal-swart.vercel.app',
])

export function isAllowedOrigin(origin: string | null): boolean {
  if (!origin) return true // Non-browser clients still require API authentication.
  if (ALLOWED_ORIGINS.has(origin)) return true
  if (process.env.NODE_ENV !== 'development') return false
  try {
    const url = new URL(origin)
    return url.origin === origin && ['http:', 'https:'].includes(url.protocol)
      && ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)
  } catch {
    return false
  }
}

export function corsHeaders(origin: string | null): HeadersInit {
  return {
    ...(origin && isAllowedOrigin(origin) ? { 'Access-Control-Allow-Origin': origin } : {}),
    'Vary': 'Origin',
    'Access-Control-Allow-Methods': 'GET, POST, PATCH, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, x-api-key',
    'Access-Control-Max-Age': '86400',
  }
}

export function handleCors(request: Request): NextResponse | null {
  const origin = request.headers.get('origin')
  if (!isAllowedOrigin(origin)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }
  return null
}

export function optionsResponse(request: Request): NextResponse {
  const error = handleCors(request)
  if (error) return error
  return new NextResponse(null, { status: 204, headers: corsHeaders(request.headers.get('origin')) })
}

