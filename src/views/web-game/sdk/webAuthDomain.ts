/**
 * 网页授权域名校验
 *
 * 与开放平台 App extraInfo.webAuthDomain 约定一致：
 * 多个域名用英文逗号分隔，例如 "game.example.com,h5.example.com"
 */

export type WebAuthDomainErrorCode = 'invalid_url' | 'domain_unauthorized';

export type WebAuthDomainCheckResult =
  | { ok: true }
  | { ok: false; code: WebAuthDomainErrorCode; hostname?: string };

export function parseWebAuthDomains(raw?: string | null): string[] {
  if (!raw || typeof raw !== 'string') return [];
  return raw
    .split(',')
    .map((d) => d.trim().toLowerCase())
    .filter(Boolean);
}

export function extractHostname(url: string): string | null {
  try {
    return new URL(url).hostname.toLowerCase();
  } catch {
    return null;
  }
}

export function isHostnameAllowed(hostname: string, allowedDomains: string[]): boolean {
  if (allowedDomains.length === 0) return true;
  const host = hostname.toLowerCase();
  return allowedDomains.some((domain) => host === domain || host.endsWith(`.${domain}`));
}

export function validateUrlAgainstWebAuthDomain(
  url: string,
  webAuthDomain?: string | null,
): WebAuthDomainCheckResult {
  const allowed = parseWebAuthDomains(webAuthDomain);
  if (allowed.length === 0) return { ok: true };

  const hostname = extractHostname(url);
  if (!hostname) {
    return { ok: false, code: 'invalid_url' };
  }

  if (!isHostnameAllowed(hostname, allowed)) {
    return { ok: false, code: 'domain_unauthorized', hostname };
  }

  return { ok: true };
}

export function getWebAuthDomain(extraInfo?: Record<string, unknown> | null): string | undefined {
  const value = extraInfo?.webAuthDomain;
  return typeof value === 'string' && value.trim() ? value.trim() : undefined;
}
