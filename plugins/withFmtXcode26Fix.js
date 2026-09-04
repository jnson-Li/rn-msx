const { createRunOncePlugin, withPodfile } = require('@expo/config-plugins')
const pkg = require('../package.json')

const PATCH_MARKER = 'Xcode 26 workaround: disable fmt consteval'

const FMT_POST_INSTALL = `
    # ${PATCH_MARKER}
    # fmt 11.0.2 + Apple Clang 21 (Xcode 26.4) fails consteval in FMT_STRING.
    # Official fix is fmt 12.1.0; RN 0.83 still pins 11.0.2.
    fmt_base = File.join(installer.sandbox.root, 'fmt', 'include', 'fmt', 'base.h')
    if File.exist?(fmt_base)
      content = File.read(fmt_base)
      unless content.include?('${PATCH_MARKER}')
        patched = content.gsub(
          /^(#elif defined\\(__cpp_consteval\\)\\n#  define FMT_USE_CONSTEVAL) 1/,
          "// ${PATCH_MARKER}\\n\\\\1 0"
        )
        if patched != content
          File.chmod(0644, fmt_base)
          File.write(fmt_base, patched)
        end
      end
    end
`

function withFmtXcode26Fix(config) {
    return withPodfile(config, (config) => {
        let contents = config.modResults.contents
        if (contents.includes(PATCH_MARKER)) {
            return config
        }

        const reactNativePostInstall = `react_native_post_install(
      installer,
      config[:reactNativePath],
      :mac_catalyst_enabled => false,
      :ccache_enabled => ccache_enabled?(podfile_properties),
    )`

        if (!contents.includes(reactNativePostInstall)) {
            console.warn('[withFmtXcode26Fix] Podfile post_install block not found, skip')
            return config
        }

        config.modResults.contents = contents.replace(
            reactNativePostInstall,
            `${reactNativePostInstall}\n${FMT_POST_INSTALL}`,
        )
        return config
    })
}

module.exports = createRunOncePlugin(withFmtXcode26Fix, 'withFmtXcode26Fix', pkg.version)
