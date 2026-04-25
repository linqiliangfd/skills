#!/usr/bin/env node
/**
 * 抖音竞品账号拆解 v1.0（AI驱动）
 * 用法: node competitor.js --name "疯狂小杨哥"
 * 依赖: BRAVESEARCHKEY 环境变量（可选，无则用本地分析模板）
 */

const { analyzeCompetitor } = require('../llm_client');

// CLI
const args = process.argv.slice(2);
if (args.length === 0 || args.includes('--help') || args.includes('-h')) {
  console.log('用法:');
  console.log('  node competitor.js --name "疯狂小杨哥"                # 竞品拆解');
  console.log('');
  console.log('说明: 有 BRAVESEARCHKEY 时联网搜索，否则用本地分析模板');
  console.log('【小遇AI实验室荣誉出品】');
  process.exit(0);
}

const nameIdx = args.indexOf('--name');

if (nameIdx === -1 || !args[nameIdx + 1]) {
  console.error('❌ 请指定 --name 参数（竞品账号名）');
  process.exit(1);
}

const competitorName = args[nameIdx + 1];
const hasSearchKey = !!process.env.BRAVESEARCHKEY;

console.log(`\n🔍 竞品账号: ${competitorName}`);
console.log(`🌐 搜索模式: ${hasSearchKey ? '联网搜索（Bravesearch）' : '本地分析模板'}`);
console.log('═'.repeat(50));
console.log('\n🤖 AI 分析中...\n');

analyzeCompetitor(competitorName, hasSearchKey)
  .then(result => {
    console.log(result);
    console.log('\n' + '═'.repeat(50));
    console.log('\n💡 拆解建议:');
    console.log('1. 不要完全模仿，找到适合自己的切入点');
    console.log('2. 分析竞品的爆款规律，学习底层逻辑');
    console.log('3. 差异化竞争比模仿更容易突破');
  })
  .catch(err => {
    console.error('❌ 生成失败:', err.message);
    process.exit(1);
  });
