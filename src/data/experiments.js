// 技术实验档案数据（严格对应任务书第六章与简历第 3、5、6、8、9、10 项及 Unity 真实经历）

export const EXPERIMENTS = [
  {
    id: 'einstein-ai',
    code: 'EXP-01',
    period: '2025.04 – 2025.05',
    title: '爱恩斯坦棋 AI 智能对弈决策系统',
    category: 'Game AI · C++ Concurrency',
    role: '团队队长 & 核心算法交付',
    honor: '全国计算机博弈大赛校级奖项 · 同级对抗胜率 > 80%',
    tags: ['C++'],
    summary:
      '针对兼具棋盘路径规划与掷骰随机性的不完备确定性博弈“爱恩斯坦棋（EinStein würfelt nicht!）”，使用 C++ 独立编写 1500+ 行核心代码，构建融合概率期望的 Minimax 博弈树与 Alpha-Beta 剪枝引擎。',
    highlights: [
      '概率博弈建模：针对 1–6 号棋子掷骰触发机制，当目标点数棋子已被吃掉时可选择相邻大小编号棋子移动——由此导致的命中概率跃迁（由 1/6 升至 2/6、3/6 乃至 100%）被显式编码进估值期望函数。',
      '多线程并行搜索：引入 C++ std::thread 对博弈树分支评估路径进行并行加速，重构棋盘状态保存与回溯逻辑，支持百局自动自博弈压测。',
      '实战验证：在多轮红蓝双方先后手对抗测试中，AI 决策胜率稳定保持在 80% 以上。'
    ],
    interactiveType: 'einstein-prob',
    codeSnippet: `// 核心思想：存活棋子稀疏化带来的掷骰命中概率增益 (od = 1/6.0)
// 当部分编号棋子阵亡后，相邻存活棋子可承接其骰子点数，移动期望陡增
double expectedUtility = 0.0;
for (int dice = 1; dice <= 6; ++dice) {
    auto candidates = findNearestAlivePieces(board, side, dice);
    double bestBranch = -INF;
    for (int piece : candidates) {
        bestBranch = std::max(bestBranch, alphaBeta(applyMove(board, piece), depth - 1, alpha, beta, !maximizing));
    }
    expectedUtility += (1.0 / 6.0) * bestBranch;
}`
  },
  {
    id: 'word2vec-zh',
    code: 'EXP-02',
    period: '2025.11 – 2025.12',
    title: '中文 Word2Vec 词向量训练与语义检索系统',
    category: 'NLP · Distributional Semantics',
    role: '独立完成',
    honor: '1.8GB 原始语料清洗 · 44.1 万词表 × 128 维词向量',
    tags: ['Python'],
    summary:
      '接入北京大学语言学实验室自然口语转写语料（12 份）与 1.8GB 中文网页问答 JSONL 语料，构建流式分词与 gensim Word2Vec 多线程训练管线，支持 Top-N 近义词检索与词向量代数类比推理。',
    highlights: [
      '大规模语料工程：编写递归多格式解析器，经正则中文字符提纯、jieba 分词与自定义停用词过滤，产出约 1.6GB 高质量分词训练语料。',
      '流式低内存训练：采用 LineSentence 流式迭代规避大语料内存峰值，配置窗口大小 5、最小词频 5、多线程并行训练 128 维向量，最终词表规模达 44.1 万词。',
      '真实向量交互验证：导出语义向量表并封装余弦相似度查询与“国王 − 男人 + 女人”类比验证工具。下方可直接检索本项目导出的真实词向量近邻样本。'
    ],
    interactiveType: 'word2vec-explorer',
    images: [
      {
        src: 'assets/images/experiments/word2vec_loss.png',
        caption: 'Word2Vec 迭代训练 Loss 收敛曲线（真实实验图表）'
      },
      {
        src: 'assets/images/experiments/word2vec_pca.png',
        caption: '二维词嵌入向量降维投影空间分布（真实实验图表）'
      }
    ]
  },
  {
    id: 'port-scanner',
    code: 'EXP-03',
    period: '2025.10 – 2025.11',
    title: '多线程多协议网络端口扫描器',
    category: 'Network Engineering · Concurrency',
    role: '课程设计（独立全栈开发）',
    honor: 'TCP Connect / SYN / UDP 多模式 · 并发吞吐量提升 4 倍',
    tags: ['Python'],
    summary:
      '基于传输层协议原理构建的桌面端多线程网络端口探测工具，支持自定义超时阈值与最大并发线程数，精准探测目标主机开放端口及对应协议服务。',
    highlights: [
      '多协议探测内核：独立实现 TCP Connect 全连接探测、TCP SYN 半开放扫描及 UDP 端口探测多模式逻辑，自动映射常见服务指纹（如 80/HTTP、22/SSH 等）。',
      '高并发无锁/互斥控制：采用线程池（Thread Pool）配合互斥锁（Mutex）与异步 I/O 复用调度，消除高并发结果写入时的数据竞争与死锁，单次扫描吞吐量提升 4 倍。',
      '可视化交互界面：提供实时扫描进度条、开放端口列表与单端口详情检视弹窗。'
    ],
    images: [
      {
        src: 'assets/images/experiments/port_scanner.jpg',
        caption: '多线程网络端口扫描器实际运行界面与 80 端口探测详情（简历真实截图）'
      }
    ]
  },
  {
    id: 'object-scene-fusion',
    code: 'EXP-04',
    period: '2025.11 – 2025.12',
    title: 'ObjectSceneFusion —— 图像对象分割与场景融合系统',
    category: 'Computer Vision · Image Compositing',
    role: '合作项目（负责核心分割算法与掩膜控制）',
    honor: '改进分水岭 + GrabCut + 三级降级兜底 · 五视图交互工具',
    tags: ['Python', 'OpenCV'],
    summary:
      '解决前景与背景颜色相近时传统分割边缘破损、拼接色温违和的问题，构建具备四套自适应分割策略与 ROI 统计色调迁移的五视图图像融合桌面系统。',
    highlights: [
      '主分割管线：Otsu 阈值初筛 → 形态学开运算去噪 → 距离变换提取确定前景 → 连通域标记 → 改进分水岭算法，再经 GrabCut 多轮掩膜迭代与高斯平滑精细化边缘。',
      '三级鲁棒兜底：当主路径分割置信度不足时，自动逐级回退至“多尺度 Canny 双阈值圆形度层次填充”、“HSV 饱和度 + Lab 色度 + Sobel 梯度多特征融合”与“自适应阈值分割”，保障管线零中断。',
      '色调一致性合成：基于前景/背景 ROI 均值与标准差完成线性色彩空间迁移，结合可调高斯羽化掩膜实现自然边缘过渡，并通过五视图（原图/分割/轮廓/背景/融合）实时调节导出。'
    ],
    interactiveType: 'pipeline-diagram',
    pipelineStages: [
      '输入源图 & 目标背景',
      'Otsu + 距离变换 + 改进分水岭',
      'GrabCut 掩膜迭代 & 三级回退兜底',
      'ROI 均值-标准差线性色调迁移',
      '可调高斯羽化加权合成输出'
    ]
  },
  {
    id: 'graphics-algorithms',
    code: 'EXP-05',
    period: '2025.09 – 2026.01',
    title: '计算机图形学与数字图像处理核心算法实践',
    category: 'Graphics & Signal Processing',
    role: '独立完成',
    honor: '纯代码手写复现 11 项核心算子 · 实验报告获评优秀',
    tags: ['OpenCV'],
    summary:
      '不依赖黑盒高层封装，使用 Matlab 与 OpenCV 从底层数学公式出发手写复现 11 项经典图像处理算法，并以 PSNR 与 SSIM 指标完成多噪声环境下的定量对比评测。',
    highlights: [
      '11 项底层算子全覆盖：涵盖空域灰度线性/非线性变换、直方图均衡化、二维快速傅里叶变换（2D FFT 频域低通/高通滤波）、形态学膨胀腐蚀开闭运算、阈值与边缘分割，以及哈夫曼（Huffman）与行程编码（RLE）无损压缩。',
      '定量数学评测：在可控方差的高斯噪声与不同密度的椒盐噪声环境下，系统测算均值滤波、高斯滤波与中值滤波输出的峰值信噪比（PSNR）及结构相似性（SSIM），形成严谨的算子选型基准。'
    ],
    benchmarks: [
      { noise: '椒盐噪声 (Salt & Pepper)', bestOp: '中值滤波 (Median 3×3)', metric: 'PSNR / SSIM 显著领先', reason: '非线性排序统计有效剔除脉冲极值且保持边缘锐度' },
      { noise: '高斯白噪声 (Gaussian)', bestOp: '高斯加权滤波 (Gaussian)', metric: 'SSIM 结构保持最优', reason: '各向同性平滑兼顾邻域空间距离权重，抑制振铃与模糊' },
      { noise: '周期性条纹干扰', bestOp: '2D FFT 频域陷波/低通', metric: '频谱尖峰精准滤除', reason: '将空域全局周期干扰转化为频域离散亮斑予以掩膜消除' }
    ]
  },
  {
    id: 'spring-ai-qwen3',
    code: 'EXP-06',
    period: '2025.09 – 2026.03',
    title: 'SpringAIQwen3 —— 本地大模型流式智能问答系统',
    category: 'Full-Stack Java · Local LLM',
    role: '独立全栈完成',
    honor: 'Spring Boot 3.5 + Ollama qwen3:4b SSE 流式输出 + 人脸识别登录',
    tags: ['Spring AI'],
    summary:
      '基于 Spring Boot 3.5 与 Spring AI 接入本地私有化部署的 Ollama qwen3:4b 大模型，集成 SSE 增量流式对话、MySQL 多轮上下文记忆持久化及百度智能云人脸识别认证。',
    highlights: [
      'SSE 流式推理渲染：封装 ChatClient 提供普通问答、系统角色设定与 /api/qwen/chat-stream-json 流式接口；前端通过 fetch ReadableStream 增量解析 JSON，配合 marked + DOMPurify 实现实时 Markdown 渲染与 XSS 安全消毒。',
      '多轮上下文持久化：基于 MyBatis-Plus 与 MySQL 设计会话历史表（history_tb），将数据库历史记录动态还原为 Spring AI Message 序列，支持新建会话、历史回溯与多会话切换。',
      '双模身份认证：集成百度智能云 AipFace 实现摄像头 Base64 采集与 85 分阈值人脸搜索登录，配合账号密码校验构建完整权限闭环。'
    ],
    codeSnippet: `// Spring AI + Ollama qwen3:4b SSE 流式响应核心端点架构
@GetMapping(value = "/api/qwen/chat-stream-json", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
public Flux<String> streamChat(@RequestParam String prompt, @RequestParam Long sessionId) {
    List<Message> context = historyService.buildMessageContext(sessionId);
    return chatClient.prompt().messages(context).user(prompt).stream().content();
}`
  },
  {
    id: 'unity-parkour',
    code: 'EXP-07',
    period: '2025',
    title: '基于 Unity 3D 引擎的三维跑酷动作原型',
    category: 'Game Engine · 3D Interaction',
    role: '独立实践原型',
    honor: 'CharacterController 运动学控制与第三人称相机跟随',
    tags: ['Unity 3D'],
    summary:
      '在 Unity 3D 渲染管线中搭建长直科幻跑道与黄昏天光场景，基于 C# 脚本（Hero / HeroView）与 CharacterController 组件实现角色高速奔跑、转向平滑插值及第三人称机位动态跟随。',
    highlights: [
      '运动学参数调优：配置 Move Speed = 20、Rotation Smoothness = 5 及 45° 斜度限制、0.08 蒙皮宽度，避免高速移动下的碰撞卡顿与穿地。',
      '动画与镜头解耦：将角色位移控制脚本（Hero）与视角跟随逻辑（HeroView）分离，结合 FBX 角色骨骼动画状态切换实现流畅操作手感。'
    ],
    images: [
      {
        src: 'assets/images/experiments/unity_parkour.jpg',
        caption: 'Unity 3D 编辑器场景层级、Hero 角色控制器与 C# 脚本挂载实况（简历真实截图）'
      }
    ]
  }
];
