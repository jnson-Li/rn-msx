#!/bin/bash
# update.sh - 一键发布 Expo 热更新

# 使用时 需要先设置 权限 chmod +x update.sh 

#使用示例 ./update.sh [env] "message"

###  env 要更新的环境  preview 或 production  ###

###  message 更新的消息  ###

# 检查参数
if [ -z "$1" ]; then
  echo "❌ 请输入环境参数: preview 或 production"
  echo "用法示例: ./update.sh preview \"修复样式问题\""
  exit 1
fi

# 设置环境
ENV=$1
MESSAGE=$2

# 默认 commit message
if [ -z "$MESSAGE" ]; then
  MESSAGE="Update from update.sh on $(date)"
fi

# 分支与通道映射
if [ "$ENV" = "preview-dev" ]; then
  BRANCH="preview-dev"
elif [ "$ENV" = "preview-pro" ]; then
  BRANCH="preview-pro"
elif [ "$ENV" = "production" ]; then
  BRANCH="main"
else
  echo "❌ 无效的环境参数: $ENV"
  echo "只支持: preview 或 production"
  exit 1
fi

# 执行热更新发布
echo "🚀 正在向 [$ENV] 环境发布热更新（分支: $BRANCH）"
eas update --branch $BRANCH --message "$MESSAGE"

echo "✅ 热更新完成: $ENV -> $BRANCH"
