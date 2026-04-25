#!/usr/bin/env node
/**
 * 抖音封面设计建议生成器 v1.0
 * 用法: node cover_suggestion.js --topic "选题" [--style "种草"]
 */

const RESET = '\x1b[0m';
const GREEN = '\x1b[32m';
const YELLOW = '\x1b[33m';
const BLUE = '\x1b[36m';
const RED = '\x1b[31m';

function log(msg, color = RESET) { console.log(`${color}${msg}${RESET}`); }
function info(msg) { log(msg, BLUE); }
function success(msg) { log(msg, GREEN); }

// ─── 封面风格模板 ────────────────────────────────────────
const COVER_TEMPLATES = {
  种草: {
    visual: ['产品特写+大字', '使用前后对比', '平铺展示+价格标签', '场景化使用图'],
    textStyle: ['大字报风格', '手写体+感叹号', '数字+效果词', 'emoji点缀'],
    colors: ['暖色调（橙/黄/红）', '高对比白底黑字', '马卡龙色系'],
    suggestions: [
      '左图右字或上图下文，留出人物面部位置',
      '文字不超过5个字，突出核心卖点',
      '封面文字要制造悬念或承诺具体效果',
      '产品图占封面60%以上，主体清晰可见'
    ]
  },
  教程: {
    visual: ['步骤分解图', '成品展示+关键点标注', '对比图（前后/正确错误）', '工具/材料平铺图'],
    textStyle: ['步骤序号+简述', '核心要点大字', '时间标注', '关键词高亮'],
    colors: ['简洁白底', '高饱和色重点标注', '莫兰迪色系'],
    suggestions: [
      '封面要让人一眼看懂"学什么"',
      '教程类封面适合用步骤序号或数字',
      '成品图要诱人，展示最终效果',
      '标注时间或难度，降低用户决策门槛'
    ]
  },
  搞笑: {
    visual: ['反转剧情图', '表情包拼图', '意外结局展示', '吐槽语录截图'],
    textStyle: ['吐槽金句', '反转剧透式', 'emoji表情', '网络流行语'],
    colors: ['高饱和撞色', '表情包风格', '涂鸦感强'],
    suggestions: [
      '搞笑视频封面要有"笑点"或"槽点"，让人想点进去看',
      '可以用表情夸张的截图作为封面',
      '配合反转/意外类文案，制造期待感',
      '多人物场景要有明确的主角和情绪'
    ]
  },
  情感: {
    visual: ['情感场景图', '人物特写+情绪', '文案海报风', '自然风景+语录'],
    textStyle: ['情感语录', '扎心文案', '对话体', '金句大字'],
    colors: ['低饱和度', '电影感色调', '暖色/冷色氛围'],
    suggestions: [
      '情感类封面要营造氛围感，让人产生共鸣',
      '可以用人物面部特写，配合情绪化文案',
      '暖色调适合励志/治愈，冷色调适合伤感/孤独',
      '纯文字封面也可以，但字体和排版要有设计感'
    ]
  },
  测评: {
    visual: ['多产品对比图', '评分/排名展示', '关键数据图表', '产品细节特写'],
    textStyle: ['测评结论大字', 'VS对比式', '评分制', '优缺点列表'],
    colors: ['专业感蓝灰', '红黑高对比', '简约白底'],
    suggestions: [
      '测评封面要突出"客观"和"专业"感',
      '适合用评分、排名、数据图表等元素',
      '多产品对比要清晰展示差异',
      '加入价格信息，增加实用参考价值'
    ]
  },
  vlog: {
    visual: ['人物场景照', '生活片段拼图', '金句语录图', '目的地/事件展示'],
    textStyle: ['日常记录感', '地点/时间标注', '心情标签', '生活感悟金句'],
    colors: ['清新自然色', '胶片感滤镜', '高饱和生活气息'],
    suggestions: [
      'vlog封面要展现真实生活和人物魅力',
      '人物正面出镜比背影更有代入感',
      '展示地点/场景，增加场景化期待感',
      '生活化场景比精修图更有亲和力'
    ]
  }
};

// ─── 封面禁区 ────────────────────────────────────────
const COVER_TABOOS = [
  '❌ 封面与内容严重不符（标题党）',
  '❌ 封面模糊、看不清主体',
  '❌ 文字过多（超过10个字）',
  '❌ 过度美颜/失真（与内容落差大）',
  '❌ 涉及敏感元素（政治/低俗/擦边）',
  '❌ 使用他人素材/盗图',
];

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

function generateCover(topic, style) {
  const template = COVER_TEMPLATES[style] || COVER_TEMPLATES['种草'];

  console.log(`\n🎯 选题: ${topic}`);
  console.log(`🎭 风格: ${style}`);
  console.log('═'.repeat(55));

  console.log('\n🖼️  封面视觉方案\n');
  console.log(`📸 推荐画面类型：`);
  template.visual.forEach((v, i) => console.log(`   ${i + 1}. ${v}`));

  console.log(`\n✏️  文字风格建议：`);
  template.textStyle.forEach((t, i) => console.log(`   ${i + 1}. ${t}`));

  console.log(`\n🎨 配色方案：`);
  template.colors.forEach((c, i) => console.log(`   ${i + 1}. ${c}`));

  console.log('\n💡 设计建议：');
  template.suggestions.forEach((s, i) => console.log(`   ${i + 1}. ${s}`));

  console.log('\n' + '─'.repeat(55));
  console.log('\n⚠️  封面禁区（避免触碰）：');
  COVER_TABOOS.forEach(t => console.log('   ' + t));

  console.log('\n' + '─'.repeat(55));
  console.log('\n📐 抖音封面规范：');
  console.log('   • 竖版视频封面：1080×1920 px（9:16）');
  console.log('   • 横版视频封面：1920×1080 px（16:9）');
  console.log('   • 封面文字建议：3-5字以内');
  console.log('   • 重要信息放在中间 800×600 区域内');
  console.log('\n' + '═'.repeat(55));
}

async function main() {
  const opts = parseArgs(args);

  if (opts.help || opts.h || !opts.topic) {
    console.log('用法:');
    console.log('  node cover_suggestion.js --topic "选题"           # 生成封面建议');
    console.log('  node cover_suggestion.js --topic "选题" --style "种草"  # 指定风格');
    console.log('');
    console.log('风格选项: 种草 | 教程 | 搞笑 | 情感 | 测评 | vlog');
    return;
  }

  const topic = opts.topic;
  const style = opts.style || '种草';

  generateCover(topic, style);
}

main();
