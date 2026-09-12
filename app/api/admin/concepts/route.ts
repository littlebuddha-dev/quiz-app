import { knowledgeResponse } from '@/lib/knowledge-response';
import { NextResponse, type NextRequest } from 'next/server';
import { revalidatePath } from 'next/cache';
import { prisma } from '@/lib/prisma';
import { requireKnowledgeAdmin } from '@/lib/knowledge-auth';
import { KnowledgeError, listConceptRecords, writeConcept, type SaveCommand } from '@/lib/knowledge-store';
export async function GET(req: NextRequest) {
  try {
    await requireKnowledgeAdmin();
    if (req.nextUrl.searchParams.has('quizzes')) {
      const q = (req.nextUrl.searchParams.get('q') ?? '').slice(0, 200);
      const quizzes = await prisma.quiz.findMany({ where: q ? { OR: [{ id: q }, { translations: { some: { title: { contains: q } } } }] } : {}, select: { id: true, translations: { select: { locale: true, title: true } } }, take: 50, orderBy: { createdAt: 'desc' } });
      return NextResponse.json({ quizzes });
    }
    const records = await listConceptRecords(prisma);
    if (req.nextUrl.searchParams.has('export')) return new NextResponse(JSON.stringify({ format: 'cue-concepts-v1', exportedAt: new Date().toISOString(), records }, null, 2), { headers: { 'Content-Type': 'application/json', 'Content-Disposition': 'attachment; filename="cue-concepts.json"', 'Cache-Control': 'no-store' } });
    return NextResponse.json({ records }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) { return knowledgeResponse(error); }
}
export async function POST(req: NextRequest) {
  try {
    const user = await requireKnowledgeAdmin();
    const raw = await req.text();
    if (raw.length > 250000) throw new KnowledgeError('DOCUMENT_TOO_LARGE', 413);
    const body = JSON.parse(raw) as SaveCommand;
    const record = await writeConcept(prisma, body, user.id);
    revalidatePath('/'); revalidatePath(`/concepts/${record.draft.slug}`); revalidatePath('/sitemap.xml');
    return NextResponse.json({ record });
  } catch (error) { return knowledgeResponse(error); }
}
