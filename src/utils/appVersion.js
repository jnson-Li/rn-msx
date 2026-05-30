export const APP_VERSION_MODAL_LAST_SHOWN_KEY = 'app_version_modal_last_shown'
export const APP_VERSION_CHECK_CACHE_KEY = 'app_version_check_cache'

export const getTodayKey = () => {
    const now = new Date()
    const year = now.getFullYear()
    const month = String(now.getMonth() + 1).padStart(2, '0')
    const day = String(now.getDate()).padStart(2, '0')

    return `${year}-${month}-${day}`
}

export const compareSemver = (versionA = '', versionB = '') => {
    const partsA = String(versionA)
        .split('.')
        .map((item) => Number.parseInt(item, 10) || 0)
    const partsB = String(versionB)
        .split('.')
        .map((item) => Number.parseInt(item, 10) || 0)
    const length = Math.max(partsA.length, partsB.length)

    for (let index = 0; index < length; index += 1) {
        const valueA = partsA[index] || 0
        const valueB = partsB[index] || 0

        if (valueA > valueB) return 1
        if (valueA < valueB) return -1
    }

    return 0
}

export const hasNewAppVersion = (latestVersion, currentVersion) => {
    return compareSemver(latestVersion, currentVersion) > 0
}
