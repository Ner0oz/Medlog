// services/http.ts
import { api } from './api';

export function toAbsoluteUrl(maybeRelative: string): string {
  if (/^https?:\/\//i.test(maybeRelative)) return maybeRelative;

  // strip trailing /api/v1 from baseURL to get the origin
  const base = (api.defaults?.baseURL ?? '').replace(/\/api\/v1\/?$/, '');
  // ensure leading slash
  const rel = maybeRelative.startsWith('/') ? maybeRelative : `/${maybeRelative}`;
  return `${base}${rel}`;
}
