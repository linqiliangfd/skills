#!/bin/bash
# 袁刚的微信公众号一键发布脚本

ARTICLE_PATH=$1
TEMPLATE=${2:-standard}

if [ -z "$ARTICLE_PATH" ]; then
    echo "用法: ./publish.sh <文章路径> [模板]"
    echo "示例: ./publish.sh /root/.openclaw/workspace-main/wechat-articles/my-article.md standard"
    exit 1
fi

echo "📝 正在发布文章: $ARTICLE_PATH"
echo "📋 使用模板: $TEMPLATE"
echo ""

cd /root/.openclaw/workspace/skills/wechat-article-publisher
python3 scripts/publish_wechat.py "$ARTICLE_PATH" --template $TEMPLATE

echo ""
echo "✅ 发布完成！请前往微信公众号后台查看草稿箱"