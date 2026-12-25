// 四大核心精选作品档案数据（严格遵循任务书七段式档案结构与真实简历/视频素材）

export const PROJECT_CATEGORIES = [
  { id: 'all', label: 'All', labelZh: '全部作品' },
  { id: 'interactive', label: 'Interactive Experiences', labelZh: '交互媒体与数字展陈' },
  { id: 'visual', label: 'Digital Art & Visuals', labelZh: '数字视觉与艺术创作' },
  { id: 'software', label: 'Software & AI', labelZh: '软件工程与人工智能' }
];

export const PROJECTS = [
  {
    id: 'yunqi',
    index: '01',
    priority: 1,
    featuredHome: true,
    heroPriority: true,
    title: '云起千拱',
    titleEn: 'YUNQI QIANGONG — Cloud Arches of Millennia',
    category: 'interactive',
    categoryLabel: 'Interactive Experiences',
    categoryZh: '交互媒体与数字展陈',
    period: '2026.02 – 2026.06',
    award: '2026 中国大学生计算机设计大赛 · 省级三等奖',
    role: '项目负责人 & 核心开发（3 人团队）',
    oneLiner: '以“以动载静”理念重构中国古建展陈，融合十万级三维点云、Perlin 流体力学与 <16ms 手势状态机的沉浸式互动系统。',
    cover: 'assets/images/yunqi/hero_clean.jpg',
    heroFrame: 'assets/images/yunqi/scene_taihedian.jpg',
    previewLoop: 'assets/previews/yunqi_loop.mp4',
    hasVideo: true,
    video: 'assets/yunqi.mp4',
    videoDuration: '03:40',
    videoSpec: '1920 × 1080 · 60fps · 实机手势展陈实录',
    tags: ['TouchDesigner', 'Point Cloud', 'Particle System', 'MediaPipe', 'H.265 / 4K Pipeline'],
    metrics: [
      { label: '点云粒子规模', value: '100,000+', note: 'PLY 三维古建构件点云' },
      { label: '端到端交互延迟', value: '< 16 ms', note: '24 Switch 节点 6 态 FSM' },
      { label: '无损体积压缩', value: '- 62 %', note: 'H.265 4K 编码 PSNR > 50dB' },
      { label: '手势交互模态', value: '3 类 / 6 态', note: '托举建造 · 掌势控水 · 挥手切景' }
    ],
    background: {
      why: '传统中国古建筑数字化展陈往往停留于静态图文或单向线性播放，观众难以直观体会斗拱“榫卯咬合、刚柔并济”的荷载传递结构，也缺乏对敞肩石拱桥水文智慧的参与感。',
      goal: '提出“以动载静”的展陈理念：让观众以自然手势参与千年殿宇的层层聚合营造、调控江河洪流水位升降，在实时粒子与点云的聚散之间理解殿宇斗拱与江河桥拱一脉相承的营造智慧。'
    },
    // 专属交互一：真实四幕场景切换（含对应视频章节秒数与手势映射说明）
    scenes: [
      {
        id: 'taihedian',
        code: 'SCENE 01',
        title: '紫禁城太和殿 · 重檐斗拱解构',
        subtitle: '明清木构最高形制与九踩出跳杠杆受力可视化',
        timestamp: 46,
        timestampLabel: '00:46',
        gesture: '双手托举 → 触发太和殿点云建造；五指张开 → 推进至九踩斗拱力学拆解',
        image: 'assets/images/yunqi/scene_taihedian.jpg',
        secondaryImage: 'assets/images/yunqi/tech_dougong.jpg',
        desc: '聚焦明清紫禁城太和殿重檐庑殿形制，将九踩出跳层叠结构拆解为动态受力矢量：展示不用一钉、凭借榫卯咬合实现杠杆效应，将屋顶千钧荷载均匀传递至立柱的柔性抗震体系。'
      },
      {
        id: 'tengwangge',
        code: 'SCENE 02',
        title: '滕王阁 · 十万点云层层营造',
        subtitle: '自定义 Threshold 函数驱动古建楼阁粒子自下而上聚合',
        timestamp: 88,
        timestampLabel: '01:28',
        gesture: '双手向上托举 → 驱动点云由台基、斗拱至重檐层层聚合还原',
        image: 'assets/images/yunqi/scene_tengwangge.jpg',
        secondaryImage: 'assets/images/yunqi/process_aggregate.jpg',
        desc: '选取中国古代楼阁式建筑巅峰代表滕王阁，利用自定义 Threshold 空间阈值函数控制十万级彩色 PLY 点云由离散星云逐层向上聚合成型，直观还原古代工匠自下而上的营造秩序。'
      },
      {
        id: 'anjibridge',
        code: 'SCENE 03',
        title: '安济古桥 · 敞肩拱与掌势控水',
        subtitle: '“一拱承千年”：从殿宇斗拱过渡至江河敞肩拱疏洪模拟',
        timestamp: 156,
        timestampLabel: '02:36',
        gesture: '手掌上下升降 → 实时调控 Perlin 流体水面高度，触发券洞疏洪粒子场',
        image: 'assets/images/yunqi/scene_anjibridge.jpg',
        secondaryImage: 'assets/images/yunqi/tech_fluid_flood.jpg',
        desc: '以“上承殿宇斗拱，下启江河桥拱”串联建筑文脉。观众升降手掌即可驱动水面起伏，观察高水位洪流如何穿过主拱两肩的敞肩小拱分流泄洪，直观呈现李春首创敞肩拱减重泄洪的力学突破。'
      },
      {
        id: 'archtour',
        code: 'SCENE 04',
        title: '千拱万象 · 中华古桥形制三维巡礼',
        subtitle: '实肩石拱桥与敞肩石拱桥空间自由视角对比检视',
        timestamp: 198,
        timestampLabel: '03:18',
        gesture: '手部平移旋转 → 实时环绕操控古桥三维点云视角；松手平滑归位默认机位',
        image: 'assets/images/yunqi/scene_archtour.jpg',
        secondaryImage: 'assets/images/yunqi/scroll_transition.jpg',
        desc: '在终章巡礼模式中对比单孔平拱实肩石拱桥与单孔敞肩石拱桥的拱券曲率及肩部构造，支持观众通过手部空间位移自由环视三维点云桥体，松手后通过阻尼插值平滑恢复展陈主视角。'
      }
    ],
    // 专属交互二：四大核心技术拆解（含 FSM 状态路由模拟与真机点云数据预览）
    techBreakdown: [
      {
        id: 'pointcloud',
        tag: 'Point Cloud',
        title: '百万级源生 PLY 古建三维点云消散与聚合管线',
        image: 'assets/images/yunqi/process_aggregate.jpg',
        videoSeek: 86,
        summary: '在 TouchDesigner 2024 中读入滕王阁（200万点）、紫禁城太和殿（200万点）与赵州安济桥（200万点）稠密 CloudCompare 二进制 PLY 点云与法线属性，编写空间高度与噪声耦合的 Threshold 函数，使古建点云在“星云离散态”与“精密建筑结构态”之间丝滑过渡。',
        specs: ['源生资产：ten.ply / Taihe20.ply / zhao.ply（共 600 万源生顶点）', 'WebGL 实时采样：72,000 ~ 120,000 法线受光顶点单次合批渲染', '控制算子：Height-Ramp × Perlin Threshold 混合遮罩'],
        livePointCloudModel: 'tengwangge',
        archModels: [
          { key: 'tengwangge', label: '滕王阁 (ten.ply)' },
          { key: 'taihedian', label: '紫禁城太和殿 (Taihe20.ply)' },
          { key: 'zhaozhou', label: '赵州安济桥 (zhao.ply)' }
        ]
      },
      {
        id: 'particle',
        tag: 'Particle System',
        title: '多层 Perlin Noise 流体动力学与疏洪粒子场',
        image: 'assets/images/yunqi/tech_fluid_flood.jpg',
        videoSeek: 170,
        summary: '通过叠加多频率（Multi-Octave）三维 Perlin Noise 卷曲速度场模拟水面波纹与湍流形态；当手势抬升水位超过桥肩阈值时，粒子沿敞肩券洞孔道加速分流，形成兼具物理直觉与东方水墨气韵的粒子流体。',
        specs: ['噪声场：多倍频 3D Perlin Curl Noise 扰动', '水文耦合：手掌 Y 轴归一化坐标实时映射水位高程', '视觉表现：发光轨迹衰减（Feedback TOP）增强流线层次']
      },
      {
        id: 'gesture',
        tag: 'Gesture Interaction',
        title: 'MediaPipe 手部追踪 + 24-Switch 有限状态机',
        image: 'assets/images/yunqi/tech_gesture_guide.jpg',
        videoSeek: 6,
        summary: '采集实时摄像头画面提取手部 21 个三维关键点，识别“握拳待机、食指上指切章、五指张开前进、剪刀手后退、双手托举建造、掌势起伏控水”指令；通过 24 个 Switch 节点组成的 6 态有限状态机（FSM）防抖锁存，端到端延迟低于 16ms。',
        specs: ['防误触机制：默认右手握拳锁定态，左手仅在提示态介入', '状态切换架构：24 个 Switch CHOP/TOP 协同驱动 6 类展陈状态', '响应延迟：< 16ms（60fps 帧同步无卡顿）'],
        hasFsmSimulator: true
      },
      {
        id: 'codec',
        tag: 'H.265 / 4K Pipeline',
        title: '展陈级 4K H.265 视觉无损压缩工程优化',
        image: 'assets/images/yunqi/tech_particles.jpg',
        videoSeek: 32,
        summary: '由于高频密集发光粒子画面对帧间预测极具挑战，常规低码率压缩极易产生色带与块效应。项目通过量化对比不同编码参数下的峰值信噪比（PSNR > 50dB），构建 H.265 高保真展陈输出方案，在保留粒子锐度的前提下将跨设备分发体积缩减 62%。',
        specs: ['画质指标：PSNR > 50 dB（高频粒子细节零崩坏）', '体积缩减：较原始母带体积减少 62%', '工程收益：大幅降低多机展陈拷贝与加载瓶颈']
      }
    ],
    processSteps: [
      {
        step: '01',
        title: '古建形制考据与点云资产标准化',
        detail: '梳理太和殿九踩斗拱、滕王阁楼阁层叠与赵州桥敞肩拱结构逻辑，完成三维模型拓扑清理与 PLY 稠密点云采样着色。',
        image: 'assets/images/yunqi/tech_dougong.jpg'
      },
      {
        step: '02',
        title: 'TouchDesigner 粒子场与聚合函数联调',
        detail: '搭建多层 Perlin Noise 湍流节点与自定义 Threshold 聚合曲线，反复校准层层建造与洪流穿拱的视觉节奏。',
        image: 'assets/images/yunqi/process_aggregate.jpg'
      },
      {
        step: '03',
        title: 'MediaPipe 手势防误触与 24-Switch 状态机封装',
        detail: '针对现场观众手部出界与误触发痛点，设计“握拳静默 + 明确手势触发 + 数字键 6 一键复位说明页”的鲁棒展陈闭环。',
        image: 'assets/images/yunqi/tech_gesture_guide.jpg'
      }
    ],
    contribution: [
      '担任 3 人团队项目负责人与核心实时图形开发者，主导“以动载静、一拱承千年”整体交互叙事架构。',
      '独立基于 TouchDesigner 2024 完成 10 万级 PLY 点云消散/聚合渲染管线与多层 Perlin Noise 流体疏洪粒子系统。',
      '负责 MediaPipe 手部关键点接入及 24 个 Switch 节点组成的 6 态有限状态机（FSM）工程搭建，将端到端交互延迟压制在 16ms 以内。',
      '主导 4K H.265 高信噪比（PSNR > 50dB）多媒体压缩优化，推动作品晋级并获 2026 中国大学生计算机设计大赛省级三等奖。'
    ]
  },

  {
    id: 'fatian',
    index: '02',
    priority: 2,
    featuredHome: true,
    title: '四方祥瑞——法天象地',
    titleEn: 'AUSPICIOUS GUARDIANS — Holographic Live Stage',
    category: 'interactive',
    categoryLabel: 'Interactive Experiences',
    categoryZh: '交互媒体与数字展陈',
    period: '2025.11 – 2025.12',
    award: '校企年会 4K 全息交互商业展演 0 误差落地项目',
    role: '核心视觉开发 & 现场技术调度',
    oneLiner: '面向校企大型年会现场落地的 4K 实时神兽粒子展演系统：四方瑞兽悬浮于古都长安夜空，支持实时手势召唤切换与热插拔高可靠通信保障。',
    cover: 'assets/images/fatian/panorama_four.jpg',
    heroFrame: 'assets/images/fatian/panorama_four.jpg',
    hasVideo: false,
    video: null,
    videoDuration: '大幅展演影像图集',
    videoSpec: '4K 现场全息粒子展演实景图像档案 · 源生 PLY 三维点云资产',
    tags: ['TouchDesigner', 'Point Cloud', 'Particle System', 'MediaPipe', 'H.265 / 4K Pipeline'],
    metrics: [
      { label: '展演输出规格', value: '4K / 60fps', note: '超清全息舞台无缝输出' },
      { label: '源生三维点云', value: '610,000+ pts', note: '神兽与南天门/古殿 PLY 资产' },
      { label: '现场连续运行', value: '0 丢包 / 0 误差', note: '热插拔双备份通信链路' },
      { label: '实时召唤交互', value: '手势热切换', note: 'MediaPipe + Select/Logic 节点组' }
    ],
    background: {
      why: '不同于纯软件实验画面，大型校企年会的现场全息视觉不仅需要强烈的东方神话空间张力，更面临商业现场复杂无线干扰、多设备硬件冲突与数小时零失误演出的严苛工程考验。',
      goal: '将“四方祥瑞降临古都长安与南天门”的神话意象转化为 4K 实时粒子舞台视觉，并构建支持现场手势实时切换神兽、具备热插拔容灾备份链路的工业级展演系统。'
    },
    // 专属交互：四方神兽与天宫舞台切换（每个神兽同时绑定真实展演画面 + 源生 CloudCompare .ply 点云模型！）
    beasts: [
      {
        id: 'panorama',
        direction: '长安总览',
        name: '四象齐聚 · 古都长安夜空',
        plyKey: 'palace',
        plyLabel: 'palace.ply · 古殿天宫点云 (14,653 顶点)',
        videoSeek: 45,
        timestampLabel: '00:45',
        accent: '#f5b971',
        image: 'assets/images/fatian/panorama_four.jpg',
        desc: '在古都长安连绵瓦檐与盛世焰火上空，四方祥瑞神兽以发光三维粒子形态同时显化，构成校企年会主舞台最高潮的全景空间视觉。'
      },
      {
        id: 'qinglong',
        direction: '东方祥瑞',
        name: '青龙腾渊 · 苍青粒子流',
        plyKey: 'qinglong',
        plyLabel: 'long.ply · 源生点云资产 (42,600 顶点)',
        videoSeek: 29,
        timestampLabel: '00:29',
        accent: '#4deeea',
        image: 'assets/images/fatian/beast_qinglong.jpg',
        desc: '以 42,600 个三维采样顶点构建盘旋腾跃的东方青龙形态，冷青色高光粒子与长安城楼暖色灯火及绽放烟花形成戏剧性冷暖张力。'
      },
      {
        id: 'zhuque',
        direction: '南方祥瑞',
        name: '朱雀翔天 · 流金尾羽',
        plyKey: 'zhuque',
        plyLabel: 'Bird.ply · 源生点云资产 (15,519 顶点)',
        videoSeek: 33,
        timestampLabel: '00:33',
        accent: '#ffd166',
        image: 'assets/images/fatian/beast_zhuque.jpg',
        desc: '舒展双翼与修长流金尾羽的南方朱雀悬浮于古建屋脊之上，通过高频粒子微幅呼吸扰动呈现神鸟振翅欲飞的灵动姿态。'
      },
      {
        id: 'bahu_lion',
        direction: '西方祥瑞',
        name: '瑞狮镇西 · 银辉威仪',
        plyKey: 'bahu_lion',
        plyLabel: 'Lion .ply · 源生点云资产 (16,213 顶点)',
        videoSeek: 6,
        timestampLabel: '00:06',
        accent: '#c3dafe',
        image: 'assets/images/fatian/beast_lion.jpg',
        desc: '镇守西侧天际的威严瑞狮（白虎祥瑞变体），保留了传统石刻瑞兽的饱满体块与朱砂点缀，在夜空星尘中呈现雕塑感与数字粒子交融的质感。'
      },
      {
        id: 'qilin',
        direction: '瑞兽显化',
        name: '麒麟献瑞 · 浩瀚星尘雕塑',
        plyKey: 'qilin',
        plyLabel: 'Qilin.ply · 高密源生点云 (223,930 顶点)',
        videoSeek: 25,
        timestampLabel: '00:25',
        accent: '#c6613f',
        image: 'assets/images/fatian/beast_qilin.jpg',
        desc: '以 22.3 万高密度三维采样顶点构建祥瑞麒麟神兽，悬浮于长安城垣与夜空烟火之上，呈现东方石刻体块与流动粒子交融的空间张力。'
      }
    ],
    techHighlights: [
      {
        title: 'CloudCompare + Blender/Max 稠密点云资产管线',
        detail: '将麒麟（22.3 万点）、南天门（31.7 万点）、青龙（4.2 万点）、瑞狮与朱雀等三维模型统一烘焙顶点色彩并导出二进制 PLY 点云，在 TouchDesigner 中实现高帧率实时合批渲染。'
      },
      {
        title: '多路算子状态切换网络',
        detail: '构建 TouchDesigner 多路 Select / Logic 算子状态网络，支持演出现场平滑切换四方祥瑞神兽与天宫全息机位。'
      },
      {
        title: '商业现场热插拔容灾通信保障',
        detail: '针对大型年会现场复杂电磁干扰与多设备联调冲突，部署备用热插拔通信链路，攻克高频丢包与数据抖动，实现连续数小时展演 0 误差、0 延迟交付。'
      }
    ],
    processSteps: [
      {
        step: '01',
        title: '四象神兽与南天门三维点云资产构建',
        detail: '完成龙、凤、瑞狮、麒麟及古殿场景的模型拓扑整理、贴图色彩采样与二进制 PLY 点云生成。',
        image: 'assets/images/fatian/resume_stage_close.jpg'
      },
      {
        step: '02',
        title: '长安夜空多图层发光合成与景深校准',
        detail: '在渲染管线中将高密神兽粒子层与古都长安瓦檐及盛世焰火底图进行实时发光混合与色彩平衡校准。',
        image: 'assets/images/fatian/beast_qinglong.jpg'
      },
      {
        step: '03',
        title: '4K 全息大屏联调与热插拔容灾压测',
        detail: '在演出现场完成 4K 无边框帧同步映射与主备热插拔信号链路切换压测，确保商业展演零失误落地。',
        image: 'assets/images/fatian/panorama_four.jpg'
      }
    ],
    contribution: [
      '担任项目核心视觉开发者与演出现场技术调度负责人。',
      '独立负责四方神兽与天宫点云视觉资产整合及 TouchDesigner 4K 实时粒子渲染管线搭建。',
      '完成现场手势切换逻辑联调，并设计部署热插拔备用通信链路，彻底解决现场丢包抖动隐患，保障数小时商业年会展演零失误落地。'
    ]
  },

  {
    id: 'chengdu',
    index: '03',
    priority: 3,
    featuredHome: true,
    title: '成都来电',
    titleEn: 'CHENGDU CALLING — Urban Motion Narrative',
    category: 'visual',
    categoryLabel: 'Digital Art & Visuals',
    categoryZh: '数字视觉与艺术创作',
    period: '2025.04 – 2025.06',
    award: '3× 分布式多端协同渲染管线 · 2958×1664 60fps 城市视觉短片',
    role: '全栈独立制作（三维跟踪 / 动态图形 / 分布式渲染管线）',
    oneLiner: '以穿梭全城的三维流动彩带串联成都当代地标与市井夜色，通过自研多设备协同渲染流水线与底层穿模排障打造的高帧率城市视觉微电影。',
    cover: 'assets/images/chengdu/shot_07_hello.jpg',
    heroFrame: 'assets/images/chengdu/shot_07_hello.jpg',
    previewLoop: 'assets/previews/chengdu_loop.mp4',
    hasVideo: true,
    video: 'assets/chengdu.mp4',
    videoDuration: '00:41',
    videoSpec: '2958 × 1664 原生母带 · 60fps · 城市动态视觉成片',
    tags: ['3D Motion & Camera', 'Distributed Render'],
    metrics: [
      { label: '协同渲染提速', value: '3.0 ×', note: 'AE 分层渲染 + 多端网络同步' },
      { label: '成片母带规格', value: '3K / 60fps', note: '2958 × 1664 高动态范围合成' },
      { label: '核心地标镜头', value: '12+ 组', note: '实景航拍三维摄像机反求' },
      { label: '关键图形排障', value: '0 穿模', note: '攻克摄像机偏差与彩虹字穿模' }
    ],
    background: {
      why: '成都兼具千年人文底蕴与现代立体都市肌理。项目希望以一根富有生命力的三维彩色动态线条作为“城市来电信号”，在实景航拍建筑与立体交通路网之间自由穿插，构建快节奏、高感染力的当代城市视觉名片。',
      goal: '在攻克实景三维摄像机反求偏差与复杂建筑前后遮挡的基础上，打破单机重度三维合成的算力瓶颈，高效交付 60fps 超高清视觉成片。'
    },
    // 专属交互：六幕滚动叙事（Scrollytelling）——严格对应任务书 5.3 节顺序
    scrollyChapters: [
      {
        id: 'ch1-logo',
        step: 'CHAPTER 01 / 成片序幕',
        title: '一束色彩信号，拨通锦城脉搏',
        timestamp: 3.8,
        timestampLabel: '00:03',
        image: 'assets/images/chengdu/shot_01_logo.jpg',
        narrative: '短片以极简纯白空间中生长出的多色渐变流线开篇：圆润的三维彩带在空间中盘旋交织出创意图形，确立全片“流动色彩连接城市空间”的视觉母题。',
        techNote: '三维样条生长动画（Spline Sweep）与多色渐变材质着色器校准。'
      },
      {
        id: 'ch2-museum',
        step: 'CHAPTER 02 / 城市视觉场景',
        title: '天府艺术公园 · 镜水飞檐间的空间穿插',
        timestamp: 9.0,
        timestampLabel: '00:09',
        image: 'assets/images/chengdu/shot_02_museum.jpg',
        narrative: '镜头切入暮色中的成都天府美术馆。暖橙与米白双色彩带顺着流线型金色飞檐凌空掠过水面，与建筑本身的曲线美学及湖面倒影浑然一体。',
        techNote: '大范围无人机环绕航拍镜头的 3D Camera Tracker 反求与地面基准平面校准。'
      },
      {
        id: 'ch3-ring',
        step: 'CHAPTER 03 / 代表性画面',
        title: '玻璃环廊书店 · 360° 螺旋光轨包裹',
        timestamp: 11.6,
        timestampLabel: '00:11',
        image: 'assets/images/chengdu/resume_ring_clean.jpg',
        narrative: '多层暖红与琥珀色光带环绕全透明圆形玻璃书店双层挑空结构螺旋上升。光带既要穿过建筑背侧被主体遮挡，又要在前侧玻璃幕墙上投射环境色光。',
        techNote: '构建精确的圆柱体代理遮挡几何（Holdout Matte），实现真实的三维前后穿插关系。'
      },
      {
        id: 'ch4-artery',
        step: 'CHAPTER 04 / 制作过程与镜头调度',
        title: '立交路网、轻轨与望江楼日落天际线',
        timestamp: 24.5,
        timestampLabel: '00:24',
        image: 'assets/images/chengdu/shot_05_overpass.jpg',
        secondaryImage: 'assets/images/chengdu/shot_04_skyline.jpg',
        narrative: '视角在俯拍多层立交桥、晚霞中的古塔剪影、夜色高架地铁列车与春熙路 IFS 街区之间高速切换。彩带紧贴车道曲率与列车运动轨迹疾驰，推动全片节奏迈向顶点。',
        techNote: '多机位运动匹配剪辑（Match Cut）与高运动模糊帧率（60fps）流线曲率平滑。'
      },
      {
        id: 'ch5-pipeline',
        step: 'CHAPTER 05 / 技术实现与极客工作流',
        title: '分布式多端协同渲染，效率提升 3 倍',
        timestamp: 29.7,
        timestampLabel: '00:29',
        image: 'assets/images/chengdu/shot_06_ifs.jpg',
        narrative: '面对近 3K 60fps 三维彩带与实景多层合成带来的巨大单机渲染压力，自研构建“AE 分层预渲染 + 实时合成 + 多设备网络同步协调”工作流，将重负载序列帧分发至多台设备并行输出，整体渲染效率提升 3 倍。',
        techNote: '同时深入图形渲染底层，排查并修复了 3D 摄像机原生焦距识别偏差及复杂曲率下彩虹笔触高频穿模（Z-Fighting / 自交叠伪影）难题。'
      },
      {
        id: 'ch6-hello',
        step: 'CHAPTER 06 / 创作思路与终章余韵',
        title: '夜色湖畔 "hello" —— 传统与现代交汇的城市问候',
        timestamp: 39.0,
        timestampLabel: '00:39',
        image: 'assets/images/chengdu/shot_07_hello.jpg',
        narrative: '喧嚣归于静谧的蓝调时刻，三维彩虹手写体“hello”在艺术馆水面之上流畅书写成型，并实时映射出柔和的波光倒影——技术不再只是炫目的特效，而是献给一座城市的温暖问候。',
        techNote: '三维手写体深度排序防穿模修正 + 水面波纹置换模糊反射合成。'
      }
    ],
    processSteps: [
      {
        step: '01',
        title: '城市地标航拍筛选与三维反求跟踪',
        detail: '精选天府美术馆、圆形玻璃书店、城市立交、春熙路 IFS 等地标素材，逐镜解算三维空间点云与虚拟摄像机轨道。',
        image: 'assets/images/chengdu/shot_02_museum.jpg'
      },
      {
        step: '02',
        title: '三维动态彩带空间遮挡与穿模排障',
        detail: '针对高曲率拐角处彩虹字体与条带自交叠穿模、原生摄像机识别偏移问题进行逐帧深度层拆分与法线修正。',
        image: 'assets/images/chengdu/resume_ring_clean.jpg'
      },
      {
        step: '03',
        title: '多设备局域网协同分层渲染与终混',
        detail: '通过网络共享工程缓存与分段帧队列调度多台终端并行渲染三维元素层，在主控端实时合成调色输出 60fps 母带。',
        image: 'assets/images/chengdu/shot_07_hello.jpg'
      }
    ],
    contribution: [
      '独立承担全片视觉概念设计、分镜节奏编排、三维摄像机反求、三维动态彩带构建与后期调色合成。',
      '自研搭建“AE 分层渲染 + 实时合成 + 分布式多端网络协调”工作流，将整体渲染交付效率提升 3 倍。',
      '独立攻克 3D 摄像机原生识别偏差与高吞吐量彩虹手写字体高频穿模等底层图形渲染难题。'
    ]
  },

  {
    id: 'lumina',
    index: '04',
    priority: 4,
    featuredHome: false,
    title: 'LuminaLite',
    titleEn: 'LUMINA — Cognitive Logic Distiller',
    category: 'software',
    categoryLabel: 'Software & AI',
    categoryZh: '软件工程与人工智能',
    period: '2026.03 – 2026.05',
    award: 'Chrome MV3 + Native Messaging 双轨逻辑蒸馏认知辅助系统',
    role: '独立全栈开发（前端扩展 / 跨进程协议 / Python 宿主与 Prompt 工程）',
    oneLiner: '针对长文与社交媒体情绪化洪流打造的浏览器认知增强工具：通过 MV3 跨进程管道联动本地 Python 服务与 DeepSeek 模型，量化评估文本逻辑纯度并动态着色网页节点。',
    cover: 'assets/images/lumina/ui_zhihu_score.jpg',
    heroFrame: 'assets/images/lumina/ui_zhihu_score.jpg',
    previewLoop: 'assets/previews/lumina_loop.mp4',
    hasVideo: true,
    video: 'assets/lumina.mp4',
    videoDuration: '03:15',
    videoSpec: '2216 × 1440 Retina 录屏 · 知乎 / 小红书 / DeepSeek 全链路实测',
    tags: ['Chrome MV3', 'Native Messaging', 'DeepSeek LLM', 'Python'],
    metrics: [
      { label: '跨进程协议帧头', value: '4-Byte IPC', note: 'stdin/stdout 全双工二进制载荷' },
      { label: '逻辑诊断架构', value: '双轨 Prompt', note: '局部评论着色 + 全局逻辑审查' },
      { label: 'SPA 深度适配', value: '知乎 / 小红书', note: '正文+评论区最多 50 节点合成嗅探' },
      { label: '知识闭环接力', value: 'DeepSeek 直连', note: '自动注入深度追问议题' }
    ],
    background: {
      why: '在知乎长文讨论与小红书高热争议帖中，极化情绪、以偏概全、稻草人谬误往往掩盖了真正具有信息密度的理性观点，读者需要耗费大量精力做信息去噪。',
      goal: '构建一款非侵入式的浏览器认知辅助扩展：一键扫描当前文章与评论区，在网页原位对高质量论证与逻辑谬误实施可视化色彩分级，并生成结构化的“真知蒸馏报告”与深度追问入口。'
    },
    // 专属交互：产品功能模块与真实界面切换展示
    productModules: [
      {
        id: 'zhihu-distill',
        badge: '01 · 知乎长文蒸馏',
        title: '逻辑纯度量化评估与多维审查报告（78 分）',
        videoSeek: 79,
        timestampLabel: '01:19',
        gif: 'assets/images/lumina/gif_zhihu_distill.gif',
        image: 'assets/images/lumina/ui_zhihu_score.jpg',
        secondaryImage: 'assets/images/lumina/ui_zhihu_summary.jpg',
        highlights: [
          '自动嗅探知乎专栏/回答标题、富文本正文与前排高赞评论节点，分配唯一 data-lumina-node-id。',
          '右上角悬浮《真知蒸馏报告》，量化展示逻辑纯度指数（78 分：论据较充分）、信息密度与论证强度。',
          '自动归纳“认知杂质”标签与“蒸馏全景总结”，数秒内把握数千字讨论的共识与分歧边界。'
        ]
      },
      {
        id: 'xhs-audit',
        badge: '02 · 小红书争议帖审查',
        title: '高情绪场域谬误预警与原位评论染色（40 分）',
        videoSeek: 128,
        timestampLabel: '02:08',
        gif: 'assets/images/lumina/gif_xhs_audit.gif',
        image: 'assets/images/lumina/ui_xhs_score.jpg',
        secondaryImage: 'assets/images/lumina/ui_xhs_comments.jpg',
        highlights: [
          '针对小红书域名自动适配主题并深度抓取动态加载的笔记正文与二级回复流。',
          '当文本存在强烈情绪宣泄或单方叙事缺失时触发低分预警（40 分），剥离双方核心诉求对立面。',
          '对评论 DOM 节点直接注入三色逻辑纯度左边框，悬停即可检视单条诊断理由。'
        ]
      },
      {
        id: 'deepseek-relay',
        badge: '03 · 自动化追问接力',
        title: '一键跃迁至 DeepSeek 的苏格拉底式追问流',
        videoSeek: 176,
        timestampLabel: '02:56',
        gif: 'assets/images/lumina/gif_deepseek_relay.gif',
        image: 'assets/images/lumina/ui_deepseek_relay.jpg',
        highlights: [
          '报告底部自动生成针对当前文章核心盲区的批判性追问议题。',
          '点击“深度追问”即刻唤起 chat.deepseek.com 并自动填充上下文 Prompt，形成“浏览—蒸馏—思辨”闭环。',
          '预留向本地 Obsidian 知识库沉淀结构化笔记的扩展接口。'
        ]
      },
      {
        id: 'ipc-arch',
        badge: 'MODULE 04 · 跨进程底层架构',
        title: 'Chrome MV3 ⇄ Native Messaging 4 字节二进制管道',
        videoSeek: 42,
        timestampLabel: '00:42',
        image: 'assets/images/lumina/ui_zhihu_summary.jpg',
        isArchitectureTab: true,
        highlights: [
          '突破纯前端扩展沙箱与跨域限制：由 Service Worker (background.js) 建立与本地常驻 Python 宿主（host.py）的 Native Messaging 管道。',
          '严格遵循 4 字节小端无符号整型长度前缀（uint32 LE）+ UTF-8 JSON 载荷规范读写 stdin/stdout 二进制流。',
          '在 Python 宿主侧封装 SSL 安全补丁、超时重试机制与 DeepSeek JSON Mode 双轨结构化约束，确保复杂网络下高可用返回。'
        ]
      }
    ],
    processSteps: [
      {
        step: '01',
        title: 'MV3 沙箱跨进程 Native Messaging 协议贯通',
        detail: '编写 com.edward.lumina.json 宿主清单与 Python 二进制流帧头解析器，打通浏览器扩展与本地 Python 虚拟环境全双工通信。',
        image: 'assets/images/lumina/ui_zhihu_score.jpg'
      },
      {
        step: '02',
        title: '双轨 JSON Mode 提示词约束与容错设计',
        detail: '设计面向单条评论评分的局部着色轨道与面向全文结构提炼的全局审查轨道，结合超时重试与异常兜底保障输出结构稳定。',
        image: 'assets/images/lumina/ui_xhs_score.jpg'
      },
      {
        step: '03',
        title: '动态 SPA 网页 DOM 嗅探与无侵入 UI 注入',
        detail: '适配知乎、小红书异步滚动加载节点，打造高辨识度悬浮报告面板、原位色彩边框渲染与 DeepSeek 自动注入接力。',
        image: 'assets/images/lumina/ui_deepseek_relay.jpg'
      }
    ],
    contribution: [
      '独立完成 LuminaLite 从产品交互定义、Chrome Extension MV3 前端注入脚本到本地 Python 宿主服务的全栈开发。',
      '独立使用 stdin/stdout 实现 4 字节长度前缀二进制 JSON Native Messaging 跨进程 IPC 通信协议与 SSL/重试容错封装。',
      '设计“局部着色 + 全局审查”双轨 DeepSeek JSON Mode Prompt 体系，完成知乎、小红书动态 DOM 抓取渲染与自动追问接力流。'
    ]
  }
];
