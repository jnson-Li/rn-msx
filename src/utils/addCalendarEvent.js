import { PermissionsAndroid, Platform } from 'react-native'
import { requireOptionalNativeModule } from 'expo-modules-core'

const DEFAULT_DURATION_MS = 60 * 60 * 1000
const DEFAULT_REMINDER_MINUTES = 15
const MAX_REMINDER_MINUTES = 7 * 24 * 60

const NATIVE_PERMISSION_CODES = new Set(['E_MISSING_PERMISSIONS', 'ERR_NO_PERMISSIONS'])
const SKIP_CALENDAR_NAME_RE = /holiday|birthday|birthdays|holidays|节假日|生日|訂閱|订阅/

const createCalendarError = (code, message) => {
    const error = new Error(message || code)
    error.code = code
    return error
}

const getNativeErrorCode = (error) =>
    String(error?.code || error?.nativeCode || '')

const isPermissionError = (error) => NATIVE_PERMISSION_CODES.has(getNativeErrorCode(error))

const loadCalendarModule = () => {
    if (!requireOptionalNativeModule('ExpoCalendar')) {
        throw createCalendarError('unavailable', 'EXPO_CALENDAR_NATIVE_MISSING')
    }

    return require('expo-calendar')
}

const toFiniteNumber = (value) => {
    const next = Number(value)
    return Number.isFinite(next) ? next : null
}

const toOptionalString = (value) => {
    if (typeof value !== 'string') return ''
    return value.trim()
}

export const normalizeCalendarEvent = (payload = {}) => {
    const title = toOptionalString(payload.title)
    const startAt = toFiniteNumber(payload.startAt)
    if (!title || startAt == null || startAt <= 0) {
        return null
    }

    const allDay = Boolean(payload.allDay)
    let endAt = toFiniteNumber(payload.endAt)
    if (endAt == null || endAt <= startAt) {
        endAt = allDay ? startAt + 24 * 60 * 60 * 1000 : startAt + DEFAULT_DURATION_MS
    }

    let reminderMinutes = toFiniteNumber(payload.reminderMinutes)
    if (reminderMinutes == null) {
        reminderMinutes = DEFAULT_REMINDER_MINUTES
    }
    reminderMinutes = Math.min(MAX_REMINDER_MINUTES, Math.max(0, Math.round(reminderMinutes)))

    return {
        title,
        startAt,
        endAt,
        allDay,
        notes: toOptionalString(payload.notes),
        location: toOptionalString(payload.location),
        reminderMinutes,
    }
}

const requestAndroidCalendarPermission = async () => {
    const writePermission = PermissionsAndroid.PERMISSIONS.WRITE_CALENDAR
    const readPermission = PermissionsAndroid.PERMISSIONS.READ_CALENDAR

    const writeGranted = await PermissionsAndroid.check(writePermission)
    const readGranted = await PermissionsAndroid.check(readPermission)
    if (writeGranted && readGranted) {
        return { status: 'granted' }
    }

    // 当前 APK 的 Manifest 里没有日历权限时，系统不会弹框，request 会立刻
    // 返回 NEVER_ASK_AGAIN，设置页也不会出现「日历」项。
    const writeResult = writeGranted
        ? PermissionsAndroid.RESULTS.GRANTED
        : await PermissionsAndroid.request(writePermission)
    const readResult = readGranted
        ? PermissionsAndroid.RESULTS.GRANTED
        : writeResult === PermissionsAndroid.RESULTS.GRANTED
          ? await PermissionsAndroid.request(readPermission)
          : writeResult

    console.log('[addCalendarEvent] android permission', { writeResult, readResult })

    if (
        writeResult === PermissionsAndroid.RESULTS.GRANTED &&
        readResult === PermissionsAndroid.RESULTS.GRANTED
    ) {
        return { status: 'granted' }
    }

    if (
        writeResult === PermissionsAndroid.RESULTS.NEVER_ASK_AGAIN ||
        readResult === PermissionsAndroid.RESULTS.NEVER_ASK_AGAIN
    ) {
        return { status: 'unavailable' }
    }

    return { status: 'denied' }
}

export const ensureCalendarPermission = async (Calendar) => {
    if (Platform.OS === 'android') {
        return requestAndroidCalendarPermission()
    }

    const current = await Calendar.getCalendarPermissionsAsync()
    if (current.granted) {
        return { status: 'granted' }
    }

    const requested = await Calendar.requestCalendarPermissionsAsync()
    if (requested.granted) {
        return { status: 'granted' }
    }

    if (requested.canAskAgain === false) {
        return { status: 'need_settings' }
    }

    return { status: 'denied' }
}

const resolveCalendarSource = async (Calendar) => {
    if (Platform.OS !== 'ios') {
        return { isLocalAccount: true, name: 'MSX' }
    }

    try {
        const defaultCalendar = await Calendar.getDefaultCalendarAsync()
        if (defaultCalendar?.source) {
            return defaultCalendar.source
        }
    } catch (error) {
        console.warn('[addCalendarEvent] getDefaultCalendarAsync failed:', error)
    }

    const calendars = await Calendar.getCalendarsAsync(Calendar.EntityTypes.EVENT)
    return calendars.find((item) => item?.source)?.source || null
}

const createFallbackCalendar = async (Calendar) => {
    try {
        const calendars = await Calendar.getCalendarsAsync(Calendar.EntityTypes.EVENT)
        const existing = calendars.find(
            (item) => item?.allowsModifications && (item.title === 'MSX' || item.name === 'MSX'),
        )
        if (existing?.id) {
            return existing.id
        }
    } catch (error) {
        console.warn('[addCalendarEvent] lookup MSX calendar failed:', error)
    }

    const source = await resolveCalendarSource(Calendar)
    if (Platform.OS === 'ios' && !source) {
        return ''
    }

    const accountName = source?.name || 'MSX'

    try {
        return await Calendar.createCalendarAsync({
            title: 'MSX',
            color: '#BCFF2F',
            entityType: Calendar.EntityTypes.EVENT,
            sourceId: source?.id,
            source,
            name: 'MSX',
            ownerAccount: accountName,
            accessLevel: Calendar.CalendarAccessLevel.OWNER,
            ...(Platform.OS === 'android'
                ? {
                      isVisible: true,
                      isSynced: true,
                      allowedReminders: [
                          Calendar.AlarmMethod.ALERT,
                          Calendar.AlarmMethod.DEFAULT,
                      ],
                      allowedAvailabilities: [Calendar.Availability.BUSY],
                  }
                : {}),
        })
    } catch (error) {
        console.warn('[addCalendarEvent] createFallbackCalendar failed:', error)
        return ''
    }
}

const isUsableAndroidCalendar = (item) => {
    if (!item?.id || !item.allowsModifications) return false
    if (item.isVisible === false) return false
    const label = `${item.title || ''} ${item.name || ''} ${item.source?.name || ''}`
    return !SKIP_CALENDAR_NAME_RE.test(label)
}

const uniqueIds = (ids) => ids.filter((id, index) => id && ids.indexOf(id) === index)

const resolveWritableCalendarIds = async (Calendar) => {
    if (Platform.OS === 'ios') {
        try {
            const defaultCalendar = await Calendar.getDefaultCalendarAsync()
            if (defaultCalendar?.id) {
                return [defaultCalendar.id]
            }
        } catch (error) {
            console.warn('[addCalendarEvent] getDefaultCalendarAsync failed:', error)
        }

        const calendars = await Calendar.getCalendarsAsync(Calendar.EntityTypes.EVENT)
        const writable = calendars.filter((item) => item.allowsModifications)
        const primary = writable.find((item) => item.isPrimary)
        const ids = uniqueIds([primary?.id, writable[0]?.id, await createFallbackCalendar(Calendar)])
        return ids
    }

    const calendars = await Calendar.getCalendarsAsync(Calendar.EntityTypes.EVENT)
    const writable = calendars.filter(isUsableAndroidCalendar)
    const msx = writable.find((item) => item.title === 'MSX' || item.name === 'MSX')
    const locals = writable.filter(
        (item) => item.source?.isLocalAccount || item.source?.type === 'LOCAL',
    )
    const primary = writable.find((item) => item.isPrimary)
    const created = msx?.id ? '' : await createFallbackCalendar(Calendar)

    return uniqueIds([
        msx?.id,
        ...locals.map((item) => item.id),
        created,
        primary?.id,
        ...writable.map((item) => item.id),
    ])
}

const resolveTimeZone = () => {
    try {
        const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone
        if (timeZone && /^[A-Za-z_]+\/[A-Za-z0-9_+\-]+$/.test(timeZone)) {
            return timeZone
        }
        if (timeZone === 'UTC') return timeZone
    } catch {
        // native default
    }
    return ''
}

const createEventOnCalendar = async (Calendar, calendarId, event, { withAlarms = true } = {}) => {
    const details = {
        title: event.title,
        startDate: new Date(event.startAt),
        endDate: new Date(event.endAt),
        allDay: event.allDay,
        notes: event.notes || undefined,
        location: event.location || undefined,
    }

    if (Platform.OS === 'ios') {
        const timeZone = resolveTimeZone()
        if (timeZone) {
            details.timeZone = timeZone
        }
    } else {
        details.availability = Calendar.Availability.BUSY
    }

    if (withAlarms) {
        details.alarms = [
            {
                relativeOffset: -event.reminderMinutes,
                ...(Platform.OS === 'android' ? { method: Calendar.AlarmMethod.ALERT } : {}),
            },
        ]
    }

    const eventId = await Calendar.createEventAsync(calendarId, details)
    return { eventId }
}

const openSystemCalendarComposer = async (Calendar, event) => {
    await Calendar.createEventInCalendarAsync({
        title: event.title,
        startDate: new Date(event.startAt),
        endDate: new Date(event.endAt),
        allDay: event.allDay,
        notes: event.notes || undefined,
        location: event.location || undefined,
    })
    return { openedSystemCalendar: true }
}

const rethrowCalendarError = (error) => {
    if (error?.code === 'invalid' || error?.code === 'denied' || error?.code === 'need_settings') {
        throw error
    }
    if (error?.code === 'no_calendar' || error?.code === 'unavailable') {
        throw error
    }
    if (isPermissionError(error)) {
        throw createCalendarError('denied', error.message)
    }
    throw createCalendarError('unknown', error?.message || 'CALENDAR_WRITE_FAILED')
}

export const addCalendarEvent = async (payload) => {
    const event = normalizeCalendarEvent(payload)
    if (!event) {
        throw createCalendarError('invalid', 'INVALID_EVENT')
    }

    const Calendar = loadCalendarModule()

    const permission = await ensureCalendarPermission(Calendar)
    if (permission.status !== 'granted') {
        throw createCalendarError(permission.status, 'CALENDAR_PERMISSION')
    }

    const calendarIds = await resolveWritableCalendarIds(Calendar)
    if (calendarIds.length === 0) {
        throw createCalendarError('no_calendar', 'NO_WRITABLE_CALENDAR')
    }

    let lastError = null
    for (const calendarId of calendarIds) {
        try {
            return await createEventOnCalendar(Calendar, calendarId, event, { withAlarms: true })
        } catch (error) {
            lastError = error
            console.warn(
                '[addCalendarEvent] createEventAsync failed:',
                calendarId,
                getNativeErrorCode(error),
                error,
            )
            if (isPermissionError(error)) {
                throw createCalendarError('denied', error.message)
            }
            try {
                return await createEventOnCalendar(Calendar, calendarId, event, {
                    withAlarms: false,
                })
            } catch (retryError) {
                lastError = retryError
            }
        }
    }

    if (Platform.OS === 'android') {
        try {
            return await openSystemCalendarComposer(Calendar, event)
        } catch (error) {
            console.warn('[addCalendarEvent] system calendar composer failed:', error)
            lastError = error
        }
    }

    rethrowCalendarError(lastError)
}
