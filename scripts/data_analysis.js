#!/usr/bin/env node
/**
 * 抖音账号数据分析器 v1.0
 * 用法: node data_analysis.js --plays 10000 --likes 500 --comments 50 --shares 30 --followers 100
 */

const { analyzeAccountData } = require('../llm_client');

// ─── 配色 ────────────────────────────────────────
const RESET = '\x1b[0m';
const GREEN = '\x1b[32m';
const YELLOW = '\x1b[33m';
const BLUE = '\x1b[36m';
const RED = '\x1b[31m';

function log(msg, color = RESET) { console.log(`${color}${msg}${RESET}`); }
function info(msg) { log(msg, BLUE); }
function success(msg) { log(msg, GREEN); }

// ─── 健康指标参考 ────────────────────────────────────────
const HEALTH_RANGES = {
  likeRate: { excellent: 6, good: 4, normal: 3, poor: 1 },
  commentRate: { excellent: 1, good: 0.5, normal: 0.3, poor: 0.1 },
  shareRate: { excellent: 1, good: 0.5, normal: 0.3, poor: 0.1 },
  fanConversion: { excellent: 5, good: 3, normal: 1, poor: 0.5 },
};

function getHealthEmoji(value, ranges, inverse = false) {
  if (inverse) {
    if (value >= ranges.excellent) return '🟢';
    if (value >= ranges.good) return '🟡';
    if (value >= ranges.normal) return '🟠';
    return '🔴';
  }
  if (value >= ranges.excellent) return '🟢';
  if (value >= ranges.good) return '🟡';
  if (value >= ranges.normal) return '🟠';
  return '🔴';
}

// ─── 本地数据诊断（无需LLM）───────────────────────────────
function localAnalyze(plays, likes, comments, shares, followers) {
  const likeRate = plays > 0 ? ((likes / plays) * 100).toFixed(2) : 0;
  const commentRate = plays > 0 ? ((comments / plays) * 100).toFixed(2) : 0;
  const shareRate = plays > 0 ? ((shares / plays) * 100).toFixed(2) : 0;
  const fanConversion = plays > 0 ? ((followers / plays) * 100).toFixed(2) : 0;

  const likeHealth = getHealthEmoji(parseFloat(likeRate), HEALTH_RANGES.likeRate);
  const commentHealth = getHealthEmoji(parseFloat(commentRate), HEALTH_RANGES.commentRate);
  const shareHealth = getHealthEmoji(parseFloat(shareRate), HEALTH_RANGES.shareRate);
  const fanHealth = getHealthEmoji(parseFloat(fanConversion), HEALTH_RANGES.fanConversion);

  console.log(`
╔══════════════════════════════════════════════════════╗
║           抖音账号数据诊断报告                      ║
║  【小遇AI实验室荣誉出品】                        ║
╚══════════════════════════════════════════════════════╝

📊 基础数据
${'─'.repeat(50)}
   播放量：  ${plays.toLocaleString()}
   点赞数：  ${likes.toLocaleString()}
   评论数：  ${comments.toLocaleString()}
   转发数：  ${shares.toLocaleString()}
   新增粉丝：${followers.toLocaleString()}

📈 指标分析
${'─'.repeat(50)}
   点赞率：   ${likeRate}%  ${likeHealth}
   评论率：   ${commentRate}%  ${commentHealth}
   转发率：   ${shareRate}%  ${shareHealth}
   粉转率：   ${fanConversion}%  ${fanHealth}

${'─'.repeat(50)}
💡 健康标准参考

   指标      │ 优秀🟢 │ 良好🟡 │ 一般🟠 │ 较差🔴
   ──────────┼────────┼────────┼────────┼────────
   点赞率    │ >6%   │ >4%   │ >3%   │ <3%
   评论率    │ >1%   │ >0.5% │ >0.3% │ <0.3%
   转发率    │ >1%   │ >0.5% │ >0.3% │ <0.3%
   粉转率    │ >5%   │ >3%   │ >1%   │ <1%

${'─'.repeat(50)}
🔍 诊断建议
`);

  // 简单诊断逻辑
  const issues = [];
  const suggestions = [];

  if (parseFloat(likeRate) < 3) {
    issues.push('点赞率偏低');
    suggestions.push('• 优化封面标题，提升吸引力');
    suggestions.push('• 内容要有情绪点，引发共鸣');
    suggestions.push('• 结尾引导点赞，"点个赞支持一下"');
  }

  if (parseFloat(commentRate) < 0.3) {
    issues.push('评论率偏低');
    suggestions.push('• 视频结尾设置问题，引导评论');
    suggestions.push('• 内容留槽点，让观众有话想说');
    suggestions.push('• 主动回复评论，引发二次互动');
  }

  if (parseFloat(shareRate) < 0.3) {
    issues.push('转发率偏低');
    suggestions.push('• 增加实用价值，让观众想转发给朋友');
    suggestions.push('• 制造社交货币，「转给需要的人」');
    suggestions.push('• 内容要有话题性，引发讨论');
  }

  if (parseFloat(fanConversion) < 1) {
    issues.push('粉转率偏低');
    suggestions.push('• 统一账号人设，让观众记住你');
    suggestions.push('• 视频结尾引导关注，"关注我每天分享..."');
    suggestions.push('• 做系列内容，让观众想持续观看');
  }

  if (issues.length === 0) {
    console.log('   ✅ 各指标表现良好，继续保持！');
  } else {
    console.log(`   ⚠️  发现 ${issues.length} 个问题：`);
    issues.forEach(issue => console.log(`   • ${issue}`));
    console.log('\n   优化建议：');
    suggestions.forEach(s => console.log(`   ${s}`));
  }

  console.log(`
${'─'.repeat(50)}
📝 备注
   • 数据仅供参考，抖音算法综合考量多维度指标
   • 不同内容类别指标差异较大，对比同类账号更准确
   • 建议持续记录数据，观察趋势变化比单次数据更有意义

【小遇AI实验室荣誉出品】
`);
}

// ─── CLI ────────────────────────────────────────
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

async function main() {
  const opts = parseArgs(args);

  if (opts.help || opts.h) {
    console.log('用法:');
    console.log('  node data_analysis.js --plays 10000 --likes 500 \\');
    console.log('                        --comments 50 --shares 30 --followers 100');
    console.log('');
    console.log('参数说明:');
    console.log('  --plays      播放量（必填）');
    console.log('  --likes      点赞数');
    console.log('  --comments   评论数');
    console.log('  --shares     转发数');
    console.log('  --followers  新增粉丝');
    return;
  }

  const plays = parseInt(opts.plays || '0', 10);
  const likes = parseInt(opts.likes || '0', 10);
  const comments = parseInt(opts.comments || '0', 10);
  const shares = parseInt(opts.shares || '0', 10);
  const followers = parseInt(opts.followers || '0', 10);

  if (plays === 0) {
    console.error('❌ 请提供播放量 --plays');
    console.log('示例: node data_analysis.js --plays 10000 --likes 500 --comments 50 --shares 30 --followers 100');
    process.exit(1);
  }

  // 先本地诊断
  localAnalyze(plays, likes, comments, shares, followers);

  // 尝试AI增强分析
  console.log('\n🤖 正在进行AI深度分析...\n');

  try {
    const aiResult = await analyzeAccountData(plays, likes, comments, shares, followers);
    if (aiResult.includes('【演示数据】') || aiResult.includes('API Key 未配置')) {
      console.log('（无 LLM API Key，仅使用本地诊断结果）');
    } else {
      console.log(aiResult);
    }
  } catch (e) {
    console.log(`AI分析出错: ${e.message}，使用本地诊断结果`);
  }
}

main();
