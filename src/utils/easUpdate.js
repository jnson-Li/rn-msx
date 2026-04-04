import AsyncStorage from '@react-native-async-storage/async-storage'
import * as TaskManager from 'expo-task-manager'
import * as BackgroundTask from 'expo-background-task'
import * as Updates from 'expo-updates'

const APP_VARIANT = process.env.EXPO_PUBLIC_APP_VARIANT ?? ''
const BACKGROUND_TASK_NAME = 'task-run-expo-update'
const EAS_UPDATE_PENDING_KEY = 'eas-update-pending-reload'
const EAS_UPDATE_LAST_APPLIED_KEY = 'eas-update-last-applied'
const EAS_UPDATE_LAST_LAUNCH_KEY = 'eas-update-last-launch'

export const shouldShowEasUpdateIndicator = APP_VARIANT === 'preview-dev'

const safeParseJson = (value) => {
    if (!value) return null

    try {
        return JSON.parse(value)
    } catch (error) {
        console.error('[EAS Update] parse storage failed:', error)
        return null
    }
}

export const getCurrentUpdateInfo = () => ({
    appVariant: APP_VARIANT || null,
    updateId: Updates.updateId ?? null,
    channel: Updates.channel ?? null,
    runtimeVersion: Updates.runtimeVersion ?? null,
    createdAt: Updates.createdAt ? new Date(Updates.createdAt).toISOString() : null,
    isEmbeddedLaunch: Updates.isEmbeddedLaunch ?? null,
    isEnabled: Updates.isEnabled ?? false,
})

const buildLaunchFingerprint = (info) =>
    [
        info?.updateId ?? 'embedded',
        info?.createdAt ?? 'no-created-at',
        info?.runtimeVersion ?? 'no-runtime-version',
        info?.isEmbeddedLaunch ? 'embedded-launch' : 'ota-launch',
    ].join(':')

export const formatUpdateDisplayLabel = (info) => {
    if (!info?.isEnabled) return 'updates-disabled'

    const shortId = info?.updateId ? info.updateId.slice(0, 8) : 'embedded'
    const source = info?.isEmbeddedLaunch ? 'embedded' : 'ota'
    return `${source}/${shortId}`
}

export const getLastAppliedUpdateInfo = async () => {
    const raw = await AsyncStorage.getItem(EAS_UPDATE_LAST_APPLIED_KEY)
    return safeParseJson(raw)
}

export const consumeAppliedUpdateMarker = async () => {
    const currentInfo = getCurrentUpdateInfo()
    const currentFingerprint = buildLaunchFingerprint(currentInfo)
    const now = new Date().toISOString()

    await AsyncStorage.setItem(
        EAS_UPDATE_LAST_LAUNCH_KEY,
        JSON.stringify({
            checkedAt: now,
            fingerprint: currentFingerprint,
            currentInfo,
        }),
    )

    const rawPending = await AsyncStorage.getItem(EAS_UPDATE_PENDING_KEY)
    const pending = safeParseJson(rawPending)

    if (!pending) return null

    await AsyncStorage.removeItem(EAS_UPDATE_PENDING_KEY)

    const applied = pending.sourceFingerprint !== currentFingerprint
    const result = {
        ...pending,
        applied,
        appliedAt: now,
        currentInfo,
        currentFingerprint,
    }

    if (applied) {
        await AsyncStorage.setItem(EAS_UPDATE_LAST_APPLIED_KEY, JSON.stringify(result))
    }

    return result
}

const markPendingReload = async () => {
    const sourceInfo = getCurrentUpdateInfo()

    await AsyncStorage.setItem(
        EAS_UPDATE_PENDING_KEY,
        JSON.stringify({
            requestedAt: new Date().toISOString(),
            sourceInfo,
            sourceFingerprint: buildLaunchFingerprint(sourceInfo),
        }),
    )
}

if (!TaskManager.isTaskDefined(BACKGROUND_TASK_NAME)) {
    TaskManager.defineTask(BACKGROUND_TASK_NAME, async () => {
        try {
            if (!Updates.isEnabled) {
                console.log('[EAS Update] expo-updates is disabled for current build')
                return Promise.resolve()
            }

            const update = await Updates.checkForUpdateAsync()
            console.log('[EAS Update] update available:', update.isAvailable)

            if (!update.isAvailable) {
                return Promise.resolve()
            }

            await Updates.fetchUpdateAsync()
            await markPendingReload()
            await Updates.reloadAsync()
        } catch (error) {
            console.error('[EAS Update] background update failed:', error)
        }

        return Promise.resolve()
    })
}

export const setupBackgroundUpdates = async () => {
    try {
        if (!Updates.isEnabled) {
            console.log('[EAS Update] expo-updates is disabled for current build')
            return
        }

        const isRegistered = await TaskManager.isTaskRegisteredAsync(BACKGROUND_TASK_NAME)

        if (isRegistered) return

        await BackgroundTask.registerTaskAsync(BACKGROUND_TASK_NAME, {
            minimumInterval: 60 * 24,
        })
    } catch (error) {
        console.error('[EAS Update] register background task failed:', error)
    }
}

setupBackgroundUpdates()
