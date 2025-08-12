import { useState, useEffect, useRef } from 'react'
import { Text, View, Button, Platform } from 'react-native'
import useNotifications from '@/hooks/useNotifications'

export default function NotificationsModel() {
    const { expoPushToken, notification, notificationResponse, sendPushNotification } =
        useNotifications()

    return (
        <View className="w-full h-full p-4 pt-20">
            <Text>Your Expo push token: {expoPushToken}</Text>
            <View className="items-center justify-center">
                <Text>Title: {notification && notification.request.content.title} </Text>
                <Text>Body: {notification && notification.request.content.body}</Text>
                <Text>
                    Data: {notification && JSON.stringify(notification.request.content.data)}
                </Text>
            </View>
            <Button
                title="Press to Send Notification"
                onPress={async () => {
                    await sendPushNotification()
                }}
            />
        </View>
    )
}
