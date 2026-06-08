import React from 'react';
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Image,
  ScrollView,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import type { AppDisplayInfo } from './types';

interface OAuthModalProps {
  visible: boolean;
  mode?: 'oauth' | 'privacy';
  appInfo: AppDisplayInfo | null;
  loading: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function OAuthModal({
  visible,
  mode = 'oauth',
  appInfo,
  loading,
  onConfirm,
  onCancel,
}: OAuthModalProps) {
  const { t } = useTranslation();

  const privacyAgreement = appInfo?.extraInfo?.privacyAgreement;
  const privacyContent =
    privacyAgreement?.enabled && privacyAgreement.content ? privacyAgreement.content : '';
  const privacyTitle = privacyAgreement?.title?.trim() || t('web_game_privacy_title');
  const isPrivacyMode = mode === 'privacy';

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel}>
      <View style={styles.overlay}>
        <View style={styles.card}>
          {isPrivacyMode ? (
            <>
              <Text style={styles.privacyStandaloneTitle}>{privacyTitle}</Text>
              <ScrollView style={styles.privacyStandaloneScroll}>
                <Text style={styles.privacyContent}>{privacyContent}</Text>
              </ScrollView>
              <Text style={styles.privacyTip}>{t('web_game_privacy_tip')}</Text>
            </>
          ) : (
            <>
              <View style={styles.header}>
                {appInfo?.iconUrl ? (
                  <Image source={{ uri: appInfo.iconUrl }} style={styles.icon} />
                ) : (
                  <View style={styles.iconPlaceholder}>
                    <Text style={styles.iconPlaceholderText}>
                      {appInfo?.name?.charAt(0) ?? '?'}
                    </Text>
                  </View>
                )}
                <Text style={styles.appName}>{appInfo?.name ?? appInfo?.appId ?? '...'}</Text>
              </View>

              <Text style={styles.subtitle}>{t('web_game_oauth_subtitle')}</Text>
              {appInfo?.permissions && appInfo.permissions.length > 0 ? (
                appInfo.permissions.map((perm, idx) => (
                  <View key={idx} style={styles.permRow}>
                    <Text style={styles.bullet}>•</Text>
                    <Text style={styles.permText}>{perm}</Text>
                  </View>
                ))
              ) : (
                <View style={styles.permRow}>
                  <Text style={styles.bullet}>•</Text>
                  <Text style={styles.permText}>{t('web_game_oauth_perm_default')}</Text>
                </View>
              )}

              {appInfo?.description ? (
                <Text style={styles.description}>{appInfo.description}</Text>
              ) : null}

              <Text style={styles.tip}>{t('web_game_oauth_tip')}</Text>
            </>
          )}

          <View style={styles.actions}>
            <TouchableOpacity
              style={[styles.btn, styles.btnCancel]}
              onPress={onCancel}
              disabled={loading}
            >
              <Text style={styles.btnCancelText}>{t('colisting_general_btn_cancel')}</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.btn, styles.btnConfirm, loading && styles.btnDisabled]}
              onPress={onConfirm}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator color="#fff" size="small" />
              ) : (
                <Text style={styles.btnConfirmText}>
                  {isPrivacyMode ? t('web_game_privacy_confirm') : t('web_game_oauth_confirm')}
                </Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  card: {
    width: '85%',
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 8,
  },
  header: {
    alignItems: 'center',
    marginBottom: 16,
  },
  icon: {
    width: 64,
    height: 64,
    borderRadius: 14,
    marginBottom: 10,
  },
  iconPlaceholder: {
    width: 64,
    height: 64,
    borderRadius: 14,
    backgroundColor: '#4F46E5',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 10,
  },
  iconPlaceholderText: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#fff',
  },
  appName: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111',
  },
  subtitle: {
    fontSize: 14,
    color: '#666',
    marginBottom: 10,
  },
  permRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 6,
  },
  bullet: {
    fontSize: 14,
    color: '#4F46E5',
    marginRight: 6,
    lineHeight: 20,
  },
  permText: {
    fontSize: 14,
    color: '#333',
    flex: 1,
    lineHeight: 20,
  },
  description: {
    fontSize: 13,
    color: '#999',
    marginTop: 8,
    lineHeight: 18,
  },
  tip: {
    fontSize: 12,
    color: '#aaa',
    marginTop: 12,
    marginBottom: 20,
    lineHeight: 17,
  },
  privacyStandaloneTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111',
    textAlign: 'center',
    marginBottom: 14,
  },
  privacyStandaloneScroll: {
    maxHeight: 260,
    backgroundColor: '#F9FAFB',
    borderRadius: 10,
    padding: 12,
    marginBottom: 12,
  },
  privacyTip: {
    fontSize: 12,
    color: '#888',
    lineHeight: 17,
    marginBottom: 20,
  },
  privacyContent: {
    fontSize: 12,
    color: '#555',
    lineHeight: 18,
  },
  actions: {
    flexDirection: 'row',
    gap: 12,
  },
  btn: {
    flex: 1,
    height: 46,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  btnCancel: {
    backgroundColor: '#F3F4F6',
  },
  btnCancelText: {
    fontSize: 16,
    color: '#555',
    fontWeight: '600',
  },
  btnConfirm: {
    backgroundColor: '#4F46E5',
  },
  btnConfirmText: {
    fontSize: 16,
    color: '#fff',
    fontWeight: '600',
  },
  btnDisabled: {
    opacity: 0.6,
  },
});
