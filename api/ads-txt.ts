interface ApiRequest {
  method?: string;
}

interface ApiResponse {
  statusCode: number;
  setHeader: (name: string, value: string) => void;
  end: (chunk?: string) => void;
}

function normalizeAdsTxtPubId(raw: string): string {
  const trimmed = raw.trim();
  if (/^ca-pub-\d{16}$/.test(trimmed)) {
    return trimmed.replace(/^ca-/, '');
  }
  if (/^pub-\d{16}$/.test(trimmed)) {
    return trimmed;
  }
  return '';
}

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if ((req.method ?? 'GET').toUpperCase() !== 'GET') {
    res.statusCode = 405;
    res.setHeader('Allow', 'GET');
    res.end('Method Not Allowed');
    return;
  }

  const rawPublisherId =
    process.env.ADSENSE_PUBLISHER_ID ??
    process.env.VITE_ADSENSE_PUBLISHER_ID ??
    'ca-pub-7053398139042366';
  const pubId = normalizeAdsTxtPubId(rawPublisherId);

  res.setHeader('Content-Type', 'text/plain; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=3600');

  if (!pubId) {
    res.statusCode = 404;
    res.end('# ads.txt is not active until VITE_ADSENSE_PUBLISHER_ID is configured.\n');
    return;
  }

  res.statusCode = 200;
  res.end(`google.com, ${pubId}, DIRECT, f08c47fec0942fa0\n`);
}
