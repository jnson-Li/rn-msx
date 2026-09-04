/**
 * iOS 同一 VC 只能 present 一个 RN Modal。Toast（useModal）与 ModalStack 必须串行。
 * 资源位弹窗 showModal 前 await waitForNativeModalSlot()，等 Toast 原生层释放。
 */

const MAX_WAIT_MS = 4000

let toastModalBlocking = false
const waiters = new Set<() => void>()

export const isToastModalBlocking = () => toastModalBlocking

export const setToastModalBlocking = (blocking: boolean) => {
    if (toastModalBlocking === blocking) return

    toastModalBlocking = blocking

    if (!blocking) {
        waiters.forEach((resolve) => resolve())
        waiters.clear()
    }
}

/** 若 Toast 正占用原生 Modal，等到 onDismiss（或超时）后再 present 资源位弹窗 */
export const waitForNativeModalSlot = (): Promise<void> => {
    if (!toastModalBlocking) return Promise.resolve()

    return new Promise((resolve) => {
        const finish = () => {
            waiters.delete(finish)
            resolve()
        }

        waiters.add(finish)
        setTimeout(() => {
            if (!waiters.has(finish)) return
            finish()
        }, MAX_WAIT_MS)
    })
}
