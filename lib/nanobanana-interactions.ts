import type { InlineImageData } from './nanobanana';

type ImageContent = { type?: string; data?: string; mime_type?: string };
type ImageInteraction = {
  output_image?: ImageContent;
  steps?: Array<{ type?: string; content?: ImageContent[] }>;
};

// REST responses expose execution steps; SDK responses also provide output_image.
export function extractInteractionImage(response: ImageInteraction): InlineImageData | null {
  const images = (response.steps || [])
    .filter(step => step.type === 'model_output')
    .flatMap(step => step.content || [])
    .filter(content => content.type === 'image');
  const image = response.output_image || images.at(-1);
  if (!image?.data || !image.mime_type?.startsWith('image/')) return null;
  return { data: image.data, mimeType: image.mime_type };
}

export async function generateNanobananaInteraction(
  apiKey: string,
  model: string,
  prompt: string,
  sourceImage?: InlineImageData,
): Promise<InlineImageData | null> {
  const input: Array<{ type: string; text?: string; data?: string; mime_type?: string }> = [
    { type: 'text', text: prompt },
  ];
  if (sourceImage) input.push({ type: 'image', data: sourceImage.data, mime_type: sourceImage.mimeType });
  const response = await fetch('https://generativelanguage.googleapis.com/v1beta/interactions', {
    method: 'POST',
    headers: { 'x-goog-api-key': apiKey, 'Content-Type': 'application/json' },
    signal: AbortSignal.timeout(120_000),
    body: JSON.stringify({
      model,
      input,
      store: false,
      response_format: { type: 'image', mime_type: 'image/jpeg', image_size: '1K' },
    }),
  });
  // Preserve HTTP status for the existing provider fallback policy; never log credentials or response bodies.
  if (!response.ok) throw Object.assign(new Error('Nano Banana image generation failed'), { status: response.status });
  return extractInteractionImage(await response.json());
}
