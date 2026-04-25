#!/usr/bin/env node
/**
 * 抖音博主诊断模块
 * 诊断博主当前阶段，给出运营建议
 * 用法: node diagnose.js --stage "刚起号" --topic "美妆" [--fans 500] [--conf "不知道发什么"]
 */

const { diagnoseBlogger } = require('../llm_client');

// ─── 配色 ────────────────────────────────────────
const RESET = '\x1b[0m';
const GREEN = '\x1b[32m';
const YELLOW = '\x1b[33m';
const BLUE = '\x1b[36m';
const RED = '\x1b[31m';

function log(msg, color = RESET) { console.log(`${color}${msg}${RESET}`); }

// ─── 账号阶段定义 ────────────────────────────────────────
const STAGE_DEFS = {
  '刚起号': {
    fans: '0-1000',
    desc: '账号刚建立，内容和风格都在探索期'
  },
  '冷启动': {
    fans: '1000-5000',
    desc: '有一定内容方向，需要突破流量池'
  },
  '成长期': {
    fans: '5000-100000',
    desc: '内容方向明确，需要规模化复制爆款'
  },
  '变现阶段': {
    fans: '100000+',
    desc: '有稳定流量，需要考虑商业变现'
  },
  '瓶颈期': {
    fans: '任意',
    desc: '增长停滞，需要找到突破口'
  }
};

// ─── 本地诊断模板 ────────────────────────────────────────
const LOCAL_DIAGNOSE = {
  '刚起号': {
    tasks: [
      '【优先级1】确定内容方向：选定1-2个细分领域深耕，不要泛泛而谈',
      '【优先级2】找到对标账号：找到3-5个同方向的成功账号，研究他们的爆款规律',
      '【优先级3】内容测试：发布前10条内容，测试哪种类型用户喜欢'
    ],
    pitfalls: [
      '❌ 不要追热点发杂货：账号定位要清晰统一',
      '❌ 不要在意粉丝数：这个阶段核心是找到内容方向',
      '❌ 不要买粉刷赞：破坏账号标签，得不偿失'
    ],
    actions: [
      '① 每天花30分钟刷同方向爆款视频，记录爆款元素',
      '② 前10条视频内容要多样化：测评/教程/日常都试试',
      '③ 每条视频后记录数据，坚持复盘'
    ]
  },
  '冷启动': {
    tasks: [
      '【优先级1】优化完播率：视频开头3秒必须有钩子，控制总时长15-60秒',
      '【优先级2】制造互动点：结尾留问题、设置争议点、引导评论',
      '【优先级3】统一内容形式：固定封面风格、口头禅、片头片尾'
    ],
    pitfalls: [
      '❌ 不要断更：持续更新比单条爆款更重要',
      '❌ 不要换方向：选定方向后坚持深耕',
      '❌ 不要只看播放量：完播率和互动率才是关键'
    ],
    actions: [
      '① 视频开头写满3秒的强钩子文案',
      '② 每条视频结尾设置互动话题或提问',
      '③ 建立固定的开头结尾模板，形成记忆点'
    ]
  },
  '成长期': {
    tasks: [
      '【优先级1】复制爆款：分析已爆内容元素，制作系列内容',
      '【优先级2】提升粉丝粘性：建立人设，让粉丝产生情感连接',
      '【优先级3】建立内容节奏：固定更新频率，让粉丝形成习惯'
    ],
    pitfalls: [
      '❌ 不要盲目追热点：热点要与账号方向契合',
      '❌ 不要忽视老粉：老粉的互动能带动新流量',
      '❌ 不要内容泛化：系列内容比单条爆款更有价值'
    ],
    actions: [
      '① 建立爆款内容库，分析TOP10的共同元素',
      '② 每周固定日期更新，让粉丝形成期待',
      '③ 在视频中建立人设标签，让粉丝记住你'
    ]
  },
  '变现阶段': {
    tasks: [
      '【优先级1】选择变现路径：星图广告/带货/直播/知识付费',
      '【优先级2】控制商业内容比例：不超过总内容的30%',
      '【优先级3】维护粉丝信任：商业内容也要保持质量，不能坑粉'
    ],
    pitfalls: [
      '❌ 不要过度商业化：粉丝流失比赚钱更可怕',
      '❌ 不要接与账号定位不符的广告：伤害账号标签',
      '❌ 不要忽视粉丝感受：商业内容要真诚'
    ],
    actions: [
      '① 了解各变现路径门槛和要求，选择适合的方向',
      '② 商业内容要与日常内容混合，不要连续发广告',
      '③ 建立粉丝福利，平衡商业和用户体验'
    ]
  },
  '瓶颈期': {
    tasks: [
      '【优先级1】诊断卡点：分析数据，找到增长停滞的根本原因',
      '【优先级2】内容升级：从形式到内容全面提升，制作更精良',
      '【优先级3】寻找突破口：跨圈层合作、尝试新形式、挖掘新话题'
    ],
    pitfalls: [
      '❌ 不要怀疑自己：每个大号都遇到过瓶颈期',
      '❌ 不要胡乱改变：先诊断再行动，找准问题再改',
      '❌ 不要放弃：坚持过去就是另一个高峰'
    ],
    actions: [
      '① 仔细分析近30天的数据，找到问题环节',
      '② 找同阶段成功的博主交流，学习突破经验',
      '③ 尝试一个全新的内容形式或话题方向'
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

function printLocalDiagnose(stage, topic, fans, conf) {
  const stageDef = STAGE_DEFS[stage] || STAGE_DEFS['刚起号'];
  const diagnose = LOCAL_DIAGNOSE[stage] || LOCAL_DIAGNOSE['刚起号'];

  const confPart = conf ? `\n❓ 当前困惑：${conf}` : '';

  console.log(`
╔══════════════════════════════════════════════════════╗
║           抖音博主诊断报告                        ║
║  【小遇AI实验室荣誉出品】                        ║
╚══════════════════════════════════════════════════════╝

📍 账号阶段：${stage}（粉丝量：${stageDef.fans}）
📌 内容方向：${topic}
👥 当前粉丝：${fans || '未提供'}${confPart}

${'─'.repeat(55)}

🎯 核心任务（按优先级排序）

${diagnose.tasks.map((t, i) => `   ${t}`).join('\n\n')}

${'─'.repeat(55)}

⚠️ 避坑指南

${diagnose.pitfalls.map(p => `   ${p}`).join('\n')}

${'─'.repeat(55)}

🚀 立即可执行的行动

${diagnose.actions.map(a => `   ${a}`).join('\n')}

${'─'.repeat(55)}

💡 抖音算法小贴士

   完播率 > 点赞率 > 评论率 > 转发率
   → 视频时长控制在15-60秒最优
   → 开头3秒必须出爆点
   → 主动提问能提升评论率

【小遇AI实验室荣誉出品】
`);
}

async function main() {
  const opts = parseArgs(args);

  if (opts.help || opts.h) {
    console.log('用法:');
    console.log('  node diagnose.js --stage "刚起号" --topic "美妆"');
    console.log('  node diagnose.js --stage "冷启动" --topic "美食" --fans 2000');
    console.log('  node diagnose.js --stage "成长期" --topic "穿搭" --conf "不知道怎么做系列"');
    console.log('');
    console.log('阶段选项: 刚起号 | 冷启动 | 成长期 | 变现阶段 | 瓶颈期');
    console.log('参数说明:');
    console.log('  --stage   账号阶段（必填）');
    console.log('  --topic   内容方向（必填）');
    console.log('  --fans    当前粉丝数（可选）');
    console.log('  --conf    当前最大的困惑或问题（可选）');
    return;
  }

  const stageIdx = args.indexOf('--stage');
  const topicIdx = args.indexOf('--topic');
  const fansIdx = args.indexOf('--fans');
  const confIdx = args.indexOf('--conf');

  if (stageIdx === -1 || !args[stageIdx + 1]) {
    console.error('❌ 请指定 --stage 参数（账号阶段）');
    console.log('示例: node diagnose.js --stage "刚起号" --topic "美妆"');
    process.exit(1);
  }
  if (topicIdx === -1 || !args[topicIdx + 1]) {
    console.error('❌ 请指定 --topic 参数（内容方向）');
    console.log('示例: node diagnose.js --stage "刚起号" --topic "美妆"');
    process.exit(1);
  }

  const stage = args[stageIdx + 1];
  const topic = args[topicIdx + 1];
  const fans = fansIdx !== -1 && args[fansIdx + 1] ? args[fansIdx + 1] : null;
  const conf = confIdx !== -1 ? args[confIdx + 1] : null;

  console.log(`\n🔍 博主诊断中...`);
  console.log(`📍 阶段: ${stage} | 方向: ${topic} ${fans ? `| 粉丝: ${fans}` : ''}`);
  console.log('═'.repeat(55));

  try {
    const aiResult = await diagnoseBlogger(stage, topic, fans, conf);
    if (aiResult.includes('【演示数据】') || aiResult.includes('API Key 未配置')) {
      console.log('（无 LLM API Key，使用本地诊断模板）\n');
      printLocalDiagnose(stage, topic, fans, conf);
    } else {
      console.log('\n' + aiResult + '\n');
    }
  } catch (e) {
    console.error('诊断失败:', e.message);
    console.log('使用本地诊断模板：\n');
    printLocalDiagnose(stage, topic, fans, conf);
  }
}

main();
