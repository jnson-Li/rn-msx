const { withDangerousMod } = require('@expo/config-plugins')
const fs = require('fs')
const path = require('path')

module.exports = (config) => {
    return withDangerousMod(config, [
        'ios',
        async (cfg) => {
            const iosPath = path.join(cfg.modRequest.projectRoot, 'ios')
            const podsPath = path.join(iosPath, 'Pods')

            if (fs.existsSync(podsPath)) {
                console.log('Pods 目录已存在')
                return cfg
            }

            console.log('未检测到 Pods 目录')
            return cfg
        },
    ])
}
