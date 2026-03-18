import { readFileSync } from 'fs';
import { join } from 'path';

export const config = { runtime: 'edge' };

export default async function handler(req) {
  const url = new URL(req.url);

  // Only handle root path
  if (url.pathname !== '/') {
    return new Response('Not found', { status: 404 });
  }

  const html = readFileSync(join(process.cwd(), 'index.html'), 'utf-8');

  const envScript = `<script>
  window.__ENV__ = {
    SUPABASE_URL: "${process.env.SUPABASE_URL || ''}",
    SUPABASE_ANON_KEY: "${process.env.SUPABASE_ANON_KEY || ''}"
  };
</script>`;

  const injected = html.replace('<script src="https://cdn.jsdelivr.net', `${envScript}\n  <script src="https://cdn.jsdelivr.net`);

  return new Response(injected, {
    headers: { 'Content-Type': 'text/html; charset=utf-8' },
  });
}
