export async function onRequestGet(): Promise<Response> {
  return new Response(
    JSON.stringify({ status: 'ok', service: 'nexusedia-website' }),
    {
      headers: {
        'Content-Type': 'application/json',
        'Cache-Control': 'no-store',
      },
    },
  );
}
