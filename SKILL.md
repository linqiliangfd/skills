---
name: yuangang-wechat-publisher
description: 袁刚的微信公众号文章发布技能 - 民生热点分析与自动发布
metadata:
  {
    "openclaw": {
      "requires": { "bins": ["python3"] },
      "install": [
        {
          "id": "python",
          "kind": "python",
          "label": "Install Python dependencies",
          "commands": [
            "pip3 install requests beautifulsoup4 markdown pyyaml Pillow -q"
          ]
        }
      ]
    }
  }
---

# 袁刚的微信公众号技能

> 袁刚专属：民生热点分析 + 文章撰写 + 微信公众号发布一体化流程

## 何时使用

当袁刚要求以下任务时触发本 skill：

- 分析今日实事新闻热点
- 选择热点后撰写微信公众号文章
- 发布文章到微信公众号草稿箱
- 将发布流程固化为自动化技能

## 工作流

### 第一步：搜索民生热点

使用 Tavily 搜索今日热点：

```bash
python3 /root/.openclaw/workspace-main/skills/tavily-search/scripts/tavily_search.py "2026年3月XX日 民生热点 消费 就业 住房 医疗 教育"
```

或搜索更具体的民生话题：
- 315消费者权益
- 食品安全
- 养老政策
- 就业形势
- 住房政策
- 医疗改革
- 教育公平

### 第二步：展示热点供用户选择

将热点整理为列表，格式：

```
### 分类名称
1. **热点标题** - 热点简介
2. **热点标题** - 热点简介
...
```

让用户回复热点编号进行选择。

### 第三步：撰写文章

根据用户选择的热点，使用大模型撰写微信公众号文章：

**文章结构建议**：
- 开头：热点引入，简述事件
- 核心：详细解读政策/事件影响
- 结尾：展望未来，回应民生

**文章要求**：
- 语言风格：温暖亲切，专业易懂
- 字数：800-1500字
- 格式：Markdown
- 保存路径：`/root/.openclaw/workspace-main/wechat-articles/`

### 第四步：发布到微信公众号

使用 wechat-article-publisher 技能发布：

```bash
cd /root/.openclaw/workspace/skills/wechat-article-publisher
python3 scripts/publish_wechat.py <文章路径> --template standard
```

**微信公众号配置**：
- app_id: wx8fd012dfd2b75250
- app_secret: 8c7eeb74908b3c2ee42188c9042ad05b
- author: 袁刚

## 技能文件结构

```
yuangang-wechat-publisher/
├── SKILL.md                    # 本技能说明
├── config.json                 # 微信公众号配置
└── scripts/
    └── publish.sh             # 一键发布脚本
```

## 常用命令

### 搜索民生热点
```bash
python3 /root/.openclaw/workspace-main/skills/tavily-search/scripts/tavily_search.py "2026年 民生热点"
```

### 发布文章
```bash
cd /root/.openclaw/workspace/skills/wechat-article-publisher
python3 scripts/publish_wechat.py <文章Markdown路径> --template standard
```

### 预览文章（不发布）
```bash
python3 scripts/publish_wechat.py <文章路径> --dry-run
```

## 输出结果

发布成功后会返回：
- `title`: 文章标题
- `draft_media_id`: 草稿箱ID
- `preview_html`: 预览HTML路径

---

**固化时间**: 2026-03-19  
**技能作者**: 大管家  
**使用者**: 袁刚