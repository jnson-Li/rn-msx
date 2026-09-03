/**
 * 页面滚动信号。
 *
 * 浮窗挂在首页 ScrollView 的外面（否则会跟着列表一起滚走），拿不到滚动事件，
 * 所以由页面把滚动转发进来。走模块级订阅而不是 Context：
 * 滚动事件一秒十几次，放进 Context value 会让整棵子树跟着重渲染。
 *
 * 必须区分三个阶段，只靠 onScroll 做防抖会抖：手指按住不动时 onScroll 不再触发，
 * 防抖计时器就会在手指还没抬起时把浮窗弹回来。
 */
export type ResourceScrollPhase =
    /** onScrollBeginDrag：手指开始拖动 */
    | 'begin'
    /** onScroll：内容正在移动（拖动中或惯性滑动中） */
    | 'move'
    /** onScrollEndDrag / onMomentumScrollEnd：这一轮滚动结束 */
    | 'end'

type Listener = (phase: ResourceScrollPhase) => void

const listeners = new Set<Listener>()

export const subscribeResourceScroll = (listener: Listener) => {
    listeners.add(listener)
    return () => {
        listeners.delete(listener)
    }
}

/** 页面滚动时调用；没有浮窗在监听时是一次空遍历，可以无脑调 */
export const notifyResourceScroll = (phase: ResourceScrollPhase) => {
    listeners.forEach((listener) => {
        try {
            listener(phase)
        } catch (error) {
            console.warn('[resource-position] 滚动订阅回调异常', error)
        }
    })
}
