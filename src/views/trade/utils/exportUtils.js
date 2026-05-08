import { Buffer } from 'buffer'
import * as FileSystem from 'expo-file-system/legacy'
import * as Sharing from 'expo-sharing'

export const toBase64 = async (value) => {
    if (!value) return ''
    if (typeof value === 'string') return value
    if (value instanceof ArrayBuffer) {
        return Buffer.from(value).toString('base64')
    }
    if (ArrayBuffer.isView(value)) {
        return Buffer.from(value.buffer, value.byteOffset, value.byteLength).toString('base64')
    }
    if (typeof value?.arrayBuffer === 'function') {
        const arrayBuffer = await value.arrayBuffer()
        return Buffer.from(arrayBuffer).toString('base64')
    }
    throw new Error('invalid-export-data')
}

export const shareXlsxFile = async (base64, fileName, dialogTitle) => {
    const dir = FileSystem.cacheDirectory || FileSystem.documentDirectory
    const fileUri = `${dir}${fileName}`
    await FileSystem.writeAsStringAsync(fileUri, base64, {
        encoding: FileSystem.EncodingType.Base64,
    })
    if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(fileUri, {
            mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
            UTI: 'org.openxmlformats.spreadsheetml.sheet',
            dialogTitle,
        })
    }
}

export const extractRawData = (res, failedMsg) => {
    if (res?.extra?.code && res.extra.code !== 0) {
        throw new Error(res.extra.msg || failedMsg)
    }
    const rawData = res?.data ?? res
    if (rawData && (rawData instanceof ArrayBuffer || rawData.byteLength !== undefined)) {
        try {
            const text = new TextDecoder().decode(new Uint8Array(rawData))
            const json = JSON.parse(text)
            if (json.code && json.code !== 0) throw new Error(json.msg || failedMsg)
        } catch (e) {
            if (!(e instanceof SyntaxError)) throw e
        }
    }
    if (!rawData) throw new Error(failedMsg)
    return rawData
}
