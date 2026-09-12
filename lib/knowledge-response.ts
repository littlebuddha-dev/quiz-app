import { NextResponse } from 'next/server';
import { KnowledgeError } from './knowledge-store';
export function knowledgeResponse(error: unknown) {
  if (error instanceof KnowledgeError) return NextResponse.json({ error: error.code, issues: error.issues }, { status: error.status });
  if (error instanceof SyntaxError) return NextResponse.json({ error: 'BAD_JSON' }, { status: 400 });
  const code = (error as { code?: string })?.code;
  if (['P2002', 'P2034', 'P1008', 'P2028'].includes(code ?? '')) return NextResponse.json({ error: 'CONFLICT' }, { status: 409 });
  console.error('Concept operation failed', error);
  return NextResponse.json({ error: 'SERVER_ERROR' }, { status: 500 });
}
