#!/usr/bin/env node
/**
 * 抖音内容规划/日历生成器 v1.0（AI驱动）
 * 用法: node plan.js --direction "方向" [--target_fans 10000] [--count 7]
 */

const { generateContentPlan } = require('../llm_client');

// CLI
const args = process.argv.slice(2);
if (args.length === 0 || args.includes('--help') || args.includes('-h')) {
  console.log('用法:');
  console.log('  node plan.js --direction "美食"                        # 内容规划（默认7条）');
  console.log('  node plan.js --direction "美食" --target_fans 10000    # 指定目标粉丝');
  console.log('  node plan.js --direction "美食" --count 14            # 规划14条');
  console.log('');
  console.log('【小遇AI实验室荣誉出品】');
  process.exit(0);
}

const dirIdx = args.indexOf('--direction');
const fansIdx = args.indexOf('--target_fans');
const countIdx = args.indexOf('--count');

if (dirIdx === -1 || !args[dirIdx + 1]) {
  console.error('❌ 请指定 --direction 参数');
  process.exit(1);
}

const direction = args[dirIdx + 1];
const targetFans = fansIdx !== -1 && args[fansIdx + 1] ? parseInt(args[fansIdx + 1], 10) : null;
const count = countIdx !== -1 && args[countIdx + 1] ? parseInt(args[countIdx + 1], 10) : 7;

console.log(`\n🎯 内容方向: ${direction}`);
console.log(`👥 目标粉丝: ${targetFans ? targetFans.toLocaleString() + '（待达成）' : '暂不明确'}`);
console.log(`📅 规划数量: ${count} 条`);
console.log('═'.repeat(50));
console.log('\n🤖 AI 生成中...\n');

generateContentPlan(direction, targetFans, count)
  .then(result => {
    console.log(result);
    console.log('\n' + '═'.repeat(50));
    console.log('\n💡 使用建议:');
    console.log('1. 每周固定更新频率比内容质量更重要');
    console.log('2. 系列内容建议连续发布，中间穿插其他选题');
    console.log('3. 根据实际数据每周复盘调整计划');
  })
  .catch(err => {
    console.error('❌ 生成失败:', err.message);
    process.exit(1);
  });
