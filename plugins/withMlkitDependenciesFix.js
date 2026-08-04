const { withAndroidManifest } = require('@expo/config-plugins')

const META_DATA_NAME = 'com.google.mlkit.vision.DEPENDENCIES'

function withMlkitDependenciesFix(config) {
    return withAndroidManifest(config, (config) => {
        const application = config.modResults.manifest.application?.[0]
        if (!application) return config

        application['meta-data'] = application['meta-data'] || []

        const existing = application['meta-data'].find(
            (item) => item.$?.['android:name'] === META_DATA_NAME,
        )

        if (existing) {
            existing.$['tools:node'] = 'remove'
            delete existing.$['android:value']
            delete existing.$['tools:replace']
        } else {
            application['meta-data'].push({
                $: {
                    'android:name': META_DATA_NAME,
                    'tools:node': 'remove',
                },
            })
        }

        const manifestAttrs = config.modResults.manifest.$
        if (!manifestAttrs['xmlns:tools']) {
            manifestAttrs['xmlns:tools'] = 'http://schemas.android.com/tools'
        }

        return config
    })
}

module.exports = withMlkitDependenciesFix
