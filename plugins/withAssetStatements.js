const { withAndroidManifest, withStringsXml } = require('@expo/config-plugins')

const META_DATA_NAME = 'asset_statements'
const STRING_NAME = 'asset_statements'

// Declares the app -> website half of the Digital Asset Links association
// (credential sharing / passkeys). The website -> app half lives in the hosted
// /.well-known/assetlinks.json. Android Credential Manager requires BOTH.
function withAssetStatements(config, props = {}) {
    const domain = props.domain
    if (!domain) return config

    const includeUrl = `https://${domain}/.well-known/assetlinks.json`
    // Android string-resource form: inner quotes must be backslash-escaped.
    const value = `[{ \\"include\\": \\"${includeUrl}\\" }]`

    // 1) Add the asset_statements string resource.
    config = withStringsXml(config, (config) => {
        const resources = config.modResults.resources
        resources.string = resources.string || []
        resources.string = resources.string.filter((s) => s?.$?.name !== STRING_NAME)
        resources.string.push({
            $: { name: STRING_NAME, translatable: 'false' },
            _: value,
        })
        return config
    })

    // 2) Add the <meta-data android:name="asset_statements"
    //    android:resource="@string/asset_statements"/> under <application>.
    config = withAndroidManifest(config, (config) => {
        const application = config.modResults.manifest.application?.[0]
        if (!application) return config

        application['meta-data'] = application['meta-data'] || []

        const existing = application['meta-data'].find(
            (item) => item.$?.['android:name'] === META_DATA_NAME,
        )
        if (existing) {
            existing.$['android:resource'] = '@string/asset_statements'
            delete existing.$['android:value']
        } else {
            application['meta-data'].push({
                $: {
                    'android:name': META_DATA_NAME,
                    'android:resource': '@string/asset_statements',
                },
            })
        }

        return config
    })

    return config
}

module.exports = withAssetStatements
