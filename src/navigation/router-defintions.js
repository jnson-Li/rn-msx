import SafeArealayout from '@/layout/safe-area-layout'
import BottomTabs from '@/navigation/bottom-tabs'
import { View, Text } from 'react-native'
import HomeDrawer from '@/views/home-drawer'
import ContractDetails from '@/views/contract/contract-details'
import ReceivePage from '@/views/accont/receive'
import SendPage from '@/views/accont/send'
import TestComponents from '@/views/contract/testcomponents'
import ShareModal from '@/views/stonks100-details/components/ShareModal'
import HistoryPop from '@/views/home/components/HistoryPop'
import NotificationsModel from '@/views/notifications'
import ChangeTopic from '@/views/home-drawer/components/ChangeTopic'
import AccountSecurity from '@/views/home-drawer/components/AccountSecurity'
import EmailEdit from '@/views/home-drawer/components/EmailEdit'
import About from '@/views/home-drawer/components/About'
import Validator2FA from '@/views/home-drawer/components/Validator2FA'
import Bind2FA from '@/views/home-drawer/components/Bind2FA'
const Other = () => {
    return (
        <View>
            <Text>Other</Text>
        </View>
    )
}
function withSafeArea(Component) {
    return function Wrapped(props) {
        return (
            <SafeArealayout>
                <Component {...props} />
            </SafeArealayout>
        )
    }
}

export const publicRoutes = [
    {
        routeName: 'BottomTabs',
        component: BottomTabs,
        title: 'Tabs',
        headerShown: false,
        presentation: 'modal',
        useLayout: true,
    },
    {
        routeName: 'Other',
        component: Other,
        title: '其他',
        headerShown: true,
        presentation: 'card',
    },
    {
        routeName: 'HomeDrawer',
        component: HomeDrawer,
        headerShown: false,
        presentation: 'card',
        title: 'trade_settings_icon_text_setting',
        type: 't',
    },
    {
        routeName: 'Validator2FA',
        component: Validator2FA,
        headerShown: false,
        presentation: 'card',
        title: 'Validator2FA',
    },
    {
        routeName: 'Bind2FA',
        component: Bind2FA,
        headerShown: true,
        presentation: 'card',
        title: '绑定身份验证App',
    },
    {
        routeName: 'ShareModal',
        component: ShareModal,
        headerShown: true,
        presentation: 'card',
        title: '分享',
    },
    {
        routeName: 'HistoryPop',
        component: HistoryPop,
        headerShown: false,
        presentation: 'card',
        title: 'HistoryPop',
    },
    {
        routeName: 'ChangeTopic',
        component: ChangeTopic,
        headerShown: true,
        presentation: 'card',
        title: 'theme_mode',
        type: 't',
    },

    {
        routeName: 'About',
        component: About,
        headerShown: true,
        presentation: 'card',
        title: 'About',
        type: 't',
    },
    {
        routeName: 'EmailEdit',
        component: EmailEdit,
        headerShown: true,
        presentation: 'card',
        title: 'Email Edit',
        type: 't',
    },
    {
        routeName: 'AccountSecurity',
        component: AccountSecurity,
        headerShown: true,
        presentation: 'card',
        title: '',
    },
    // {
    //     routeName: 'AssetDetails',
    //     component: AssetDetails,
    //     headerShown: true,
    //     presentation: 'card',
    //     title: 'stonks_assets_view_assets',
    //     type: 't',
    // },
    {
        routeName: 'NotificationsModel',
        component: NotificationsModel,
        headerShown: true,
        presentation: 'card',
        title: '通知',
    },
    {
        routeName: 'ContractDetails',
        component: withSafeArea(ContractDetails),
        headerShown: false,
        presentation: 'card',
    },
    {
        routeName: 'ReceivePage',
        component: ReceivePage,
        headerShown: true,
        presentation: 'card',
        title: '接收',
    },
    {
        routeName: 'SendPage',
        component: SendPage,
        headerShown: true,
        presentation: 'card',
        title: '发送',
    },
    {
        routeName: 'TestComponents',
        component: TestComponents,
        headerShown: true,
        presentation: 'card',
        title: '组件测试',
    },
]
