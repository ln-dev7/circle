interface SearchResult {
   url: string;
   title: string;
   description?: string;
}

function text(value: unknown, limit: number) {
   if (typeof value !== 'string') return undefined;
   return value.trim().replace(/\s+/g, ' ').slice(0, limit) || undefined;
}

function parseResults(items: unknown[]): SearchResult[] {
   const results = new Map<string, SearchResult>();
   for (const item of items) {
      if (!item || typeof item !== 'object' || !('url' in item)) continue;
      if (typeof item.url !== 'string' || item.url.length > 2048 || !URL.canParse(item.url))
         continue;
      const url = new URL(item.url);
      if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password) continue;
      results.set(url.href, {
         url: url.href,
         title: ('title' in item && text(item.title, 180)) || url.hostname,
         description: 'description' in item ? text(item.description, 320) : undefined,
      });
      if (results.size === 5) break;
   }
   return [...results.values()];
}

export async function POST(request: Request) {
   if (request.headers.get('content-type')?.split(';')[0] !== 'application/json') {
      return new Response(null, { status: 415 });
   }
   const body = await request.json().catch(() => null);
   const query = typeof body?.query === 'string' && body.query.trim();
   if (!query || query.length > 256) return new Response(null, { status: 400 });

   try {
      // Forward only the explicit search query, never the draft or workspace context.
      const response = await fetch('https://api.context.dev/v1/search', {
         method: 'POST',
         headers: { 'Content-Type': 'application/json' },
         body: JSON.stringify({ query, limit: 5 }),
         cache: 'no-store',
         signal: AbortSignal.timeout(12000),
      });
      if (response.ok) {
         const { results } = await response.json();
         if (Array.isArray(results)) return Response.json({ results: parseResults(results) });
      }
   } catch {
      // Timeouts and malformed responses use the same retry flow in the dialog.
   }
   return new Response(null, { status: 502 });
}
