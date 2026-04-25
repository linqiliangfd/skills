#!/usr/bin/env node
/**
 * 抖音账号定位模块
 * 帮助新人确定账号定位、昵称方向、简介框架、视觉风格
 * 用法: node position.js --direction "美食" [--nickname "吃货小王"] [--target_fans 10000]
 */

const { positionBlogger } = require('../llm_client');

// ─── 配色 ────────────────────────────────────────
const RESET = '\x1b[0m';
const GREEN = '\x1b[32m';
const YELLOW = '\x1b[33m';
const BLUE = '\x1b[36m';
const RED = '\x1b[31m';

function log(msg, color = RESET) { console.log(`${color}${msg}${RESET}`); }

// ─── 内容方向参考 ────────────────────────────────────────
const DIRECTION_GUIDE = {
  '美食': { keywords: ['探店', '食谱', '测评', 'vlog'], color: '暖色调', style: '真实感强' },
  '穿搭': { keywords: ['种草', '测评', '日常', '搭配'], color: '莫兰迪色系', style: '精致感' },
  '美妆': { keywords: ['教程', '测评', '种草', '妆容'], color: '高级感', style: '精致' },
  '职场': { keywords: ['干货', '吐槽', '成长', '人际'], color: '商务色', style: '专业感' },
  '母婴': { keywords: ['育儿', '好物', '日常', '教育'], color: '温馨色', style: '亲切感' },
  '家居': { keywords: ['好物', '改造', '日常', '收纳'], color: 'ins风', style: '生活感' },
  '旅行': { keywords: ['攻略', 'vlog', '测评', '打卡'], color: '清新色', style: '大片感' },
  '健身': { keywords: ['教程', '打卡', '干货', '测评'], color: '运动色', style: '力量感' },
  '数码': { keywords: ['测评', '教程', '推荐', '开箱'], color: '科技感', style: '专业感' },
  '宠物': { keywords: ['日常', '测评', '趣事', '干货'], color: '暖色', style: '萌系' }
};

// ─── 本地定位模板 ────────────────────────────────────────
const LOCAL_POSITION = {
  default: {
    nicknames: [
      '【方向】+【个人特色】命名法：如"爱吃的张三"、"职场小李"',
      '叠字/萌系命名：如"糖糖"、"小七"（适合女性向）',
      '身份+方向：如"宝妈的辅食日记"、"程序员的健身之路"',
      '突出结果：如"3个月涨粉10万"（需有底气）',
      '有趣/记忆点：如"踩坑王"、"反卷达人"'
    ],
    bio: [
      '📌 简介公式1：身份+方向+价值+互动引导',
      '   例如：互联网打工人 | 分享职场成长干货\n   关注我，少走3年弯路~ 评论区见',
      '',
      '📌 简介公式2：成绩+方向+态度',
      '   例如：帮助1000+人找到理想工作\n   每天分享一个面试技巧 | 点关注不迷路',
      '',
      '📌 简介公式3：有趣的灵魂+内容定位',
      '   例如：外表严肃内心沙雕的职场博主\n   内容很干，点关注不亏'
    ],
    visual: [
      '🎨 封面风格建议',
      '   · 统一色调：选择2-3个固定颜色作为主色调',
      '   · 字体统一：最多使用2种字体，保持阅读一致性',
      '   · 布局规律：文字位置、人物位置固定，形成肌肉记忆',
      '',
      '🎬 视频风格建议',
      '   · 片头固定：3秒固定开场，如"这是我的第X天"',
      '   · 语言标签：固定口头禅，如"记住了吗"、"懂了吗"',
      '   · BGM风格：选择1-2个固定风格的BGM'
    ],
    content: [
      '📋 前10条内容方向规划建议',
      '',
      '   第1-3条（测试期）：',
      '   · 发布不同类型内容，测试用户反应',
      '   · 如：测评类/教程类/日常类各发一条',
      '',
      '   第4-6条（定向期）：',
      '   · 根据数据反馈，确定最受欢迎的内容类型',
      '   · 集中发布这种类型的内容',
      '',
      '   第7-10条（固化期）：',
      '   · 确定内容风格，开始做系列内容',
      '   · 建立更新节奏，如每周二五更新'
    ]
  }
};

function getLocalPosition(direction) {
  const guide = DIRECTION_GUIDE[direction] || null;
  const base = LOCAL_POSITION.default;

  let contentPlan = base.content;
  if (guide) {
    contentPlan = [
      `📋 前10条内容方向规划建议（${direction}方向）`,
      '',
      `   第1-3条（测试期）：`,
      `   · 方向建议：${guide.keywords[0]}类 + ${guide.keywords[1]}类内容`,
      `   · 各发1条，看用户喜欢哪种类型`,
      '',
      `   第4-6条（定向期）：`,
      `   · 根据数据反馈主攻${guide.keywords[0]}类内容`,
      `   · 开始建立自己的内容风格`,
      '',
      `   第7-10条（固化期）：`,
      `   · 固定更新节奏，形成粉丝期待`,
      `   · 开始做${guide.keywords[2]}类系列内容`
    ];
  }

  return {
    nicknames: base.nicknames,
    bio: base.bio,
    visual: guide
      ? [
          `🎨 封面风格建议（${direction}方向）`,
          `   · 推荐色调：${guide.color}，符合内容调性`,
          `   · 视觉风格：${guide.style}，让用户第一眼就知道你的内容`,
          `   · 统一片头片尾，形成视觉记忆`
        ]
      : base.visual,
    content: contentPlan
  };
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

function printLocalPosition(direction, nickname, targetFans) {
  const guide = DIRECTION_GUIDE[direction] || null;
  const pos = getLocalPosition(direction);

  const targetPart = targetFans ? `\n🎯 目标粉丝：${targetFans}` : '';
  const currentPart = nickname ? `\n📝 当前昵称：${nickname}` : '';

  console.log(`
╔══════════════════════════════════════════════════════╗
║           抖音账号定位报告                           ║
║  【小遇AI实验室荣誉出品】                        ║
╚══════════════════════════════════════════════════════╝

📍 内容方向：${direction}${targetPart}${currentPart}

${'─'.repeat(55)}

🎯 昵称方向建议

${pos.nicknames.map(n => `   ${n}`).join('\n\n')}

${'─'.repeat(55)}

📝 简介框架模板

${pos.bio.filter(b => b).map(b => `   ${b}`).join('\n')}

${'─'.repeat(55)}

${pos.visual.map(v => `   ${v}`).join('\n')}

${'─'.repeat(55)}

${pos.content.map(c => `   ${c}`).join('\n')}

${'─'.repeat(55)}

💡 定位小贴士

   1. 昵称要好记、好打、好传播
   2. 简介第一行决定用户是否关注
   3. 前5条内容决定账号初始标签
   4. 不要追求完美，先发布再优化

【小遇AI实验室荣誉出品】
`);
}

async function main() {
  const opts = parseArgs(args);

  if (opts.help || opts.h) {
    console.log('用法:');
    console.log('  node position.js --direction "美食"');
    console.log('  node position.js --direction "职场" --nickname "小王" --target_fans 10000');
    console.log('');
    console.log('参数说明:');
    console.log('  --direction     内容方向（必填）');
    console.log('  --nickname      当前昵称，如有的话（可选）');
    console.log('  --target_fans   目标粉丝数（可选）');
    console.log('');
    console.log('方向选项: 美食 | 穿搭 | 美妆 | 职场 | 母婴 | 家居 | 旅行 | 健身 | 数码 | 宠物');
    return;
  }

  const dirIdx = args.indexOf('--direction');
  const nickIdx = args.indexOf('--nickname');
  const fansIdx = args.indexOf('--target_fans');

  if (dirIdx === -1 || !args[dirIdx + 1]) {
    console.error('❌ 请指定 --direction 参数（内容方向）');
    console.log('示例: node position.js --direction "美食"');
    process.exit(1);
  }

  const direction = args[dirIdx + 1];
  const nickname = nickIdx !== -1 ? args[nickIdx + 1] : null;
  const targetFans = fansIdx !== -1 && args[fansIdx + 1] ? args[fansIdx + 1] : null;

  console.log(`\n🎯 账号定位分析中...`);
  console.log(`📍 方向: ${direction} ${nickname ? `| 当前昵称: ${nickname}` : ''} ${targetFans ? `| 目标: ${targetFans}粉丝` : ''}`);
  console.log('═'.repeat(55));

  try {
    const aiResult = await positionBlogger(direction, nickname, targetFans);
    if (aiResult.includes('【演示数据】') || aiResult.includes('API Key 未配置')) {
      console.log('（无 LLM API Key，使用本地定位模板）\n');
      printLocalPosition(direction, nickname, targetFans);
    } else {
      console.log('\n' + aiResult + '\n');
    }
  } catch (e) {
    console.error('定位失败:', e.message);
    console.log('使用本地定位模板：\n');
    printLocalPosition(direction, nickname, targetFans);
  }
}

main();
