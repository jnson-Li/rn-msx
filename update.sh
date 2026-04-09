#!/bin/bash
# update.sh - 一键发布 Expo 热更新

# 使用时 需要先设置 权限 chmod +x update.sh 

#使用示例 ./update.sh [env] "message"

###  env 要更新的环境  development / preview-dev / preview-pro / test-ios / production  ###

###  message 更新的消息  ###

# 检查参数
if [ -z "$1" ]; then
  echo "❌ 请输入环境参数: development / preview-dev / preview-pro / test-ios / production"
  echo "用法示例: ./update.sh test-ios \"修复样式问题\""
  exit 1
fi

# 设置环境
ENV=$1
MESSAGE=$2

# 默认 commit message
if [ -z "$MESSAGE" ]; then
  MESSAGE="Update from update.sh on $(date)"
fi

# Ensure Expo/EAS reads app.config.js with a stable environment.
export NODE_ENV="${NODE_ENV:-development}"
export BABEL_ENV="${BABEL_ENV:-$NODE_ENV}"

# 分支与通道映射
if [ "$ENV" = "development" ]; then
  BRANCH="development"
  CONFIG_PROFILE="local"
elif [ "$ENV" = "preview-dev" ]; then
  BRANCH="preview-dev"
  CONFIG_PROFILE="local"
elif [ "$ENV" = "preview-pro" ]; then
  BRANCH="preview-pro"
  CONFIG_PROFILE="local"
elif [ "$ENV" = "test-ios" ]; then
  BRANCH="test-ios"
  CONFIG_PROFILE="local"
elif [ "$ENV" = "production" ]; then
  BRANCH="main"
  CONFIG_PROFILE="store"
else
  echo "❌ 无效的环境参数: $ENV"
  echo "只支持: development / preview-dev / preview-pro / test-ios / production"
  exit 1
fi

# 执行热更新发布
echo "🚀 正在向 [$ENV] 环境发布热更新（分支: $BRANCH, 配置: $CONFIG_PROFILE）"
EXPO_PUBLIC_APP_VARIANT="$ENV" EXPO_PUBLIC_APP_CONFIG_PROFILE="$CONFIG_PROFILE" eas update --branch $BRANCH --message "$MESSAGE"

echo "✅ 热更新完成: $ENV -> $BRANCH"
