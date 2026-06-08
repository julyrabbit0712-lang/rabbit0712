// Data model definitions and preconfigured service templates for Quick Service (快捷服务).

export interface FormField {
  id: string;
  label: string;
  type: 'text' | 'select' | 'image' | 'checkbox' | 'radio' | 'date' | 'toggle';
  placeholder?: string;
  options?: string[];
  required: boolean;
  defaultValue?: any;
}

export interface ProgressStage {
  name: string;
  status: 'completed' | 'current' | 'pending' | 'failed';
}

export interface StepConfig {
  id: string; // "screen-1" ...
  screenName: string; // e.g. "01 补充车辆信息"
  title: string; // e.g. "年检代办"
  subtitle?: string; // e.g. "请您完善如下车牌座位数..."
  type: 'form' | 'modal_confirm' | 'progress_status' | 'redirect';
  
  // Custom states
  plateNumber?: string; // e.g. "粤B-9876G"
  
  // Form step parameters
  fields?: FormField[];
  submitText?: string;
  nextStepId?: string;

  // Modal Step (Step 04)
  modalConfig?: {
    title: string;
    content: string;
    primaryText: string;
    secondaryText: string;
    nextStepOnPrimary: string;
    nextStepOnSecondary: string;
  };

  // Progress timeline parameters
  stages?: ProgressStage[];
  statusMessage?: string;
  statusDetails?: string;
  statusImgType?: 'insignia' | 'refused' | 'none';
  actionText?: string;
  actionNextStepId?: string;

  // Redirection speech / links
  speechBubble?: string;
  redirectCardTitle?: string;
  redirectCardSub?: string;
  promptKeyword?: string;
}

export interface ServiceTemplate {
  id: string;
  name: string;
  description: string;
  category: 'car' | 'driver' | 'airport' | 'custom';
  steps: StepConfig[];
}

export const PRESET_SERVICES: ServiceTemplate[] = [
  {
    id: 'annual-inspection',
    name: '车辆年检代办',
    description: '免上线年检代办服务流程，包含表单提报、电子与纸质标转换提示、下单进度及审核失败处理等8个全套状态。',
    category: 'car',
    steps: [
      {
        id: '01',
        screenName: '01 补充车辆信息',
        title: '年检代办',
        plateNumber: '粤B-9876G',
        subtitle: '请您完善如下车辆座位数、商用性质、注册日期等信息，用于年检办理及年检报价',
        type: 'form',
        submitText: '下一步',
        nextStepId: '02',
        promptKeyword: '用户发出指令：“代办粤B-9876G车辆年检”。系统验证资格，展示年检报价与车辆参数输入界面卡片，引导完善行驶证信息。',
        fields: [
          { id: 'usage', label: '使用性质', type: 'select', placeholder: '输入内容提示', options: ['非运营', '运营'], required: true, defaultValue: '' },
          { id: 'energy', label: '驱动能源', type: 'select', placeholder: '输入内容提示', options: ['燃油', '纯电动', '插电式混动', '增程式混动'], required: true, defaultValue: '' },
          { id: 'carType', label: '车辆类型', type: 'select', placeholder: '输入内容提示, 若是选择', options: ['客车（含小型轿车和其他客车）', '货车', '专用汽车', '挂车'], required: true, defaultValue: '' },
          { id: 'commercialUsage', label: '商用性质', type: 'select', placeholder: '输入内容提示', options: ['私家车', '企业包车', '巡游出租车', '网约非运营'], required: true, defaultValue: '' },
          { id: 'regDate', label: '注册日期', type: 'date', placeholder: '输入内容提示', required: true, defaultValue: '' },
          { id: 'hasInjury', label: '是否有人伤事故', type: 'toggle', required: true, defaultValue: '否', options: ['是', '否'] }
        ]
      },
      {
        id: '02',
        screenName: '02 补充车辆信息 (已填写)',
        title: '年检代办',
        plateNumber: '粤B-9876G',
        subtitle: '请您完善如下车辆座位数、商用性质、注册日期等信息，用于年检办理及年检报价',
        type: 'form',
        submitText: '下一步',
        nextStepId: '03',
        promptKeyword: '触发场景：“调用后台车档自动填充表单”。输入框呈现非运营客车及最新排气标准设定，展示数据填充完成状态，以便一键继续。',
        fields: [
          { id: 'usage', label: '使用性质', type: 'select', placeholder: '输入内容提示', options: ['非运营', '运营'], required: true, defaultValue: '非运营' },
          { id: 'energy', label: '驱动能源', type: 'select', placeholder: '输入内容提示', options: ['燃油', '纯电动', '插电式混动', '增程式混动'], required: true, defaultValue: '燃油' },
          { id: 'carType', label: '车辆类型', type: 'select', placeholder: '输入内容提示, 若是选择', options: ['客车（含小型轿车和其他客车）', '货车', '专用汽车', '挂车'], required: true, defaultValue: '客车（含小型轿车和其他客车）' },
          { id: 'commercialUsage', label: '商用性质', type: 'select', placeholder: '输入内容提示', options: ['私家车', '企业包车', '巡游出租车', '网约非运营'], required: true, defaultValue: '私家车' },
          { id: 'regDate', label: '注册日期', type: 'date', placeholder: '输入内容提示', required: true, defaultValue: '2026-04-22' },
          { id: 'hasInjury', label: '是否有人伤事故', type: 'toggle', required: true, defaultValue: '否', options: ['是', '否'] }
        ]
      },
      {
        id: '03',
        screenName: '03 确认办理 (上传及选标)',
        title: '年检代办',
        plateNumber: '粤B-9876G',
        type: 'form',
        submitText: '立即办理',
        nextStepId: '04', // activates modal confirm
        promptKeyword: '场景提示：“车主验证、必传资料及纸质标派件选择”。显示车牌所有人、上传身份证正反两面/最新商铺交强险附件，并由用户勾选纸质实体标贴。',
        fields: [
          { id: 'ownerName', label: '车主姓名', type: 'text', placeholder: '请输入车主姓名', required: true, defaultValue: '周融融' },
          { id: 'ownerPhone', label: '联系电话', type: 'text', placeholder: '请输入联系电话', required: true, defaultValue: '1375099999' },
          { id: 'idCardFront', label: '身份证人像面(正)', type: 'image', required: true, defaultValue: 'uploaded' },
          { id: 'idCardBack', label: '身份证国徽面(反)', type: 'image', required: true, defaultValue: 'uploaded' },
          { id: 'insuranceDoc', label: '交强险保单附件', type: 'image', required: true, defaultValue: 'uploaded' },
          { id: 'decalType', label: '审核资料', type: 'radio', options: ['官方电子标', '纸质标'], required: true, defaultValue: '纸质标' }
        ]
      },
      {
        id: '04',
        screenName: '04 选择纸质标弹窗提示',
        title: '年检代办',
        plateNumber: '粤B-9876G',
        type: 'modal_confirm',
        promptKeyword: '设计规范强校验规则：由于用户勾选了非标准的纸质年检标贴，需触发邮费警告拦截弹框，通过场景对话框向用户明确收费说明。',
        modalConfig: {
          title: '年检费用变化提示',
          content: '您好，选择办理“纸质版”年检标志，需跳转年检代办服务页面补充邮寄地址并支付邮费。是否需要继续办理？',
          primaryText: '继续办理',
          secondaryText: '返回修改',
          nextStepOnPrimary: '05',
          nextStepOnSecondary: '03'
        }
      },
      {
        id: '05',
        screenName: '05 资料审核中',
        title: '年检代办',
        plateNumber: '粤B-9876G',
        type: 'progress_status',
        statusMessage: '您的年检订单已提交，上传的资料将在1-3个工作日内完成审核，通过后将为您自动办理年检。',
        statusImgType: 'none',
        promptKeyword: '长效流转场景：“排队审核及长效等待”。显示横向流向进度，标红提示审核中，消除用户等待焦虑。',
        stages: [
          { name: '年检下单', status: 'completed' },
          { name: '资料审核中', status: 'current' },
          { name: '年检办理中', status: 'pending' },
          { name: '完成', status: 'pending' }
        ]
      },
      {
        id: '06',
        screenName: '06 线上年检代办成功',
        title: '年检代办',
        plateNumber: '粤B-9876G',
        type: 'progress_status',
        statusMessage: '您的年检订单已提交，上传的资料将在1-3个工作日内完成审核，通过后将为您自动办理年检。',
        statusDetails: '请查收您的电子年检标，点击图片可放大查看',
        statusImgType: 'insignia',
        promptKeyword: '成功结果反馈：“年检电子标志极速发放”。显示车管所检验标志电子凭证，并支持点击放大检验章大图。',
        stages: [
          { name: '年检下单', status: 'completed' },
          { name: '资料审核中', status: 'completed' },
          { name: '年检办理中', status: 'completed' },
          { name: '完成', status: 'completed' }
        ]
      },
      {
        id: '07',
        screenName: '07 无法线上办理 (引导跳转)',
        title: '快捷服务',
        type: 'redirect',
        speechBubble: '好的，正在为您打开年检代办服务，您可查询您的年检订单信息',
        redirectCardTitle: '年检代办',
        redirectCardSub: '补充线下检测等更详尽的业务服务',
        promptKeyword: '超限阻断场景：“货车/特种车不合规引导”。语音泡泡轻量浮出，提供线下办大厅跳转卡片。'
      },
      {
        id: '08',
        screenName: '08 审核失败状态',
        title: '年检代办',
        plateNumber: '粤B-9876G',
        type: 'progress_status',
        statusMessage: '免上线年检-资料未通过',
        statusDetails: '查询到您的年检资料审核未通过，请您点击下方按钮前往年检服务重新提交资料',
        statusImgType: 'refused',
        actionText: '去处理',
        actionNextStepId: '03',
        promptKeyword: '失败纠错流程：“照片模糊或保单不规范被退回”。时间轴指示红色叉叉，附设橙色主按钮带‘去处理’重回填写。',
        stages: [
          { name: '年检下单', status: 'completed' },
          { name: '资料审核中', status: 'failed' },
          { name: '年检办理中', status: 'pending' },
          { name: '完成', status: 'pending' }
        ]
      }
    ]
  },
  {
    id: 'designated-driver',
    name: '即时呼叫代驾',
    description: '客户日常紧急代驾下单服务流程。包含出发与目的地确认、价格估算、派单匹配和司机服务中状态。',
    category: 'driver',
    steps: [
      {
        id: 'dd-01',
        screenName: '01 选择起点与终点',
        title: '代驾服务',
        subtitle: '请核对您的出发地，并输入您要去的目标地址',
        type: 'form',
        submitText: '下一步 (估算费用)',
        nextStepId: 'dd-02',
        promptKeyword: '用户发出指令：“酒后需要代驾，从深圳湾定位送我回家”。系统自动调取最近位置，展示地址输入与核验卡片。',
        fields: [
          { id: 'startLoc', label: '出发地点', type: 'text', placeholder: '定位中... 或输入您的出发点', required: true, defaultValue: '深圳湾科技生态园 9栋A座' },
          { id: 'destLoc', label: '要去哪里', type: 'text', placeholder: '请输入您的目的地', required: true, defaultValue: '福田区世纪汇广场' },
          { id: 'phone', label: '联系电话', type: 'text', placeholder: '呼叫代驾所用的手机号', required: true, defaultValue: '1375099999' }
        ]
      },
      {
        id: 'dd-02',
        screenName: '02 确认费用并派单',
        title: '代驾服务',
        subtitle: '为您推荐专业司机，预计 3 分钟内接单',
        type: 'form',
        submitText: '呼叫代驾 (合计 ¥45.00)',
        nextStepId: 'dd-03',
        promptKeyword: '触发场景：“展示代驾路线里程及收费报价单”。在卡片中提供标准/VIP代驾等价格选项组合，引导一键发起广播。',
        fields: [
          { id: 'startLoc', label: '出发地点', type: 'text', required: true, defaultValue: '深圳湾科技生态园 9栋A座' },
          { id: 'destLoc', label: '要去哪里', type: 'text', required: true, defaultValue: '福田区世纪汇广场' },
          { id: 'priceType', label: '收费详情', type: 'radio', options: ['标准代驾 (估算 12公里/ ¥45)', '豪华代驾 (高端车专属/ ¥80)'], required: true, defaultValue: '标准代驾 (估算 12公里/ ¥45)' }
        ]
      },
      {
        id: 'dd-03',
        screenName: '03 司机接单并赶往途中',
        title: '代驾服务',
        type: 'progress_status',
        statusMessage: '司机正火速赶往您的上车点！',
        statusDetails: '名扬代驾【李师傅 (★ 4.9 执业8年)】已接单，距离您约 800米，预计 4分钟后到达。',
        promptKeyword: '结果通知场景：“司机已顺利抢单并赶往起点”。展示李师傅执业履历、实时距离等全阶段图谱追踪。',
        stages: [
          { name: '呼叫订单', status: 'completed' },
          { name: '司机接单', status: 'completed' },
          { name: '已到达/服务中', status: 'current' },
          { name: '行程结束', status: 'pending' }
        ]
      }
    ]
  },
  {
    id: 'airport-shuttle',
    name: '机场/高铁豪华接送车',
    description: '商旅人士专用出行接送专车。涵盖航班号识别、车型价格对比和预订确认。',
    category: 'airport',
    steps: [
      {
        id: 'ap-01',
        screenName: '01 补充行程与航班',
        title: '机场接送',
        subtitle: '输入航班号或乘车时间，系统将自动关联延误补偿及免费等候服务。',
        type: 'form',
        submitText: '去选车型',
        nextStepId: 'ap-02',
        promptKeyword: '用户出发指令：“下周一预约下午送机 CZ3110，从大冲都市花园出发”。系统解析结构后形成特价接送套餐卡片。',
        fields: [
          { id: 'shuttleType', label: '服务类型', type: 'select', options: ['送机/送站', '接机/接站'], required: true, defaultValue: '送机/送站' },
          { id: 'flightNo', label: '航班/高铁号', type: 'text', placeholder: '非必填，填入可享航班晚点免费等候', required: false, defaultValue: 'CZ3110' },
          { id: 'depTime', label: '乘车时间', type: 'date', required: true, defaultValue: '2026-06-15' },
          { id: 'startAddress', label: '出发地址', type: 'text', required: true, defaultValue: '南山区高新南十道大冲都市花园' },
          { id: 'airportAddress', label: '目的机场', type: 'select', options: ['深圳宝安国际机场T3', '广州白云国际机场T2', '深圳北高快站'], required: true, defaultValue: '深圳宝安国际机场T3' }
        ]
      },
      {
        id: 'ap-02',
        screenName: '02 选择豪华车型',
        title: '机场接送',
        type: 'form',
        submitText: '预定并支付 ¥128.00',
        nextStepId: 'ap-03',
        promptKeyword: '触发状态：“拉取车型对比及溢价详情”。展现商务MVP、凯美瑞及B级五座底价预估多合一决策，附有乘车备注。',
        fields: [
          { id: 'selectedCar', label: '车型选择', type: 'radio', options: ['舒适五座 (凯美瑞/天籁/ ¥128)', '豪华五座 (奔驰E级/宝马5系/ ¥228)', '商务七座 (别克GL8/丰田埃尔法/ ¥280)'], required: true, defaultValue: '舒适五座 (凯美瑞/天籁/ ¥128)' },
          { id: 'notes', label: '乘车备注', type: 'text', placeholder: '例如：携带2个28寸行李箱，需要备儿童安全座椅', required: false, defaultValue: '携带大件行李' }
        ]
      },
      {
        id: 'ap-03',
        screenName: '03 预订确认',
        title: '机场接送',
        type: 'progress_status',
        statusMessage: '接送车订单成功预定！',
        statusDetails: '我们会在出发前1天为您指派最佳服务司机，航班号 CZ3110 已开启实时监测，如遇延误将免费延后等待。',
        promptKeyword: '付款后最终反馈：“预留车款成功，航班进入自动跟进行程序列”。状态指示处于司机排班待指派中。',
        stages: [
          { name: '提交预约', status: 'completed' },
          { name: '车款锁定', status: 'completed' },
          { name: '司机指派中', status: 'current' },
          { name: '接送出行', status: 'pending' }
        ]
      }
    ]
  }
];

export interface GuidelineCheckItem {
  id: string;
  category: string;
  rule: string;
  importance: 'critical' | 'high' | 'suggested';
  recommendation: string;
}

export const STYLE_GUIDELINES: GuidelineCheckItem[] = [
  {
    id: 'btn-color',
    category: '按钮样式',
    rule: '所有下单主按钮必须使用品牌活力橙色 (#FF6B00 / #FF7A00)',
    importance: 'critical',
    recommendation: '改用背景样式 `bg-gradient-to-r from-orange-500 to-orange-600` 或纯活力橙，圆角使用全圆角 pill 状态。'
  },
  {
    id: 'floating-pill',
    category: '头部导航',
    rule: '快捷服务内置头部右侧或右上应有一级浮动胶囊气泡 “我要办XX” 呼应主题',
    importance: 'high',
    recommendation: '检查页头右上角是否渲染了“我要办年检/我要办代驾”的橙色半透明药丸悬浮胶囊。'
  },
  {
    id: 'voice-orb',
    category: '底部栏',
    rule: '底部必须内嵌入 AI 快捷多路输入语音交互胶囊/呼吸光圈',
    importance: 'critical',
    recommendation: '底部控制栏中间需保留高保真的粉橙渐变发光语音MIC图标及浮动操控按钮。'
  },
  {
    id: 'form-compact',
    category: '表单体验',
    rule: '表单必须紧凑、整洁，带有淡淡的一体化背景卡片，输入框右侧有灰色返回或下拉箭头提示',
    importance: 'high',
    recommendation: '使用单选框/下拉形式时，提示文字格式如 `输入内容提示`，右侧配有灰色 ChevronRight 图标。'
  },
  {
    id: 'timeline-progress',
    category: '流程状态',
    rule: '年检/代办等进度跟踪需要高保真横向 Timeline，失败态必须红叉并有动作按钮',
    importance: 'critical',
    recommendation: '审核未通过状态需使用带感叹号的警示图标，并配有专属去处理操作按钮。'
  }
];
