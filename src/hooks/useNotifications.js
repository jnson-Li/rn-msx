import { useState, useEffect, useRef } from 'react'
import { Text, View, Button, Platform } from 'react-native'
import * as Device from 'expo-device'
import * as Notifications from 'expo-notifications'
import Constants from 'expo-constants'

function handleRegistrationError(errorMessage) {
    alert(errorMessage)
    throw new Error(errorMessage)
}

async function registerForPushNotificationsAsync() {
    if (Platform.OS === 'android') {
        await Notifications.setNotificationChannelAsync('default', {
            name: 'default',
            importance: Notifications.AndroidImportance.MAX,
            vibrationPattern: [0, 250, 250, 250],
            lightColor: '#FF231F7C',
        })
    }

    if (Device.isDevice) {
        const { status: existingStatus } = await Notifications.getPermissionsAsync()
        let finalStatus = existingStatus
        if (existingStatus !== 'granted') {
            const { status } = await Notifications.requestPermissionsAsync()
            finalStatus = status
        }
        if (finalStatus !== 'granted') {
            handleRegistrationError(
                'Permission not granted to get push token for push notification!',
            )
            return
        }
        const projectId =
            Constants?.expoConfig?.extra?.eas?.projectId ?? Constants?.easConfig?.projectId
        console.log('[ projectId ] >', projectId)
        if (!projectId) {
            handleRegistrationError('Project ID not found')
        }
        try {
            const pushTokenString = (
                await Notifications.getExpoPushTokenAsync({
                    projectId,
                })
            ).data
            console.log('pushTokenString', pushTokenString)
            return pushTokenString
        } catch (e) {
            handleRegistrationError(`${e}`)
            console.error('pushTokenString', pushTokenString)
        }
    } else {
        handleRegistrationError('Must use physical device for push notifications')
    }
}

export default function useNotifications() {
    const [expoPushToken, setExpoPushToken] = useState('')
    const [notification, setNotification] = useState(undefined)
    const [notificationResponse, setNotificationResponse] = useState(null)

    async function sendPushNotification(title, body, data) {
        const message = {
            to: expoPushToken,
            sound: 'default',
            title: title || 'Original Title',
            body: body || 'And here is the body!',
            data: data || { someData: 'goes here' },
        }

        await fetch('https://exp.host/--/api/v2/push/send', {
            method: 'POST',
            headers: {
                Accept: 'application/json',
                'Accept-encoding': 'gzip, deflate',
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(message),
        })
    }

    useEffect(() => {
        registerForPushNotificationsAsync()
            .then((token) => setExpoPushToken(token ?? ''))
            .catch((error) => setExpoPushToken(`${error}`))

        const notificationListener = Notifications.addNotificationReceivedListener(
            (notification) => {
                setNotification(notification)
            },
        )

        const responseListener = Notifications.addNotificationResponseReceivedListener(
            (response) => {
                setNotificationResponse(response)
                console.log('Notification clicked:', response)
            },
        )

        return () => {
            notificationListener.remove()
            responseListener.remove()
        }
    }, [])
    return { expoPushToken, notification, notificationResponse, sendPushNotification }
}
