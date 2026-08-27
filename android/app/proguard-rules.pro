# Add project specific ProGuard rules here.
# By default, the flags in this file are appended to flags specified
# in /usr/local/Cellar/android-sdk/24.3.3/tools/proguard/proguard-android.txt
# You can edit the include path and order by changing the proguardFiles
# directive in build.gradle.
#
# For more details, see
#   http://developer.android.com/guide/developing/tools/proguard.html

# react-native-reanimated
-keep class com.swmansion.reanimated.** { *; }
-keep class com.facebook.react.turbomodule.** { *; }

# Add any project specific keep options here:

# @generated begin expo-build-properties - expo prebuild (DO NOT MODIFY)
-keep class com.learnium.RNDeviceInfo.** { *; }
-keep class com.google.android.gms.common.GoogleApiAvailability { *; }
-keep class com.google.android.gms.common.GoogleApiAvailabilityLight { *; }
-keep class com.google.android.gms.common.ConnectionResult { *; }
-dontwarn com.google.android.gms.**
-dontwarn com.engagelab.**
-dontwarn cn.engagelab.**
-dontwarn com.huawei.**
-dontwarn com.hihonor.**
-dontwarn com.xiaomi.**
-dontwarn com.heytap.**
-dontwarn com.vivo.**
-dontwarn com.meizu.**
-dontwarn android.telephony.HwTelephonyManager
-keep class com.engagelab.** { *; }
-keep class cn.engagelab.** { *; }
-keep class com.sdk.** { *; }
-keep class com.huawei.hms.** { *; }
-keep class com.hihonor.push.** { *; }
-keep class com.xiaomi.** { *; }
-keep class com.heytap.msp.** { *; }
-keep class com.vivo.push.** { *; }
-keep class com.meizu.cloud.pushsdk.** { *; }
# @generated end expo-build-properties