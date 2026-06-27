# mystks_react_native

## iOS发版流程

拉取`main`分支代码
   ```
   git checkout main
   ```
环境安装
   ```
   npm install -g eas-cli
   eas env:pull  # 选择 production
   yarn install
   rm -rf ios
   expo prebuild --platform ios --clean
   ```
版本打包
   ```
   git pull
   #package.json修改版本号和 buildNumber(提交testflight后,buildNumber需要改变,不能重复提交)
   eas build --platform ios --profile production
   ```
提交苹果后台(testflight)
   ```
    eas submit --platform ios
    # 选择最近打包的那个任务
   ```


yarn update:predev "说明"

# eas打包分支说明
  测试环境分支：preview-dev、preview-pro、test-ios

  生产环境分支：production-android（android APK文件分支）、production（商店分支）

## 测试环境打包流程


# Android生成项目命令
 "android-dev": "expo prebuild --platform android --clean",

# IOS生成项目命令
  "ios-pre-c": "expo prebuild --platform ios --clean",

# 项目本地服务启动命令
 "start": "expo start",

## android 最低支持版本 JDK 17
## IOS 最低支持版本 Xcode 26

# 打包之前在package.json 修改 buildNumber + version ，buildNumber + version 组合不能和之前重复，测试环境只需要修改buildNumber即可


# Android打包命令
   "build-android-pre": "eas build --profile preview-dev --platform android",

# IOS打包命令，此命令会自动打包然后发布到 TestFlight ，执行命令后出现输入帐号就输入n跳过
  "build:submit": "eas build --platform ios --profile test-ios --auto-submit",