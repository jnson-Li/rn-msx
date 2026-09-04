import { createContext, useCallback, useContext, useMemo, useState } from 'react'
import { Modal as RNModal, Pressable, StyleSheet, View } from 'react-native'

const ModalStackContext = createContext(null)

const styles = StyleSheet.create({
    root: {
        flex: 1,
    },
    layer: {
        ...StyleSheet.absoluteFillObject,
        justifyContent: 'center',
        alignItems: 'center',
        paddingHorizontal: 16,
    },
    backdrop: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: 'rgba(0,0,0,0.60)',
    },
})

export const useModalStack = () => {
    const context = useContext(ModalStackContext)
    if (!context) {
        throw new Error('useModalStack must be used inside ModalStackProvider')
    }

    return context
}

export default function ModalStackProvider({ children }) {
    const [stack, setStack] = useState([])

    const hideModal = useCallback((id) => {
        setStack((prev) => prev.filter((item) => item.id !== id))
    }, [])

    const showModal = useCallback((modal) => {
        if (!modal?.id) return

        setStack((prev) => {
            const next = prev.filter((item) => item.id !== modal.id)
            next.push({
                priority: 0,
                closable: true,
                ...modal,
            })

            return next.sort((left, right) => (left.priority || 0) - (right.priority || 0))
        })
    }, [])

    const topModal = stack[stack.length - 1]

    const closeModal = useCallback(
        (modal) => {
            if (!modal?.id || !modal.closable) return

            if (typeof modal.onClose === 'function') {
                modal.onClose()
                return
            }

            hideModal(modal.id)
        },
        [hideModal],
    )

    const contextValue = useMemo(
        () => ({
            showModal,
            hideModal,
            // 栈里所有弹窗都会被渲染，非栈顶的那些被上层的遮罩盖住且不可交互。
            // 「推进栈」因此不等于「用户看见了」——需要按曝光计数的调用方要自己盯这个值。
            topModalId: topModal?.id ?? null,
        }),
        [hideModal, showModal, topModal?.id],
    )

    return (
        <ModalStackContext.Provider value={contextValue}>
            {children}
            <RNModal
                visible={stack.length > 0}
                transparent
                animationType="fade"
                statusBarTranslucent
                onRequestClose={() => {
                    closeModal(topModal)
                }}
            >
                <View style={styles.root}>
                    {stack.map((modal, index) => {
                        const isTop = index === stack.length - 1

                        return (
                            <View
                                key={modal.id}
                                style={[styles.layer, { zIndex: index + 1 }]}
                                pointerEvents={isTop ? 'auto' : 'none'}
                            >
                                <Pressable
                                    style={[
                                        styles.backdrop,
                                        modal.backdropStyle,
                                        !isTop && { backgroundColor: 'transparent' },
                                    ]}
                                    onPress={() => {
                                        closeModal(modal)
                                    }}
                                />
                                {modal.content}
                            </View>
                        )
                    })}
                </View>
            </RNModal>
        </ModalStackContext.Provider>
    )
}
