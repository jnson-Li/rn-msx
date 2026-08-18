const { withGradleProperties, withAppBuildGradle } = require('@expo/config-plugins')

function upsertGradleProperty(props, key, value) {
    const idx = props.findIndex((p) => p.type === 'property' && p.key === key)
    if (idx >= 0) props[idx].value = value
    else props.push({ type: 'property', key, value })
    return props
}

// 默认 arm64-v8a-only；development 变体由 app.config.js 传入 ['arm64-v8a', 'x86_64']
// 以便模拟器原生运行（见 ANDROID_ABI_FILTERS）
module.exports = function withArm64Only(config, { abiFilters = ['arm64-v8a'] } = {}) {
    const abiPropertyValue = abiFilters.join(',')
    const abiGradleList = abiFilters.map((abi) => `"${abi}"`).join(', ')

    // 1) gradle.properties: reactNativeArchitectures=arm64-v8a[,x86_64]
    config = withGradleProperties(config, (config) => {
        config.modResults = upsertGradleProperty(
            config.modResults,
            'reactNativeArchitectures',
            abiPropertyValue,
        )
        return config
    })

    // 2) android/app/build.gradle: defaultConfig { ndk { abiFilters ... } }
    config = withAppBuildGradle(config, (config) => {
        let contents = config.modResults.contents

        // 已经注入过就不重复注入
        if (contents.includes(`abiFilters ${abiGradleList}`)) {
            return config
        }

        // 在 defaultConfig { ... } 里插入 ndk abiFilters
        const defaultConfigBlock = /defaultConfig\s*{\s*([\s\S]*?)\n\s*}/m
        const match = contents.match(defaultConfigBlock)

        if (match) {
            const insertion = `\n        ndk {\n            abiFilters ${abiGradleList}\n        }\n`
            contents = contents.replace(defaultConfigBlock, (full) => {
                // 把 insertion 插在 defaultConfig 末尾的 }
                return full.replace(/\n\s*}\s*$/m, `${insertion}\n    }`)
            })
        } else {
            // 极少数模板找不到 defaultConfig，就直接加一个（兜底）
            contents += `\nandroid {\n    defaultConfig {\n        ndk {\n            abiFilters ${abiGradleList}\n        }\n    }\n}\n`
        }

        config.modResults.contents = contents
        return config
    })

    return config
}
