'use client'
import React from 'react'
import { Keyboard, Modal as RNModal, Platform, Pressable, ScrollView, View } from 'react-native'
import { tva } from '@gluestack-ui/nativewind-utils/tva'
import type { VariantProps } from '@gluestack-ui/nativewind-utils'

const modalRootStyle = tva({
    base: 'flex-1 justify-center items-center px-4',
    variants: {
        size: {
            xs: '',
            sm: '',
            md: '',
            lg: '',
            full: '',
        },
    },
})

const modalBackdropStyle = tva({
    base: 'bg-[rgba(0,0,0,0.60)]',
})

const modalContentStyle = tva({
    base: 'bg-background-0 rounded-[20px] overflow-hidden bg-[--modal-bg-color] border-0 border-outline-100 shadow-hard-2 pt-6',
    variants: {
        size: {
            xs: 'w-[60%] max-w-[360px]',
            sm: 'w-[70%] max-w-[420px]',
            md: 'w-[80%] max-w-[510px]',
            lg: 'w-[90%] max-w-[640px]',
            xl: 'w-[100%] max-w-[640px]',
            full: 'w-full h-full rounded-none',
        },
    },
})

const modalBodyStyle = tva({
    base: 'mt-2 mb-6',
})

const modalCloseButtonStyle = tva({
    base: 'group/modal-close-button z-10 rounded',
})

const modalHeaderStyle = tva({
    base: 'justify-between items-center flex-row',
})

const modalFooterStyle = tva({
    base: 'flex-row justify-end items-center gap-2',
})

const absoluteFillStyle = {
    position: 'absolute' as const,
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
}

type ModalSize = 'xs' | 'sm' | 'md' | 'lg' | 'full'

type ModalContextValue = {
    closeOnOverlayClick: boolean
    onClose?: () => void
    size: ModalSize
}

const ModalContext = React.createContext<ModalContextValue>({
    closeOnOverlayClick: true,
    onClose: undefined,
    size: 'md',
})

type IModalProps = React.PropsWithChildren<
    {
        isOpen?: boolean
        onClose?: () => void
        closeOnOverlayClick?: boolean
        avoidKeyboard?: boolean
        isKeyboardDismissable?: boolean
        useRNModal?: boolean
        className?: string
        style?: React.ComponentProps<typeof View>['style']
        transparent?: boolean
        statusBarTranslucent?: boolean
        animationType?: React.ComponentProps<typeof RNModal>['animationType']
        onRequestClose?: () => void
    } & VariantProps<typeof modalRootStyle>
>

type IModalBackdropProps = React.ComponentProps<typeof Pressable> &
    VariantProps<typeof modalBackdropStyle> & { className?: string }

type IModalContentProps = React.ComponentProps<typeof View> &
    VariantProps<typeof modalContentStyle> & { className?: string }

type IModalHeaderProps = React.ComponentProps<typeof View> &
    VariantProps<typeof modalHeaderStyle> & { className?: string }

type IModalBodyProps = React.ComponentProps<typeof ScrollView> &
    VariantProps<typeof modalBodyStyle> & { className?: string }

type IModalFooterProps = React.ComponentProps<typeof View> &
    VariantProps<typeof modalFooterStyle> & { className?: string }

type IModalCloseButtonProps = React.ComponentProps<typeof Pressable> &
    VariantProps<typeof modalCloseButtonStyle> & { className?: string }

const Modal = React.forwardRef<React.ComponentRef<typeof RNModal>, IModalProps>(
    (
        {
            children,
            isOpen = false,
            onClose,
            onRequestClose,
            closeOnOverlayClick = true,
            avoidKeyboard,
            isKeyboardDismissable = true,
            className,
            style,
            size = 'lg',
            transparent = true,
            statusBarTranslucent = true,
            animationType = 'fade',
        },
        ref,
    ) => {
        const [androidKeyboardHeight, setAndroidKeyboardHeight] = React.useState(0)

        React.useEffect(() => {
            if (!avoidKeyboard || Platform.OS !== 'android' || !isOpen) {
                setAndroidKeyboardHeight(0)
                return
            }

            const showSubscription = Keyboard.addListener('keyboardDidShow', (event) => {
                setAndroidKeyboardHeight(event.endCoordinates?.height ?? 0)
            })
            const hideSubscription = Keyboard.addListener('keyboardDidHide', () => {
                setAndroidKeyboardHeight(0)
            })

            return () => {
                showSubscription.remove()
                hideSubscription.remove()
            }
        }, [avoidKeyboard, isOpen])

        const handleRequestClose = React.useCallback(() => {
            if (!isKeyboardDismissable) {
                return
            }
            onRequestClose?.()
            onClose?.()
        }, [isKeyboardDismissable, onClose, onRequestClose])

        if (!isOpen) {
            return null
        }

        return (
            <RNModal
                ref={ref}
                transparent={transparent}
                visible={isOpen}
                animationType={animationType}
                statusBarTranslucent={statusBarTranslucent}
                onRequestClose={handleRequestClose}
            >
                <ModalContext.Provider value={{ closeOnOverlayClick, onClose, size }}>
                    <View
                        className={modalRootStyle({ size, class: className })}
                        style={[
                            style,
                            avoidKeyboard && Platform.OS === 'android' && androidKeyboardHeight > 0
                                ? { paddingBottom: androidKeyboardHeight }
                                : undefined,
                        ]}
                    >
                        {children}
                    </View>
                </ModalContext.Provider>
            </RNModal>
        )
    },
)

const ModalBackdrop = React.forwardRef<React.ComponentRef<typeof Pressable>, IModalBackdropProps>(
    function ModalBackdrop({ className, onPress, style, ...props }, ref) {
        const { closeOnOverlayClick, onClose } = React.useContext(ModalContext)

        const handlePress = React.useCallback(
            (event: Parameters<NonNullable<typeof onPress>>[0]) => {
                onPress?.(event)
                if (closeOnOverlayClick) {
                    onClose?.()
                }
            },
            [closeOnOverlayClick, onClose, onPress],
        )

        const resolvedStyle =
            typeof style === 'function'
                ? (state: Parameters<NonNullable<typeof style>>[0]) => [
                      absoluteFillStyle,
                      style(state),
                  ]
                : [absoluteFillStyle, style]

        return (
            <Pressable
                ref={ref}
                {...props}
                onPress={handlePress}
                className={modalBackdropStyle({ class: className })}
                style={resolvedStyle}
            />
        )
    },
)

const ModalContent = React.forwardRef<React.ComponentRef<typeof View>, IModalContentProps>(
    function ModalContent({ className, size, style, ...props }, ref) {
        const context = React.useContext(ModalContext)
        const resolvedSize = size ?? context.size

        return (
            <View
                ref={ref}
                {...props}
                className={modalContentStyle({
                    size: resolvedSize,
                    class: className,
                })}
                style={style}
                pointerEvents="auto"
            />
        )
    },
)

const ModalHeader = React.forwardRef<React.ComponentRef<typeof View>, IModalHeaderProps>(
    function ModalHeader({ className, ...props }, ref) {
        return (
            <View
                ref={ref}
                {...props}
                className={modalHeaderStyle({
                    class: className,
                })}
            />
        )
    },
)

const ModalBody = React.forwardRef<React.ComponentRef<typeof ScrollView>, IModalBodyProps>(
    function ModalBody({ className, keyboardShouldPersistTaps = 'handled', ...props }, ref) {
        return (
            <ScrollView
                ref={ref}
                {...props}
                keyboardShouldPersistTaps={keyboardShouldPersistTaps}
                className={modalBodyStyle({
                    class: className,
                })}
            />
        )
    },
)

const ModalFooter = React.forwardRef<React.ComponentRef<typeof View>, IModalFooterProps>(
    function ModalFooter({ className, ...props }, ref) {
        return (
            <View
                ref={ref}
                {...props}
                className={modalFooterStyle({
                    class: className,
                })}
            />
        )
    },
)

const ModalCloseButton = React.forwardRef<
    React.ComponentRef<typeof Pressable>,
    IModalCloseButtonProps
>(function ModalCloseButton({ className, onPress, ...props }, ref) {
    const { onClose } = React.useContext(ModalContext)

    const handlePress = React.useCallback(
        (event: Parameters<NonNullable<typeof onPress>>[0]) => {
            onPress?.(event)
            onClose?.()
        },
        [onClose, onPress],
    )

    return (
        <Pressable
            ref={ref}
            {...props}
            onPress={handlePress}
            className={modalCloseButtonStyle({
                class: className,
            })}
        />
    )
})

Modal.displayName = 'Modal'
ModalBackdrop.displayName = 'ModalBackdrop'
ModalContent.displayName = 'ModalContent'
ModalHeader.displayName = 'ModalHeader'
ModalBody.displayName = 'ModalBody'
ModalFooter.displayName = 'ModalFooter'
ModalCloseButton.displayName = 'ModalCloseButton'

export { Modal, ModalBackdrop, ModalContent, ModalCloseButton, ModalHeader, ModalBody, ModalFooter }
