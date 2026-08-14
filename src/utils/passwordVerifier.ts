import * as Crypto from 'expo-crypto'
import { getBytes, hexlify, scrypt, toUtf8Bytes } from 'ethers'

const SCRYPT_PARAMS = Object.freeze({
    algorithm: 'scrypt',
    version: 1,
    N: 32768,
    r: 8,
    p: 1,
    dkLen: 32,
})

export type LocalPasswordVerifier = typeof SCRYPT_PARAMS & {
    salt: string
    hash: string
}

const isSafeScryptN = (value: unknown): value is number =>
    Number.isInteger(value) &&
    Number(value) >= 16384 &&
    Number(value) <= 131072 &&
    (Number(value) & (Number(value) - 1)) === 0

export const sanitizeLocalPasswordVerifier = (value: unknown): LocalPasswordVerifier | null => {
    if (!value || typeof value !== 'object') return null

    const verifier = value as Partial<LocalPasswordVerifier>
    if (
        verifier.algorithm !== SCRYPT_PARAMS.algorithm ||
        verifier.version !== SCRYPT_PARAMS.version ||
        !isSafeScryptN(verifier.N) ||
        verifier.r !== SCRYPT_PARAMS.r ||
        verifier.p !== SCRYPT_PARAMS.p ||
        verifier.dkLen !== SCRYPT_PARAMS.dkLen ||
        typeof verifier.salt !== 'string' ||
        typeof verifier.hash !== 'string'
    ) {
        return null
    }

    try {
        if (getBytes(verifier.salt).length !== 16) return null
        if (getBytes(verifier.hash).length !== SCRYPT_PARAMS.dkLen) return null
    } catch {
        return null
    }

    return {
        algorithm: SCRYPT_PARAMS.algorithm,
        version: SCRYPT_PARAMS.version,
        N: verifier.N,
        r: verifier.r,
        p: verifier.p,
        dkLen: verifier.dkLen,
        salt: verifier.salt,
        hash: verifier.hash,
    }
}

export const createLocalPasswordVerifier = async (
    password: string,
): Promise<LocalPasswordVerifier> => {
    const salt = hexlify(await Crypto.getRandomBytesAsync(16))
    const hash = await scrypt(
        toUtf8Bytes(String(password)),
        salt,
        SCRYPT_PARAMS.N,
        SCRYPT_PARAMS.r,
        SCRYPT_PARAMS.p,
        SCRYPT_PARAMS.dkLen,
    )

    return {
        ...SCRYPT_PARAMS,
        salt,
        hash,
    }
}

const constantTimeEqual = (leftHex: string, rightHex: string) => {
    const left = getBytes(leftHex)
    const right = getBytes(rightHex)
    if (left.length !== right.length) return false

    let difference = 0
    for (let index = 0; index < left.length; index += 1) {
        difference |= left[index] ^ right[index]
    }
    return difference === 0
}

export const verifyLocalPassword = async (
    password: string,
    storedVerifier: unknown,
): Promise<boolean> => {
    const verifier = sanitizeLocalPasswordVerifier(storedVerifier)
    if (!verifier) return false

    const candidateHash = await scrypt(
        toUtf8Bytes(String(password)),
        verifier.salt,
        verifier.N,
        verifier.r,
        verifier.p,
        verifier.dkLen,
    )
    return constantTimeEqual(candidateHash, verifier.hash)
}
