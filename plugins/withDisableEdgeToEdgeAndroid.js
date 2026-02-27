// plugins/withDisableEdgeToEdgeAndroid.js
const { withMainActivity } = require('@expo/config-plugins')

function addImportKotlin(src) {
    if (src.includes('import androidx.core.view.WindowCompat')) return src
    // 插到 package 之后的 import 区域，尽量不破坏结构
    return src.replace(/^(package [^\n]+\n)/m, `$1\nimport androidx.core.view.WindowCompat\n`)
}

function addImportJava(src) {
    if (src.includes('import androidx.core.view.WindowCompat;')) return src
    return src.replace(/^(package [^;]+;\s*)/m, `$1\nimport androidx.core.view.WindowCompat;\n`)
}

function ensureCallInOnCreateKotlin(src) {
    // 如果已经有 setDecorFitsSystemWindows 调用就不重复加
    if (src.includes('WindowCompat.setDecorFitsSystemWindows')) return src

    // 找到 super.onCreate(...) 之后插入
    // 覆盖常见 Kotlin MainActivity 模板
    const re = /super\.onCreate\(([^)]*)\)\s*\n/
    if (re.test(src)) {
        return src.replace(
            re,
            (m) => `${m}    WindowCompat.setDecorFitsSystemWindows(window, true)\n`,
        )
    }

    // 如果没匹配到，尝试插入到 onCreate 开头
    const re2 = /override fun onCreate\(([^)]*)\)\s*\{\s*\n/
    if (re2.test(src)) {
        return src.replace(
            re2,
            (m) => `${m}    WindowCompat.setDecorFitsSystemWindows(window, true)\n`,
        )
    }

    return src
}

function ensureCallInOnCreateJava(src) {
    if (src.includes('WindowCompat.setDecorFitsSystemWindows')) return src

    const re = /super\.onCreate\(([^)]*)\);\s*\n/
    if (re.test(src)) {
        return src.replace(
            re,
            (m) => `${m}    WindowCompat.setDecorFitsSystemWindows(getWindow(), true);\n`,
        )
    }

    const re2 = /@Override\s*\n\s*protected void onCreate\(([^)]*)\)\s*\{\s*\n/
    if (re2.test(src)) {
        return src.replace(
            re2,
            (m) => `${m}    WindowCompat.setDecorFitsSystemWindows(getWindow(), true);\n`,
        )
    }

    return src
}

module.exports = function withDisableEdgeToEdgeAndroid(config) {
    return withMainActivity(config, (config) => {
        let src = config.modResults.contents

        const isKotlin =
            config.modResults.language === 'kt' || src.includes('override fun onCreate')

        if (isKotlin) {
            src = addImportKotlin(src)
            src = ensureCallInOnCreateKotlin(src)
        } else {
            src = addImportJava(src)
            src = ensureCallInOnCreateJava(src)
        }

        config.modResults.contents = src
        return config
    })
}
