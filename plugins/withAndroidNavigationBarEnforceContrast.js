/**
 * 与 `['expo-navigation-bar', { enforceContrast: false }]` 中对 enforce 的处理一致，
 * 由 Expo config plugin 写入 styles.xml，避免把手改 native 当作唯一来源。
 *
 * 若更倾向只用官方包：可删本文件，在 app.config.js 改回 `expo-navigation-bar` 插件并执行 prebuild。
 */
const { createRunOncePlugin, withAndroidStyles } = require('@expo/config-plugins')

/** @param {import('@expo/config-plugins').ExportedConfigWithProps} config */
function applyEnforceNavigationBarContrast(config, enforceNavigationBarContrast) {
    const enforceNavigationBarContrastItem = {
        _: enforceNavigationBarContrast ? 'true' : 'false',
        $: {
            name: 'android:enforceNavigationBarContrast',
            'tools:targetApi': '29',
        },
    }
    const { style = [] } = config.modResults.resources
    const mainThemeIndex = style.findIndex(({ $ }) => $.name === 'AppTheme')
    if (mainThemeIndex === -1) {
        return config
    }
    const mainTheme = style[mainThemeIndex]
    const itemList = Array.isArray(mainTheme.item) ? mainTheme.item : [mainTheme.item].filter(Boolean)
    const enforceIndex = itemList.findIndex(({ $ }) => $.name === 'android:enforceNavigationBarContrast')
    if (enforceIndex !== -1) {
        itemList[enforceIndex] = enforceNavigationBarContrastItem
        style[mainThemeIndex].item = itemList
        return config
    }

    config.modResults.resources.style = [
        {
            $: style[mainThemeIndex].$,
            item: [enforceNavigationBarContrastItem, ...itemList],
        },
        ...style.filter(({ $ }) => $.name !== 'AppTheme'),
    ]

    return config
}

function withAndroidNavigationBarEnforceContrast(config, props = {}) {
    const enforce = props.enforce !== undefined ? props.enforce : false
    return withAndroidStyles(config, (cfg) => {
        applyEnforceNavigationBarContrast(cfg, enforce)
        return cfg
    })
}

module.exports = createRunOncePlugin(
    withAndroidNavigationBarEnforceContrast,
    'with-android-navigation-bar-enforce-contrast',
    '1.0.0',
)
