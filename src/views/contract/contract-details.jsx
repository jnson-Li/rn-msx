import { View, Text, TouchableOpacity, Pressable, ScrollView } from 'react-native'
import { HStack, VStack } from '@/components/ui'
import TopTabs from '@/components/Toptabs'
import Stonk100Details from '@/views/contract/components/Stonk100Details'
import Stonk100Abstract from '@/views/contract/components/Stonk100Abstract'
import Stonk100About from '@/views/contract/components/Stonk100About'
import { useSelector } from 'react-redux'
import { useRef, useState, useEffect, use } from 'react'
import navigation from '@/navigation/navigation'
import { queryContractDetail } from '@/api/contract'
import ContractDialog from '@/views/contract/components/ContractDialog'
import { useTranslation } from 'react-i18next'
import { useIsFocused } from '@react-navigation/native'
import ContractHeader from '@/views/contract/components/ContractHeader'
export default function ContractDetails({ route }) {
    const currentContract = useSelector((state) => state.contract.currentContract)
    const language = useSelector((state) => state.user.language)
    const bottomCardRef = useRef(null)
    const { t } = useTranslation()
    const [contractSummary, setContractSummary] = useState({})
    const [constractDetail, setConstractDetail] = useState('')
    const isFocused = useIsFocused()
  
    const handleTradePress = () => {
        navigation.goBack()
        // navigation.navigate('TestComponents')
    }

    useEffect(() => {
        queryContractDetail(String(currentContract?.symbol).replace('.M-USD', ''), {
            lang: language,
        }).then((res) => {
            setContractSummary(res.data)
            setConstractDetail(res.data.intro)
        })
    }, [currentContract])
    return (
        <>
            <ScrollView contentContainerStyle={{ flexGrow: 1, paddingBottom: 20 }}>
                <HStack className="items-center w-full px-4 ">
                    <Pressable className="font-bold" onPress={handleTradePress}>
                        <Text
                            style={{ fontFamily: 'iconfont' }}
                            className="iconfont text-[--color-text] text-[24px]"
                        >
                            &#xe672;
                        </Text>
                    </Pressable>
                    <View style={{flex:1}}>
                        <ContractHeader onPressOpen={() => bottomCardRef.current?.snapToIndex(0)} previewContractAssetsRef={bottomCardRef} isFocused={isFocused}  isShow={false}/>
                    </View>
                </HStack>
                
                <TopTabs
                    tabs={[
                        t('commonall_resultpage_title_details'),
                        t('stonks_summary'),
                        t('stonks_about'),
                    ]}
                    shouldAnimate={true}
                    topTabsText="text-[16px]"
                    initial={0}
                    className="px-4"
                    border="partial"
                >
                    <Stonk100Details handleTradePress={handleTradePress} />
                    <Stonk100Abstract
                        handleTradePress={handleTradePress}
                        summary={contractSummary || {}}
                    />
                    {constractDetail && (
                        <Stonk100About
                            handleTradePress={handleTradePress}
                            detailinfo={constractDetail}
                        />
                    )}
                </TopTabs>
            </ScrollView>
            <ContractDialog ref={bottomCardRef} />
        </>
    )
}
