// 真实个人资料与技术档案配置（已严格执行隐私保护：不含证件照、电话号码、出生年月等敏感信息）

export const PROFILE = {
  name: '李佳蓬',
  nameEn: 'LI JIAPENG',
  monogram: 'LJP',
  archiveCode: 'PDA // 2023—2026',
  location: '成都 · 中国',
  role: 'Digital Media · Creative Technology · Interactive Systems',
  headline: '以实时图形、空间叙事与工程代码，让文化意象成为可感知的数字体验。',
  shortBio:
    '数字媒体技术与创意编程实践者。创作与工程实践横跨 TouchDesigner 实时点云交互展陈、三维城市视觉影像、跨进程 AI 认知工具与底层算法系统，关注传统文化意象在当代计算媒介中的空间表达。',
  focusAreas: {
    discipline: '数字媒体技术 · 计算机图形与交互系统',
    coreDomains: [
      '实时图形与点云渲染',
      '虚拟现实与计算机动画',
      '数字图像处理',
      'Java / C++ / Python 工程实践',
      '操作系统与数据库基础',
      'Web 前端与跨进程架构'
    ]
  },
  honors: [
    {
      year: '2026',
      title: '中国大学生计算机设计大赛 · 省级三等奖',
      detail: '数字媒体艺术设计交互类（《云起千拱》项目负责人）'
    },
    {
      year: '2025',
      title: '第十六届蓝桥杯全国软件和信息技术专业人才大赛 · 省级三等奖',
      detail: 'C/C++ 程序设计大学 B 组'
    },
    {
      year: '2025',
      title: '全国计算机博弈大赛 · 校级奖项',
      detail: '爱恩斯坦棋 AI 智能对弈决策项目（团队负责人）'
    }
  ],
  creativeDirections: [
    {
      code: '01',
      title: '实时点云与交互展陈',
      desc: '围绕中国古建筑、传统祥瑞等文化母题，利用十万级三维点云、Perlin 流体场与低延迟视觉感知构建可参与的空间展演。'
    },
    {
      code: '02',
      title: '城市影像与分布式视觉管线',
      desc: '将三维动态图形、实景摄像机反求与多设备网络协同渲染结合，在保证高分辨率视觉品质的同时突破单机算力瓶颈。'
    },
    {
      code: '03',
      title: 'AI 认知工具与跨进程工程',
      desc: '探索大语言模型在长文阅读与信息甄别场景中的结构化应用，通过原生跨进程协议连接浏览器前端与本地推理服务。'
    }
  ],
  // 严格依据简历真实掌握程度分级，绝不使用虚构百分比进度条
  skillMatrix: [
    {
      category: 'Creative Technology',
      label: '实时图形与交互媒体',
      tiers: [
        { level: '核心实践', items: ['TouchDesigner', 'Point Cloud', 'Particle System', 'MediaPipe', '3ds Max', 'Blender'] },
        { level: '工程熟悉', items: ['Unity 3D', 'Unreal Engine 5', 'Projection Mapping', 'AE 合成管线'] }
      ]
    },
    {
      category: 'Programming',
      label: '编程语言与软件工程',
      tiers: [
        { level: '熟练掌握', items: ['Java', 'C++', 'C', 'Python', '数据结构与算法'] },
        { level: '熟悉 / 了解', items: ['C#', 'HTML5 / CSS3 / JavaScript', 'SQL', 'Rust (了解)', 'Swift (了解)'] }
      ]
    },
    {
      category: 'AI & Algorithms',
      label: '人工智能与图形图像算法',
      tiers: [
        { level: '项目实战', items: ['DeepSeek API', 'Ollama 本地部署', 'Spring AI', 'Prompt JSON 约束', 'Word2Vec'] },
        { level: '算法实现', items: ['OpenCV', '二维傅里叶变换', '分水岭 / GrabCut 分割', 'Minimax & Alpha-Beta'] }
      ]
    },
    {
      category: 'Systems & Network',
      label: '系统架构与多端协同',
      tiers: [
        { level: '架构实践', items: ['Chrome MV3', 'Native Messaging IPC', 'Spring Boot 3.5', 'MyBatis-Plus / MySQL'] },
        { level: '网络与部署', items: ['多线程与线程池', 'TCP / UDP Socket', 'Tailscale 组网协同渲染', 'Linux / macOS 调优'] }
      ]
    }
  ],
  contact: {
    email: 'vice202655@gmail.com',
    github: 'https://github.com/ljp518527-cmyk',
    githubHandle: 'github.com/ljp518527-cmyk',
    city: 'Chengdu, China'
  }
};

// 全局可点击技术标签知识图谱：点击任意技术标签可查看真实工程用途与关联作品
export const TECH_GLOSSARY = {
  TouchDesigner: {
    title: 'TouchDesigner 实时图形管线',
    category: 'Creative Technology',
    summary: '用于构建十万级 PLY 三维点云渲染、多层 Perlin Noise 流体粒子模拟、24 节点有限状态机切换以及 4K 展演多窗口输出。',
    projects: ['yunqi', 'fatian'],
    experiments: []
  },
  'Point Cloud': {
    title: 'PLY 三维点云渲染与消散聚合',
    category: '3D Graphics',
    summary: '通过 CloudCompare 处理古建与四方神兽三维资产为稠密 RGB 点云，配合自定义 Threshold 函数实现层层营造聚合与粒子消散过渡。',
    projects: ['yunqi', 'fatian'],
    experiments: []
  },
  'Particle System': {
    title: 'GPU 粒子与 Perlin 流体动力学',
    category: 'Real-time Visuals',
    summary: '叠加多倍频 Perlin Noise 速度场模拟江河水位升降、敞肩拱券洞疏洪以及长安夜空神兽粒子流转。',
    projects: ['yunqi', 'fatian'],
    experiments: []
  },
  MediaPipe: {
    title: 'MediaPipe 视觉手势感知与 FSM',
    category: 'Human-Computer Interaction',
    summary: '实时追踪手部关键点，将双手托举、掌势升降、指向切章等动作映射至 24 节点有限状态机，端到端响应延迟控制在 16ms 以内。',
    projects: ['yunqi', 'fatian'],
    experiments: []
  },
  'H.265 / 4K Pipeline': {
    title: '高保真视觉编码与展陈交付',
    category: 'Media Engineering',
    summary: '针对超高清展陈跨设备传输痛点，采用 H.265 视觉无损压缩参数（PSNR > 50dB）将体积缩减 62%，并保障 4K 现场稳定输出。',
    projects: ['yunqi', 'fatian'],
    experiments: []
  },
  '3D Motion & Camera': {
    title: '三维摄像机反求与动态图形穿插',
    category: 'Digital Visuals',
    summary: '在实景航拍与城市建筑空间中解算三维摄像机轨迹，攻克复杂前后遮挡、原生识别偏差及高吞吐量彩虹字体穿模问题。',
    projects: ['chengdu'],
    experiments: []
  },
  'Distributed Render': {
    title: 'AE 分层渲染与多端网络协同流水线',
    category: 'Workflow Engineering',
    summary: '构建“AE 分层渲染 + 实时合成 + 局域网/Tailscale 多设备同步协调”定制工作流，使重度三维合成整体渲染效率提升 3 倍。',
    projects: ['chengdu'],
    experiments: []
  },
  'Chrome MV3': {
    title: 'Chrome Extension Manifest V3',
    category: 'Browser Engineering',
    summary: '深入适配知乎、小红书等动态 SPA 页面 DOM 结构，实现“正文+评论”双源嗅探、逻辑纯度青绿/橙/红动态着色与悬浮审查报告。',
    projects: ['lumina'],
    experiments: []
  },
  'Native Messaging': {
    title: '跨进程双向二进制 IPC 通信',
    category: 'Systems Architecture',
    summary: '突破浏览器沙箱限制，通过 stdin/stdout 严格解析 4 字节长度前缀的二进制 JSON 载荷，连接 Chrome 扩展与本地常驻 Python 宿主服务。',
    projects: ['lumina'],
    experiments: []
  },
  'DeepSeek LLM': {
    title: '大语言模型结构化输出约束',
    category: 'AI Engineering',
    summary: '设计“局部评论着色”与“全局逻辑审查”双轨 Prompt 体系，启用 JSON Mode 强制输出论证密度、认知偏差与蒸馏摘要，并支持一键追问接力。',
    projects: ['lumina'],
    experiments: []
  },
  'C++': {
    title: 'C++ 高性能算法与并发控制',
    category: 'Programming',
    summary: '应用于 1500+ 行爱恩斯坦棋博弈树搜索引擎与蓝桥杯算法竞赛，结合多线程加速状态评估搜索。',
    projects: [],
    experiments: ['einstein-ai']
  },
  Python: {
    title: 'Python 全栈脚本、视觉与网络工具',
    category: 'Programming',
    summary: '贯穿 Lumina 本地 IPC 宿主服务、多线程多协议端口扫描器、1.8GB 中文语料 Word2Vec 训练管线及 OpenCV 图像分割融合系统。',
    projects: ['lumina'],
    experiments: ['port-scanner', 'word2vec-zh', 'object-scene-fusion']
  },
  OpenCV: {
    title: 'OpenCV 计算机视觉与频域/分割管线',
    category: 'Computer Vision',
    summary: '手写复现 11 项图形图像核心算法（FFT、滤波、形态学、PSNR/SSIM 评测），并构建改进分水岭 + GrabCut 多策略降级图像融合系统。',
    projects: [],
    experiments: ['graphics-algorithms', 'object-scene-fusion']
  },
  'Spring AI': {
    title: 'Spring Boot 3.5 + Spring AI + Ollama',
    category: 'Backend & AI',
    summary: '集成离线本地 qwen3:4b 模型提供 SSE 流式对话，结合 MyBatis-Plus 多轮记忆持久化与百度智能云人脸登录。',
    projects: [],
    experiments: ['spring-ai-qwen3']
  },
  'Unity 3D': {
    title: 'Unity 3D 角色控制与场景原型',
    category: 'Game Engine',
    summary: '使用 C# 与 CharacterController 组件构建三维跑酷运动控制、碰撞检测与机位跟随原型。',
    projects: [],
    experiments: ['unity-parkour']
  }
};
