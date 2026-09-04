import type { ResourcePage } from '../constants'
import useFloatingResource from '../hooks/useFloatingResource'
import FloatingResourceWindow from './FloatingResourceWindow'

interface HomeFloatingResourceProps {
    page: ResourcePage
}

/**
 * 浮窗挂载点。没有可展示的资源时渲染 null，不占位也不拦截点击。
 * 需放在页面主滚动容器之外，这样既不会跟着列表滚走，又会被上层面板（如搜索）盖住。
 */
const HomeFloatingResource = ({ page }: HomeFloatingResourceProps) => {
    const { floating, close, open } = useFloatingResource(page)

    if (!floating) return null

    return <FloatingResourceWindow resource={floating} onPress={open} onClose={close} />
}

export default HomeFloatingResource
