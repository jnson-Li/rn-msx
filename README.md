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

