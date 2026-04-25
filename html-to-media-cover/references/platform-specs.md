# 自媒体平台封面尺寸规范

## 目录
- [平台尺寸定义](#平台尺寸定义)
- [适配模式说明](#适配模式说明)
- [使用示例](#使用示例)
- [验证规则](#验证规则)

## 概览
本文档定义了主流自媒体平台的封面尺寸规范，供 `adapt_image.py` 脚本使用。

## 平台尺寸定义

### 小红书 (xiaohongshu)
```json
{
  "width": 1080,
  "height": 1440,
  "ratio": "3:4",
  "description": "小红书封面"
}
```
- **特点**：竖版长图，适合图文结合
- **适用场景**：种草、教程、生活分享

### 微信公众号首图 (wechat)
```json
{
  "width": 900,
  "height": 383,
  "ratio": "2.35:1",
  "description": "公众号首图"
}
```
- **特点**：宽屏横图，适合大标题
- **适用场景**：文章封面、公众号头图

### 微信公众号方图 (wechat-square)
```json
{
  "width": 500,
  "height": 500,
  "ratio": "1:1",
  "description": "公众号方图"
}
```
- **特点**：正方形，适合图文并茂
- **适用场景**：次图、配图

### 抖音封面 (douyin)
```json
{
  "width": 1080,
  "height": 1920,
  "ratio": "9:16",
  "description": "抖音封面"
}
```
- **特点**：竖屏，适合移动端全屏
- **适用场景**：视频封面、短视频海报

### 微博配图 (weibo)
```json
{
  "width": 570,
  "height": 570,
  "ratio": "1:1",
  "description": "微博配图"
}
```
- **特点**：正方形，适合图文混排
- **适用场景**：微博配图、信息图

### B站封面 (bilibili)
```json
{
  "width": 1920,
  "height": 1080,
  "ratio": "16:9",
  "description": "B站封面"
}
```
- **特点**：宽屏，适合视频封面
- **适用场景**：视频封面、横版海报

### 知乎封面 (zhihu)
```json
{
  "width": 1200,
  "height": 675,
  "ratio": "16:9",
  "description": "知乎封面"
}
```
- **特点**：宽屏，适合专业内容
- **适用场景**：文章封面、长篇内容

### Instagram (instagram)
```json
{
  "width": 1080,
  "height": 1080,
  "ratio": "1:1",
  "description": "Instagram"
}
```
- **特点**：正方形，适合图片分享
- **适用场景**：照片、设计作品

### Instagram竖版 (instagram-portrait)
```json
{
  "width": 1080,
  "height": 1350,
  "ratio": "4:5",
  "description": "Instagram竖版"
}
```
- **特点**：竖版正方形比，适合肖像
- **适用场景**：肖像、竖版作品

## 适配模式说明

### crop（裁剪模式）
- **功能**：保留中心区域，裁剪到目标尺寸
- **适用场景**：
  - 封面制作，需要保留主体内容
  - 原图比例与目标比例差异较大
- **优点**：保证目标尺寸，内容完整
- **缺点**：会裁剪掉部分内容

### fit（填充模式）
- **功能**：保持比例缩放，填充背景色
- **适用场景**：
  - 完整内容展示，不想裁剪内容
  - 需要保留所有内容
- **优点**：保留所有内容
- **缺点**：会有空白边框

### stretch（缩放模式）
- **功能**：直接缩放到目标尺寸（可能变形）
- **适用场景**：
  - 背景图
  - 不严格要求比例的场景
- **优点**：精确匹配尺寸
- **缺点**：可能导致内容变形

## 使用示例

### 示例1：小红书封面
```bash
python scripts/adapt_image.py \
  --input-path ./image.png \
  --platform xiaohongshu \
  --output-path ./xiaohongshu-cover.png \
  --mode crop
```

### 示例2：公众号首图（填充模式）
```bash
python scripts/adapt_image.py \
  --input-path ./image.png \
  --platform wechat \
  --output-path ./wechat-cover.png \
  --mode fit \
  --bg-color "#F5F5F5"
```

### 示例3：自定义尺寸
```bash
python scripts/adapt_image.py \
  --input-path ./image.png \
  --custom-width 1080 \
  --custom-height 1920 \
  --output-path ./custom.png \
  --mode crop
```

### 示例4：批量适配多个平台
```bash
# 转换HTML为长图
python scripts/html_to_image.py \
  --html-path ./content.html \
  --output-path ./full.png \
  --width 1080 \
  --scale 2.0

# 适配不同平台
python scripts/adapt_image.py --input-path ./full.png --platform xiaohongshu --output-path ./xiaohongshu.png --mode crop
python scripts/adapt_image.py --input-path ./full.png --platform wechat --output-path ./wechat.png --mode crop
python scripts/adapt_image.py --input-path ./full.png --platform douyin --output-path ./douyin.png --mode crop
```

## 验证规则

### 输入验证
- 输入文件必须存在
- 输入文件必须是有效的图片格式（PNG、JPG等）
- 平台名称必须在预定义列表中

### 输出验证
- 输出图片尺寸必须符合目标平台规范
- 输出图片质量不低于95
- 输出文件大小合理（建议不超过5MB）

### 比例验证
- 裁剪模式：保留中心区域，确保关键内容可见
- 填充模式：保持原图比例，不变形
- 缩放模式：精确匹配目标尺寸

## 注意事项
- 尺寸单位：像素
- 图片格式：推荐PNG（支持透明背景）或JPG（文件更小）
- 背景色：填充模式使用，默认白色（#FFFFFF）
- 缩放质量：使用LANCZOS算法，保证清晰度
- 文件大小：建议控制在使用平台的限制范围内
