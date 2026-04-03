/**
 * 美国、香港 IP 限制提示
 */
import { useEffect, useState } from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { useSelector } from 'react-redux'
import { useTranslation } from 'react-i18next'

import { Button, ButtonText } from '@/components/ui/button'
import { Modal, ModalBackdrop, ModalContent, ModalBody, ModalFooter } from '@/components/ui/modal'
import { fetchIpRestrictionModalSwitch } from '@/api/ip-restriction-modal'
import {
    proportionalFontScale,
    proportionalScale,
    proportionalVerticalScale,
} from '@/utils/size-matters'

const RESTRICTED = ['US', 'HK']

const styles = StyleSheet.create({
    modalTitle: {
        fontSize: proportionalFontScale(16),
        lineHeight: proportionalVerticalScale(17),
    },
    modalParagraph: {
        marginTop: proportionalVerticalScale(16),
        fontSize: proportionalFontScale(14),
        textAlign: 'left',
    },
    modalButton: {
        height: proportionalVerticalScale(48),
        borderRadius: proportionalScale(8),
        paddingHorizontal: proportionalScale(16),
    },
    modalButtonText: {
        fontSize: proportionalFontScale(16),
        lineHeight: proportionalVerticalScale(17),
    },
})

export default function IpRestrictionModal() {
    const { t } = useTranslation()
    const countryCode = useSelector((s) => s.appFlags.regionCountryCode)
    const detail = useSelector((s) => s.appFlags.regionLocationDetail)
    const [dismissed, setDismissed] = useState(false)
    /** null：接口未返回；true/false：远端开关 */
    const [remoteSwitchOn, setRemoteSwitchOn] = useState(null)

    useEffect(() => {
        let cancelled = false
        fetchIpRestrictionModalSwitch()
            .then((on) => {
                if (!cancelled) setRemoteSwitchOn(Boolean(on))
            })
            .catch(() => {
                if (!cancelled) setRemoteSwitchOn(false)
            })
        return () => {
            cancelled = true
        }
    }, [])

    const code = countryCode ? String(countryCode).trim().toUpperCase() : ''
    const restricted = RESTRICTED.includes(code)
    const ip = typeof detail?.ip === 'string' && detail.ip ? detail.ip : undefined

    const shouldShow = remoteSwitchOn === true && restricted && !dismissed

    useEffect(() => {
        if (!restricted) setDismissed(false)
    }, [restricted])

    useEffect(() => {
        if (remoteSwitchOn === false) setDismissed(false)
    }, [remoteSwitchOn])

    const close = () => setDismissed(true)

    return (
        <Modal isOpen={shouldShow} onClose={close}>
            <ModalBackdrop className="bg-[rgba(0,0,0,0.60)]" />
            <ModalContent
                style={{ padding: 0 }}
                className="bg-[--color-background-window]  border-0 rounded-[20px]"
            >
                <ModalBody className="px-[24px]">
                    <View style={{ marginTop: proportionalVerticalScale(22) }}>
                        <Text
                            className="text-[--color-text] text-center text-[16px] font-[500]"
                            style={styles.modalTitle}
                        >
                            {t('ip_restriction_title')}
                        </Text>
                        <Text
                            className="text-[--color-text] mt-4 leading-normal font-[400]"
                            style={styles.modalParagraph}
                        >
                            {ip
                                ? t('ip_restriction_body_with_ip', { ip })
                                : t('ip_restriction_body_no_ip')}
                        </Text>
                    </View>
                </ModalBody>
                <ModalFooter>
                    <Button
                        className="w-full h-12 rounded-lg border-t border-[--color-border-line]  bg-[transparent] items-center justify-center"
                        style={styles.modalButton}
                        onPress={close}
                    >
                        <ButtonText
                            className="text-[--color-text] font-[500]"
                            style={styles.modalButtonText}
                        >
                            {t('ip_restriction_confirm')}
                        </ButtonText>
                    </Button>
                </ModalFooter>
            </ModalContent>
        </Modal>
    )
}
