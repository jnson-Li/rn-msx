import * as Clipboard from 'expo-clipboard'
export const useCopyToClipboard = async (copiedText) => {
    await Clipboard.setStringAsync(copiedText)
}
