import React from 'react'
import { ScrollView, StyleSheet, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'

export default function TradePageShell({ modeTabs, symbolHeader, content, bottomArea }) {
    return (
        <View className="flex-1 bg-[--bg-color]">
            {modeTabs}

            <ScrollView
                style={styles.scrollView}
                contentContainerStyle={styles.scrollContent}
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
            >
                {symbolHeader}
                <View style={styles.content}>{content}</View>

                {bottomArea ? <View style={styles.bottomArea}>{bottomArea}</View> : null}
            </ScrollView>
        </View>
    )
}

const styles = StyleSheet.create({
    scrollView: {
        flex: 1,
    },
    scrollContent: {
        flexGrow: 1,
        paddingBottom: 24,
    },
    content: {
        flex: 1,
    },
    // bottomArea: {
    //     marginTop: 16,
    // },
})
