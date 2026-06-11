import type {
  OpenPlatformConfig,
  TransferAuthRequest,
  TransferAuthResult,
  TransferPrecheckResult,
} from './types';
import { buildOpenPlatformHeaders } from './openPlatformClient';

export class TransferClientError extends Error {
  constructor(
    public readonly statusCode: number,
    message: string,
  ) {
    super(message);
    this.name = 'TransferClientError';
  }
}

export interface TransferConfirmClientConfig {
  config: OpenPlatformConfig;
  getSession: () => string | Promise<string>;
}

export interface LegacyTransferConfirmClientConfig {
  endpoint: string;
  getAuthToken?: () => string | Promise<string>;
}

interface OpenTransferOrderResponse {
  appId: string;
  openId: string;
  outOrderNo: string;
  amount: string;
  asset: string;
  direction: 1 | 2;
  orderId?: string | number;
  status: 0 | 1 | 2;
  coreOrderId?: string | null;
  failReason?: string | null;
  auditStatus?: string | null;
}

function normalizeTransferResult(data: OpenTransferOrderResponse): TransferAuthResult {
  const rawAuditStatus = data.auditStatus ?? '';
  const auditStatus = (['wait', 'pass', 'refuse', ''].includes(rawAuditStatus)
    ? rawAuditStatus
    : '') as TransferAuthResult['auditStatus'];

  return {
    appId: data.appId,
    openId: data.openId,
    outOrderNo: data.outOrderNo,
    amount: data.amount,
    asset: data.asset,
    type: data.direction === 1 ? 'deposit' : 'withdraw',
    orderId: data.orderId != null ? String(data.orderId) : undefined,
    status: data.status,
    coreOrderId: data.coreOrderId ?? null,
    failReason: data.failReason ?? null,
    auditStatus,
  };
}

export async function fetchTransferPrecheckViaOpenPlatform(
  config: TransferConfirmClientConfig,
  request: TransferAuthRequest,
): Promise<TransferPrecheckResult> {
  const session = await Promise.resolve(config.getSession());
  const path = config.config.nativeTransferPrecheckPath ?? '/api/transfer/native/precheck';
  const url = `${config.config.baseUrl}${path}`;

  let response: Response;
  try {
    response = await fetch(url, {
      method: 'POST',
      headers: await buildOpenPlatformHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({
        type: request.type,
        appId: request.appId,
        openId: request.openId,
        outOrderNo: request.outOrderNo,
        amount: request.amount,
        asset: request.asset,
        session,
      }),
    });
  } catch (err) {
    throw new TransferClientError(0, `预检网络请求失败: ${(err as Error).message}`);
  }

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    const message = data?.message ?? `HTTP ${response.status}`;
    throw new TransferClientError(response.status, message);
  }

  if (typeof data?.coreBalance !== 'string' || typeof data?.canConfirm !== 'boolean') {
    throw new TransferClientError(500, '开放平台预检响应格式异常');
  }

  return data as TransferPrecheckResult;
}

export async function confirmTransferViaOpenPlatform(
  config: TransferConfirmClientConfig,
  request: TransferAuthRequest,
  verificationCode?: string,
): Promise<TransferAuthResult> {
  const session = await Promise.resolve(config.getSession());
  const path = config.config.nativeTransferConfirmPath ?? '/api/transfer/native/confirm';
  const url = `${config.config.baseUrl}${path}`;

  let response: Response;
  try {
    response = await fetch(url, {
      method: 'POST',
      headers: await buildOpenPlatformHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({
        type: request.type,
        appId: request.appId,
        openId: request.openId,
        outOrderNo: request.outOrderNo,
        amount: request.amount,
        asset: request.asset,
        session,
        ...(verificationCode ? { verificationType: 'totp_2fa', verificationCode } : {}),
      }),
    });
  } catch (err) {
    throw new TransferClientError(0, `网络请求失败: ${(err as Error).message}`);
  }

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    const message = data?.message ?? `HTTP ${response.status}`;
    throw new TransferClientError(response.status, message);
  }

  if (
    !data?.appId ||
    !data?.openId ||
    !data?.outOrderNo ||
    !data?.amount ||
    !data?.asset ||
    typeof data?.direction !== 'number' ||
    typeof data?.status !== 'number'
  ) {
    throw new TransferClientError(500, '开放平台响应缺少资金划转结果字段');
  }

  return normalizeTransferResult(data as OpenTransferOrderResponse);
}

export async function confirmTransferViaAppBackend(
  config: LegacyTransferConfirmClientConfig,
  request: TransferAuthRequest,
): Promise<TransferAuthResult> {
  const token = config.getAuthToken ? await Promise.resolve(config.getAuthToken()) : undefined;

  let response: Response;
  try {
    response = await fetch(config.endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify(request),
    });
  } catch (err) {
    throw new TransferClientError(0, `网络请求失败: ${(err as Error).message}`);
  }

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    const message = data?.message ?? `HTTP ${response.status}`;
    throw new TransferClientError(response.status, message);
  }

  if (
    !data?.appId ||
    !data?.openId ||
    !data?.outOrderNo ||
    !data?.amount ||
    !data?.asset ||
    !data?.type ||
    typeof data?.status !== 'number'
  ) {
    throw new TransferClientError(500, 'App 后端响应缺少资金划转结果字段');
  }

  return data as TransferAuthResult;
}
