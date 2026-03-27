# mystks_react_native

## iOS发版流程

拉取`main`分支代码
   ```
   git checkout main
   ```
打包准备
   ```
    eas env:pull
    yarn install
    rm -rf ios
    expo prebuild --platform ios --clean
   ```
打包
   ```
    #package.json修改版本号和buildNumber
    eas build --platform ios --profile production
   ```
提交苹果后台
   ```
    eas submit --platform ios
   ```


yarn update:predev "说明"

