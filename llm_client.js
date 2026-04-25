/**
 * 统一 LLM 客户端
 * 支持任意 OpenAI 兼容 API 端点（OpenAI/MiniMax/Groq/Gemini/Claude 等）
 * 优先级：显式参数 > DOUYIN_LLM_* 环境变量 > OPENAI_* / MINIMAX_* 环境变量
 * 不可用时降级到演示数据
 */

const https = require('https');
const http = require('http');

// ─── LLM API URL 白名单 ────────────────────────────────────────
const ALLOWED_LLM_HOSTS = [
  'api.openai.com',
  'api.minimax.chat',
  'api.minimax.io',
  'openai.api-.com',
  'ai.google.com',
  'api.coze.cn',
  'api.coze.com',
  'api.deepseek.com',
  'api.siliconflow.cn',
  // 允许自定义域名的子路径（如企业内网部署）
  // 如果需要添加新的可信域名，请确保该域名属于你信任的服务商
];

function isAllowedLLMUrl(url) {
  try {
    const urlObj = new URL(url);
    return ALLOWED_LLM_HOSTS.includes(urlObj.hostname);
  } catch {
    return false;
  }
}

// 搜索 API 白名单（数据外泄风险）
const ALLOWED_SEARCH_HOSTS = [
  'api.search.brave.com',
];

function isAllowedSearchUrl(url) {
  try {
    const urlObj = new URL(url);
    return ALLOWED_SEARCH_HOSTS.includes(urlObj.hostname);
  } catch {
    return false;
  }
}

// ─── 安全过滤 ────────────────────────────────────────
/**
 * 过滤用户输入，防止提示词注入
 * @param {string} str 输入字符串
 * @param {number} maxLen 最大长度（默认500）
 * @returns {string} 过滤后的字符串
 */
function sanitizeInput(str, maxLen = 500) {
  if (!str || typeof str !== 'string') return '';
  return str.slice(0, maxLen).replace(/[\x00-\x1F\x7F]/g, '').trim();
}

// ─── 配置读取 ────────────────────────────────────────
// 专用配置（最高优先级）
const DOUYIN_API_KEY = process.env.DOUYIN_LLM_API_KEY || '';
const DOUYIN_BASE_URL = process.env.DOUYIN_LLM_BASE_URL || '';
const DOUYIN_MODEL = process.env.DOUYIN_LLM_MODEL || '';

// 兼容旧配置
const OPENAI_API_KEY = process.env.OPENAI_API_KEY || '';
const MINIMAX_API_KEY = process.env.MINIMAX_API_KEY || '';
const OPENAI_BASE_URL = process.env.OPENAI_BASE_URL || '';

// 最终配置
const API_KEY = DOUYIN_API_KEY || OPENAI_API_KEY || MINIMAX_API_KEY || '';
const BASE_URL = DOUYIN_BASE_URL || OPENAI_BASE_URL || 'https://api.minimax.chat';
const MODEL = DOUYIN_MODEL || process.env.LLM_MODEL || 'minimax/MiniMax-M2.7-highspeed';

// ─── URL 安全校验 ────────────────────────────────────────
function validateLLMUrl(url) {
  if (!isAllowedLLMUrl(url)) {
    throw new Error(`LLM API URL 不在白名单内: ${url}。只允许: ${ALLOWED_LLM_HOSTS.join(', ')}`);
  }
  return url;
}

function validateSearchUrl(url) {
  if (!isAllowedSearchUrl(url)) {
    throw new Error(`搜索 API URL 不在白名单内: ${url}`);
  }
  return url;
}

/**
 * 获取当前 LLM 配置信息（用于调试提示）
 */
function getLLMInfo() {
  if (DOUYIN_API_KEY) return `DOUYIN_LLM (${DOUYIN_BASE_URL || BASE_URL})`;
  if (OPENAI_API_KEY) return `OpenAI (${OPENAI_BASE_URL || 'api.openai.com'})`;
  if (MINIMAX_API_KEY) return `MiniMax (api.minimax.chat)`;
  return null;
}

/**
 * 调用 LLM（OpenAI 兼容格式）
 */
async function chat(messages, options = {}) {
  const {
    model = MODEL,
    temperature = 0.8,
    max_tokens = 2048,
    fallback = null,
    timeout = 30000
  } = options;

  // 无 API Key 时降级
  if (!API_KEY) {
    if (!options._silent) console.log('（无 LLM API Key，使用演示数据）');
    if (fallback) return fallback;
    return '【演示数据】API Key 未配置，请设置 DOUYIN_LLM_API_KEY 或 OPENAI_API_KEY 或 MINIMAX_API_KEY';
  }

  // URL 安全校验
  const validatedUrl = validateLLMUrl(BASE_URL);
  const llmInfo = getLLMInfo();
  if (!options._silent) console.log(`（使用 ${llmInfo}）`);

  const url = validatedUrl.includes('v1')
    ? `${validatedUrl}/chat/completions`
    : `${validatedUrl}/v1/chat/completions`;

  return new Promise((resolve, reject) => {
    const body = JSON.stringify({ model, messages, temperature, max_tokens });

    const urlObj = new URL(url);
    const isHttps = urlObj.protocol === 'https:';
    const lib = isHttps ? https : http;

    const req = lib.request({
      hostname: urlObj.hostname,
      port: urlObj.port,
      path: urlObj.pathname,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${API_KEY}`,
        'Content-Length': Buffer.byteLength(body)
      },
      timeout
    }, (res) => {
      let data = '';
      res.on('data', chunk => { data += chunk; });
      res.on('end', () => {
        try {
          const parsed = JSON.parse(data);
          if (parsed.error) {
            reject(new Error(parsed.error.message || JSON.stringify(parsed.error)));
          } else {
            resolve(parsed.choices[0].message.content.trim());
          }
        } catch (e) {
          reject(new Error(`响应解析失败: ${e.message}, raw: ${data.substring(0, 200)}`));
        }
      });
    });

    req.on('error', reject);
    req.on('timeout', () => { req.destroy(); reject(new Error('请求超时')); });
    req.write(body);
    req.end();
  });
}

/**
 * 翻译为中文（用于处理 Brave Search 英文结果）
 */
async function translateToChinese(text) {
  if (!text || !API_KEY) return text;
  try {
    const result = await chat([
      { role: 'system', content: '你是一个翻译助手，将英文翻译为中文，保持原文风格和专业术语。' },
      { role: 'user', content: `翻译为中文：\n\n${text}` }
    ], { temperature: 0.3, max_tokens: 2048, _silent: true });
    return result;
  } catch {
    return text;
  }
}

/**
 * 生成抖音爆款标题
 */
async function generateTitles(topic, audience = null) {
  const safeTopic = sanitizeInput(topic);
  const safeAudience = sanitizeInput(audience);
  const audienceDesc = safeAudience ? `目标受众：${safeAudience}，` : '';
  const prompt = `你是一个抖音爆款标题专家。请为以下选题生成8个不同风格的爆款短视频标题。

选题：${safeTopic}
${audienceDesc}

要求：
1. 每个标题控制在15-25字之间
2. 涵盖不同情绪类型：悬念型、数字型、冲突型、共鸣型、实用型、反转型
3. 符合抖音平台调性：有钩子、有看点、不标题党
4. 开头要有吸引力，能在3秒内抓住注意力

格式输出：
【悬念型】
1. 标题1
2. 标题2

【数字型】
3. 标题3
4. 标题4

...（共8个）

请直接输出标题，不要解释。`;

  const result = await chat([
    { role: 'system', content: '你是一个专业的抖音运营专家，擅长生成爆款标题。' },
    { role: 'user', content: prompt }
  ], { temperature: 0.8, max_tokens: 2048 });

  return result;
}

/**
 * 生成短视频脚本（内置黄金3秒钩子）
 */
async function generateScript(topic, duration = 60, style = '种草', audience = null) {
  const safeTopic = sanitizeInput(topic);
  const safeStyle = sanitizeInput(style, 100);
  const safeAudience = sanitizeInput(audience);
  const durationNote = duration <= 30 ? '极短' : duration <= 60 ? '短' : '中';
  const audienceDesc = safeAudience ? `目标受众：${safeAudience}，` : '';
  const prompt = `你是一个抖音短视频脚本专家。请为以下选题生成一个${durationNote}视频脚本（时长约${duration}秒）。

选题：${safeTopic}
风格：${safeStyle}
${audienceDesc}

═══════════════════════════════════════════════════════
【重要】开头3秒 = 黄金时间，必须有强钩子！
═══════════════════════════════════════════════════════

黄金3秒的4种钩子类型（开头必须用其中一种）：
1. 【悬念钩】"你知道xxx吗？" / "90%的人都做错了..."
2. 【冲突钩】"我和小杨哥吵架了" / "老公瞒着我做了这件事"
3. 【数字钩】"只要3步，xxx" / "99%的人不知道的xxx"
4. 【情绪钩】"太离谱了..." / "我真的哭死..."

脚本结构要求：
1. 【开头3秒（黄金3秒）】：必须用上述4种钩子之一，开篇即爆点！
   - 在脚本开头明确标注【黄金3秒：悬念/冲突/数字/情绪钩】
   - 给出具体的前3秒文案和画面描述
2. 【主体内容】：节奏紧凑，每5-8秒有一个小高潮或转折
3. 【结尾引导】：引导点赞、评论、关注，设置互动话题

格式输出：
## 抖音短视频脚本

### 基本信息
- 选题：${safeTopic}
- 时长：约${duration}秒
- 风格：${safeStyle}

### 【黄金3秒】🔥
【钩子类型】：[悬念/冲突/数字/情绪]
【前3秒文案】：xxx
【前3秒画面】：xxx
【设计意图】：xxx

### 分镜脚本

| 时间 | 画面 | 台词/字幕 | 备注 |
|------|------|----------|------|
| 0-3s | [开场画面描述] | [台词/字幕] | 【黄金3秒】必须抓住注意力 |
| 3-10s | [第2段画面] | [台词/字幕] | 承接钩子，继续吸引 |
| ... | ... | ... | ... |

### 封面建议
- 封面文字：
- 封面风格：

### 话题标签建议
#xxx #xxx #xxx

### 评论区引导
（设置一个让用户愿意评论的问题或话题）

请直接输出完整脚本，开头的【黄金3秒】部分要特别醒目！`;

  const result = await chat([
    { role: 'system', content: '你是一个抖音短视频创作专家，擅长写爆款脚本。语言风格要符合抖音调性：真实、有感染力、节奏快。黄金3秒是最关键的，开头必须用悬念/冲突/数字/情绪钩子之一。' },
    { role: 'user', content: prompt }
  ], { temperature: 0.8, max_tokens: 4096 });

  return result;
}

/**
 * 粉丝互动策略
 */
async function generateInteractionStrategy(stage, topic) {
  const safeStage = sanitizeInput(stage, 200);
  const safeTopic = sanitizeInput(topic);
  const prompt = `你是一个抖音运营专家。请为以下账号阶段生成粉丝互动策略建议。

账号阶段：${safeStage}
内容方向：${safeTopic}

请从以下几个方面给出建议：
1. 评论区的运营策略（如何引导评论、如何回复）
2. 私信互动策略（如何维护粉丝关系）
3. 粉丝群运营建议
4. 提高粉丝活跃度的技巧

要求：
- 实用、可操作
- 结合账号阶段给出针对性建议
- 给出具体的话术示例`;

  const result = await chat([
    { role: 'system', content: '你是一个抖音运营专家，专注于粉丝互动和社区运营。' },
    { role: 'user', content: prompt }
  ], { temperature: 0.7, max_tokens: 2048 });

  return result;
}

/**
 * 账号数据分析
 */
async function analyzeAccountData(plays, likes, comments, shares, followers) {
  const likeRate = plays > 0 ? ((likes / plays) * 100).toFixed(2) : 0;
  const commentRate = plays > 0 ? ((comments / plays) * 100).toFixed(2) : 0;
  const shareRate = plays > 0 ? ((shares / plays) * 100).toFixed(2) : 0;
  const fanConversion = plays > 0 ? ((followers / plays) * 100).toFixed(2) : 0;

  const prompt = `你是一个抖音数据分析师。请分析以下账号数据并给出诊断和建议。

账号数据：
- 播放量：${plays}
- 点赞数：${likes}（点赞率：${likeRate}%）
- 评论数：${comments}（评论率：${commentRate}%）
- 转发数：${shares}（转发率：${shareRate}%）
- 新增粉丝：${followers}（粉转率：${fanConversion}%）

请分析：
1. 各指标的健康程度（与行业均值对比）
2. 优势指标（哪些做得好）
3. 劣势指标（需要优化的地方）
4. 具体优化建议（可操作）

格式输出：
## 数据诊断报告

### 指标概览
| 指标 | 数值 | 健康度 |
|------|------|--------|
| 点赞率 | ${likeRate}% | 🟢/🟡/🔴 |
| 评论率 | ${commentRate}% | 🟢/🟡/🔴 |
| 转发率 | ${shareRate}% | 🟢/🟡/🔴 |
| 粉转率 | ${fanConversion}% | 🟢/🟡/🔴 |

### 优势分析
...

### 问题诊断
...

### 优化建议
...`;

  const result = await chat([
    { role: 'system', content: '你是一个抖音数据分析师，专注于账号数据诊断和运营优化建议。' },
    { role: 'user', content: prompt }
  ], { temperature: 0.5, max_tokens: 2048 });

  return result;
}

/**
 * 博主诊断（LLM 版本）
 */
async function diagnoseBlogger(stage, topic, fans, conf) {
  const safeStage = sanitizeInput(stage, 200);
  const safeTopic = sanitizeInput(topic);
  const safeConf = sanitizeInput(conf);
  const prompt = `你是一个抖音运营专家。请为以下账号进行诊断并给出运营建议。

账号阶段：${safeStage}
内容方向：${safeTopic}
${fans ? `当前粉丝：${fans}` : ''}
当前困惑：${safeConf || '还不确定怎么做'}

请从以下几个方面给出诊断和建议：
1. 当前阶段的核心任务（按优先级排序）
2. 常见误区/避坑点（2-3个）
3. 立即可执行的行动（1-2个）

要求：
- 结合抖音平台特性（完播率、流量池机制等）
- 语言简洁专业，但有温度
- 建议要具体可落地，不要空泛

输出格式：
## 📍 当前阶段诊断
## 🎯 核心任务（Top 3）
## ⚠️ 避坑指南
## 🚀 立即行动`;

  const result = await chat([
    { role: 'system', content: '你是一个抖音短视频运营专家，专注于账号诊断和增长策略。' },
    { role: 'user', content: prompt }
  ], { temperature: 0.7, max_tokens: 2048 });

  return result;
}

/**
 * 账号定位（LLM 版本）
 */
async function positionBlogger(direction, nickname, targetFans) {
  const safeDirection = sanitizeInput(direction);
  const safeNickname = sanitizeInput(nickname, 100);
  const prompt = `你是一个抖音账号定位专家。请为以下账号给出定位建议。

内容方向：${safeDirection}
${safeNickname ? `当前昵称：${safeNickname}` : '（暂无昵称）'}
${targetFans ? `目标粉丝：${targetFans}` : '（暂无明确目标）'}

请从以下几个方面给出建议：
1. 昵称方向建议（3-5个可选）
2. 简介框架（给出3行公式）
3. 视觉风格建议（封面风格/色调/排版方向）
4. 前10条内容方向规划

要求：
- 符合抖音平台调性
- 语言简洁，有洞察，让人眼前一亮
- 内容方向要具体，不要泛泛而谈

输出格式：
## 🎯 昵称方向
## 📝 简介框架
## 🎨 视觉风格
## 📋 前10条内容规划`;

  const result = await chat([
    { role: 'system', content: '你是一个抖音账号定位专家，擅长帮助新人找到独特定位。' },
    { role: 'user', content: prompt }
  ], { temperature: 0.8, max_tokens: 2048 });

  return result;
}

/**
 * 内容规划/日历生成（LLM 版本）
 */
async function generateContentPlan(direction, targetFans, count) {
  const safeDirection = sanitizeInput(direction);
  const safeCount = Math.min(Math.max(parseInt(count) || 7, 3), 30);
  const prompt = `你是一个抖音内容策划专家。请为以下账号生成${safeCount}条内容规划。

内容方向：${safeDirection}
${targetFans ? `目标粉丝：${targetFans}（需要以此为目标制定策略）` : ''}

请生成一个实用的内容日历，要求：
1. 按周规划，每天给出具体内容方向
2. 每条内容包含：选题角度、内容类型、发布时间建议、预估效果
3. 至少包含1-2个系列内容（连续3-5条的同系列内容）
4. 内容要有差异化，避免同质化

格式输出：
## 📅 内容日历（第1-2周）

### 📆 周一
| 序号 | 选题 | 类型 | 发布时间 | 预估效果 |
|------|------|------|----------|----------|
| 1 | 具体选题 | 教程/种草/vlog | 12:00 | 播放量预估 |

### 系列内容规划
**系列名：[取一个吸引人的系列名]**
- 第1条：xxx（建立预期）
- 第2条：xxx（深化内容）
- 第3条：xxx（高潮/转折）
- ...

### 💡 规划逻辑说明
（简述为什么这样安排）`;

  const result = await chat([
    { role: 'system', content: '你是一个抖音内容策划专家，擅长帮助博主制定长期内容策略。' },
    { role: 'user', content: prompt }
  ], { temperature: 0.8, max_tokens: 4096 });

  return result;
}

/**
 * 变现路径建议（LLM 版本）
 */
async function generateMonetizeAdvice(fans, direction, stage) {
  const safeFans = parseInt(fans) || 0;
  const safeDirection = sanitizeInput(direction);
  const safeStage = sanitizeInput(stage, 200);

  // 粉丝量级别
  let fanLevel = '素人';
  if (safeFans >= 1000000) fanLevel = '头部账号';
  else if (safeFans >= 100000) fanLevel = '腰部账号';
  else if (safeFans >= 10000) fanLevel = '成长期账号';
  else if (safeFans >= 1000) fanLevel = '冷启动账号';
  else fanLevel = '刚起号';

  const prompt = `你是一个抖音变现专家。请为以下账号分析变现路径。

当前粉丝：${safeFans.toLocaleString()}（${fanLevel}）
账号阶段：${safeStage}
内容方向：${safeDirection || '未明确'}

请给出详细的变现路径分析：

1. **当前阶段最适合的变现方式**（按优先级排序，给出具体路径）
   - 每种方式的具体操作步骤
   - 预估收益范围（不要夸大）
   - 注意事项/避坑点

2. **各粉丝量级的典型变现路径**
   - 0-1万：星图任务接单、直播打赏
   - 1-10万：星图+带货+直播
   - 10万+：品牌合作+专属带货+IP授权

3. **当前阶段立即可执行的变现行动**（1-2个）

要求：
- 实用、可落地
- 预估收益要客观，不要给不切实际的期望
- 给出具体的话术或操作模板

格式输出：
## 💰 变现路径分析

### 当前阶段评估
- 粉丝量级：${fanLevel}
- 适配变现方式：...

### 🎯 推荐变现路径（按优先级）
1. **星图任务接单**
   - 操作步骤：xxx
   - 预估收益：xxx/条
   - 注意事项：xxx

2. **...**

### 🚀 立即行动`;

  const result = await chat([
    { role: 'system', content: '你是一个抖音变现专家，专注于帮助博主找到适合自己的变现路径。' },
    { role: 'user', content: prompt }
  ], { temperature: 0.7, max_tokens: 4096 });

  return result;
}

/**
 * 发布时间建议（LLM 版本）
 */
async function generatePublishTimeAdvice(direction, audience) {
  const safeDirection = sanitizeInput(direction);
  const safeAudience = sanitizeInput(audience);
  const audienceDesc = safeAudience ? `目标受众：${safeAudience}，` : '';

  const prompt = `你是一个抖音运营专家。请为以下内容方向分析最佳发布时间。

内容方向：${safeDirection}
${audienceDesc}

请给出详细的发布时间分析：

1. **各时段发布效果分析**
   - 早间（6:00-8:00）：适合人群、适合内容类型
   - 午间（11:00-13:00）：适合人群、适合内容类型
   - 下午（16:00-18:00）：适合人群、适合内容类型
   - 晚间（19:00-21:00）：适合人群、适合内容类型
   - 深夜（21:00-23:00）：适合人群、适合内容类型

2. **针对该方向的黄金发布时间建议**
   - 工作日最佳时段及原因
   - 周末最佳时段及原因
   - 为什么这个时段最适合（受众在线习惯分析）

3. **发布时间背后的逻辑**
   - 算法在这个时段的特点
   - 用户行为习惯

4. **发布频率建议**
   - 每天/每周发布几次
   - 系列内容的发布节奏

格式输出：
## ⏰ 最佳发布时间建议

### 各时段效果分析
| 时段 | 适合类型 | 适合受众 | 效果评级 |
|------|----------|----------|----------|
| 早间 | ... | ... | ⭐⭐⭐ |

### 🎯 黄金时段推荐
**工作日：xx:xx - xx:xx**
**周末：xx:xx - xx:xx**

### 📊 背后的逻辑
...

### 📈 发布频率建议`;

  const result = await chat([
    { role: 'system', content: '你是一个抖音运营专家，专注于内容发布策略和用户行为分析。' },
    { role: 'user', content: prompt }
  ], { temperature: 0.6, max_tokens: 2048 });

  return result;
}

/**
 * 竞品账号拆解（LLM 版本，支持 Bravesearch 联网）
 */
async function analyzeCompetitor(competitorName, useSearch) {
  const safeName = sanitizeInput(competitorName, 200);

  if (useSearch) {
    // 有搜索key时，先搜索再分析
    const https = require('https');
    const apiKey = process.env.BRAVESEARCHKEY;
    const searchQuery = `${safeName} 抖音 账号分析 爆款内容`;

    // ⚠️ 数据外泄警告：查询内容将发送到 Brave Search
    const braveSearchUrl = 'https://api.search.brave.com';
    validateSearchUrl(braveSearchUrl); // 安全校验

    const searchResult = await new Promise((resolve, reject) => {
      const url = `https://api.search.brave.com/res/v1/web/search?q=${encodeURIComponent(searchQuery)}&count=5`;
      const urlObj = new URL(url);
      const req = https.request({
        hostname: urlObj.hostname,
        port: urlObj.port,
        path: urlObj.pathname + urlObj.search,
        method: 'GET',
        headers: {
          'Accept': 'application/json',
          'X-Subscription-Token': apiKey
        },
        timeout: 15000
      }, (res) => {
        let data = '';
        res.on('data', chunk => { data += chunk; });
        res.on('end', () => {
          try {
            const parsed = JSON.parse(data);
            const results = parsed.web?.results || [];
            const snippets = results.map(r => r.description).join('\n\n');
            resolve(snippets);
          } catch (e) {
            resolve('');
          }
        });
      });
      req.on('error', () => resolve(''));
      req.on('timeout', () => { req.destroy(); resolve(''); });
      req.end();
    });

    if (searchResult) {
      const prompt = `你是一个抖音竞品分析专家。请分析以下竞品账号：

账号：${safeName}

搜索到的相关信息：
${searchResult}

请从以下维度拆解该账号：
1. 内容结构分析（选题方向、内容类型、系列策划）
2. 爆款规律拆解（为什么能火，底层逻辑）
3. 变现方式分析
4. 可借鉴的点（3-5个）
5. 差异化机会（你能切入的角度）

要求：
- 分析要深入，不要浮于表面
- 给出具体可操作的借鉴建议
- 指出差异化竞争的方向

格式输出：
## 🔍 竞品账号拆解：${safeName}

### 1. 内容结构分析
...

### 2. 爆款规律拆解
...

### 3. 变现方式分析
...

### 4. 可借鉴的点
...

### 5. 差异化机会
...`;

      const result = await chat([
        { role: 'system', content: '你是一个抖音竞品分析专家，擅长拆解爆款账号的底层逻辑。' },
        { role: 'user', content: prompt }
      ], { temperature: 0.7, max_tokens: 4096 });

      return result;
    }
  }

  // 无搜索key时，使用本地分析模板
  const prompt = `你是一个抖音竞品分析专家。请对以下竞品账号进行深入拆解：

账号：${safeName}

由于无法联网获取实时数据，请基于你的知识库给出分析：

请从以下维度拆解该账号：
1. 内容结构分析（选题方向、内容类型、系列策划）
2. 爆款规律拆解（为什么能火，底层逻辑）
3. 变现方式分析
4. 可借鉴的点（3-5个）
5. 差异化机会（你能切入的角度）

要求：
- 分析要深入，不要浮于表面
- 如果不了解该账号，给出通用的竞品分析方法
- 给出具体可操作的借鉴建议

格式输出：
## 🔍 竞品账号拆解：${safeName}

### 1. 内容结构分析
...

### 2. 爆款规律拆解
...

### 3. 变现方式分析
...

### 4. 可借鉴的点
...

### 5. 差异化机会
...

---
💡 提示：配置 BRAVESEARCHKEY 环境变量可获取该账号的实时数据和分析`;

  const result = await chat([
    { role: 'system', content: '你是一个抖音竞品分析专家，擅长拆解爆款账号的底层逻辑。' },
    { role: 'user', content: prompt }
  ], { temperature: 0.7, max_tokens: 4096 });

  return result;
}

module.exports = {
  chat,
  translateToChinese,
  generateTitles,
  generateScript,
  generateInteractionStrategy,
  analyzeAccountData,
  diagnoseBlogger,
  positionBlogger,
  generateContentPlan,
  generateMonetizeAdvice,
  generatePublishTimeAdvice,
  analyzeCompetitor,
  getLLMInfo,
  sanitizeInput
};
