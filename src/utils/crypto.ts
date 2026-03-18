import * as Crypto from 'expo-crypto'

export async function md5Password(password: string): Promise<string> {
    return Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.MD5, password)
}
