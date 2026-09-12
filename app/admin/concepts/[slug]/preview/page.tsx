import { notFound, redirect } from 'next/navigation';
import { requireKnowledgeAdmin } from '@/lib/knowledge-auth';
import { KnowledgeError, listConceptRecords } from '@/lib/knowledge-store';
import { prisma } from '@/lib/prisma';
import ConceptReader from '@/app/components/knowledge/ConceptReader';
export const dynamic = 'force-dynamic';
export const metadata = { robots: { index: false, follow: false } };
export default async function Preview({ params }: { params: Promise<{ slug: string }> }) {
  try { await requireKnowledgeAdmin(); } catch (error) {
    if (error instanceof KnowledgeError && [401,403].includes(error.status)) redirect('/');
    throw error;
  }
  const { slug } = await params;
  const records = await listConceptRecords(prisma);
  const record = records.find(r => r.draft.slug === slug);
  if (!record) notFound();
  return <><p style={{padding:16,textAlign:'center'}}>下書きプレビュー / Draft preview / 草稿预览 · v{record.version}</p><ConceptReader concept={record.draft} catalog={records.filter(r=>!r.archived).map(r=>r.draft)}/></>;
}
