import { canPreview, normalizeLink } from '@/lib/issue-links';

function plainText(value: unknown, limit: number) {
   if (typeof value !== 'string') return undefined;
   return value.replace(/\s+/g, ' ').trim().slice(0, limit) || undefined;
}

export async function POST(request: Request) {
   if (!request.headers.get('content-type')?.startsWith('application/json')) {
      return new Response(null, { status: 415 });
   }
   const body = await request.json().catch(() => null);
   const url = typeof body?.url === 'string' && normalizeLink(body.url);
   if (!url || !canPreview(url)) return new Response(null, { status: 400 });

   try {
      // Anonymous scrape. Never forward workspace data, cookies or user credentials.
      const response = await fetch('https://api.context.dev/v1/web/scrape', {
         method: 'POST',
         headers: { 'Content-Type': 'application/json' },
         body: JSON.stringify({ url }),
         signal: AbortSignal.timeout(12000),
         cache: 'no-store',
      });
      if (!response.ok) return new Response(null, { status: 502 });

      const { metadata } = await response.json();
      const title = plainText(metadata?.title, 160);
      const description = plainText(metadata?.description, 320);
      if (title || description) return Response.json({ url, title, description });
   } catch {
      // The client still offers to attach the original URL.
   }
   return new Response(null, { status: 502 });
}
