export interface IssueLink {
   url: string;
   title?: string;
   description?: string;
}

export function normalizeLink(input: string): string | null {
   if (input.length > 2048 || !/^https?:\/\//i.test(input.trim())) return null;
   try {
      const url = new URL(input);
      if (url.username || url.password || url.href.length > 2048) return null;
      return url.href;
   } catch {
      return null;
   }
}

// Keep local addresses and URLs that commonly contain tokens out of preview requests.
export function canPreview(input: string): boolean {
   const href = normalizeLink(input);
   if (!href || /[?#]/.test(href)) return false;
   const { hostname, port } = new URL(href);
   return (
      !port &&
      /^(?:[a-z0-9-]+\.)+[a-z][a-z0-9-]+$/.test(hostname) &&
      !/\.(localhost|local|internal|lan|home|arpa|onion|test|invalid|example)$/.test(hostname)
   );
}
