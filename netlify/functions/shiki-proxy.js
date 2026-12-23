export default async (req) => {
  // Вырезаем префикс /shiki-api из пути запроса
  const url = new URL(req.url);
  const apiPath = url.pathname.replace(/^\/shiki-api/, '/api');
  const targetUrl = `https://shikimori.one${apiPath}${url.search}`;

  // Подготавливаем тело запроса для POST (нужно для GraphQL)
  const body =
    req.method !== 'GET' && req.method !== 'HEAD'
      ? await req.text()
      : undefined;

  try {
    const response = await fetch(targetUrl, {
      method: req.method,
      headers: {
        'Content-Type': req.headers.get('content-type') || 'application/json',
        'User-Agent': 'DiaChankaApp/1.0', // Обязательный заголовок для Shikimori
      },
      body,
    });

    const data = await response.text();

    return new Response(data, {
      status: response.status,
      headers: {
        'Content-Type': response.headers.get('content-type') || 'application/json',
        'Access-Control-Allow-Origin': '*',
      },
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: err.message }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
};
