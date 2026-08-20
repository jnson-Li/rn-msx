import { useCallback, useEffect, useRef, useState } from 'react';
import type { RefObject } from 'react';
import type WebView from 'react-native-webview';
import { useTranslation } from 'react-i18next';

import {
  makeTransferCancelScript,
  makeTransferErrorScript,
  makeTransferSuccessScript,
  parseBridgeMessage,
} from './OAuthBridge';
import type {
  TransferAuthModalThemeMode,
  TransferAuthRequest,
  TransferDisplayInfo,
  TransferPrecheckResult,
  UseTransferAuthOptions,
} from './types';

interface ModalState {
  visible: boolean;
  request: TransferAuthRequest | null;
  displayInfo: TransferDisplayInfo | null;
  precheckLoading: boolean;
  loading: boolean;
  precheckResult: TransferPrecheckResult | null;
  verificationCode: string;
  errorMessage: string;
}

interface UseTransferAuthReturn {
  handleBridgeMessage: (rawData: string, webViewRef: RefObject<WebView | null>) => void;
  modalProps: {
    visible: boolean;
    appInfo: UseTransferAuthOptions['appInfo'];
    request: TransferAuthRequest | null;
    displayInfo: TransferDisplayInfo | null;
    precheckLoading: boolean;
    loading: boolean;
    precheckResult: TransferPrecheckResult | null;
    verificationCode: string;
    errorMessage: string;
    onVerificationCodeChange: (code: string) => void;
    onConfirm: () => void;
    onCancel: () => void;
    onDismissComplete: () => void;
    theme: TransferAuthModalThemeMode;
  };
}

const TRANSFER_AUTH_DEBOUNCE_MS = 1000;

function getTransferRequestDebounceKey(request: TransferAuthRequest): string {
  return [
    request.type,
    request.appId,
    request.openId,
    request.amount,
    request.asset,
  ].join(':');
}

export function useTransferAuth({
  appInfo,
  precheckTransfer,
  confirmTransfer,
  getTransferDisplayInfo,
  theme = 'dark',
}: UseTransferAuthOptions): UseTransferAuthReturn {
  const { t } = useTranslation();

  const defaultDisplayInfo = useCallback(
    (request: TransferAuthRequest): TransferDisplayInfo => {
      const isDeposit = request.type === 'deposit';
      const appName = appInfo?.extraInfo?.displayName ?? request.appId;
      return {
        title: t('web_game_confirm_transfer'),
        subtitle: appName ?? t('web_game_transfer_subtitle'),
        confirmText: t('web_game_transfer_subtitle'),
        riskTips: isDeposit
          ? [t('web_game_deposit_risk_1', { appName }), t('web_game_deposit_risk_2')]
          : [t('web_game_withdraw_risk_1', { appName }), t('web_game_withdraw_risk_2')],
      };
    },
    [appInfo?.extraInfo?.displayName, t],
  );

  const [modal, setModal] = useState<ModalState>({
    visible: false,
    request: null,
    displayInfo: null,
    precheckLoading: false,
    loading: false,
    precheckResult: null,
    verificationCode: '',
    errorMessage: '',
  });

  const pendingRef = useRef<{
    request: TransferAuthRequest;
    webViewRef: RefObject<WebView | null>;
  } | null>(null);
  const modalLifecycleRef = useRef(false);
  const lastRequestRef = useRef<{ key: string; timestamp: number } | null>(null);
  const autoSubmittedOrderRef = useRef<string | null>(null);

  const closeModal = useCallback(() => {
    autoSubmittedOrderRef.current = null;
    // 先关弹层，request 等动画结束再清，避免关闭过程中画出没有金额的空弹窗
    setModal((prev: ModalState) => ({
      ...prev,
      visible: false,
      precheckLoading: false,
      loading: false,
    }));
    pendingRef.current = null;
  }, []);

  const handleBridgeMessage = useCallback(
    (rawData: string, webViewRef: RefObject<WebView | null>) => {
      const msg = parseBridgeMessage(rawData);
      if (!msg || msg.type !== 'requestTransferAuth') return;

      const request = msg.payload;
      const now = Date.now();
      const debounceKey = getTransferRequestDebounceKey(request);
      const lastRequest = lastRequestRef.current;
      const duplicateInDebounceWindow =
        lastRequest?.key === debounceKey &&
        now - lastRequest.timestamp < TRANSFER_AUTH_DEBOUNCE_MS;
      if (pendingRef.current || modalLifecycleRef.current || duplicateInDebounceWindow) {
        webViewRef.current?.injectJavaScript(
          makeTransferErrorScript({
            outOrderNo: request.outOrderNo,
            message: t('web_game_transfer_duplicate_request', {
              defaultValue: 'Transfer authorization is already in progress',
            }),
            code: 429,
          }),
        );
        return;
      }

      lastRequestRef.current = { key: debounceKey, timestamp: now };
      modalLifecycleRef.current = true;
      pendingRef.current = { request, webViewRef };

      const initialDisplayInfo = defaultDisplayInfo(request);
      if (precheckTransfer) {
        setModal({
          visible: true,
          request,
          displayInfo: initialDisplayInfo,
          precheckLoading: true,
          loading: false,
          precheckResult: null,
          verificationCode: '',
          errorMessage: '',
        });

        precheckTransfer(request)
          .then((result) => {
            setModal((prev: ModalState) =>
              prev.visible && prev.request?.outOrderNo === request.outOrderNo
                ? { ...prev, precheckLoading: false, precheckResult: result }
                : prev,
            );
          })
          .catch((err: unknown) => {
            const message = (err as Error).message ?? t('web_game_transfer_precheck_failed');
            closeModal();
            webViewRef.current?.injectJavaScript(
              makeTransferErrorScript({
                outOrderNo: request.outOrderNo,
                message,
                code: 0,
              }),
            );
          });
      } else {
        setModal({
          visible: true,
          request,
          displayInfo: initialDisplayInfo,
          precheckLoading: false,
          loading: false,
          precheckResult: null,
          verificationCode: '',
          errorMessage: '',
        });
      }

      if (getTransferDisplayInfo) {
        Promise.resolve(getTransferDisplayInfo(request))
          .then((info) => {
            setModal((prev: ModalState) =>
              prev.visible && prev.request?.outOrderNo === request.outOrderNo
                ? { ...prev, displayInfo: { ...initialDisplayInfo, ...info } }
                : prev,
            );
          })
          .catch(() => {
            // 加载失败时保留默认信息，不阻断用户确认
          });
      }
    },
    [precheckTransfer, getTransferDisplayInfo, closeModal, defaultDisplayInfo, t],
  );

  const handleVerificationCodeChange = useCallback((code: string) => {
    setModal((prev: ModalState) => ({ ...prev, verificationCode: code, errorMessage: '' }));
  }, []);

  const handleConfirm = useCallback(async () => {
    const pending = pendingRef.current;
    if (!pending) return;

    if (modal.precheckResult && !modal.precheckResult.canConfirm) return;

    setModal((prev: ModalState) => ({ ...prev, loading: true, errorMessage: '' }));

    try {
      const result = await confirmTransfer(pending.request, modal.verificationCode || undefined);

      if (result.status === 2) {
        setModal((prev: ModalState) => ({
          ...prev,
          loading: false,
          errorMessage: result.failReason ?? t('web_game_transfer_failed'),
        }));
        return;
      }

      pending.webViewRef.current?.injectJavaScript(makeTransferSuccessScript(result));
      closeModal();
    } catch (err) {
      const message = (err as Error).message ?? t('web_game_transfer_failed_retry');
      setModal((prev: ModalState) => ({ ...prev, loading: false, errorMessage: message }));
    }
  }, [confirmTransfer, closeModal, modal, t]);

  const handleConfirmRef = useRef(handleConfirm);
  handleConfirmRef.current = handleConfirm;

  // 提现预检结束后自动走确认，提交条件仍由 handleConfirm 判断
  useEffect(() => {
    const request = modal.request;
    if (!modal.visible || request?.type !== 'withdraw' || modal.precheckLoading) {
      return;
    }
    if (autoSubmittedOrderRef.current === request.outOrderNo) return;
    autoSubmittedOrderRef.current = request.outOrderNo;
    void handleConfirmRef.current();
  }, [modal.visible, modal.request, modal.precheckLoading]);

  const handleCancel = useCallback(() => {
    const pending = pendingRef.current;
    closeModal();
    pending?.webViewRef.current?.injectJavaScript(
      makeTransferCancelScript({
        outOrderNo: pending.request.outOrderNo,
        reason: 'user_cancelled',
      }),
    );
  }, [closeModal]);

  const handleDismissComplete = useCallback(() => {
    modalLifecycleRef.current = false;
    pendingRef.current = null;
    setModal({
      visible: false,
      request: null,
      displayInfo: null,
      precheckLoading: false,
      loading: false,
      precheckResult: null,
      verificationCode: '',
      errorMessage: '',
    });
  }, []);

  return {
    handleBridgeMessage,
    modalProps: {
      visible: modal.visible,
      appInfo,
      request: modal.request,
      displayInfo: modal.displayInfo,
      precheckLoading: modal.precheckLoading,
      loading: modal.loading,
      precheckResult: modal.precheckResult,
      verificationCode: modal.verificationCode,
      errorMessage: modal.errorMessage,
      onVerificationCodeChange: handleVerificationCodeChange,
      onConfirm: handleConfirm,
      onCancel: handleCancel,
      onDismissComplete: handleDismissComplete,
      theme,
    },
  };
}
