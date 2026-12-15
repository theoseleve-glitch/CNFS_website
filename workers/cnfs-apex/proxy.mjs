// Keep the public domain on the live CMS, including /admin and /api.
// The explicit root Wrangler config prevents Workers Builds from replacing
// this proxy with an automatically detected static website on the next push.
const ORIGIN = 'cnfs-website.pages.dev';

export default {
  async fetch(request) {
    const incoming = new URL(request.url);
    const upstream = new URL(incoming);
    upstream.protocol = 'https:';
    upstream.hostname = ORIGIN;
    upstream.port = '';

    // Preserve the request body, session cookie and admin CSRF header.
    const proxied = new Request(upstream, request);
    proxied.headers.set('X-Forwarded-Host', incoming.hostname);
    proxied.headers.set('X-Forwarded-Proto', incoming.protocol.slice(0, -1));

    // Following redirects here would send visitors to pages.dev mid-session.
    const response = await fetch(proxied, { redirect: 'manual' });
    const location = response.headers.get('Location');

    if (location && /^(?:https?:)?\/\//i.test(location)) {
      let destination;
      try {
        destination = new URL(location, upstream);
      } catch {
        return response;
      }

      if (destination.hostname === ORIGIN) {
        destination.protocol = incoming.protocol;
        destination.host = incoming.host;
        const headers = new Headers(response.headers);
        headers.set('Location', destination.toString());
        return new Response(response.body, {
          status: response.status,
          statusText: response.statusText,
          headers
        });
      }
    }

    return response;
  }
};
