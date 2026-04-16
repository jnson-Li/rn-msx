const fs = require('fs')
const path = require('path')
const {
    IOSConfig,
    createRunOncePlugin,
    withDangerousMod,
    withEntitlementsPlist,
    withInfoPlist,
    withPodfile,
    withProjectBuildGradle,
} = require('@expo/config-plugins')

const pkg = require('../package.json')

const SUMSUB_PUBLIC_MAVEN_URL = 'https://maven.sumsub.com/repository/maven-public/'
const SUMSUB_PRIVATE_MAVEN_URL = 'https://maven.sumsub.com/repository/maven-private/'
const SUMSUB_SPECS_SOURCE = 'https://github.com/SumSubstance/Specs.git'
const COCOAPODS_SOURCE = 'https://cdn.cocoapods.org/'

const DEFAULT_OPTIONS = {
    fisherman: false,
    mrtdReader: false,
    videoIdent: false,
    eid: false,
    iosDeploymentTarget: '13.0',
    androidPrivateRepoUsernameEnv: 'SUMSUB_MAVEN_USERNAME',
    androidPrivateRepoPasswordEnv: 'SUMSUB_MAVEN_PASSWORD',
    iosCameraUsageDescription: 'Let us take a photo',
    iosMicrophoneUsageDescription: 'Time to record a video',
    iosPhotoLibraryUsageDescription: 'Let us pick a photo',
    iosLocationWhenInUseUsageDescription:
        'Please provide us with your geolocation data to prove your current location',
    iosMrtdNfcUsageDescription: 'Let us scan the document for more precise recognition',
    iosEidNfcUsageDescription: 'Let us scan the eID card to verify your identity',
}

function normalizeOptions(options = {}) {
    return {
        ...DEFAULT_OPTIONS,
        ...options,
    }
}

function compareVersions(a, b) {
    const left = String(a)
        .split('.')
        .map((value) => Number(value) || 0)
    const right = String(b)
        .split('.')
        .map((value) => Number(value) || 0)
    const maxLength = Math.max(left.length, right.length)

    for (let index = 0; index < maxLength; index += 1) {
        const l = left[index] || 0
        const r = right[index] || 0
        if (l > r) return 1
        if (l < r) return -1
    }

    return 0
}

function unique(items) {
    return Array.from(new Set(items.filter(Boolean)))
}

function escapeRegExp(value) {
    return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function withSumsubProjectBuildGradle(config, options) {
    return withProjectBuildGradle(config, (config) => {
        let contents = config.modResults.contents

        const publicRepoSnippet = `maven { url "${SUMSUB_PUBLIC_MAVEN_URL}" }`
        const privateRepoSnippet = `maven {\n      url "${SUMSUB_PRIVATE_MAVEN_URL}"\n      credentials {\n        username = findProperty("${options.androidPrivateRepoUsernameEnv}") ?: System.getenv("${options.androidPrivateRepoUsernameEnv}")\n        password = findProperty("${options.androidPrivateRepoPasswordEnv}") ?: System.getenv("${options.androidPrivateRepoPasswordEnv}")\n      }\n    }`

        const ensureRepoInAllProjects = (source, repoUrl, repoBlock) => {
            if (source.includes(repoUrl)) return source

            return source.replace(
                /allprojects\s*{\s*repositories\s*{/m,
                (match) => `${match}\n    ${repoBlock}`,
            )
        }

        contents = ensureRepoInAllProjects(contents, SUMSUB_PUBLIC_MAVEN_URL, publicRepoSnippet)

        if (options.eid) {
            contents = ensureRepoInAllProjects(
                contents,
                SUMSUB_PRIVATE_MAVEN_URL,
                privateRepoSnippet,
            )
        }

        config.modResults.contents = contents
        return config
    })
}

function updateTopLevelPodfile(content, options) {
    const existingPlatformMatch = content.match(/^\s*platform :ios,\s*['"]([^'"]+)['"]\s*$/m)
    const existingPlatform = existingPlatformMatch?.[1]
    const iosTarget =
        existingPlatform && compareVersions(existingPlatform, options.iosDeploymentTarget) > 0
            ? existingPlatform
            : options.iosDeploymentTarget

    let next = content
        .replace(/^\s*platform :ios,\s*['"][^'"]+['"]\s*$(?:\r?\n)?/gm, '')
        .replace(
            new RegExp(
                `^\\s*source ['"]${escapeRegExp(COCOAPODS_SOURCE)}['"]\\s*$(?:\\r?\\n)?`,
                'gm',
            ),
            '',
        )
        .replace(
            new RegExp(
                `^\\s*source ['"]${escapeRegExp(SUMSUB_SPECS_SOURCE)}['"]\\s*$(?:\\r?\\n)?`,
                'gm',
            ),
            '',
        )
        .replace(/^\s*ENV\['IDENSIC_WITH_[A-Z_]+'\]\s*=\s*'[^']*'\s*$(?:\r?\n)?/gm, '')
        .trimStart()

    const hasExistingPlatformLine = /^\s*platform :ios,\s*.+$/m.test(next)
    const featureEnvLines = [
        options.fisherman ? `ENV['IDENSIC_WITH_FISHERMAN'] = 'true'` : null,
        options.mrtdReader ? `ENV['IDENSIC_WITH_MRTDREADER'] = 'true'` : null,
        options.videoIdent ? `ENV['IDENSIC_WITH_VIDEOIDENT'] = 'true'` : null,
        options.eid ? `ENV['IDENSIC_WITH_EID'] = 'true'` : null,
    ].filter(Boolean)
    const headerLines = [
        `source '${COCOAPODS_SOURCE}'`,
        `source '${SUMSUB_SPECS_SOURCE}'`,
        ...featureEnvLines,
    ]

    if (!hasExistingPlatformLine) {
        headerLines.splice(2, 0, `platform :ios, '${iosTarget}'`)
    }

    next = `${headerLines.join('\n')}\n\n${next}`

    if (
        options.mrtdReader &&
        next.includes('use_flipper!') &&
        !next.includes("pod 'OpenSSL-Universal', :configurations => ['Debug', 'Release']")
    ) {
        next = next.replace(
            /(use_flipper!\s*(?:\([^)]*\))?\s*\n)/,
            `$1  if ENV['IDENSIC_WITH_MRTDREADER'] == 'true'\n    pod 'OpenSSL-Universal', :configurations => ['Debug', 'Release']\n  end\n`,
        )
    }

    return next
}

function withSumsubPodfile(config, options) {
    return withPodfile(config, (config) => {
        config.modResults.contents = updateTopLevelPodfile(config.modResults.contents, options)
        return config
    })
}

function withSumsubInfoPlist(config, options) {
    return withInfoPlist(config, (config) => {
        const infoPlist = config.modResults

        infoPlist.NSCameraUsageDescription =
            infoPlist.NSCameraUsageDescription ?? options.iosCameraUsageDescription
        infoPlist.NSMicrophoneUsageDescription =
            infoPlist.NSMicrophoneUsageDescription ?? options.iosMicrophoneUsageDescription
        infoPlist.NSPhotoLibraryUsageDescription =
            infoPlist.NSPhotoLibraryUsageDescription ?? options.iosPhotoLibraryUsageDescription
        infoPlist.NSLocationWhenInUseUsageDescription =
            infoPlist.NSLocationWhenInUseUsageDescription ??
            options.iosLocationWhenInUseUsageDescription

        if (options.videoIdent) {
            infoPlist.UIBackgroundModes = unique([...(infoPlist.UIBackgroundModes ?? []), 'audio'])
        }

        if (options.mrtdReader || options.eid) {
            infoPlist.NFCReaderUsageDescription =
                infoPlist.NFCReaderUsageDescription ??
                (options.eid ? options.iosEidNfcUsageDescription : options.iosMrtdNfcUsageDescription)
        }

        return config
    })
}

function withSumsubEntitlements(config, options) {
    return withEntitlementsPlist(config, (config) => {
        const entitlements = config.modResults

        if (options.mrtdReader || options.eid) {
            const identifiers = []

            if (options.mrtdReader) {
                identifiers.push('A0000002471001', 'A0000002472001', '00000000000000')
            }

            if (options.eid) {
                identifiers.push('A0000002471001', 'E80704007F00070302')
            }

            entitlements['com.apple.developer.nfc.readersession.formats'] = unique([
                ...(entitlements['com.apple.developer.nfc.readersession.formats'] ?? []),
                'TAG',
            ])
            entitlements['com.apple.developer.nfc.readersession.iso7816.select-identifiers'] =
                unique([
                    ...(entitlements[
                        'com.apple.developer.nfc.readersession.iso7816.select-identifiers'
                    ] ?? []),
                    ...identifiers,
                ])
        }

        return config
    })
}

function withSumsubBitcodeDisabled(config) {
    config.ios = {
        ...config.ios,
        bitcode: false,
    }
    return IOSConfig.Bitcode.withBitcode(config)
}

function syncOptionalAndroidModuleDependencies(content, options) {
    const moduleToggles = [
        {
            enabled: options.fisherman,
            artifact: 'idensic-mobile-sdk-fisherman',
        },
        {
            enabled: options.mrtdReader,
            artifact: 'idensic-mobile-sdk-nfc',
        },
        {
            enabled: options.videoIdent,
            artifact: 'idensic-mobile-sdk-videoident',
        },
        {
            enabled: options.eid,
            artifact: 'idensic-mobile-sdk-eid',
        },
    ]

    return moduleToggles.reduce((current, { enabled, artifact }) => {
        if (!enabled) return current

        const uncommentPattern = new RegExp(
            `^(\\s*)//\\s*(implementation\\s+["']com\\.sumsub\\.sns:${escapeRegExp(artifact)}:[^"']+["'])\\s*$`,
            'm',
        )

        if (uncommentPattern.test(current)) {
            return current.replace(uncommentPattern, '$1$2')
        }

        return current
    }, content)
}

function withSumsubAndroidPackagePatch(config, options) {
    return withDangerousMod(config, [
        'android',
        async (config) => {
            if (!options.fisherman && !options.mrtdReader && !options.videoIdent && !options.eid) {
                return config
            }

            let packageJsonPath

            try {
                packageJsonPath = require.resolve('@sumsub/react-native-mobilesdk-module/package.json', {
                    paths: [config.modRequest.projectRoot],
                })
            } catch (error) {
                console.warn(
                    '[withSumsub] Could not resolve @sumsub/react-native-mobilesdk-module during prebuild. Skipping optional Android module dependency patch.',
                )
                return config
            }

            const androidBuildGradlePath = path.join(
                path.dirname(packageJsonPath),
                'android',
                'build.gradle',
            )

            if (!fs.existsSync(androidBuildGradlePath)) {
                console.warn(
                    `[withSumsub] Missing Android build.gradle at ${androidBuildGradlePath}. Skipping optional Android module dependency patch.`,
                )
                return config
            }

            const original = fs.readFileSync(androidBuildGradlePath, 'utf8')
            const next = syncOptionalAndroidModuleDependencies(original, options)

            if (next !== original) {
                fs.writeFileSync(androidBuildGradlePath, next)
            }

            return config
        },
    ])
}

function withSumsub(config, options = {}) {
    const normalized = normalizeOptions(options)

    config = withSumsubProjectBuildGradle(config, normalized)
    config = withSumsubPodfile(config, normalized)
    config = withSumsubInfoPlist(config, normalized)
    config = withSumsubEntitlements(config, normalized)
    config = withSumsubBitcodeDisabled(config)
    config = withSumsubAndroidPackagePatch(config, normalized)

    return config
}

module.exports = createRunOncePlugin(withSumsub, 'with-sumsub', pkg.version)
