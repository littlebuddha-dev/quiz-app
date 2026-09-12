import { redirect } from 'next/navigation';
import { requireKnowledgeAdmin } from '@/lib/knowledge-auth';
import { KnowledgeError, listConceptRecords } from '@/lib/knowledge-store';
import { prisma } from '@/lib/prisma';
import ConceptAdmin from './ConceptAdmin';
export const dynamic = 'force-dynamic';
export default async function ConceptAdminPage() {
  try { await requireKnowledgeAdmin(); } catch (error) {
    if (error instanceof KnowledgeError && [401, 403].includes(error.status)) redirect('/');
    throw error;
  }
  return <ConceptAdmin initialRecords={await listConceptRecords(prisma)}/>;
}
