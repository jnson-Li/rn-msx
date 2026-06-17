import * as FileSystem from 'expo-file-system/legacy'
import * as MediaLibrary from 'expo-media-library'

export type SaveImageParams = {
    fileName?: string
    dataUrl: string
}

export type SavePhotoPermissionStatus = 'granted' | 'denied' | 'need_settings'

export type EnsureSavePhotoPermissionResult = {
    status: SavePhotoPermissionStatus
}

type SaveImageMessage = {
    action: 'SAVE_IMAGE'
    params: SaveImageParams
}

export function parseSaveImageMessage(raw: string): SaveImageMessage | null {
    try {
        const msg = JSON.parse(raw)
        if (msg?.action === 'SAVE_IMAGE' && typeof msg.params?.dataUrl === 'string') {
            return msg as SaveImageMessage
        }
        return null
    } catch {
        return null
    }
}

/** 权限检查流程 */
export async function ensureSavePhotoPermission(): Promise<EnsureSavePhotoPermissionResult> {
    try {
        const currentPermission = await MediaLibrary.getPermissionsAsync(true)
        if (currentPermission.granted) {
            return { status: 'granted' }
        }

        if (currentPermission.canAskAgain === false) {
            return { status: 'need_settings' }
        }

        const requestedPermission = await MediaLibrary.requestPermissionsAsync(true)
        if (requestedPermission.granted) {
            return { status: 'granted' }
        }

        if (requestedPermission.canAskAgain === false) {
            return { status: 'need_settings' }
        }

        return { status: 'denied' }
    } catch (error) {
        console.error('保存相册权限请求失败:', error)
        throw error
    }
}

/** 写入相册逻辑 */
async function saveLocalImageToAlbum(localUri: string): Promise<void> {
    const assetUri = localUri.startsWith('file://') ? localUri : `file://${localUri}`
    await MediaLibrary.saveToLibraryAsync(assetUri)
}

async function writeBase64ImageToTempFile(dataUrl: string, fileName?: string): Promise<string> {
    const base64 = dataUrl.replace(/^data:image\/\w+;base64,/, '')
    const safeFileName = fileName || `image-${Date.now()}.png`
    const dir = FileSystem.cacheDirectory || FileSystem.documentDirectory
    if (!dir) {
        throw new Error('NO_CACHE_DIRECTORY')
    }

    const fileUri = `${dir}${safeFileName}`

    await FileSystem.writeAsStringAsync(fileUri, base64, {
        encoding: FileSystem.EncodingType.Base64,
    })

    return fileUri
}

/** 权限检查由调用方负责 */
export async function saveBase64ImageToAlbum(params: SaveImageParams): Promise<void> {
    const fileUri = await writeBase64ImageToTempFile(params.dataUrl, params.fileName)
    await saveLocalImageToAlbum(fileUri)
}
