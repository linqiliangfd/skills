/**
 * 抖音短视频号运营助手 v1.3.0
 *
 * CLI 命令：
 *   node index.js title --topic "选题"                    # 爆款标题生成（AI驱动）
 *   node index.js title --topic "选题" --audience "上班族"  # 指定目标受众
 *   node index.js script --topic "选题" --duration 60     # 短视频脚本生成（AI驱动）【黄金3秒内置】
 *   node index.js script --topic "选题" --style "种草"    # 指定风格
 *   node index.js topic --topic "选题"                   # 选题研究
 *   node index.js topic --keyword "关键词" --count 10  # 关键词研究
 *   node index.js topic --hot --count 20                # 热点话题
 *   node index.js topic --competitor "竞品名"           # 竞品分析
 *   node index.js cover --topic "选题" [--style 种草]   # 封面设计建议
 *   node index.js analyze --plays 10000 --likes 500    # 数据分析
 *   node index.js interaction --stage "刚起号" --topic "美妆"  # 粉丝互动策略
 *   node index.js algorithm --topic "流量池"            # 抖音算法解读
 *   node index.js diagnose --stage "刚起号" --topic "美食"  # 博主诊断（AI驱动）
 *   node index.js diagnose --stage "成长期" --topic "穿搭" --fans 5000  # 博主诊断
 *   node index.js position --direction "职场"           # 账号定位（AI驱动）
 *   node index.js position --direction "美食" --target_fans 10000  # 账号定位
 *   node index.js plan --direction "美食"              # 内容规划/日历（AI驱动）
 *   node index.js plan --direction "美食" --target_fans 10000 --count 14  # 内容规划
 *   node index.js monetize --fans 5000                 # 变现路径建议（AI驱动）
 *   node index.js monetize --fans 5000 --direction "美妆"  # 变现路径建议
 *   node index.js publish-time --direction "美食"      # 发布时间建议（AI驱动）
 *   node index.js publish-time --direction "美食" --audience "上班族"  # 发布时间建议
 *   node index.js competitor --name "疯狂小杨哥"        # 竞品账号拆解（AI驱动）
 *
 * handle() 函数（供其他 agent 直接调用）：
 *   handle({ params: { action: 'title', topic: '选题' }})
 *   handle({ params: { action: 'script', topic: '选题', duration: 60, style: '种草' }})
 *   handle({ params: { action: 'topic', topic: '选题' }})
 *   handle({ params: { action: 'cover', topic: '选题', style: '种草' }})
 *   handle({ params: { action: 'analyze', plays: 10000, likes: 500, comments: 50, shares: 30, followers: 100 }})
 *   handle({ params: { action: 'interaction', stage: '刚起号', topic: '美妆' }})
 *   handle({ params: { action: 'algorithm', topic: '流量池' }})
 *   handle({ params: { action: 'diagnose', stage: '刚起号', topic: '美食', fans: 500 }})
 *   handle({ params: { action: 'position', direction: '职场', targetFans: 10000 }})
 *   handle({ params: { action: 'plan', direction: '美食', targetFans: 10000, count: 7 }})
 *   handle({ params: { action: 'monetize', fans: 5000, direction: '美妆' }})
 *   handle({ params: { action: 'publish-time', direction: '美食', audience: '上班族' }})
 *   handle({ params: { action: 'competitor', name: '疯狂小杨哥' }})
 */

const path = require('path');
const fs = require('fs');
const { spawn } = require('child_process');

// ─── 安全过滤 ────────────────────────────────────────
/**
 * 过滤用户输入，防止注入攻击
 */
function sanitizeScriptArg(str, maxLen = 500) {
  if (!str || typeof str !== 'string') return '';
  return str.slice(0, maxLen).replace(/[\x00-\x1F\x7F]/g, '').trim();
}

// ─── 配色输出 ────────────────────────────────────────
const RESET = '\x1b[0m';
const GREEN = '\x1b[32m';
const YELLOW = '\x1b[33m';
const BLUE = '\x1b[36m';
const RED = '\x1b[31m';

function log(msg, color = RESET) {
  console.log(`${color}${msg}${RESET}`);
}
function info(msg) { log(msg, BLUE); }
function success(msg) { log(msg, GREEN); }
function warn(msg) { log(msg, YELLOW); }
function error(msg) { log(msg, RED); }

// ─── 路径解析 ────────────────────────────────────────
const SCRIPT_DIR = path.join(__dirname, 'scripts');

function runScript(scriptName, args = []) {
  // 白名单校验：只允许 scripts/ 目录下的 .js 文件
  if (!/^[a-zA-Z0-9_.-]+\.js$/.test(scriptName)) {
    error(`❌ 无效脚本名: ${scriptName}`);
    console.log('可用命令: topic / title / script / cover / analyze / interaction / algorithm');
    process.exit(1);
  }
  const scriptPath = path.join(SCRIPT_DIR, scriptName);
  if (!fs.existsSync(scriptPath)) {
    error(`❌ 脚本不存在: ${scriptName}`);
    console.log('可用命令: topic / title / script / cover / analyze / interaction / algorithm');
    process.exit(1);
  }
  // 过滤所有参数
  const safeArgs = args.map(a => sanitizeScriptArg(String(a)));
  
  return new Promise((resolve) => {
    const child = spawn('node', [scriptPath, ...safeArgs], { 
      encoding: 'utf-8', 
      timeout: 60000,
      stdio: ['ignore', 'pipe', 'pipe']
    });
    let out = '', err = '';
    child.stdout.on('data', d => { out += d; });
    child.stderr.on('data', d => { err += d; });
    child.on('close', code => {
      if (out) resolve(out.trim());
      else if (err) {
        console.error(err.trim());
        process.exit(code || 1);
      } else {
        process.exit(code || 0);
      }
    });
    child.on('error', err => {
      console.error(`❌ 脚本执行失败: ${err.message}`);
      process.exit(1);
    });
  }).then(r => r).catch(() => '');
}

function runScriptQuiet(scriptName, args = []) {
  // handle() 内部用，不打印只返回值
  // 白名单校验
  if (!/^[a-zA-Z0-9_.-]+\.js$/.test(scriptName)) {
    return '';
  }
  const scriptPath = path.join(SCRIPT_DIR, scriptName);
  if (!fs.existsSync(scriptPath)) {
    return '';
  }
  // 过滤所有参数
  const safeArgs = args.map(a => sanitizeScriptArg(String(a)));
  
  return new Promise((resolve) => {
    const child = spawn('node', [scriptPath, ...safeArgs], { 
      encoding: 'utf-8', 
      timeout: 60000,
      stdio: ['ignore', 'pipe', 'pipe']
    });
    let out = '';
    child.stdout.on('data', d => { out += d; });
    child.on('close', () => { resolve(out.trim()); });
    child.on('error', () => { resolve(''); });
  }).then(r => r).catch(() => '');
}

// ─── handle() 入口（供 agent 直接调用）───────────────
async function handle({ params = {} } = {}) {
  const {
    action = 'help',
    // topic params
    topic, keyword, hot, competitor, count,
    // title params
    audience,
    // cover params
    style,
    // script params
    duration,
    // analyze params
    plays, likes, comments, shares, followerCount,
    // interaction params
    stage,
  } = params;

  switch (action) {
    case 'title': {
      const args = [];
      if (topic) { args.push('--topic', topic); }
      if (count) { args.push('--count', String(count)); }
      if (audience) { args.push('--audience', audience); }
      const out = runScriptQuiet('title_generator.js', args);
      return { success: true, action: 'title', topic, audience, output: out };
    }

    case 'script': {
      const args = [];
      if (topic) { args.push('--topic', topic); }
      if (duration) { args.push('--duration', String(duration)); }
      if (style) { args.push('--style', style); }
      if (audience) { args.push('--audience', audience); }
      const out = runScriptQuiet('script_generator.js', args);
      return { success: true, action: 'script', topic, duration, style, output: out };
    }

    case 'topic': {
      const args = [];
      if (topic) { args.push('--topic', topic); }
      if (keyword) { args.push('--keyword', keyword); }
      if (hot) { args.push('--hot'); }
      if (competitor) { args.push('--competitor', competitor); }
      if (count) { args.push('--count', String(count)); }
      const out = runScriptQuiet('topic_research.js', args);
      return { success: true, action: 'topic', output: out };
    }

    case 'cover': {
      const args = [];
      if (topic) { args.push('--topic', topic); }
      if (style) { args.push('--style', style); }
      const out = runScriptQuiet('cover_suggestion.js', args);
      return { success: true, action: 'cover', topic, style, output: out };
    }

    case 'analyze': {
      const args = [];
      if (plays !== undefined) { args.push('--plays', String(plays)); }
      if (likes !== undefined) { args.push('--likes', String(likes)); }
      if (comments !== undefined) { args.push('--comments', String(comments)); }
      if (shares !== undefined) { args.push('--shares', String(shares)); }
      if (followerCount !== undefined) { args.push('--followers', String(followerCount)); }
      const out = runScriptQuiet('data_analysis.js', args);
      return { success: true, action: 'analyze', plays, likes, comments, shares, followers: followerCount, output: out };
    }

    case 'interaction': {
      const args = [];
      if (stage) { args.push('--stage', stage); }
      if (topic) { args.push('--topic', topic); }
      const out = runScriptQuiet('fan_interaction.js', args);
      return { success: true, action: 'interaction', stage, topic, output: out };
    }

    case 'algorithm': {
      const args = [];
      if (topic) { args.push('--topic', topic); }
      const out = runScriptQuiet('algorithm.js', args);
      return { success: true, action: 'algorithm', topic, output: out };
    }

    case 'diagnose': {
      const args = [];
      if (stage) { args.push('--stage', stage); }
      if (topic) { args.push('--topic', topic); }
      if (params.fans !== undefined) { args.push('--fans', String(params.fans)); }
      if (params.conf) { args.push('--conf', params.conf); }
      const out = runScriptQuiet('diagnose.js', args);
      return { success: true, action: 'diagnose', stage, topic, fans: params.fans, output: out };
    }

    case 'position': {
      const args = [];
      if (params.direction) { args.push('--direction', params.direction); }
      if (params.nickname) { args.push('--nickname', params.nickname); }
      if (params.targetFans) { args.push('--target_fans', String(params.targetFans)); }
      const out = runScriptQuiet('position.js', args);
      return { success: true, action: 'position', direction: params.direction, nickname: params.nickname, targetFans: params.targetFans, output: out };
    }

    case 'plan': {
      const args = [];
      if (params.direction) { args.push('--direction', params.direction); }
      if (params.targetFans) { args.push('--target_fans', String(params.targetFans)); }
      if (params.count) { args.push('--count', String(params.count)); }
      const out = runScriptQuiet('plan.js', args);
      return { success: true, action: 'plan', direction: params.direction, targetFans: params.targetFans, count: params.count, output: out };
    }

    case 'monetize': {
      const args = [];
      if (params.fans !== undefined) { args.push('--fans', String(params.fans)); }
      if (params.direction) { args.push('--direction', params.direction); }
      if (params.stage) { args.push('--stage', params.stage); }
      const out = runScriptQuiet('monetize.js', args);
      return { success: true, action: 'monetize', fans: params.fans, direction: params.direction, stage: params.stage, output: out };
    }

    case 'publish-time': {
      const args = [];
      if (params.direction) { args.push('--direction', params.direction); }
      if (params.audience) { args.push('--audience', params.audience); }
      const out = runScriptQuiet('publish_time.js', args);
      return { success: true, action: 'publish-time', direction: params.direction, audience: params.audience, output: out };
    }

    case 'competitor': {
      const args = [];
      if (params.name) { args.push('--name', params.name); }
      const out = runScriptQuiet('competitor.js', args);
      return { success: true, action: 'competitor', name: params.name, output: out };
    }

    case 'help':
    default: {
      const out = runScript('title_generator.js', ['--help']);
      return {
        success: true,
        available_actions: ['topic', 'title', 'script', 'cover', 'analyze', 'interaction', 'algorithm', 'diagnose', 'position', 'plan', 'monetize', 'publish-time', 'competitor', 'help'],
        example: 'handle({ params: { action: "script", topic: "新手露营装备", duration: 60, style: "种草" }})',
        help: out
      };
    }
  }
}

// ─── CLI 入口（仅直接运行时执行） ────────────────────────
if (require.main === module) {
  const cliArgs = process.argv.slice(2);
  const command = cliArgs[0];

  if (!command) {
    console.log(`
╔══════════════════════════════════════════════════════╗
║      抖音短视频号运营助手 v1.3.0                  ║
║  【小遇AI实验室荣誉出品】                        ║
╠══════════════════════════════════════════════════════╣
║  AI驱动版本 | 标题生成 · 脚本创作 · 选题研究      ║
║             封面设计 · 数据分析 · 粉丝互动        ║
║             内容规划 · 变现路径 · 发布时间        ║
║             竞品拆解 · 黄金3秒钩子               ║
╠══════════════════════════════════════════════════════╣
║  用法:                                            ║
║    node index.js title --topic "选题"              ║
║    node index.js script --topic "选题" \\          ║
║                   --duration 60 --style "种草"    ║
║    node index.js topic --hot --count 20            ║
║    node index.js diagnose --stage "刚起号" \\       ║
║                   --topic "美食"                   ║
║    node index.js position --direction "美食"       ║
║    node index.js plan --direction "美食" \\        ║
║                   --target_fans 10000 --count 7   ║
║    node index.js monetize --fans 5000             ║
║    node index.js publish-time --direction "美食"  ║
║    node index.js competitor --name "疯狂小杨哥"   ║
╚══════════════════════════════════════════════════════╝
    `);
    process.exit(0);
  }

  const subArgs = cliArgs.slice(1);

  switch (command) {
    case 'title':
      console.log(runScript('title_generator.js', subArgs));
      break;
    case 'script':
      console.log(runScript('script_generator.js', subArgs));
      break;
    case 'topic':
      console.log(runScript('topic_research.js', subArgs));
      break;
    case 'cover':
      console.log(runScript('cover_suggestion.js', subArgs));
      break;
    case 'analyze':
      console.log(runScript('data_analysis.js', subArgs));
      break;
    case 'interaction':
      console.log(runScript('fan_interaction.js', subArgs));
      break;
    case 'algorithm':
      console.log(runScript('algorithm.js', subArgs));
      break;
    case 'diagnose':
      console.log(runScript('diagnose.js', subArgs));
      break;
    case 'position':
      console.log(runScript('position.js', subArgs));
      break;
    case 'plan':
      console.log(runScript('plan.js', subArgs));
      break;
    case 'monetize':
      console.log(runScript('monetize.js', subArgs));
      break;
    case 'publish-time':
      console.log(runScript('publish_time.js', subArgs));
      break;
    case 'competitor':
      console.log(runScript('competitor.js', subArgs));
      break;
    case 'llm-info':
      console.log('\n🔍 LLM 配置信息：\n');
      const douyinKey = process.env.DOUYIN_LLM_API_KEY ? '已设置 ✅' : '未设置';
      const douyinUrl = process.env.DOUYIN_LLM_BASE_URL || '（使用默认）';
      const douyinModel = process.env.DOUYIN_LLM_MODEL || '（使用默认）';
      const openaiKey = process.env.OPENAI_API_KEY ? '已设置 ✅' : '未设置';
      const minimaxKey = process.env.MINIMAX_API_KEY ? '已设置 ✅' : '未设置';
      const activeKey = process.env.DOUYIN_LLM_API_KEY || process.env.OPENAI_API_KEY || process.env.MINIMAX_API_KEY || '无';
      const activeUrl = process.env.DOUYIN_LLM_BASE_URL || process.env.OPENAI_BASE_URL || 'api.minimax.chat（默认）';
      const activeModel = process.env.DOUYIN_LLM_MODEL || process.env.LLM_MODEL || 'minimax/MiniMax-M2.7-highspeed（默认）';
      console.log(`  DOUYIN_LLM_API_KEY : ${douyinKey}`);
      console.log(`  DOUYIN_LLM_BASE_URL : ${douyinUrl}`);
      console.log(`  DOUYIN_LLM_MODEL   : ${douyinModel}`);
      console.log(`  OPENAI_API_KEY     : ${openaiKey}`);
      console.log(`  MINIMAX_API_KEY    : ${minimaxKey}`);
      console.log('');
      console.log(`  当前生效配置：`);
      console.log(`  API_KEY : ${activeKey.replace(/^(.{6}).*(.{4})$/, '$1****$2')}`);
      console.log(`  BASE_URL: ${activeUrl}`);
      console.log(`  MODEL   : ${activeModel}`);
      console.log('\n  如需更换 LLM，请设置环境变量：');
      console.log('  export DOUYIN_LLM_API_KEY=your_key');
      console.log('  export DOUYIN_LLM_BASE_URL=https://your-endpoint.com');
      console.log('  export DOUYIN_LLM_MODEL=your-model-name');
      console.log('');
      break;
    default:
      error(`未知命令: ${command}`);
      console.log('使用 node index.js 查看所有可用命令。');
      process.exit(1);
  }
}

module.exports = { handle };
