import type { PrismaClient } from '@prisma/client';
import { dailyIndex, discoveryDay } from './discovery';

export async function dailyQuiz(db: PrismaClient, recentIds: string[], now = new Date()) {
  let where = { id: { notIn: recentIds }, translations: { some: {} } };
  let count = await db.quiz.count({ where });
  if (!count) {
    where = { id: { notIn: [] }, translations: { some: {} } };
    count = await db.quiz.count({ where });
  }
  if (!count) return null;
  return db.quiz.findFirst({ where, skip: dailyIndex(discoveryDay(now), count), orderBy: [{ createdAt: 'asc' }, { id: 'asc' }], select: { id: true, imageUrl: true, targetAge: true, translations: { select: { locale: true, title: true, imageUrl: true } } } });
}
