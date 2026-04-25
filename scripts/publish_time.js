#!/usr/bin/env node
/**
 * 抖音发布时间建议 v1.0（AI驱动）
 * 用法: node publish_time.js --direction "美食" [--audience "上班族"]
 */

const { generatePublishTimeAdvice } = require('../llm_client');

// CLI
const args = process.argv.slice(2);
if (args.length === 0 || args.includes('--help') || args.includes('-h')) {
  console.log('用法:');
  console.log('  node publish_time.js --direction "美食"               # 内容方向');
  console.log('  node publish_time.js --direction "美食" \\             # 指定受众');
  console.log('                   --audience "上班族"');
  console.log('');
  console.log('【小遇AI实验室荣誉出品】');
  process.exit(0);
}

const dirIdx = args.indexOf('--direction');
const audIdx = args.indexOf('--audience');

if (dirIdx === -1 || !args[dirIdx + 1]) {
  console.error('❌ 请指定 --direction 参数');
  process.exit(1);
}

const direction = args[dirIdx + 1];
const audience = audIdx !== -1 && args[audIdx + 1] ? args[audIdx + 1] : null;

console.log(`\n🎯 内容方向: ${direction}`);
console.log(`👥 目标受众: ${audience || '通用'}`);
console.log('═'.repeat(50));
console.log('\n🤖 AI 分析中...\n');

generatePublishTimeAdvice(direction, audience)
  .then(result => {
    console.log(result);
    console.log('\n' + '═'.repeat(50));
    console.log('\n💡 发布建议:');
    console.log('1. 最佳发布时间只是参考，关键看目标受众的在线时段');
    console.log('2. 建议用小号测试不同时段的数据，找到自己的黄金时段');
    console.log('3. 周末和工作日的发布时间策略可以不同');
  })
  .catch(err => {
    console.error('❌ 生成失败:', err.message);
    process.exit(1);
  });
