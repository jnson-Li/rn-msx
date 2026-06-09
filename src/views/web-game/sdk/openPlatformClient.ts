import type {
  AppDisplayInfo,
  AuthorizeRequest,
  AuthorizeResponse,
  OpenPlatformConfig,
  PrivacyAgreementRequest,
  PrivacyAgreementStatus,
} from './types';
import AsyncStorage from '@react-native-async-storage/async-storage';

import { getDeviceInfo } from '@/utils/device-info';

export class OpenPlatformError extends Error {
  constructor(
    public readonly statusCode: number,
    message: string,
  ) {
    super(message);
    this.name = 'OpenPlatformError';
  }
}

type OpenPlatformHeaders = Record<string, string>;

export async function getLanguageId(): Promise<string> {
  try {
    const rawLanguage = await AsyncStorage.getItem('language');
    const language = rawLanguage ? JSON.parse(rawLanguage) : { id: 'en' };
    return language?.id || 'en';
  } catch {
    return 'en';
  }
}

export async function buildOpenPlatformHeaders(
  headers: OpenPlatformHeaders = {},
): Promise<OpenPlatformHeaders> {
  return {
    ...getDeviceInfo(),
    'my-stonks-lang': await getLanguageId(),
    ...headers,
  };
}

export async function fetchAuthorizeCode(
  config: OpenPlatformConfig,
  request: AuthorizeRequest,
): Promise<AuthorizeResponse> {
  const path = config.authorizePath ?? '/oauth/authorize';
  const url = `${config.baseUrl}${path}`;

  const body: AuthorizeRequest = {
    appId: request.appId,
    session: request.session,
    ...(request.redirectUri ? { redirectUri: request.redirectUri } : {}),
  };

  let response: Response;
  try {
    response = await fetch(url, {
      method: 'POST',
      headers: await buildOpenPlatformHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify(body),
    });
  } catch (err) {
    throw new OpenPlatformError(0, `网络请求失败: ${(err as Error).message}`);
  }

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    const message = data?.message ?? `HTTP ${response.status}`;
    throw new OpenPlatformError(response.status, message);
  }

  if (!data?.code) {
    throw new OpenPlatformError(500, '开放平台响应缺少 code 字段');
  }

  return {
    code: data.code,
    ...(typeof data.autoLogin === 'boolean' ? { autoLogin: data.autoLogin } : {}),
  };
}

export async function fetchAppDetail(
  config: OpenPlatformConfig,
  appId: string,
): Promise<AppDisplayInfo> {
  const path = config.appDetailPath ?? '/apps';
  const url = `${config.baseUrl}${path}/${encodeURIComponent(appId)}`;

  let response: Response;
  try {
    response = await fetch(url, {
      method: 'GET',
      headers: await buildOpenPlatformHeaders({ Accept: 'application/json' }),
    });
  } catch (err) {
    throw new OpenPlatformError(0, `网络请求失败: ${(err as Error).message}`);
  }

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    const message = data?.message ?? `HTTP ${response.status}`;
    throw new OpenPlatformError(response.status, message);
  }

  if (!data?.appId || !data?.name) {
    throw new OpenPlatformError(500, '开放平台响应缺少 App 详情字段');
  }

  return {
    appId: data.appId,
    name: data.name,
    iconUrl: data.iconUrl ?? undefined,
    description: data.description ?? undefined,
    extraInfo: data.extraInfo ?? null,
  };
}

async function postPrivacyAgreement(
  config: OpenPlatformConfig,
  request: PrivacyAgreementRequest,
  action: 'status' | 'agree',
): Promise<PrivacyAgreementStatus> {
  const path = config.privacyAgreementPath ?? '/apps';
  const url = `${config.baseUrl}${path}/${encodeURIComponent(request.appId)}/privacy-agreement/${action}`;

  let response: Response;
  try {
    response = await fetch(url, {
      method: 'POST',
      headers: await buildOpenPlatformHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({ session: request.session }),
    });
  } catch (err) {
    throw new OpenPlatformError(0, `网络请求失败: ${(err as Error).message}`);
  }

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    const message = data?.message ?? `HTTP ${response.status}`;
    throw new OpenPlatformError(response.status, message);
  }

  if (!data?.appId || typeof data.enabled !== 'boolean' || typeof data.agreed !== 'boolean') {
    throw new OpenPlatformError(500, '开放平台响应缺少隐私协议状态字段');
  }

  return {
    appId: data.appId,
    enabled: data.enabled,
    agreed: data.agreed,
    ...(typeof data.title === 'string' ? { title: data.title } : {}),
    ...(typeof data.content === 'string' ? { content: data.content } : {}),
    ...(typeof data.contentHash === 'string' ? { contentHash: data.contentHash } : {}),
  };
}

export function fetchPrivacyAgreementStatus(
  config: OpenPlatformConfig,
  request: PrivacyAgreementRequest,
): Promise<PrivacyAgreementStatus> {
  return postPrivacyAgreement(config, request, 'status');
}

export function agreePrivacyAgreement(
  config: OpenPlatformConfig,
  request: PrivacyAgreementRequest,
): Promise<PrivacyAgreementStatus> {
  return postPrivacyAgreement(config, request, 'agree');
}
