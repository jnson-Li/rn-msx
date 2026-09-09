import { Pressable } from 'react-native'
import SafeArealayout from '@/layout/safe-area-layout'
import BottomTabs from '@/navigation/bottom-tabs'
import ContractDetails from '@/views/contract/contract-details'
import TradeContractDetails from '@/views/trade/contract-details'
import SelectAssetScreen from '@/views/accont/selectasset'
import selectNetworkScreen from '@/views/accont/selectnetwork'
import rechargeScreen from '@/views/accont/recharge'
import withdrawalScreen from '@/views/accont/withdrawal'
import InternalTransfer from '@/views/accont/internalTransfer'
import TestComponents from '@/views/contract/testcomponents'
import ShareModal from '@/views/stonks100-details-v2/components/ShareModal'
import HistoryPop from '@/views/home/components/HistoryPop'
import ChangeTopic from '@/views/home-drawer/components/ChangeTopic'
import AccountSecurity from '@/views/home-drawer/components/AccountSecurity'
import EmailEdit from '@/views/home-drawer/components/EmailEdit'
import About from '@/views/home-drawer/components/About'
import Bind2FA from '@/views/home-drawer/components/Bind2FA'
import ChangeLanguage from '@/views/home-drawer/components/ChangeLanguage'
import ScreenQrcode from '@/views/screenqrcode'
import Guide from '@/views/guide'
import Login from '@/views/login'
import Advertisement from '@/views/advertisement'
import StocksDetails from '@/views/spot-stocks/components/StocksDetails'
import NewsDetails from '@/views/news/details'
import Announcement from '@/views/announcement'
import AnnouncementDetails from '@/views/announcement/details'
import LoginSuccess from '@/views/login/components/LoginSuccess'
import VerificationCode from '@/views/login/components/VerificationCode'
import UnableToLogin from '@/views/login/unable-to-login/UnableToLogin'
import AccountConfirm from '@/views/login/unable-to-login/AccountConfirm'
import IdentityVerify from '@/views/login/unable-to-login/IdentityVerify'
import SetNewEmail from '@/views/login/unable-to-login/SetNewEmail'
import RebindSuccess from '@/views/login/unable-to-login/RebindSuccess'
import ForgotPasswordVerify from '@/views/login/forgot-password/ForgotPasswordVerify'
import ForgotPasswordReset from '@/views/login/forgot-password/ForgotPasswordReset'
import ForgotPasswordSuccess from '@/views/login/forgot-password/ForgotPasswordSuccess'
import Transfer from '@/views/accont/transfer'
import TransferState from '@/views/accont/transferstate'
import RankingScreen from '@/views/ranking'
import RechargeRecord from '@/views/accont/rechargerecord'
import WithdrawalRecord from '@/views/accont/withdrawalrecord'
import TransactionDetail from '@/views/accont/transaction_detail'
import TransferRecord from '@/views/accont/transferrecord'
import FundingAccount from '@/views/accont/funding-account'
import TradingAccount from '@/views/accont/trading-account'
import Calendar from '@/views/accont/calendar'
import PersonalCenter from '@/views/personal-center/index'
import PreferenceSettings from '@/views/personal-center/preference_settings'
import UserCenter from '@/views/personal-center/UserCenter'
import EditAvatar from '@/views/personal-center/EditAvatar'
import SwitchAccount from '@/views/personal-center/SwitchAccount'
import ReverifyAccount from '@/views/personal-center/ReverifyAccount'
import AccountActivity from '@/views/personal-center/components/AccountActivity'
import DeviceManagement from '@/views/personal-center/components/DeviceManagement'
import DeviceDetail from '@/views/personal-center/components/DeviceDetail'
import SafetyCenter from '@/views/safety-center'
import GoogleVerification from '@/views/safety-center/components/GoogleVerification'
import UnbindGoogleVerification from '@/views/safety-center/components/UnbindGoogleVerification'
import LostAuthenticatorVerification from '@/views/safety-center/components/LostAuthenticatorVerification'
import PendingDisable2FA from '@/views/safety-center/components/PendingDisable2FA'
import GlobalTransfer from '@/views/global-transfer'
import WebActivityIndex from '@/views/web-activity'
import ExternalWebIndex from '@/views/external-web'
import News from '@/views/news'
import CardCenter from '@/views/card-center'
import CardCenterGuide from '@/views/card-center/components/CardCenterGuide'
import CardCenterRecord from '@/views/card-center/components/CardCenterRecord'
import Stonks100Details from '@/views/stonks100-details'
import Stonks100ChartDetails from '@/views/stonks100-details/chart-details'
import Stonks100DetailsV2 from '@/views/stonks100-details-v2'
import Stonks100ChartDetailsV2 from '@/views/stonks100-details-v2/chart-details'
import CryptoSpotChartDetails from '@/views/spot-details/chart-details'
import Stonks100HistoryOrdersV2 from '@/views/stonks100-details-v2/history-orders'
import TradeOrdersPage from '@/views/trade/trade-orders'
import TradeDetailsPage from '@/views/trade/trade-details'
import IpoRecordPage from '@/views/ipo-record'
import IpoSubscribeDetail from '@/views/ipo-record/subscribeDetail'
import IpoRedeemDetail from '@/views/ipo-record/redeemDetail'
import ContractOrderDetail from '@/views/trade/components/contract-history/ContractOrderDetail'
import WebGameIndex from '@/views/web-game'
import Invite from '@/views/invite'
import CommissionRecord from '@/views/invite/components/CommissionRecord'
import AgentApply from '@/views/invite/agent-apply'
import PassKey from '@/views/pass-key'
import PassKeySecurityVerification from '@/views/pass-key/PassKeySecurityVerification'
import PassKeys from '@/views/pass-key/PassKeys'
import AddNewPassKey from '@/views/pass-key/AddNewPassKey'
import RequirementAddNewPassKey from '@/views/pass-key/RequirementAddNewPassKey'
import VerifyAddNewPassKey from '@/views/pass-key/VerifyAddNewPassKey'
import EditPassKeyName from '@/views/pass-key/EditPassKeyName'
import NotAllowedPassKey from '@/views/pass-key/NotAllowedPassKey'
import PassKeyUnsupported from '@/views/pass-key/PassKeyUnsupported'
import MessageCenter from '@/views/message-center'
import ClassifyMessageList from '@/views/message-center/ClassifyMessageList'
import MessageDetail from '@/views/message-center/MessageDetail'
import CleanIcon from '@/assets/icon/message-center/CleanIcon'
import { emitter } from '@/utils/bus'
import { scale } from '@/utils/size-matters'

function withSafeArea(Component, safeAreaProps) {
    return function Wrapped(props) {
        return (
            <SafeArealayout {...safeAreaProps}>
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
        presentation: 'card',
        animation: 'none',
        useLayout: true,
        hideSplashOnMount: true,
    },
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
    {
        routeName: 'VerificationCode',
        component: VerificationCode,
        headerShown: false,
        presentation: 'card',
        title: 'VerificationCode',
    },
    {
        routeName: 'UnableToLogin',
        component: UnableToLogin,
        headerShown: false,
        presentation: 'card',
        title: 'UnableToLogin',
    },
    {
        routeName: 'EmailUnavailableConfirm',
        component: AccountConfirm,
        headerShown: false,
        presentation: 'card',
        title: 'EmailUnavailableConfirm',
    },
    {
        routeName: 'EmailUnavailableVerify',
        component: IdentityVerify,
        headerShown: false,
        presentation: 'card',
        title: 'EmailUnavailableVerify',
    },
    {
        routeName: 'EmailUnavailableSetEmail',
        component: SetNewEmail,
        headerShown: false,
        presentation: 'card',
        title: 'EmailUnavailableSetEmail',
    },
    {
        routeName: 'EmailUnavailableSuccess',
        component: RebindSuccess,
        headerShown: false,
        presentation: 'card',
        title: 'EmailUnavailableSuccess',
    },
    {
        routeName: 'ForgotPasswordVerify',
        component: ForgotPasswordVerify,
        headerShown: false,
        presentation: 'card',
        title: 'ForgotPasswordVerify',
    },
    {
        routeName: 'ForgotPasswordReset',
        component: ForgotPasswordReset,
        headerShown: false,
        presentation: 'card',
        title: 'ForgotPasswordReset',
    },
    {
        routeName: 'ForgotPasswordSuccess',
        component: ForgotPasswordSuccess,
        headerShown: false,
        presentation: 'card',
        title: 'ForgotPasswordSuccess',
    },
    {
        routeName: 'Advertisement',
        component: Advertisement,
        headerShown: false,
        presentation: 'card',
        title: 'Advertisement',
    },
    {
        routeName: 'NewsDetails',
        component: NewsDetails,
        headerShown: true,
        presentation: 'card',
        title: '',
    },
    {
        routeName: 'Stonks100Details',
        component: Stonks100Details,
        headerShown: false,
        presentation: 'card',
        title: '',
    },
    {
        routeName: 'Stonks100ChartDetails',
        component: Stonks100ChartDetails,
        headerShown: false,
        presentation: 'card',
        title: '',
    },
    {
        routeName: 'Stonks100DetailsV2',
        component: Stonks100DetailsV2,
        headerShown: false,
        presentation: 'card',
        title: '',
    },
    {
        routeName: 'Stonks100ChartDetailsV2',
        component: Stonks100ChartDetailsV2,
        headerShown: false,
        presentation: 'card',
        title: '',
    },
    {
        // 数字货币现货（cryptoSpot）专属 K线页，与 RWA 现货分开，使用新的历史K线接口
        routeName: 'CryptoSpotChartDetails',
        component: CryptoSpotChartDetails,
        headerShown: false,
        presentation: 'card',
        title: '',
    },
    {
        routeName: 'Stonks100HistoryOrdersV2',
        component: Stonks100HistoryOrdersV2,
        headerShown: false,
        presentation: 'card',
        title: '',
    },
    {
        routeName: 'TradeOrders',
        component: TradeOrdersPage,
        headerShown: false,
        presentation: 'card',
        title: '',
    },
    {
        routeName: 'TradeDetails',
        component: TradeDetailsPage,
        headerShown: false,
        presentation: 'card',
        title: '',
    },
    {
        routeName: 'IpoRecord',
        component: IpoRecordPage,
        headerShown: false,
        presentation: 'card',
        title: '',
    },
    {
        routeName: 'IpoSubscribeDetail',
        component: IpoSubscribeDetail,
        headerShown: false,
        presentation: 'card',
        title: '',
    },
    {
        routeName: 'IpoRedeemDetail',
        component: IpoRedeemDetail,
        headerShown: false,
        presentation: 'card',
        title: '',
    },
    {
        routeName: 'ContractOrderDetail',
        component: ContractOrderDetail,
        headerShown: true,
        presentation: 'card',
        title: '',
    },
    {
        routeName: 'Announcement',
        component: Announcement,
        headerShown: true,
        presentation: 'card',
        title: 'account_asset_announcement_center',
    },
    {
        routeName: 'AnnouncementDetails',
        component: AnnouncementDetails,
        headerShown: true,
        presentation: 'card',
        title: 'account_asset_announcement_details',
    },

    {
        routeName: 'ChangeLanguage',
        component: ChangeLanguage,
        headerShown: true,
        presentation: 'card',
        title: 'commonall_title_tab_language',
    },
    {
        routeName: 'StocksDetails',
        component: StocksDetails,
        headerShown: false,
        presentation: 'card',
        title: 'StocksDetails',
    },
    {
        routeName: 'Bind2FA',
        component: Bind2FA,
        headerShown: true,
        presentation: 'card',
        title: 'bind_the_identity_verification_app',
    },
    {
        routeName: 'LoginSuccess',
        component: LoginSuccess,
        headerShown: false,
        presentation: 'card',
        title: 'LoginSuccess',
    },
    {
        routeName: 'ShareModal',
        component: ShareModal,
        headerShown: true,
        presentation: 'card',
        title: 'swaptrade_share_header_share',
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
        title: 'trade_charts_select_btn_rightmenu_theme',
    },
    {
        routeName: 'About',
        component: About,
        headerShown: true,
        presentation: 'card',
        title: 'stonks_about_us',
    },
    {
        routeName: 'EmailEdit',
        component: EmailEdit,
        headerShown: true,
        presentation: 'card',
        title: 'change_email_address',
    },
    {
        routeName: 'AccountSecurity',
        component: AccountSecurity,
        headerShown: true,
        presentation: 'card',
        title: '',
    },
    {
        routeName: 'SafetyCenter',
        component: SafetyCenter,
        headerShown: true,
        presentation: 'card',
        title: 'security_center_title',
    },
    {
        routeName: 'GoogleVerification',
        component: GoogleVerification,
        headerShown: true,
        presentation: 'card',
        title: '',
    },
    {
        routeName: 'UnbindGoogleVerification',
        component: UnbindGoogleVerification,
        headerShown: true,
        presentation: 'card',
        title: '',
    },
    {
        routeName: 'LostAuthenticatorVerification',
        component: LostAuthenticatorVerification,
        headerShown: true,
        presentation: 'card',
        title: '',
    },
    {
        routeName: 'PendingDisable2FA',
        component: PendingDisable2FA,
        headerShown: true,
        presentation: 'card',
        title: '',
    },

    {
        routeName: 'ContractDetails',
        component: withSafeArea(TradeContractDetails, { TopSafeArea: false }),
        headerShown: false,
        presentation: 'card',
    },
    {
        routeName: 'SelectAssetScreen',
        component: SelectAssetScreen,
        headerShown: true,
        presentation: 'card',
        title: 'account_asset_select_asset',
    },
    {
        routeName: 'selectNetworkScreen',
        component: selectNetworkScreen,
        headerShown: true,
        presentation: 'card',
        title: 'receive_network',
    },
    {
        routeName: 'rechargeScreen',
        component: rechargeScreen,
        headerShown: true,
        presentation: 'card',
        title: 'commonall_column_tab_receive',
    },
    {
        routeName: 'withdrawalScreen',
        component: withdrawalScreen,
        headerShown: true,
        presentation: 'card',
        title: 'account_asset_withdraw',
    },
    {
        routeName: 'InternalTransfer',
        component: InternalTransfer,
        headerShown: true,
        presentation: 'card',
        title: 'internal_transfer_nav_title',
    },
    {
        routeName: 'ScreenQrcode',
        component: ScreenQrcode,
        headerShown: false,
        presentation: 'card',
    },
    {
        routeName: 'TestComponents',
        component: TestComponents,
        headerShown: true,
        presentation: 'card',
        title: '组件测试',
    },
    {
        routeName: 'Transfer',
        component: Transfer,
        headerShown: true,
        presentation: 'card',
        title: 'account_asset_transfer',
    },
    {
        routeName: 'TransferState',
        component: TransferState,
        headerShown: true,
        presentation: 'card',
        title: '',
    },
    {
        routeName: 'RankingScreen',
        component: RankingScreen,
        headerShown: true,
        presentation: 'card',
        title: 'ranking_screen_title',
    },
    {
        routeName: 'RechargeRecord',
        component: RechargeRecord,
        headerShown: true,
        presentation: 'card',
        title: 'account_asset_recharge_records',
    },

    {
        routeName: 'WithdrawalRecord',
        component: WithdrawalRecord,
        headerShown: true,
        presentation: 'card',
        title: 'account_asset_withdraw',
    },
    {
        routeName: 'TransactionDetail',
        component: TransactionDetail,
        headerShown: true,
        presentation: 'card',
        title: '',
    },
    {
        routeName: 'TransferRecord',
        component: TransferRecord,
        headerShown: true,
        presentation: 'card',
        title: 'account_asset_transfer',
    },
    {
        routeName: 'FundingAccount',
        component: FundingAccount,
        headerShown: true,
        presentation: 'card',
        title: 'xcard_funding_account',
    },
    {
        routeName: 'TradingAccount',
        component: TradingAccount,
        headerShown: true,
        presentation: 'card',
        title: 'account_asset_trading_account',
    },
    {
        routeName: 'Calendar',
        component: Calendar,
        headerShown: true,
        presentation: 'card',
        title: 'stonks_dividend',
    },
    {
        routeName: 'PersonalCenter',
        component: PersonalCenter,
        headerShown: true,
        presentation: 'card',
        title: '',
    },
    {
        routeName: 'PreferenceSettings',
        component: PreferenceSettings,
        headerShown: true,
        presentation: 'card',
        title: 'account_asset_preference_settings',
    },
    {
        routeName: 'SwitchAccount',
        component: SwitchAccount,
        headerShown: true,
        presentation: 'card',
        title: 'switch_account_title',
    },
    {
        routeName: 'ReverifyAccount',
        component: ReverifyAccount,
        headerShown: true,
        presentation: 'card',
        title: 'switch_account_reverify_title',
    },
    {
        routeName: 'UserCenter',
        component: UserCenter,
        headerShown: false,
        presentation: 'card',
        title: '',
    },
    {
        routeName: 'PassKey',
        component: PassKey,
        headerShown: true,
        presentation: 'card',
        title: '',
    },
    {
        routeName: 'PassKeySecurityVerification',
        component: PassKeySecurityVerification,
        headerShown: true,
        presentation: 'card',
        title: 'personal_center_security_verification_title',
    },
    {
        routeName: 'PassKeys',
        component: PassKeys,
        headerShown: true,
        presentation: 'card',
        title: '',
    },
    {
        routeName: 'AddNewPassKey',
        component: AddNewPassKey,
        headerShown: true,
        presentation: 'card',
        title: '',
    },
    {
        routeName: 'RequirementAddNewPasskey',
        component: RequirementAddNewPassKey,
        headerShown: true,
        presentation: 'card',
        title: '',
    },
    {
        routeName: 'VerifyAddNewPassKey',
        component: VerifyAddNewPassKey,
        headerShown: true,
        presentation: 'card',
        title: '',
    },
    {
        routeName: 'EditPassKeyName',
        component: EditPassKeyName,
        headerShown: true,
        presentation: 'card',
        title: '',
    },
    {
        routeName: 'NotAllowedPassKey',
        component: NotAllowedPassKey,
        headerShown: true,
        presentation: 'card',
        title: '',
    },
    {
        routeName: 'PassKeyUnsupported',
        component: PassKeyUnsupported,
        headerShown: true,
        presentation: 'card',
        title: '',
    },
    {
        routeName: 'EditAvatar',
        component: EditAvatar,
        headerShown: false,
        presentation: 'card',
        title: '',
    },
    {
        routeName: 'AccountActivity',
        component: AccountActivity,
        headerShown: false,
        presentation: 'card',
        title: '',
    },
    {
        routeName: 'DeviceManagement',
        component: DeviceManagement,
        headerShown: false,
        presentation: 'card',
        title: '',
    },
    {
        routeName: 'DeviceDetail',
        component: DeviceDetail,
        headerShown: false,
        presentation: 'card',
        title: '',
    },
    {
        routeName: 'News',
        component: News,
        headerShown: true,
        presentation: 'card',
        title: 'news_m_point_title',
    },
    {
        routeName: 'CardCenter',
        component: CardCenter,
        headerShown: true,
        presentation: 'card',
        title: 'personal_center_card_center',
    },
    {
        routeName: 'CardCenterGuide',
        component: CardCenterGuide,
        headerShown: true,
        presentation: 'card',
        title: 'card_center_guide_title',
    },
    {
        routeName: 'CardCenterRecord',
        component: CardCenterRecord,
        headerShown: true,
        presentation: 'card',
        title: 'card_center_record_title',
    },
    {
        routeName: 'GlobalTransfer',
        component: GlobalTransfer,
        headerShown: true,
        presentation: 'card',
        title: '全球速汇',
    },
    {
        routeName: 'WebActivityPage',
        component: WebActivityIndex,
        headerShown: true,
        presentation: 'card',
        title: 'Activity',
    },
    {
        routeName: 'ExternalWebPage',
        component: ExternalWebIndex,
        headerShown: true,
        presentation: 'card',
        title: '',
    },
    {
        routeName: 'WebGame',
        component: WebGameIndex,
        headerShown: true,
        presentation: 'card',
        title: '',
    },
    {
        routeName: 'Invite',
        component: Invite,
        headerShown: true,
        presentation: 'card',
        title: '',
    },
    {
        routeName: 'CommissionRecord',
        component: CommissionRecord,
        headerShown: true,
        presentation: 'card',
        title: 'invite_commission_record_title',
    },
    {
        routeName: 'AgentApply',
        component: AgentApply,
        headerShown: true,
        presentation: 'card',
        title: 'invite_join_agent_plan_title',
    },
    {
        routeName: 'MessageCenter',
        component: MessageCenter,
        headerShown: true,
        presentation: 'card',
        title: 'msg_center_title',
        headerRight: () => (
            <Pressable
                onPress={() => emitter.emit('MESSAGE_CENTER_CLEAN')}
                hitSlop={8}
                style={{ width: scale(22), height: scale(22) }}
            >
                <CleanIcon />
            </Pressable>
        ),
    },
    {
        routeName: 'ClassifyMessageList',
        component: ClassifyMessageList,
        headerShown: true,
        presentation: 'card',
        title: '',
    },
    {
        routeName: 'MessageDetail',
        component: MessageDetail,
        headerShown: true,
        presentation: 'card',
        title: '',
    },
]
