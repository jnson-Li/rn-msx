# RN 项目使用 Xcode 启动并通过 VSCode 断点调试

本文用于统一团队在 macOS 上调试当前 React Native 工程的方式：

- Xcode 负责编译、安装和启动 iOS 模拟器；
- Expo Metro 负责提供 JavaScript bundle；
- VSCode 通过 Hermes Attach 调试 `.js`、`.jsx`、`.ts`、`.tsx` 代码。

## 端口统一规范

本项目所有本地 Metro 调试统一使用 `8089`：

| 用途 | 端口 | 说明 |
| --- | --- | --- |
| iOS 模拟器 | `8089` | `yarn ios` 已固定使用 |
| Android 模拟器 | `8089` | `yarn android` 已固定使用 |
| VSCode Hermes Attach | `8089` | 必须连接当前 Metro |
| `8081` | 不使用 | Expo/RN 默认端口，不作为本项目调试端口 |

同一台电脑只启动一个 Metro 服务。若 `8089` 已被其他进程占用，应先停止占用进程，不要让 iOS 和 Android 分别启动在不同端口。

## 一、环境要求

- macOS、Xcode 和 iOS Simulator；
- Node.js；
- Yarn；
- VSCode；
- VSCode 扩展 `React Native Tools`；
- 当前项目依赖已安装：

```bash
yarn install
```

## 二、在工程外安装 Metro 兼容依赖

VSCode React Native Tools 某些版本会调用 React Native CLI 启动包生成工具。当前项目是 Expo 工程，但该工具仍会检查 `@react-native/metro-config`。

当前先采用临时外部安装方案，不修改本工程的 `package.json` 和 `yarn.lock`。

由于 Node.js 会从当前工程目录向父级目录查找依赖，外部依赖目录必须是当前工程的父级目录。以当前目录结构为例，在 `MSX_RN` 目录执行：

```bash
cd ..
yarn add -D @react-native/metro-config@0.83.4
```

注意：报错中提到的是 `@react-native/metro-config`，不是普通的 `metro-config`。该命令会修改上一级 `MSX_RN` 目录的 `package.json` 和 `yarn.lock`，不会修改 `mystks_react_native` 工程文件。

如果把依赖安装在与工程无关的目录，例如 `~/metro-debug-deps`，Node.js 不会自动查找到它，VSCode 仍会报找不到模块。

安装后可在当前工程验证解析路径：

```bash
cd <项目根目录>
node -p "require.resolve('@react-native/metro-config')"
```

输出路径应指向父级目录下的 `node_modules/@react-native/metro-config`。

这是本地调试临时方案，不建议作为长期团队依赖管理方式。长期方案应将依赖安装在本工程并提交 `package.json`、`yarn.lock`。

项目自身的 Metro 配置仍然使用 `expo/metro-config`，见根目录 `metro.config.js`，不要把它替换成 React Native 默认配置。

## 三、启动 Metro

当前项目的 iOS、Android 调试端口均为 `8089`，不要使用默认的 `8081`：

```bash
yarn start
```

确认 Metro 启动后再继续下一步。

## 四、使用 Xcode 启动工程

必须打开 workspace，不要打开 xcodeproj：

```text
ios/DacThuanDEV.xcworkspace
```

在 Xcode 中选择：

```text
Scheme: DacThuanDEV
Device: 任意 iPhone Simulator
```

点击 Run，等待 App 安装并启动。

如果 App 无法连接 Metro，在 App 的 Dev Menu 中设置：

```text
Debug server host & port: 127.0.0.1:8089
```

## 五、使用命令启动模拟器

也可以在 VSCode“运行和调试”中选择以下配置：

- `RN: Run iOS Simulator`：执行 `yarn ios`，使用 Metro `8089`；
- `RN: Run Android Emulator`：执行 `yarn android`，使用 Metro `8089`。

也可以直接执行：

```bash
yarn ios
yarn android
```

两个命令不要同时启动各自的 Metro。需要同时调试多个平台时，共用同一个 `yarn start` Metro 服务。

## 六、VSCode Attach 配置

项目已经提供 `.vscode/launch.json`，核心配置如下：

```json
{
    "version": "0.2.0",
    "configurations": [
        {
            "name": "RN: Attach Hermes iOS (Xcode, Metro 8089)",
            "type": "reactnativedirect",
            "request": "attach",
            "cwd": "${workspaceFolder}",
            "useHermesEngine": true,
            "address": "127.0.0.1",
            "port": 8089,
            "sourceMaps": true,
            "trace": "log"
        }
    ]
}
```

操作步骤：

1. 在 VSCode 打开项目根目录；
2. 打开“运行和调试”面板；
3. 选择 `RN: Attach Hermes iOS (Xcode, Metro 8089)`；
4. 按 `F5`；
5. 在 RN 源码中设置断点并触发对应页面或操作。

该配置是 `attach`，只连接已经由 Xcode 启动的 App，不负责编译和启动 iOS 工程。

## 七、推荐启动顺序

每次调试按下面顺序执行：

```text
1. yarn start
2. Xcode 打开 ios/DacThuanDEV.xcworkspace 并 Run
3. VSCode 选择 RN: Attach Hermes iOS (Xcode, Metro 8089)
4. 按 F5
```

## 八、常见问题

### 1. Cannot resolve `@react-native/metro-config`

确认依赖安装在当前工程的父级目录，并执行：

```bash
cd ..
yarn add -D @react-native/metro-config@0.83.4
```

然后重启 VSCode。不要在当前 `mystks_react_native` 目录执行安装，也不要手动修改当前工程的 `package.json`。

### 2. VSCode 日志出现“正在启动包生成工具”

说明当前选择的不是 Attach 配置，或者 Metro 尚未启动。检查运行配置必须是：

```text
RN: Attach Hermes iOS (Xcode, Metro 8089)
```

不要选择：

- `Debug iOS Hermes`；
- `Run React Native`；
- `Attach to packager`；
- `Attach to Node Process`。

### 3. 断点显示灰色或无法命中

确认以下条件：

- App 是 Debug 构建；
- Metro 运行在 `8089`；
- VSCode 使用的是 Hermes Attach；
- 文件来自当前项目目录，而不是其他副本；
- 先触发对应代码路径，再观察断点是否绑定。

### 4. App 显示无法连接开发服务器

打开 App Dev Menu，将开发服务器设置为：

```text
127.0.0.1:8089
```

如果使用真机，不能填写 `127.0.0.1`，需要填写开发电脑在同一局域网中的 IP 地址，例如：

```text
192.168.1.100:8089
```

### 5. 是否可以使用 Attach to Node Process

不可以。`Attach to Node Process` 调试的是 Node.js 进程，不是 iOS App 内的 Hermes JavaScript 引擎。

### 6. 是否打开 `.xcodeproj`

不建议。当前工程包含 CocoaPods，应始终打开：

```text
ios/DacThuanDEV.xcworkspace
```
