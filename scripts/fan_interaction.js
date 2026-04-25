#!/usr/bin/env node
/**
 * 抖音粉丝互动策略生成器 v1.0（AI驱动）
 * 用法: node fan_interaction.js --stage "刚起号" --topic "美妆"
 */

const { generateInteractionStrategy } = require('../llm_client');

// ─── 配色 ────────────────────────────────────────
const RESET = '\x1b[0m';
const GREEN = '\x1b[32m';
const YELLOW = '\x1b[33m';
const BLUE = '\x1b[36m';
const RED = '\x1b[31m';

function log(msg, color = RESET) { console.log(`${color}${msg}${RESET}`); }
function info(msg) { log(msg, BLUE); }
function success(msg) { log(msg, GREEN); }

// ─── 账号阶段定义 ────────────────────────────────────────
const STAGE_INFO = {
  '刚起号': {
    fans: '0-1000',
    focus: '建立评论互动习惯，积累种子粉丝',
    strategy: '主动回复每条评论，设置引导话题，培养互动氛围'
  },
  '成长期': {
    fans: '1000-10000',
    focus: '扩大互动规模，培养核心粉丝群',
    strategy: '重点回复高质量评论，建立粉丝群，引导UGC内容'
  },
  '稳定期': {
    fans: '10000-100000',
    focus: '维护粉丝活跃度，建立粉丝忠诚度',
    strategy: '定期粉丝福利，互动活动，培养KOC，培养粉丝粘性'
  },
  '爆发期': {
    fans: '100000+',
    focus: '舆情管理，粉丝商业价值转化',
    strategy: '专业粉丝运营团队，舆情监控，粉丝分层运营'
  }
};

// ─── 本地策略模板（无LLM时使用）─────────────────────────────
const LOCAL_STRATEGY = {
  '刚起号': {
    comment: [
      '✅ 必做：回复每一条评论，尤其是前20条',
      '✅ 主动在自己的评论区提问："你们觉得呢？"',
      '✅ 回复时加入个性化内容，不要只回"谢谢"',
      '❌ 禁忌：刷回复量、只回表情、不理评论'
    ],
    private: [
      '✅ 粉丝私信尽量回复，建立好感',
      '✅ 遇到问题咨询给与耐心解答',
      '❌ 禁忌：私信不回复、回复过于简短冷淡'
    ],
    activity: [
      '✅ 定期在评论区发起话题讨论',
      '✅ 用小号引导话题方向',
      '✅ 粉丝合拍/二创活动'
    ],
    fanGroup: [
      '✅ 建议暂不建粉丝群，专注评论互动',
      '✅ 等有10-20条高赞评论后再考虑建群'
    ]
  },
  '成长期': {
    comment: [
      '✅ 选择性回复高质量评论（长评论、有独特观点）',
      '✅ 在热评下主动回复，放大评论热度',
      '✅ 设置视频内提问，引导评论区话题',
      '❌ 禁忌：只看回复量，不看质量'
    ],
    private: [
      '✅ 核心粉丝给与特别关注',
      '✅ 建立粉丝好感，定期粉丝福利',
      '❌ 禁忌：私信广告推销'
    ],
    activity: [
      '✅ 每月1-2次粉丝互动活动（抽奖、问答）',
      '✅ 鼓励粉丝二创并转发',
      '✅ 评论区置顶引导讨论'
    ],
    fanGroup: [
      '✅ 建议建立粉丝群，培养核心粉丝',
      '✅ 粉丝群内定期互动，发预告',
      '✅ 在粉丝群内做新品试用'
    ]
  },
  '稳定期': {
    comment: [
      '✅ 维护热评，让热评持续发酵',
      '✅ 引导粉丝互动，形成粉丝文化',
      '✅ 定期回顾粉丝经典评论',
      '❌ 禁忌：忽视负面评论不管控'
    ],
    private: [
      '✅ 粉丝分层管理，核心粉丝特殊维护',
      '✅ 重要粉丝给与优先回复',
      '❌ 禁忌：私信商业广告过多'
    ],
    activity: [
      '✅ 定期粉丝专属福利（优惠券、试用装）',
      '✅ 线下粉丝见面会',
      '✅ 粉丝投票决定内容方向'
    ],
    fanGroup: [
      '✅ 建立核心粉丝群（KOC群）',
      '✅ 核心粉丝参与内容策划',
      '✅ 粉丝积分/等级制度'
    ]
  },
  '爆发期': {
    comment: [
      '✅ 专业团队管理评论区',
      '✅ 舆情监控，及时处理负面',
      '✅ 评论区引导正向话题',
      '❌ 禁忌：评论区失控不管'
    ],
    private: [
      '✅ 专人负责私信管理',
      '✅ 重要合作私信及时回复',
      '❌ 禁忌：私信漏回复重要信息'
    ],
    activity: [
      '✅ 大型粉丝活动（周年庆、节日活动）',
      '✅ 粉丝周年纪念',
      '✅ 跨界合作活动'
    ],
    fanGroup: [
      '✅ 多个粉丝群分层运营',
      '✅ KOC培养计划',
      '✅ 粉丝商业价值转化'
    ]
  }
};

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

function printLocalStrategy(stage, topic) {
  const info = STAGE_INFO[stage] || STAGE_INFO['刚起号'];
  const strategy = LOCAL_STRATEGY[stage] || LOCAL_STRATEGY['刚起号'];

  console.log(`
╔══════════════════════════════════════════════════════╗
║           抖音粉丝互动策略报告                      ║
║  【小遇AI实验室荣誉出品】                        ║
╚══════════════════════════════════════════════════════╝

🎯 账号阶段：${stage}
👥 粉丝量级：${info.fans}
📌 核心目标：${info.focus}
🔥 总体策略：${info.strategy}

${'─'.repeat(55)}

💬 评论区运营

${strategy.comment.map(c => '   ' + c).join('\n')}

${'─'.repeat(55)}

💌 私信互动策略

${strategy.private.map(c => '   ' + c).join('\n')}

${'─'.repeat(55)}

🎉 粉丝活动建议

${strategy.activity.map(c => '   ' + c).join('\n')}

${'─'.repeat(55)}

👥 粉丝群运营

${strategy.fanGroup.map(c => '   ' + c).join('\n')}

${'─'.repeat(55)}

💡 提升评论率的技巧

   1. 视频结尾主动提问："你们遇到过这种情况吗？"
   2. 内容留槽点，让观众有话想说
   3. 回复时@对方，增加互动感
   4. 定期翻牌优质评论，让粉丝有成就感
   5. 设置互动话题，如"选A还是选B"

${'─'.repeat(55)}
🔥 爆款评论话术模板

   求问类："这个问题你们怎么看的？评论区告诉我"
   求赞类："觉得有用的点个赞呗"
   讨论类："我有个想法，你们觉得对不对"
   分享类："你们有没有类似的经历？"
   争议类："我觉得A，你们觉得呢"

【小遇AI实验室荣誉出品】
`);
}

async function main() {
  const opts = parseArgs(args);

  if (opts.help || opts.h || !opts.stage) {
    console.log('用法:');
    console.log('  node fan_interaction.js --stage "刚起号" --topic "美妆"');
    console.log('');
    console.log('阶段选项: 刚起号 | 成长期 | 稳定期 | 爆发期');
    console.log('示例:');
    console.log('  node fan_interaction.js --stage "刚起号" --topic "美食"');
    console.log('  node fan_interaction.js --stage "成长期" --topic "穿搭"');
    return;
  }

  const stage = opts.stage;
  const topic = opts.topic || '通用';

  console.log(`\n🎯 账号阶段: ${stage}`);
  console.log(`📌 内容方向: ${topic}`);
  console.log('═'.repeat(55));
  console.log('\n🤖 AI 策略生成中...\n');

  try {
    const aiResult = await generateInteractionStrategy(stage, topic);
    if (aiResult.includes('【演示数据】') || aiResult.includes('API Key 未配置')) {
      console.log('（无 LLM API Key，使用本地策略模板）\n');
      printLocalStrategy(stage, topic);
    } else {
      console.log(aiResult);
    }
  } catch (e) {
    console.error('AI生成失败:', e.message);
    console.log('使用本地策略模板：\n');
    printLocalStrategy(stage, topic);
  }
}

main();
