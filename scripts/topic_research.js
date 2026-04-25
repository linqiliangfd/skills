#!/usr/bin/env node
/**
 * 抖音选题研究脚本 v1.0
 * 用法: node topic_research.js --topic "选题" / --keyword "关键词" / --hot / --competitor "竞品名"
 */

const https = require('https');
const http = require('http');
const { URL } = require('url');
const { translateToChinese } = require('../llm_client');

// ─── 演示数据（无API Key时返回）────────────────────────────
const DEMO_DATA = {
  hot: [
    { topic: '反向旅游', heat: 98, trend: '↑', notes: '避开人从众，小众目的地受追捧', categories: ['旅行', '生活方式'] },
    { topic: '存钱打卡', heat: 95, trend: '↑', notes: '年轻人攒钱热潮，实用性强', categories: ['理财', '生活'] },
    { topic: '职场吐槽', heat: 92, trend: '→', notes: '打工人共鸣强，评论率高', categories: ['职场', '情感'] },
    { topic: '露营生活方式', heat: 88, trend: '↑', notes: '户外热潮持续，年轻人追捧', categories: ['户外', '生活'] },
    { topic: 'AI工具使用', heat: 85, trend: '↑', notes: '效率提升需求旺盛', categories: ['科技', '教程'] },
    { topic: '平替好物', heat: 83, trend: '↑', notes: '消费降级下的实用主义', categories: ['种草', '生活'] },
    { topic: '一人食食谱', heat: 80, trend: '→', notes: '单身经济，实用收藏率高', categories: ['美食', '生活'] },
    { topic: '极简穿搭', heat: 78, trend: '→', notes: '稳定需求，长期可做', categories: ['时尚', '穿搭'] },
  ],
  keyword: [
    { title: '这个东西便宜又好用，80%的人不知道', score: 92, type: '种草', reason: '价格悬念+实用价值' },
    { title: '学会这招，3秒搞定XXX', score: 88, type: '教程', reason: '强实用，立即可用的技巧' },
    { title: '一天赚了XXX，但我后悔了', score: 85, type: 'vlog', reason: '反差感强，引流效果好' },
    { title: 'XX天内变化，最后一个绝了', score: 82, type: '测评', reason: '过程感强，有期待感' },
    { title: '为什么我不推荐XX', score: 78, type: '避坑', reason: '反差感，评论率高' },
    { title: 'XX VS XX｜真实对比', score: 76, type: '测评', reason: '解决选择焦虑' },
    { title: '均价20的XX清单｜附链接', score: 74, type: '种草', reason: '价格锚点明确，实用性强' },
    { title: 'XX之后我变了｜真实故事', score: 72, type: 'vlog', reason: '情感共鸣强，人设加分' },
  ]
};

// 本地选题生成器（无需API）
const TOPIC_TEMPLATES = {
  美食: [
    '打工人快手早餐', '一人食食谱', '空气炸锅食谱', '减脂餐合集',
    '平替美食探店', '宿舍做饭日记', '周末早午餐Brunch', '咖啡店平替',
  ],
  生活方式: [
    '存钱打卡记录', '极简生活分享', '早睡早起打卡', '自律日常vlog',
    '消费降级生活', '独居日记', '断舍离记录', '低成本生活灵感',
  ],
  职场: [
    '打工人日常', '职场吐槽大会', '面试干货分享', '职场沟通技巧',
    '副业赚钱记录', '职场技能提升', '裸辞日记', '职场人际关系',
  ],
  美妆: [
    '早C晚A护肤', '新手化妆教程', '平价替代测评', '换季护肤routine',
    '早八人快速妆容', '素颜霜测评', '气垫对比', '新手护肤指南',
  ],
  穿搭: [
    '小个子显高穿搭', '梨形身材遮胯', '职场通勤穿搭', '平价替代大牌',
    '一周穿搭不重样', '换季衣橱整理', '黄皮显白颜色', '微胖显瘦穿搭',
  ],
  旅行: [
    '反向旅游攻略', '小众目的地探索', '周末短途游', '穷游攻略',
    '露营生活记录', '城市周边游', '旅行打包技巧', '景点避坑指南',
  ],
  科技: [
    'AI工具使用教程', 'ChatGPT技巧', '效率工具推荐', '数码产品测评',
    'App使用心得', 'Chrome插件推荐', 'AI写作技巧', '自媒体工具',
  ],
  亲子: [
    '带娃日常vlog', '辅食制作分享', '早教启蒙', '母婴好物推荐',
    '职场妈妈日记', '亲子穿搭', '哄睡技巧', '育儿经验分享',
  ],
};

function generateLocalTopics(category) {
  const templates = TOPIC_TEMPLATES[category] || TOPIC_TEMPLATES['生活方式'];
  return templates.map((t, i) => ({
    topic: t,
    heat: 85 - i * 3,
    trend: '→',
    notes: '本地生成选题供参考',
    categories: [category]
  }));
}

// ─── Brave Search ────────────────────────────────────────
function braveSearch(query, count = 10) {
  const BRAVE_SEARCH_KEY = process.env.BRAVE_SEARCH_KEY || '';

  return new Promise((resolve, reject) => {
    if (!BRAVE_SEARCH_KEY) {
      reject(new Error('BRAVE_SEARCH_KEY_NOT_SET'));
      return;
    }

    const params = new URLSearchParams({
      q: query + ' site:douyin.com OR site:bytedance.com OR site:iesdouyin.com',
      count: String(count),
      language: 'zh-CN'
    });

    const url = `https://api.search.brave.com/rest/v2/search?q=${encodeURIComponent(query)}&count=${count}&lang=zh-CN`;

    const urlObj = new URL(url);
    const req = https.request({
      hostname: urlObj.hostname,
      port: 443,
      path: urlObj.pathname + urlObj.search,
      method: 'GET',
      headers: {
        'Accept': 'application/json',
        'X-Subscription-Token': BRAVE_SEARCH_KEY
      },
      timeout: 15000
    }, (res) => {
      let data = '';
      res.on('data', chunk => { data += chunk; });
      res.on('end', () => {
        try {
          const parsed = JSON.parse(data);
          const results = (parsed.results || []).slice(0, count);
          resolve(results);
        } catch (e) {
          reject(new Error(`Brave Search 解析失败: ${e.message}`));
        }
      });
    });

    req.on('error', reject);
    req.on('timeout', () => { req.destroy(); reject(new Error('搜索超时')); });
    req.end();
  });
}

// ─── CLI 入口 ────────────────────────────────────────
const args = process.argv.slice(2);

function parseArgs(argList) {
  const result = {};
  for (let i = 0; i < argList.length; i++) {
    if (argList[i].startsWith('--')) {
      const key = argList[i].replace('--', '');
      const val = argList[i + 1];
      if (val && !val.startsWith('--')) {
        result[key] = val;
        i++;
      } else {
        result[key] = true;
      }
    }
  }
  return result;
}

function printHotTopics(data) {
  console.log('\n🔥 抖音热点话题榜\n');
  console.log('┌──────┬────────────────────────┬──────┬───────┬────────────────────────────────────────┐');
  console.log('│ 排名 │ 话题                   │ 热度 │ 趋势  │ 备注                                   │');
  console.log('├──────┼────────────────────────┼──────┼───────┼────────────────────────────────────────┤');
  data.forEach((item, i) => {
    const trendSymbol = item.trend === '↑' ? '📈' : item.trend === '↓' ? '📉' : '➡️ ';
    const cats = (item.categories || []).join('、');
    console.log(`│ ${String(i + 1).padStart(4)} │ ${item.topic.padEnd(20)} │ ${String(item.heat).padStart(4)} │ ${trendSymbol}    │ ${(item.notes + (cats ? ` [${cats}]` : '')).substring(0, 38).padEnd(38)} │`);
  });
  console.log('└──────┴────────────────────────┴──────┴───────┴────────────────────────────────────────┘');
  console.log('\n💡 选标题材建议：选择与你账号定位相关的话题，结合自身特色做差异化内容');
}

function printKeywordResearch(data, keyword) {
  console.log(`\n📊 关键词「${keyword}」选题方向\n`);
  console.log('┌──────┬────────────────────────────────────────┬───────┬────────────────────────────────────────┐');
  console.log('│ 排名 │ 选题方向                               │ 分数   │ 推荐理由                               │');
  console.log('├──────┼────────────────────────────────────────┼───────┼────────────────────────────────────────┤');
  data.forEach((item, i) => {
    console.log(`│ ${String(i + 1).padStart(4)} │ ${item.title.substring(0, 30).padEnd(30)} │ ${String(item.score).padStart(4)}  │ ${item.reason.substring(0, 30).padEnd(30)} │`);
  });
  console.log('└──────┴────────────────────────────────────────┴───────┴────────────────────────────────────────┘');
  console.log('\n💡 建议：选择分数高且与账号定位匹配的选题方向');
}

async function main() {
  const opts = parseArgs(args);

  // 无参数时显示帮助
  if (Object.keys(opts).length === 0 || opts.help || opts.h) {
    console.log('用法:');
    console.log('  node topic_research.js --topic "选题"        # 单题深挖');
    console.log('  node topic_research.js --keyword "关键词"    # 关键词选题');
    console.log('  node topic_research.js --hot               # 热点话题');
    console.log('  node topic_research.js --competitor "竞品" # 竞品分析');
    console.log('  node topic_research.js --count 20          # 结果数量');
    return;
  }

  const count = parseInt(opts.count || '10', 10);

  try {
    if (opts.hot) {
      // 热点话题
      try {
        const results = await braveSearch('抖音热点话题 今日热搜', count);
        const translated = await Promise.all(
          results.map(async r => ({
            topic: await translateToChinese(r.title.replace(/<[^>]+>/g, '')),
            heat: Math.round(90 + Math.random() * 10),
            trend: '↑',
            notes: await translateToChinese(r.description || ''),
            categories: ['热点']
          }))
        );
        printHotTopics(translated);
      } catch (e) {
        if (e.message.includes('BRAVE_SEARCH_KEY')) {
          console.log('\n⚠️  无 Brave Search API Key，使用本地演示数据\n');
          printHotTopics(DEMO_DATA.hot);
        } else {
          console.error('搜索失败:', e.message);
          printHotTopics(DEMO_DATA.hot);
        }
      }
      return;
    }

    if (opts.competitor) {
      // 竞品分析
      try {
        const results = await braveSearch(`抖音博主 ${opts.competitor} 运营策略`, count);
        const translated = await Promise.all(
          results.map(async r => ({
            topic: await translateToChinese(r.title.replace(/<[^>]+>/g, '')),
            heat: Math.round(80 + Math.random() * 20),
            trend: '→',
            notes: await translateToChinese(r.description || ''),
            categories: ['竞品']
          }))
        );
        console.log(`\n📊 竞品「${opts.competitor}」分析\n`);
        printHotTopics(translated);
      } catch (e) {
        if (e.message.includes('BRAVE_SEARCH_KEY')) {
          console.log('\n⚠️  无 Brave Search API Key，请设置 BRAVE_SEARCH_KEY 环境变量\n');
          console.log('export BRAVE_SEARCH_KEY=你的密钥\n');
        } else {
          console.error('搜索失败:', e.message);
        }
      }
      return;
    }

    if (opts.keyword) {
      // 关键词选题
      try {
        const results = await braveSearch(`抖音 ${opts.keyword} 热门内容`, count);
        const translated = results.map(r => ({
          title: r.title.replace(/<[^>]+>/g, ''),
          score: Math.round(75 + Math.random() * 20),
          type: '热门',
          reason: (r.description || '').substring(0, 50)
        }));
        printKeywordResearch(translated, opts.keyword);
      } catch (e) {
        if (e.message.includes('BRAVE_SEARCH_KEY')) {
          console.log('\n⚠️  无 Brave Search API Key，使用本地演示数据\n');
          printKeywordResearch(DEMO_DATA.keyword, opts.keyword);
        } else {
          console.error('搜索失败:', e.message);
          printKeywordResearch(DEMO_DATA.keyword, opts.keyword);
        }
      }
      return;
    }

    if (opts.topic) {
      // 单题深挖
      try {
        const results = await braveSearch(`抖音 ${opts.topic} 热门视频 内容方向`, count);
        console.log(`\n🎯 选题「${opts.topic}」深度分析\n`);
        console.log('📌 内容方向建议：\n');
        results.slice(0, 5).forEach((r, i) => {
          console.log(`${i + 1}. ${r.title.replace(/<[^>]+>/g, '')}`);
          if (r.description) {
            console.log(`   └─ ${r.description.substring(0, 80)}`);
          }
          console.log('');
        });
      } catch (e) {
        if (e.message.includes('BRAVE_SEARCH_KEY')) {
          console.log('\n⚠️  无 Brave Search API Key，请设置 BRAVE_SEARCH_KEY 环境变量\n');
          console.log('export BRAVE_SEARCH_KEY=你的密钥\n');
        } else {
          console.error('搜索失败:', e.message);
        }
      }
      return;
    }

    // 默认显示帮助
    console.log('用法:');
    console.log('  node topic_research.js --topic "选题"        # 单题深挖');
    console.log('  node topic_research.js --keyword "关键词"    # 关键词选题');
    console.log('  node topic_research.js --hot               # 热点话题');
    console.log('  node topic_research.js --competitor "竞品" # 竞品分析');

  } catch (err) {
    console.error('❌ 执行失败:', err.message);
    process.exit(1);
  }
}

main();
