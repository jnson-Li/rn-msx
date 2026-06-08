import { useState, useCallback, useRef } from 'react';
import type { RefObject } from 'react';
import type WebView from 'react-native-webview';
import { useTranslation } from 'react-i18next';

import {
  parseBridgeMessage,
  makeSuccessScript,
  makeCancelScript,
  makeErrorScript,
} from './OAuthBridge';
import { fetchAuthorizeCode, OpenPlatformError } from './openPlatformClient';
import type { OAuthRequest, AppDisplayInfo, UseOAuthOptions } from './types';
import { getWebAuthDomain, validateUrlAgainstWebAuthDomain } from './webAuthDomain';

interface ModalState {
  visible: boolean;
  appInfo: AppDisplayInfo | null;
  loading: boolean;
}

interface UseOAuthReturn {
  handleBridgeMessage: (rawData: string, webViewRef: RefObject<WebView | null>) => void;
  modalProps: {
    visible: boolean;
    appInfo: AppDisplayInfo | null;
    loading: boolean;
    onConfirm: () => void;
    onCancel: () => void;
  };
}

export function useOAuth({
  config,
  getSession,
  getAppInfo,
  onCancel,
}: UseOAuthOptions): UseOAuthReturn {
  const { t } = useTranslation();
  const [modal, setModal] = useState<ModalState>({
    visible: false,
    appInfo: null,
    loading: false,
  });

  const pendingRef = useRef<{
    request: OAuthRequest;
    webViewRef: RefObject<WebView | null>;
  } | null>(null);

  const closeModal = useCallback(() => {
    setModal({ visible: false, appInfo: null, loading: false });
    pendingRef.current = null;
  }, []);

  const rejectOAuth = useCallback(
    (webViewRef: RefObject<WebView | null>, message: string) => {
      closeModal();
      webViewRef.current?.injectJavaScript(makeErrorScript({ message, code: 403 }));
    },
    [closeModal],
  );

  const validateRedirectUri = useCallback(
    (
      request: OAuthRequest,
      webViewRef: RefObject<WebView | null>,
      webAuthDomain?: string,
    ): boolean => {
      if (!request.redirectUri) return true;
      const check = validateUrlAgainstWebAuthDomain(request.redirectUri, webAuthDomain);
      if (!check.ok) {
        const message =
          check.code === 'invalid_url'
            ? t('web_game_invalid_url')
            : t('web_game_domain_unauthorized', { hostname: check.hostname ?? '' });
        rejectOAuth(webViewRef, message);
        return false;
      }
      return true;
    },
    [rejectOAuth, t],
  );

  const authorizeAndCallback = useCallback(
    async (pending: { request: OAuthRequest; webViewRef: RefObject<WebView | null> }) => {
      try {
        const session = await Promise.resolve(getSession());
        const { code, autoLogin } = await fetchAuthorizeCode(config, {
          appId: pending.request.appId,
          session,
          redirectUri: pending.request.redirectUri,
        });

        closeModal();
        pending.webViewRef.current?.injectJavaScript(makeSuccessScript({ code, autoLogin }));
      } catch (err) {
        setModal((prev: ModalState) => ({ ...prev, loading: false }));

        const message =
          err instanceof OpenPlatformError
            ? err.message
            : (err as Error).message ?? t('web_game_oauth_failed');
        const statusCode = err instanceof OpenPlatformError ? err.statusCode : 0;

        closeModal();
        pending.webViewRef.current?.injectJavaScript(
          makeErrorScript({ message, code: statusCode }),
        );
      }
    },
    [config, getSession, closeModal, t],
  );

  const proceedWithAppInfo = useCallback(
    (
      request: OAuthRequest,
      webViewRef: RefObject<WebView | null>,
      info: AppDisplayInfo,
    ) => {
      const webAuthDomain = getWebAuthDomain(info.extraInfo);
      if (!validateRedirectUri(request, webViewRef, webAuthDomain)) return;

      const autoLogin =
        typeof info.extraInfo?.autoLogin === 'boolean' ? info.extraInfo.autoLogin : true;

      if (autoLogin) {
        setModal({ visible: false, appInfo: null, loading: false });
        authorizeAndCallback({ request, webViewRef });
        return;
      }

      setModal({ visible: true, appInfo: info, loading: false });
    },
    [authorizeAndCallback, validateRedirectUri],
  );

  const handleBridgeMessage = useCallback(
    (rawData: string, webViewRef: RefObject<WebView | null>) => {
      const msg = parseBridgeMessage(rawData);
      if (!msg || msg.type !== 'requestOAuth') return;

      const request = msg.payload;
      pendingRef.current = { request, webViewRef };

      const defaultInfo: AppDisplayInfo = {
        appId: request.appId,
        name: request.appId,
        permissions: [t('web_game_oauth_perm_default')],
      };

      if (getAppInfo) {
        Promise.resolve(getAppInfo(request.appId))
          .then((info) => {
            proceedWithAppInfo(request, webViewRef, info);
          })
          .catch(() => {
            if (request.redirectUri) {
              rejectOAuth(webViewRef, t('web_game_oauth_config_load_failed'));
              return;
            }
            authorizeAndCallback({ request, webViewRef });
          });
        return;
      }

      setModal({ visible: true, appInfo: defaultInfo, loading: false });
    },
    [getAppInfo, authorizeAndCallback, proceedWithAppInfo, rejectOAuth, t],
  );

  const handleConfirm = useCallback(async () => {
    const pending = pendingRef.current;
    if (!pending) return;
    setModal((prev: ModalState) => ({ ...prev, loading: true }));
    await authorizeAndCallback(pending);
  }, [authorizeAndCallback]);

  const handleCancel = useCallback(() => {
    const pending = pendingRef.current;
    closeModal();
    pending?.webViewRef.current?.injectJavaScript(makeCancelScript());
    onCancel?.();
  }, [closeModal, onCancel]);

  return {
    handleBridgeMessage,
    modalProps: {
      visible: modal.visible,
      appInfo: modal.appInfo,
      loading: modal.loading,
      onConfirm: handleConfirm,
      onCancel: handleCancel,
    },
  };
}
