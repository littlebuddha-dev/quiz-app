import { NextResponse, type NextRequest } from 'next/server';
import { requireKnowledgeAdmin } from '@/lib/knowledge-auth';
import { KnowledgeError } from '@/lib/knowledge-store';
import { knowledgeResponse } from '@/lib/knowledge-response';
import { storeImageBuffer } from '@/lib/image-storage';
export async function POST(req: NextRequest) {
  try {
    await requireKnowledgeAdmin();
    const form = await req.formData();
    const file = form.get('file');
    if (!(file instanceof File) || file.size > 8 * 1024 * 1024 || !file.size) throw new KnowledgeError('IMAGE_SIZE', 422);
    const buffer = Buffer.from(await file.arrayBuffer());
    const mime = buffer.subarray(0, 8).equals(Buffer.from([137,80,78,71,13,10,26,10])) ? 'image/png' : buffer[0]===255 && buffer[1]===216 && buffer[2]===255 ? 'image/jpeg' : buffer.toString('ascii',0,4)==='RIFF' && buffer.toString('ascii',8,12)==='WEBP' ? 'image/webp' : null;
    if (!mime) throw new KnowledgeError('IMAGE_FORMAT', 422);
    const stored = await storeImageBuffer(buffer, mime);
    return NextResponse.json({ imageUrl: stored.publicPath });
  } catch (error) { return knowledgeResponse(error); }
}
