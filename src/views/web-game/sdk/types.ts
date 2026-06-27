/**
 * App SDK 类型定义
 * 用于交易所 App（React Native）接入开放平台 OAuth 授权与资金划转授权流程
 */

import type { TransferAuthModalThemeMode } from './transferAuthModalTheme';

export type { TransferAuthModalThemeMode };

export interface OAuthRequest {
  appId: string;
  redirectUri?: string;
}

export interface TransferAuthRequest {
  type: 'deposit' | 'withdraw';
  appId: string;
  openId: string;
  outOrderNo: string;
  amount: string;
  asset: string;
  displayName?: string;
  extra?: Record<string, unknown>;
}

export interface OAuthSuccessResult {
  code: string;
  autoLogin?: boolean;
}

export interface OAuthCancelResult {
  reason?: string;
}

export interface OAuthErrorResult {
  message: string;
  code?: number;
}

export interface TransferAuthResult {
  appId: string;
  openId: string;
  outOrderNo: string;
  amount: string;
  asset: string;
  type: 'deposit' | 'withdraw';
  orderId?: string;
  /** 0=处理中，1=成功，2=失败 */
  status: 0 | 1 | 2;
  coreOrderId?: string | null;
  failReason?: string | null;
  /** 主平台审核状态："wait"=待审，"pass"=通过，"refuse"=拒绝，""=不适用 */
  auditStatus?: 'wait' | 'pass' | 'refuse' | '';
}

export interface TransferCancelResult {
  outOrderNo?: string;
  reason?: string;
}

export interface TransferErrorResult {
  outOrderNo?: string;
  message: string;
  code?: number;
}

export type BridgeMessage =
  | { type: 'requestOAuth'; payload: OAuthRequest }
  | { type: 'requestTransferAuth'; payload: TransferAuthRequest };

export interface AuthorizeRequest {
  appId: string;
  session: string;
  redirectUri?: string;
}

export interface AuthorizeResponse {
  code: string;
  autoLogin?: boolean;
}

export interface PrivacyAgreementRequest {
  appId: string;
  session: string;
}

export interface PrivacyAgreementStatus {
  appId: string;
  enabled: boolean;
  agreed: boolean;
  title?: string;
  content?: string;
  contentHash?: string;
}

export interface OpenPlatformConfig {
  baseUrl: string;
  authorizePath?: string;
  appDetailPath?: string;
  /** 隐私协议接口路径前缀，默认 /apps */
  privacyAgreementPath?: string;
  nativeTransferPrecheckPath?: string;
  nativeTransferConfirmPath?: string;
}

export interface SecurityVerificationInfo {
  required: boolean;
  verificationType: string;
  safeWindowBlocked: boolean;
  blockedReason: string;
}

export interface TransferPrecheckResult {
  coreBalance: string;
  securityVerification: SecurityVerificationInfo;
  canConfirm: boolean;
  blockReason?: string;
}

export interface AppExtraInfo {
  autoLogin?: boolean;
  privacyAgreement?: {
    enabled: boolean;
    title?: string;
    content?: string;
  };
  displayName?: string;
  /** 网页授权域名，多个用英文逗号分隔 */
  webAuthDomain?: string;
  /** 划转弹窗 / H5 主题：dark | light（在 preferAppTheme 为 false 时，优先级高于路由参数 theme） */
  theme?: string;
  /** true 时以 App 用户主题为准；未配置时回退客户端 PREFER_APP_THEME */
  preferAppTheme?: boolean;
  /** H5 游戏首页地址（约定字段，优先级：webUrl > uri > homeUrl > h5Url） */
  webUrl?: string;
  uri?: string;
  homeUrl?: string;
  h5Url?: string;
  notifyUrl?: string;
  [key: string]: unknown;
}

export interface AppDisplayInfo {
  appId: string;
  name: string;
  description?: string;
  iconUrl?: string;
  permissions?: string[];
  extraInfo?: AppExtraInfo | null;
}

export interface TransferDisplayInfo {
  title: string;
  subtitle?: string;
  riskTips?: string[];
  confirmText?: string;
  cancelText?: string;
}

export type ConfirmTransferAuth = (
  request: TransferAuthRequest,
  verificationCode?: string,
) => Promise<TransferAuthResult>;

export type PrecheckTransferAuth = (
  request: TransferAuthRequest,
) => Promise<TransferPrecheckResult>;

export interface UseOAuthOptions {
  config: OpenPlatformConfig;
  getSession: () => string | Promise<string>;
  getAppInfo?: (appId: string) => AppDisplayInfo | Promise<AppDisplayInfo>;
  onCancel?: () => void;
}

export interface UseTransferAuthOptions {
  appInfo?: AppDisplayInfo | null;
  precheckTransfer?: PrecheckTransferAuth;
  confirmTransfer: ConfirmTransferAuth;
  getTransferDisplayInfo?: (
    request: TransferAuthRequest,
  ) => TransferDisplayInfo | Promise<TransferDisplayInfo>;
  theme?: TransferAuthModalThemeMode;
}
