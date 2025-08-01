import React from 'react'
import { View, Text, ScrollView } from 'react-native'
import TabView from '@/components/TabView'
export default function TestComponents() {
    return (
        <View style={{ flex: 1, paddingHorizontal: 20 }}>
            <Text>asda</Text>
            <ScrollView contentContainerStyle={{ flexGrow: 1, paddingBottom: 20 }}>
                <TabView tabs={['页面1', '页面2']}>
                    {/* 页面1内容，不用内层ScrollView */}
                    <View>
                        {Array.from({ length: 60 }).map((_, i) => (
                            <Text key={i}>页面1项目啊 {i + 1}</Text>
                        ))}
                    </View>

                    {/* 嵌套 TabView，不用内层滚动 */}
                    <View style={{ minHeight: 400 }}>
                        <TabView tabs={['嵌套页面1', '嵌套页面2']} disabledScroll>
                            <View>
                                {Array.from({ length: 40 }).map((_, i) => (
                                    <Text key={i}>嵌套页面1项目 {i + 1}</Text>
                                ))}
                            </View>
                            <View>
                                <Text>嵌套页面2内容</Text>
                            </View>
                        </TabView>
                    </View>
                </TabView>

                {/* 页面2内容，也不要内层滚动 */}
                <View style={{ marginTop: 20 }}>
                    {Array.from({ length: 60 }).map((_, i) => (
                        <Text key={i}>页面2项目 {i + 1}</Text>
                    ))}
                </View>
            </ScrollView>
        </View>
    )
}
