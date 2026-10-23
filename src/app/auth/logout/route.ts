import { NextResponse } from 'next/server';

/**
 * Handles clearing session cookies on the customer app origin during logout.
 */
export async function POST() {
  const response = NextResponse.json({ success: true });
  response.cookies.delete('mg_session');
  response.cookies.delete('__Host-mg_session');
  return response;
}
