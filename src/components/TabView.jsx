import * as React from 'react'
import { View, Dimensions } from 'react-native'
import { TabView, SceneMap, TabBar } from 'react-native-tab-view'

const FirstRoute = () => <View style={{ flex: 1, backgroundColor: '#ff4081' }} />
const SecondRoute = () => <View style={{ flex: 1, backgroundColor: '#673ab7' }} />

const renderScene = SceneMap({
    first: FirstRoute,
    second: SecondRoute,
})

export default function TabViewExample() {
    const [index, setIndex] = React.useState(0)
    const [routes] = React.useState([
        { key: 'first', title: 'First' },
        { key: 'second', title: 'Second' },
    ])

    return (
        <View style={{ height: 300, width: Dimensions.get('window').width - 40, margin: 20 }}>
            <TabView
                navigationState={{ index, routes }}
                renderScene={renderScene}
                onIndexChange={setIndex}
                initialLayout={{ width: Dimensions.get('window').width }}
                renderTabBar={(props) => (
                    <TabBar
                        {...props}
                        indicatorStyle={{ backgroundColor: 'white' }}
                        style={{ backgroundColor: '#6200ee' }}
                    />
                )}
            />
        </View>
    )
}
