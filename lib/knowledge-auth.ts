import { auth } from '@clerk/nextjs/server';
import { prisma } from './prisma';
import { KnowledgeError } from './knowledge-store';
export async function requireKnowledgeAdmin() {
  const { userId } = await auth();
  if (!userId) throw new KnowledgeError('UNAUTHORIZED', 401);
  const user = await prisma.user.findUnique({ where: { clerkId: userId }, select: { role: true, id: true } });
  if (user?.role !== 'ADMIN') throw new KnowledgeError('FORBIDDEN', 403);
  return user;
}
