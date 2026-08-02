import { NextRequest, NextResponse } from 'next/server';

export async function POST(req: NextRequest) {
  let body: { email: string; password: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid request body' }, { status: 400 });
  }

  let backendRes: Response;
  try {
    backendRes = await fetch('http://localhost:3000/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
  } catch {
    return NextResponse.json({ error: 'Backend service unavailable' }, { status: 503 });
  }

  if (!backendRes.ok) {
    const errData = await backendRes.json().catch(() => ({})) as Record<string, unknown>;
    const errorObj = errData?.error as Record<string, unknown> | undefined;
    const msg = (errorObj?.message as string) || 'Invalid credentials';
    return NextResponse.json({ error: msg }, { status: 401 });
  }

  const result = await backendRes.json() as {
    success: boolean;
    data: {
      token: string;
      user: { id: string; email: string; firstName: string; lastName: string; role: string };
      tenant: { id: string; name: string; slug: string };
    };
  };

  const { token, user, tenant } = result.data;

  // Session payload stored as JSON in a cookie (readable by server components)
  const session = { user, tenant };

  const response = NextResponse.json({ ok: true });

  // token cookie — forwarded to Rust backend by the browser
  response.cookies.set('token', token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 60 * 60 * 8, // 8 hours
    path: '/',
  });

  // session cookie — read by (app)/layout.tsx to build the React context
  response.cookies.set('session', encodeURIComponent(JSON.stringify(session)), {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 60 * 60 * 8,
    path: '/',
  });

  return response;
}
