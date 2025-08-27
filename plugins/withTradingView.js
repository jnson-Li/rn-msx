const { withDangerousMod, withMainApplication, withXcodeProject } = require('@expo/config-plugins')
const fs = require('fs')
const path = require('path')

function copyRecursiveSync(src, dest) {
    if (!fs.existsSync(src)) return
    fs.mkdirSync(dest, { recursive: true })
    for (const entry of fs.readdirSync(src)) {
        const srcPath = path.join(src, entry)
        const destPath = path.join(dest, entry)
        const stat = fs.statSync(srcPath)
        if (stat.isDirectory()) copyRecursiveSync(srcPath, destPath)
        else fs.copyFileSync(srcPath, destPath)
    }
}

// ---- 注入 Android 原生代码 ----
function withTradingViewAndroid(config) {
    config = withDangerousMod(config, [
        'android',
        async (config) => {
            const projectRoot = config.modRequest.projectRoot
            const androidRoot = config.modRequest.platformProjectRoot

            // 1. 复制资源
            const vendorPath = path.join(projectRoot, 'assets/tradingview')
            const srcHtml = path.join(vendorPath, 'tv_index.html')
            const srcCL = path.join(vendorPath, 'charting_library')
            // const srcDatafeeds = path.join(vendorPath, 'datafeeds') // 新增
            const assetsDest = path.join(androidRoot, 'app/src/main/assets/tradingview')
            fs.mkdirSync(assetsDest, { recursive: true })
            if (fs.existsSync(srcHtml))
                fs.copyFileSync(srcHtml, path.join(assetsDest, 'tv_index.html'))
            copyRecursiveSync(srcCL, path.join(assetsDest, 'charting_library'))
            // copyRecursiveSync(srcDatafeeds, path.join(assetsDest, 'datafeeds'))
            // 2. 写 Java 文件
            const javaDir = path.join(androidRoot, 'app/src/main/java/com/tradingview')
            fs.mkdirSync(javaDir, { recursive: true })

            const javaManager = `package com.tradingview;

import android.webkit.WebView;
import android.webkit.WebViewClient;
import com.facebook.react.uimanager.SimpleViewManager;
import com.facebook.react.uimanager.ThemedReactContext;
import com.facebook.react.uimanager.annotations.ReactProp;

public class TradingViewChartManager extends SimpleViewManager<WebView> {
    
    @Override
    public String getName() { 
        return "TradingViewChart"; 
    }
    
    @Override
    protected WebView createViewInstance(ThemedReactContext reactContext) {
        WebView webView = new WebView(reactContext);
        webView.getSettings().setJavaScriptEnabled(true);
        webView.getSettings().setDomStorageEnabled(true);
        webView.getSettings().setAllowFileAccess(true);
        webView.getSettings().setAllowFileAccessFromFileURLs(true);
        webView.getSettings().setAllowUniversalAccessFromFileURLs(true);
        webView.setWebViewClient(new WebViewClient() {
            @Override
            public void onPageFinished(WebView view, String url) {
                super.onPageFinished(view, url);
                // 页面加载完成后，更新图表参数
                updateChart(view);
            }
        });
        webView.loadUrl("file:///android_asset/tradingview/tv_index.html");
        return webView;
    }
    
    private String symbol = "BINANCE:BTCUSDT";
    private String interval = "60";
    private String theme = "dark";
    
    @ReactProp(name = "symbol")
    public void setSymbol(WebView view, String symbol) {
        this.symbol = symbol != null ? symbol : "BINANCE:BTCUSDT";
        updateChart(view);
    }
    
    @ReactProp(name = "interval")
    public void setInterval(WebView view, String interval) {
        this.interval = interval != null ? interval : "60";
        updateChart(view);
    }
    
    @ReactProp(name = "theme")
    public void setTheme(WebView view, String theme) {
        this.theme = theme != null ? theme : "dark";
        updateChart(view);
    }
    
    private void updateChart(WebView view) {
        if (view != null) {
            String js = "if (typeof updateChart === 'function') { updateChart('" + 
                       symbol + "', '" + interval + "', '" + theme + "'); }";
            view.evaluateJavascript(js, null);
        }
    }
}`
            fs.writeFileSync(path.join(javaDir, 'TradingViewChartManager.java'), javaManager)

            const javaPackage = `package com.tradingview;

import com.facebook.react.ReactPackage;
import com.facebook.react.bridge.NativeModule;
import com.facebook.react.bridge.ReactApplicationContext;
import com.facebook.react.uimanager.ViewManager;

import java.util.Arrays;
import java.util.Collections;
import java.util.List;

public class TradingViewPackage implements ReactPackage {
    
    @Override
    public List<NativeModule> createNativeModules(ReactApplicationContext reactContext) {
        return Collections.emptyList();
    }
    
    @Override
    public List<ViewManager> createViewManagers(ReactApplicationContext reactContext) {
        return Arrays.<ViewManager>asList(new TradingViewChartManager());
    }
}`
            fs.writeFileSync(path.join(javaDir, 'TradingViewPackage.java'), javaPackage)

            return config
        },
    ])

    // ======= 修复 Android Kotlin 注册 =======
    config = withMainApplication(config, (config) => {
        let src = config.modResults.contents

        // 1. 添加 import（如果还没有的话）
        if (!src.includes('import com.tradingview.TradingViewPackage')) {
            // 找到 package 声明行并在其后添加 import
            src = src.replace(
                /(package\s+[^\n]+)/,
                `$1\n\nimport com.tradingview.TradingViewPackage`,
            )
        }

        // 2. 修复 getPackages() 方法 - 处理你原文件中的混乱情况
        if (!src.includes('TradingViewPackage()')) {
            // 先清理可能存在的错误语法
            src = src.replace(
                /val packages = PackageList\(this\)\.packages \+ listOf\([^)]*com\.tradingview\.TradingViewPackage\(\)[^)]*\)[^/]*\/\/ EXPO_PLUGIN_TRADINGVIEW_PACKAGE[^/]*\/\/ EXPO_PLUGIN_TRADINGVIEW_PACKAGE/g,
                'val packages = PackageList(this).packages + listOf(TradingViewPackage()) // EXPO_PLUGIN_TRADINGVIEW_PACKAGE',
            )

            // 如果还没有我们的包，添加它
            if (!src.includes('TradingViewPackage()')) {
                // 查找 getPackages() 方法并替换其内容
                const getPackagesRegex =
                    /(override fun getPackages\(\): List<ReactPackage> \{[\s\S]*?)(return packages)/

                if (getPackagesRegex.test(src)) {
                    src = src.replace(getPackagesRegex, (match, beforeReturn, returnStatement) => {
                        // 检查是否已经有包列表的定义
                        if (beforeReturn.includes('val packages')) {
                            // 如果有，确保它包含我们的包
                            let newBeforeReturn = beforeReturn
                            if (!newBeforeReturn.includes('TradingViewPackage()')) {
                                // 添加我们的包到现有列表
                                newBeforeReturn = newBeforeReturn.replace(
                                    /val packages = PackageList\(this\)\.packages(\s*\+\s*listOf\([^)]*\))?/,
                                    'val packages = PackageList(this).packages + listOf(TradingViewPackage()) // EXPO_PLUGIN_TRADINGVIEW_PACKAGE',
                                )
                            }
                            return newBeforeReturn + returnStatement
                        } else {
                            // 如果没有包列表定义，创建一个
                            return (
                                beforeReturn +
                                '            val packages = PackageList(this).packages + listOf(TradingViewPackage()) // EXPO_PLUGIN_TRADINGVIEW_PACKAGE\n            ' +
                                returnStatement
                            )
                        }
                    })
                } else {
                    // 如果找不到标准的 getPackages 格式，尝试更通用的方法
                    const simplePackagesRegex = /PackageList\(this\)\.packages/
                    if (simplePackagesRegex.test(src) && !src.includes('TradingViewPackage()')) {
                        src = src.replace(
                            /PackageList\(this\)\.packages/,
                            'PackageList(this).packages + listOf(TradingViewPackage()) // EXPO_PLUGIN_TRADINGVIEW_PACKAGE',
                        )
                    }
                }
            }
        }

        config.modResults.contents = src
        return config
    })

    return config
}

// ---- 注入 iOS 原生代码 ----
function withTradingViewIOS(config) {
    config = withDangerousMod(config, [
        'ios',
        async (config) => {
            const projectRoot = config.modRequest.projectRoot
            const iosRoot = config.modRequest.platformProjectRoot

            const vendorPath = path.join(projectRoot, 'assets/tradingview')
            const srcHtml = path.join(vendorPath, 'tv_index.html')
            const srcCL = path.join(vendorPath, 'charting_library')
            // const srcDatafeeds = path.join(vendorPath, 'datafeeds') // 新增
            const iosAssets = path.join(iosRoot, 'TradingViewAssets')
            fs.mkdirSync(iosAssets, { recursive: true })
            if (fs.existsSync(srcHtml))
                fs.copyFileSync(srcHtml, path.join(iosAssets, 'tv_index.html'))
            copyRecursiveSync(srcCL, path.join(iosAssets, 'charting_library'))
            // copyRecursiveSync(srcDatafeeds, path.join(assetsDest, 'datafeeds'))
            const iosDir = path.join(iosRoot, 'TradingView')
            fs.mkdirSync(iosDir, { recursive: true })

            const header = `#import <React/RCTViewManager.h>
#import <WebKit/WebKit.h>

@interface TradingViewChartManager : RCTViewManager
@end

@interface TradingViewChartView : WKWebView
@property (nonatomic, strong) NSString *symbol;
@property (nonatomic, strong) NSString *interval;
@property (nonatomic, strong) NSString *theme;
- (void)updateChart;
@end`
            fs.writeFileSync(path.join(iosDir, 'TradingViewChartManager.h'), header)

            const impl = `#import "TradingViewChartManager.h"

@implementation TradingViewChartView

- (instancetype)init {
    self = [super init];
    if (self) {
        self.symbol = @"BINANCE:BTCUSDT";
        self.interval = @"60";
        self.theme = @"dark";
        
        NSString *htmlPath = [[NSBundle mainBundle] pathForResource:@"tv_index" 
                                                             ofType:@"html" 
                                                        inDirectory:@"TradingViewAssets"];
        if (htmlPath) {
            NSURL *url = [NSURL fileURLWithPath:htmlPath];
            [self loadFileURL:url allowingReadAccessToURL:[url URLByDeletingLastPathComponent]];
        }
    }
    return self;
}

- (void)updateChart {
    NSString *js = [NSString stringWithFormat:@"if (typeof updateChart === 'function') { updateChart('%@', '%@', '%@'); }", 
                   self.symbol, self.interval, self.theme];
    [self evaluateJavaScript:js completionHandler:nil];
}

@end

@implementation TradingViewChartManager

RCT_EXPORT_MODULE(TradingViewChart)

- (UIView *)view {
    return [[TradingViewChartView alloc] init];
}

RCT_EXPORT_VIEW_PROPERTY(symbol, NSString)
RCT_EXPORT_VIEW_PROPERTY(interval, NSString)  
RCT_EXPORT_VIEW_PROPERTY(theme, NSString)

RCT_CUSTOM_VIEW_PROPERTY(symbol, NSString, TradingViewChartView) {
    view.symbol = json ? [RCTConvert NSString:json] : @"BINANCE:BTCUSDT";
    [view updateChart];
}

RCT_CUSTOM_VIEW_PROPERTY(interval, NSString, TradingViewChartView) {
    view.interval = json ? [RCTConvert NSString:json] : @"60";
    [view updateChart];
}

RCT_CUSTOM_VIEW_PROPERTY(theme, NSString, TradingViewChartView) {
    view.theme = json ? [RCTConvert NSString:json] : @"dark";
    [view updateChart];
}

@end`
            fs.writeFileSync(path.join(iosDir, 'TradingViewChartManager.m'), impl)

            return config
        },
    ])

    config = withXcodeProject(config, (config) => {
        const proj = config.modResults
        const iosRoot = config.modRequest.platformProjectRoot

        // 添加源文件到项目
        const groupKey =
            proj.findPBXGroupKey({ name: 'TradingView' }) ||
            proj.pbxCreateGroup('TradingView', 'TradingView')

        proj.addSourceFile(
            'TradingView/TradingViewChartManager.m',
            { target: proj.getFirstTarget().uuid },
            groupKey,
        )
        proj.addSourceFile(
            'TradingView/TradingViewChartManager.h',
            { target: proj.getFirstTarget().uuid },
            groupKey,
        )

        // 添加 TradingViewAssets 作为资源
        const assetsGroupKey =
            proj.findPBXGroupKey({ name: 'TradingViewAssets' }) ||
            proj.pbxCreateGroup('TradingViewAssets', 'TradingViewAssets')

        return config
    })

    return config
}

// ---- 导出插件 ----
module.exports = function withTradingView(config) {
    config = withTradingViewAndroid(config)
    config = withTradingViewIOS(config)
    return config
}
