#!/usr/bin/env node
/**
 * 抖音变现路径建议 v1.0（AI驱动）
 * 用法: node monetize.js --fans 5000 [--direction "美妆"] [--stage "成长期"]
 */

const { generateMonetizeAdvice } = require('../llm_client');

// CLI
const args = process.argv.slice(2);
if (args.length === 0 || args.includes('--help') || args.includes('-h')) {
  console.log('用法:');
  console.log('  node monetize.js --fans 5000                          # 粉丝量查询');
  console.log('  node monetize.js --fans 5000 --direction "美妆"     # 指定方向');
  console.log('  node monetize.js --fans 5000 --stage "成长期"        # 指定阶段');
  console.log('');
  console.log('【小遇AI实验室荣誉出品】');
  process.exit(0);
}

const fansIdx = args.indexOf('--fans');
const dirIdx = args.indexOf('--direction');
const stageIdx = args.indexOf('--stage');

if (fansIdx === -1 || !args[fansIdx + 1]) {
  console.error('❌ 请指定 --fans 参数');
  process.exit(1);
}

const fans = parseInt(args[fansIdx + 1], 10);
const direction = dirIdx !== -1 && args[dirIdx + 1] ? args[dirIdx + 1] : null;
const stage = stageIdx !== -1 && args[stageIdx + 1] ? args[stageIdx + 1] : null;

// 根据粉丝量推断阶段
function inferStage(f) {
  if (f < 1000) return '刚起号';
  if (f < 10000) return '冷启动';
  if (f < 100000) return '成长期';
  if (f < 1000000) return '变现阶段';
  return '头部账号';
}

const inferredStage = stage || inferStage(fans);

console.log(`\n👥 当前粉丝: ${fans.toLocaleString()}`);
console.log(`🎯 内容方向: ${direction || '未指定'}`);
console.log(`📍 账号阶段: ${inferredStage}`);
console.log('═'.repeat(50));
console.log('\n🤖 AI 分析中...\n');

generateMonetizeAdvice(fans, direction, inferredStage)
  .then(result => {
    console.log(result);
    console.log('\n' + '═'.repeat(50));
    console.log('\n💡 变现建议:');
    console.log('1. 粉丝量不是唯一标准，内容调性和粉丝粘性同样重要');
    console.log('2. 建议先跑通一个变现路径再拓展多元收入');
    console.log('3. 品牌合作需谨慎，选择与账号调性匹配的品牌');
  })
  .catch(err => {
    console.error('❌ 生成失败:', err.message);
    process.exit(1);
  });
