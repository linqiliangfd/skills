#!/usr/bin/env node
/**
 * 抖音短视频脚本生成器 v1.0（AI驱动）
 * 用法: node script_generator.js --topic "选题" [--duration 60] [--style "种草"] [--audience "受众"]
 */

const { generateScript } = require('../llm_client');

// CLI
const args = process.argv.slice(2);
if (args.length === 0 || args.includes('--help') || args.includes('-h')) {
  console.log('用法:');
  console.log('  node script_generator.js --topic "选题"               # 生成脚本（AI驱动）');
  console.log('  node script_generator.js --topic "选题" --duration 60  # 指定时长');
  console.log('  node script_generator.js --topic "选题" --style "种草" # 指定风格');
  console.log('');
  console.log('风格选项: 种草 | 教程 | 搞笑 | 情感 | 测评 | vlog');
  process.exit(0);
}

const topicIdx = args.indexOf('--topic');
if (topicIdx === -1 || !args[topicIdx + 1]) {
  console.error('❌ 请指定 --topic 参数，用法: node script_generator.js --topic "选题"');
  process.exit(1);
}

const topic = args[topicIdx + 1];
const durationIdx = args.indexOf('--duration');
const styleIdx = args.indexOf('--style');
const audienceIdx = args.indexOf('--audience');

const duration = durationIdx !== -1 && args[durationIdx + 1] ? parseInt(args[durationIdx + 1], 10) : 60;
const style = styleIdx !== -1 && args[styleIdx + 1] ? args[styleIdx + 1] : '种草';
const audience = audienceIdx !== -1 && args[audienceIdx + 1] ? args[audienceIdx + 1] : null;

console.log(`\n🎯 选题: ${topic}`);
console.log(`⏱️  时长: 约${duration}秒`);
console.log(`🎭 风格: ${style}${audience ? ` | 受众: ${audience}` : ''}`);
console.log('═'.repeat(50));
console.log('\n🤖 AI 生成中...\n');

generateScript(topic, duration, style, audience)
  .then(result => {
    console.log(result);
    console.log('\n' + '═'.repeat(50));
    console.log('\n💡 使用建议:');
    console.log('1. 脚本仅供参考，可根据实际拍摄调整');
    console.log('2. 开头3秒是黄金时间，确保开头有强钩子');
    console.log('3. 同一选题可以多次生成，每次结果会不同');
  })
  .catch(err => {
    console.error('❌ 生成失败:', err.message);
    process.exit(1);
  });
