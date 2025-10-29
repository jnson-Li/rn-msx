import Login from '@/views/login'
import Guide from '@/views/guide'

export const authRouteList = [
    {
        routeName: 'Guide',
        component: Guide,
        headerShown: false,
        presentation: 'card',
        title: 'Guide',
    },
    {
        routeName: 'Login',
        component: Login,
        headerShown: false,
        presentation: 'card',
        title: 'Login',
    },
]
