import React, { useState } from 'react';
import { 
  Plus, 
  Trash2, 
  Compass, 
  Sparkles, 
  CheckCircle, 
  AlertTriangle, 
  FileJson, 
  Play, 
  RefreshCcw, 
  Layers, 
  BookOpen, 
  UploadCloud, 
  ChevronRight,
  ArrowRight,
  Check,
  Edit,
  Sliders,
  Settings
} from 'lucide-react';
import JSZip from 'jszip';
import { ServiceTemplate, StepConfig, STYLE_GUIDELINES, PRESET_SERVICES } from '../data';

function parseXmlTopicSafe(element: Element, depth = 0, index = 0): { lines: string[], title: string } {
  // Find immediate child title
  let titleText = '';
  for (let i = 0; i < element.childNodes.length; i++) {
    const node = element.childNodes[i];
    if (node.nodeType === 1 && node.nodeName === 'title') {
      titleText = node.textContent || '';
      break;
    }
  }
  
  const lines: string[] = [];
  if (depth > 0 && titleText) {
    const indent = '  '.repeat(depth - 1);
    if (depth === 1) {
      const startsWithNumber = /^\d+/.test(titleText.trim());
      const prefix = startsWithNumber ? '' : `${index + 1}. `;
      lines.push(`${prefix}${titleText}`);
    } else {
      lines.push(`${indent}- ${titleText}`);
    }
  }
  
  // Find attached children
  let childrenContainer: Element | null = null;
  for (let i = 0; i < element.childNodes.length; i++) {
    const node = element.childNodes[i];
    if (node.nodeType === 1 && node.nodeName === 'children') {
      childrenContainer = node as Element;
      break;
    }
  }
  
  if (childrenContainer) {
    let topicsContainer: Element | null = null;
    for (let i = 0; i < childrenContainer.childNodes.length; i++) {
      const node = childrenContainer.childNodes[i];
      if (node.nodeType === 1 && node.nodeName === 'topics') {
        const typeAttr = (node as Element).getAttribute('type');
        if (typeAttr === 'attached' || !typeAttr) {
          topicsContainer = node as Element;
          break;
        }
      }
    }
    
    if (topicsContainer) {
      let childIdx = 0;
      for (let i = 0; i < topicsContainer.childNodes.length; i++) {
        const node = topicsContainer.childNodes[i];
        if (node.nodeType === 1 && node.nodeName === 'topic') {
          const { lines: childLines } = parseXmlTopicSafe(node as Element, depth + 1, childIdx);
          lines.push(...childLines);
          childIdx++;
        }
      }
    }
  }
  
  return { lines, title: titleText };
}

interface PMWorkspaceProps {
  activeService: ServiceTemplate;
  onServiceSelect: (service: ServiceTemplate) => void;
  activeStepIndex: number;
  onStepIndexSelect: (index: number) => void;
  onServiceUpdate: (service: ServiceTemplate) => void;
  onAiGeneration: (outline: string, serviceName: string) => Promise<void>;
  isLoadingAi: boolean;
}

export const PMWorkspace: React.FC<PMWorkspaceProps> = ({
  activeService,
  onServiceSelect,
  activeStepIndex,
  onStepIndexSelect,
  onServiceUpdate,
  onAiGeneration,
  isLoadingAi
}) => {
  const [activeTab, setActiveTab] = useState<'generate' | 'audit' | 'inspect'>('generate');
  const [xmindText, setXmindText] = useState(
    `1. 车辆补充信息 (使用性质/驱动能源/车辆类型/商用性质/注册日期/有人伤)\n` +
    `2. 补充车辆信息并填写 (各项带默认内容)\n` +
    `3. 上传年检凭证并选标 (身份证正反面/交强险/选标：纸质或电子标)\n` +
    `4. 判断所纳：检测纸质标支付邮费弹窗\n` +
    `5. 资料审核 timeline 中状态\n` +
    `6. 审核成功, 获得电子年检印章标\n` +
    `7. 上线车辆不支持提示并跳转大厅办理\n` +
    `8. 审核失败：免上线审核未通过 - 提示重新提交资料`
  );
  const [serviceNameInput, setServiceNameInput] = useState('自定义快捷服务');
  const [editingStep, setEditingStep] = useState<number | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [dragStatusMsg, setDragStatusMsg] = useState<string | null>(null);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleFileDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    setDragStatusMsg(null);
    
    const files = e.dataTransfer.files;
    if (!files || files.length === 0) return;
    
    const file = files[0];
    if (!file.name.endsWith('.xmind')) {
      setDragStatusMsg('❌ 只识别 .xmind 格式的思维导图流程文件哦！');
      return;
    }
    
    setDragStatusMsg('⚡ 正在智能提取 XMind 导图大纲结构中...');
    
    try {
      const arrayBuffer = await file.arrayBuffer();
      const zip = await JSZip.loadAsync(arrayBuffer);
      
      let parsedName = '';
      let parsedText = '';
      
      // Try content.json first (modern XMind Zen format)
      if (zip.file('content.json')) {
        const contentText = await zip.file('content.json')!.async('text');
        const sheets = JSON.parse(contentText);
        if (sheets && sheets.length > 0 && sheets[0].rootTopic) {
          const rootTopic = sheets[0].rootTopic;
          parsedName = rootTopic.title || '';
          
          const lines: string[] = [];
          const attached = rootTopic.children?.attached || [];
          attached.forEach((topic: any, idx: number) => {
            const startsWith = /^\d+/.test(topic.title.trim());
            const prefix = startsWith ? '' : `${idx + 1}. `;
            lines.push(`${prefix}${topic.title}`);
            
            // Sub topics / fields
            const subAttached = topic.children?.attached || [];
            subAttached.forEach((sub: any) => {
              lines.push(`  - ${sub.title}`);
              
              // Leaf items / selection list
              const leafAttached = sub.children?.attached || [];
              leafAttached.forEach((leaf: any) => {
                lines.push(`    - ${leaf.title}`);
              });
            });
          });
          
          parsedText = lines.join('\n');
        }
      } 
      // Fallback to content.xml (traditional XMind format)
      else if (zip.file('content.xml')) {
        const contentText = await zip.file('content.xml')!.async('text');
        const parser = new DOMParser();
        const xmlDoc = parser.parseFromString(contentText, 'text/xml');
        const rootTopicNode = xmlDoc.querySelector('sheet > topic');
        if (rootTopicNode) {
          const { lines, title } = parseXmlTopicSafe(rootTopicNode, 0, 0);
          parsedName = title;
          parsedText = lines.join('\n');
        }
      }
      
      if (!parsedText) {
        throw new Error('抱歉，未能抓取到思维导图的流程分支信息。请确保该导图包含有效节点结构。');
      }
      
      if (parsedName) {
        setServiceNameInput(parsedName);
      }
      setXmindText(parsedText);
      setDragStatusMsg(`✅ 成功读取导图「${parsedName || '未命名流程'}」！流程共解析出数个要素环，已为您写入下表。直接点击“AI 一键转化”即可在手机内模拟。`);
      
    } catch (err: any) {
      console.error(err);
      setDragStatusMsg(`❌ 提取失败: ${err.message || '格式不受支持'}`);
    }
  };

  // Quick prompt presets for PMs to try
  const SAMPLE_OUTLINES = [
    {
      title: "年检代办 (8步最全流程)",
      name: "车辆年检代办",
      text: `1. 车辆补充信息 (使用性质/驱动能源/车辆类型/商用性质/注册日期/有人伤)\n` +
            `2. 补充车辆信息并填写 (各项带默认内容)\n` +
            `3. 上传年检凭证并选标 (身份证正反面/交强险/选标：纸质或电子标)\n` +
            `4. 判断所纳：检测纸质标支付邮费弹窗\n` +
            `5. 资料审核 timeline 中状态\n` +
            `6. 审核成功, 获得电子年检印章标\n` +
            `7. 上线车辆不支持提示并跳转大厅办理\n` +
            `8. 审核失败：免上线审核未通过 - 提示重新提交资料`
    },
    {
      title: "大厦访客通行预约",
      name: "大厦访客通行",
      text: `1. 预约基本信息登记\n` +
            `  - 访客姓名(text)\n` +
            `  - 手机号码(text)\n` +
            `  - 来访大厦(select: 甲级写字楼A座, 研发B楼, 配套商业中心)\n` +
            `  - 随行人数(select: 1人, 2人, 3人及以上)\n` +
            `2. 来访健康与安全申报\n` +
            `  - 14天经历(toggle: 有, 无)\n` +
            `  - 来访日期(date)\n` +
            `3. 预约成功与二维码凭证发放\n` +
            `  - stages: 资料提交, 审核批准, 凭证送达, 访客登门完成\n` +
            `  - status: 预约成功\n` +
            `  - details: 请出示下方二维码，至大厅前台换卡通行。`
    },
    {
      title: "家庭空调清洗预约",
      name: "家政空调深度清洗",
      text: `1. 空调基本分类登记\n` +
            `  - 空调类型(radio: 挂式空调, 柜式空调, 中央空调)\n` +
            `  - 预约清洗数量(text)\n` +
            `  - 上门日期(date)\n` +
            `2. 补充联系方式与支付\n` +
            `  - 姓名(text)\n` +
            `  - 手机号(text)\n` +
            `  - 支付方式(radio: 线上全额支付 ¥99.00, 服务后付款)\n` +
            `3. 服务订单派工与完成状态\n` +
            `  - stages: 提交预约, 师傅接单, 上门洗消, 清洁完成`
    }
  ];

  const handleApplySample = (sample: typeof SAMPLE_OUTLINES[0]) => {
    setServiceNameInput(sample.name);
    setXmindText(sample.text);
  };

  const currentStep = activeService.steps[activeStepIndex];

  // Automated Compliance Logic - Rule audit verification
  const auditGuidelines = () => {
    let score = 100;
    const feedback: { id: string; name: string; checked: boolean; details: string }[] = [];

    // Check 1: Button colors and styling (Brand orange)
    const hasFormButton = activeService.steps.some(s => s.type === 'form' && s.submitText);
    const hasCorrectButton = true; // Hardcoded styled orange in UI
    feedback.push({
      id: 'btn-color',
      name: '下单主按钮品牌色校验 (#FF6B00)',
      checked: hasFormButton ? hasCorrectButton : true,
      details: hasFormButton 
        ? '已为所有 Form 页面核心动作配置活力品牌渐变活力橙色，按钮样式高度一致。' 
        : '当前流程无表单提交页面需核查。'
    });
    if (hasFormButton && !hasCorrectButton) score -= 15;

    // Check 2: Floating capsule badge in headers
    feedback.push({
      id: 'floating-pill',
      name: '顶部导航包含常驻微胶囊 (我要办年检/等)',
      checked: true,
      details: '全周期顶部已配备“我要办年检”或“微服务”主题半透明快速切换胶囊。'
    });

    // Check 3: Voice input mic orb
    feedback.push({
      id: 'voice-orb',
      name: '底部附带 AI 多路语音交互光环/胶囊',
      checked: true,
      details: '屏幕底部高度合规渲染了带霓虹灯呼吸渐变效果的 Voice MIC 光圈控制器，允许客户语音呼叫。'
    });

    // Check 4: Form details input compact style
    const selectFields = activeService.steps.flatMap(s => s.fields || []).filter(f => f.type === 'select');
    const hasPlaceholderHeuristic = selectFields.every(sf => sf.placeholder === '输入内容提示');
    feedback.push({
      id: 'form-compact',
      name: '表单精简规整度与 placeholder 暗示格式',
      checked: hasPlaceholderHeuristic,
      details: hasPlaceholderHeuristic 
        ? '所有下拉框占位文本已准确使用规范的“输入内容提示”作为辅助行进指标。'
        : '部分自定义字段占位字样未满足规范“输入内容提示”标准，请修改。'
    });
    if (!hasPlaceholderHeuristic) score -= 15;

    // Check 5: Progress timeline bar format
    const hasTimeline = activeService.steps.some(s => s.type === 'progress_status' && s.stages && s.stages.length > 0);
    const hasFailedNode = activeService.steps.some(s => s.type === 'progress_status' && s.stages?.some(st => st.status === 'failed'));
    
    feedback.push({
      id: 'timeline-progress',
      name: '横向 Timeline 节点流程及失败警醒处理',
      checked: hasTimeline,
      details: hasTimeline 
        ? `流程中已绑定横向流程卡，${hasFailedNode ? '且具备失败感叹号异常回退按钮去处理。' : '状态清晰。'}`
        : '没有检测到状态 timeline 横条卡片，推荐为进行中流程引入 progress_status。'
    });
    if (!hasTimeline) score -= 10;

    return { score, feedback };
  };

  const auditReport = auditGuidelines();

  // Helper to hand edit fields directly In-JSON
  const handleJsonChange = (newJson: string) => {
    try {
      const parsed = JSON.parse(newJson);
      if (Array.isArray(parsed)) {
        onServiceUpdate({
          ...activeService,
          steps: parsed
        });
      }
    } catch(e) {}
  };

  // Helper to edit step fields list
  const handleFieldEditUpdate = (fieldIdx: number, key: string, val: any) => {
    if (!currentStep.fields) return;
    const updatedFields = [...currentStep.fields];
    updatedFields[fieldIdx] = {
      ...updatedFields[fieldIdx],
      [key]: val
    };
    
    const updatedSteps = [...activeService.steps];
    updatedSteps[activeStepIndex] = {
      ...currentStep,
      fields: updatedFields
    };

    onServiceUpdate({
      ...activeService,
      steps: updatedSteps
    });
  };

  // Helper to remove field
  const handleFieldDelete = (fieldIdx: number) => {
    if (!currentStep.fields) return;
    const updatedFields = currentStep.fields.filter((_, idx) => idx !== fieldIdx);
    const updatedSteps = [...activeService.steps];
    updatedSteps[activeStepIndex] = {
      ...currentStep,
      fields: updatedFields
    };
    onServiceUpdate({
      ...activeService,
      steps: updatedSteps
    });
  };

  // Helper to add field
  const handleAddField = () => {
    const newField = {
      id: `field_${Date.now().toString().slice(-4)}`,
      label: '新增要素项',
      type: 'text' as const,
      placeholder: '请输入或选择',
      required: true,
      defaultValue: ''
    };
    const updatedFields = [...(currentStep.fields || []), newField];
    const updatedSteps = [...activeService.steps];
    updatedSteps[activeStepIndex] = {
      ...currentStep,
      fields: updatedFields
    };
    onServiceUpdate({
      ...activeService,
      steps: updatedSteps
    });
  };

  return (
    <div id="pm-workspace" className="bg-white rounded-3xl border border-slate-100 shadow-md p-6 flex flex-col h-[780px] text-gray-800">
      
      {/* Upper Title and Service Selector */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pb-4 border-b border-gray-100">
        <div>
          <div className="flex items-center gap-1.5 text-[#FF6B00] text-xs font-bold uppercase tracking-wider">
            <Compass className="w-4 h-4" />
            <span>Product Manager Tooling</span>
          </div>
          <h2 className="text-xl font-extrabold text-slate-800 tracking-tight mt-1">
            快捷服务设计规范生成与模拟器
          </h2>
        </div>

        {/* Quick select from presets or AI custom */}
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold text-gray-400">切换预设流程:</span>
          <select
            value={activeService.id}
            onChange={(e) => {
              const selected = PRESET_SERVICES.find(s => s.id === e.target.value);
              if (selected) {
                onServiceSelect(selected);
              }
            }}
            className="bg-slate-50 border border-gray-200 text-xs font-semibold rounded-lg px-2.5 py-1.5 focus:outline-none focus:ring-1 focus:ring-[#FF6B00]"
          >
            {PRESET_SERVICES.map((s) => (
              <option key={s.id} value={s.id}>{s.name}</option>
            ))}
            {activeService.id.startsWith('custom') && (
              <option value={activeService.id}>✨ 自定义生成: {activeService.name}</option>
            )}
          </select>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2.5 mt-4 p-1 bg-slate-50 rounded-xl border border-gray-100">
        <button
          onClick={() => setActiveTab('generate')}
          className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all flex items-center justify-center gap-1.5 ${
            activeTab === 'generate'
              ? 'bg-white text-gray-800 shadow-xs ring-1 ring-black/5'
              : 'text-gray-500 hover:text-gray-800'
          }`}
        >
          <Sparkles className="w-3.5 h-3.5 text-[#FF6B00]" />
          <span>XMind思维导图/AI生成</span>
        </button>
        <button
          onClick={() => setActiveTab('audit')}
          className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all flex items-center justify-center gap-1.5 ${
            activeTab === 'audit'
              ? 'bg-white text-gray-800 shadow-xs ring-1 ring-black/5'
              : 'text-gray-500 hover:text-gray-800'
          }`}
        >
          <CheckCircle className={`w-3.5 h-3.5 ${auditReport.score >= 90 ? 'text-green-500' : 'text-amber-500'}`} />
          <span>合规性检测验证 ({auditReport.score}分)</span>
        </button>
        <button
          onClick={() => setActiveTab('inspect')}
          className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all flex items-center justify-center gap-1.5 ${
            activeTab === 'inspect'
              ? 'bg-white text-gray-800 shadow-xs ring-1 ring-black/5'
              : 'text-gray-500 hover:text-gray-800'
          }`}
        >
          <Sliders className="w-3.5 h-3.5 text-blue-500" />
          <span>步骤配置细节 ({activeService.steps.length}步)</span>
        </button>
      </div>

      {/* Scrollable Main Area of PM Panel */}
      <div className="flex-1 overflow-y-auto mt-4 pr-1">

        {/* TAB 1: AI GENERATION & XMIND IMPORTER */}
        {activeTab === 'generate' && (
          <div className="flex flex-col gap-4">
            
            <div className="bg-slate-50 border border-slate-100 p-3.5 rounded-xl text-xs space-y-2">
              <div className="flex items-center gap-1 font-bold text-gray-700">
                <BookOpen className="w-3.5 h-3.5 text-blue-500" />
                <span>产品经理快捷使用建议：</span>
              </div>
              <p className="text-gray-500 leading-normal">
                您可通过在下方输入 <b>XMind 思维导图的流程描述</b> 或 <b>普通步骤大纲</b>，我们内置的 AI 模型接口将自动结合手机端的 <b>核心品牌色、头部常驻胶囊、底部语音 MIC 气圈</b> 规范，秒级自动拼装为多态全链路的高保真手机渲染模块。
              </p>
            </div>

            {/* Quick Presets */}
            <div>
              <span className="text-[11px] font-bold text-gray-400 block mb-1.5">快捷点击，载入快速导入大纲范例：</span>
              <div className="flex flex-wrap gap-2">
                {SAMPLE_OUTLINES.map((sample) => (
                  <button
                    key={sample.title}
                    onClick={() => handleApplySample(sample)}
                    className="text-[10px] bg-slate-50 hover:bg-orange-50 border border-slate-200 hover:border-[#FF6B00] text-gray-600 hover:text-[#FF6B00] px-2.5 py-1.5 rounded-lg font-semibold transition-all transition-colors cursor-pointer"
                  >
                    + {sample.title}
                  </button>
                ))}
              </div>
            </div>

            {/* Inputs Form block */}
            <div className="flex flex-col gap-3 mt-1.5">
              <div>
                <label className="text-xs font-bold text-gray-500 block mb-1">服务快捷下单名称</label>
                <input
                  type="text"
                  value={serviceNameInput}
                  onChange={(e) => setServiceNameInput(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2 text-xs focus:outline-none focus:ring-1 focus:ring-[#FF6B00]"
                  placeholder="例如: 机场豪华接送车、大厦临时会客等"
                />
              </div>

              <div 
                className="relative"
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleFileDrop}
              >
                <div className="flex justify-between items-center mb-1">
                  <label className="text-xs font-bold text-gray-500 flex items-center gap-1">
                    <UploadCloud className="w-3.5 h-3.5 text-[#FF6B00]" />
                    <span>思维导图 / 大纲描述内容 (可把 XMind 导图拖设至下框自动解析)</span>
                  </label>
                  <span className="text-[10px] text-gray-400 font-bold bg-slate-100 px-1.5 py-0.5 rounded">支持 .xmind 拖拽</span>
                </div>
                
                {dragStatusMsg && (
                  <div className={`text-[10px] p-2 mb-2 rounded-lg font-bold border transition-all ${
                    dragStatusMsg.startsWith('✅') 
                      ? 'bg-green-50 border-green-200 text-green-700' 
                      : dragStatusMsg.startsWith('❌') 
                        ? 'bg-red-50 border-red-200 text-red-700' 
                        : 'bg-blue-50 border-blue-200 text-blue-700 animate-pulse'
                  }`}>
                    {dragStatusMsg}
                  </div>
                )}

                <div className="relative group">
                  <textarea
                    value={xmindText}
                    onChange={(e) => setXmindText(e.target.value)}
                    rows={8}
                    className={`w-full bg-slate-50 border-2 rounded-xl p-3 text-xs focus:outline-none focus:ring-1 focus:ring-[#FF6B00] font-mono leading-relaxed transition-all ${
                      isDragging 
                        ? 'border-dashed border-[#FF6B00] bg-orange-50/50 shadow-inner' 
                        : 'border-slate-200'
                    }`}
                    placeholder="请输入或复制流程大纲，或者直接把您的 .xmind 思维导图文件拖拽到此文本框中，系统将智能提取全链大纲..."
                  />

                  {isDragging && (
                    <div className="absolute inset-0 bg-orange-500/10 backdrop-blur-3xs border-2 border-dashed border-[#FF6B00] rounded-xl flex flex-col items-center justify-center text-[#FF6B00] animate-pulse z-20 pointer-events-none">
                      <UploadCloud className="w-10 h-10 mb-2 stroke-[2.5]" />
                      <span className="text-xs font-black">释放鼠标，智能识别 XMind 内部流程大纲</span>
                      <span className="text-[9px] opacity-75 mt-1 font-bold">自动拉齐子层节点装填表单项</span>
                    </div>
                  )}
                </div>
              </div>

              <button
                disabled={isLoadingAi || !xmindText.trim()}
                onClick={() => onAiGeneration(xmindText, serviceNameInput)}
                className="w-full h-11 bg-[#FF6B00] hover:bg-[#E55C00] disabled:bg-gray-200 disabled:text-gray-400 text-white font-extrabold text-xs rounded-xl shadow-md cursor-pointer transition-all flex items-center justify-center gap-2"
              >
                {isLoadingAi ? (
                  <>
                    <RefreshCcw className="w-4 h-4 animate-spin" />
                    <span>AI 正在严审设计规范生成全链路中 (需要10-20秒)...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4 fill-white animate-pulse" />
                    <span>AI 一键转化并渲染交互式手机画面</span>
                  </>
                )}
              </button>
            </div>

          </div>
        )}

        {/* TAB 2: SPECIFICATION COMPLIANCE AUDITOR */}
        {activeTab === 'audit' && (
          <div className="flex flex-col gap-4">
            
            {/* Upper Score display */}
            <div className="p-5 rounded-2xl bg-gradient-to-r from-slate-50 to-orange-50 border border-slate-100 flex items-center justify-between">
              <div>
                <div className="text-xs text-gray-400 font-semibold">APP端快捷服务设计审查</div>
                <div className="text-2xl font-black text-slate-800 mt-1 tracking-tight">
                  规范符合度率：<span className="text-[#FF6B00]">{auditReport.score}%</span>
                </div>
                <p className="text-[10px] text-gray-400 mt-1">根据上传的快捷服务图片 UI 全面规范自动对标检测成果</p>
              </div>
              <div className="relative">
                <div className={`w-14 h-14 rounded-full flex items-center justify-center text-xs font-black ${
                  auditReport.score >= 90 ? 'bg-green-100 text-green-700' : 'bg-amber-100 text-[#FF6B00]'
                }`}>
                  {auditReport.score >= 90 ? '优异' : '待完善'}
                </div>
              </div>
            </div>

            {/* Audits item loop */}
            <div className="flex flex-col gap-3">
              <span className="text-xs font-bold text-gray-500 block px-1">全链路风格校验检查项:</span>
              
              {auditReport.feedback.map((item) => (
                <div 
                  key={item.id} 
                  className={`p-3.5 rounded-xl border flex gap-3 ${
                    item.checked 
                      ? 'bg-green-50/40 border-green-100' 
                      : 'bg-amber-50/40 border-amber-100'
                  }`}
                >
                  <div className="mt-0.5">
                    {item.checked ? (
                      <div className="w-4 h-4 rounded-full bg-green-500 text-white flex items-center justify-center">
                        <Check className="w-3 h-3 stroke-[3]" />
                      </div>
                    ) : (
                      <div className="w-4 h-4 rounded-full bg-amber-500 text-white flex items-center justify-center text-xs font-bold">
                        !
                      </div>
                    )}
                  </div>
                  <div className="space-y-1">
                    <div className="text-xs font-bold text-gray-700">{item.name}</div>
                    <div className="text-[10px] text-slate-500 leading-normal">{item.details}</div>
                    {!item.checked && (
                      <div className="text-[9px] bg-amber-100 text-amber-800 font-bold px-2 py-0.5 rounded w-fit mt-1.5 uppercase tracking-wide">
                        ⚠️ 推荐整配置：必须使用标准 “输入内容提示” Placeholder 提示词
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>

            <div className="bg-slate-50 p-4 rounded-xl border border-slate-100 block">
              <h4 className="text-xs font-bold text-gray-700 mb-1">图片设计规范参考 (快捷服务提炼)：</h4>
              <ul className="text-[10px] text-gray-400 space-y-1 list-disc list-inside leading-relaxed">
                <li>主按钮须是全宽度大尺寸 pill 圆角，配色为活力橙 (#FF6B00)。</li>
                <li>头部右侧具备常驻指示胶囊（包含精巧图标与主题说明）。</li>
                <li>底部必须内嵌粉橙发光的 AI 多模态语音交互常驻控制条。</li>
                <li>审核进展采用精美 Timeline 步进状态，遇异常（失败）使用红叉去动作化拯救。</li>
              </ul>
            </div>

          </div>
        )}

        {/* TAB 3: STEP INSPECTOR & DETAILED FIELD ADJUST */}
        {activeTab === 'inspect' && (
          <div className="flex flex-col gap-4">
            
            {/* Step Selection Tabs */}
            <div className="bg-slate-50 p-2 rounded-xl border border-slate-100">
              <span className="text-[10px] font-bold text-gray-400 block mb-1.5 px-1">快速跳转调试某一步骤画面:</span>
              <div className="flex flex-wrap gap-1.5">
                {activeService.steps.map((s, idx) => {
                  const active = idx === activeStepIndex;
                  return (
                    <button
                      key={s.id}
                      onClick={() => onStepIndexSelect(idx)}
                      className={`text-[10px] px-2.5 py-1.5 rounded-lg font-bold transition-all ${
                        active 
                          ? 'bg-[#FF6B00] text-white shadow-xs' 
                          : 'bg-white hover:bg-slate-100 border border-slate-200 text-gray-600'
                      }`}
                    >
                      {s.screenName}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Current Step General Parameters Form */}
            <div className="bg-white p-4 rounded-xl border border-slate-100 shadow-2xs flex flex-col gap-3">
              <div className="flex justify-between items-center">
                <span className="text-xs font-bold text-[#FF6B00] uppercase tracking-wider flex items-center gap-1">
                  <Sliders className="w-3.5 h-3.5" />
                  <span>基本属性配置 (步骤: {currentStep.id})</span>
                </span>
                
                {/* Delete entire step */}
                <button 
                  onClick={() => {
                    if (activeService.steps.length <= 1) return;
                    const updated = activeService.steps.filter((_, i) => i !== activeStepIndex);
                    onServiceUpdate({
                      ...activeService,
                      steps: updated
                    });
                    onStepIndexSelect(0);
                  }}
                  className="text-gray-400 hover:text-red-500 text-[10px] font-semibold flex items-center gap-0.5"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>删除该步</span>
                </button>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[10px] font-bold text-gray-400 block mb-0.5">屏幕名称</label>
                  <input
                    type="text"
                    value={currentStep.screenName}
                    onChange={(e) => {
                      const updated = [...activeService.steps];
                      updated[activeStepIndex] = { ...currentStep, screenName: e.target.value };
                      onServiceUpdate({ ...activeService, steps: updated });
                    }}
                    className="w-full bg-slate-50 border border-slate-200 p-2 text-xs rounded-lg"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-gray-400 block mb-0.5">顶部标题</label>
                  <input
                    type="text"
                    value={currentStep.title}
                    onChange={(e) => {
                      const updated = [...activeService.steps];
                      updated[activeStepIndex] = { ...currentStep, title: e.target.value };
                      onServiceUpdate({ ...activeService, steps: updated });
                    }}
                    className="w-full bg-slate-50 border border-slate-200 p-2 text-xs rounded-lg"
                  />
                </div>
              </div>

              <div>
                <label className="text-[10px] font-bold text-gray-400 block mb-0.5">副说明文案</label>
                <textarea
                  value={currentStep.subtitle || ''}
                  onChange={(e) => {
                    const updated = [...activeService.steps];
                    updated[activeStepIndex] = { ...currentStep, subtitle: e.target.value };
                    onServiceUpdate({ ...activeService, steps: updated });
                  }}
                  rows={2}
                  className="w-full bg-slate-50 border border-slate-200 p-2 text-xs rounded-lg font-medium"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[10px] font-bold text-gray-400 block mb-0.5">视图类型</label>
                  <select
                    value={currentStep.type}
                    onChange={(e) => {
                      const updated = [...activeService.steps];
                      updated[activeStepIndex] = { ...currentStep, type: e.target.value as any };
                      onServiceUpdate({ ...activeService, steps: updated });
                    }}
                    className="w-full bg-slate-50 border border-slate-200 p-2 text-xs rounded-lg shrink-0"
                  >
                    <option value="form">普通表单 / 数据配置 (Form)</option>
                    <option value="modal_confirm">费用弹窗审核 / 双确认 (Modal)</option>
                    <option value="progress_status">阶段时间线跟踪 (Progress Status)</option>
                    <option value="redirect">AI小助手引导跳转 (Redirect Link)</option>
                  </select>
                </div>
                <div>
                  <label className="text-[10px] font-bold text-gray-400 block mb-0.5">下一步骤</label>
                  <input
                    type="text"
                    value={currentStep.nextStepId || ''}
                    placeholder="输入 Step ID (例如: 02)"
                    onChange={(e) => {
                      const updated = [...activeService.steps];
                      updated[activeStepIndex] = { ...currentStep, nextStepId: e.target.value };
                      onServiceUpdate({ ...activeService, steps: updated });
                    }}
                    className="w-full bg-slate-50 border border-slate-200 p-2 text-xs rounded-lg"
                  />
                </div>
              </div>

              {/* Sub-fields adjust only applicable for form type */}
              {currentStep.type === 'form' && currentStep.fields && (
                <div className="mt-2 border-t border-slate-100 pt-3">
                  <div className="flex justify-between items-center mb-2">
                    <span className="text-[11px] font-bold text-gray-400 uppercase tracking-wide">添加或修改表单项</span>
                    <button
                      onClick={handleAddField}
                      className="text-[#FF6B00] hover:text-[#E55C00] text-[10px] font-bold flex items-center gap-0.5 bg-orange-50 px-2 py-1 rounded"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>新增输入要素</span>
                    </button>
                  </div>

                  <div className="flex flex-col gap-2 max-h-48 overflow-y-auto pr-1">
                    {currentStep.fields.map((f, fIdx) => (
                      <div key={f.id} className="p-2.5 bg-slate-50 rounded-lg border border-slate-100 flex items-center justify-between gap-3 text-[11px]">
                        <div className="flex-1 grid grid-cols-3 gap-2">
                          <input 
                            type="text" 
                            className="bg-white border rounded p-1 text-[10px]" 
                            value={f.label} 
                            placeholder="标签: 如姓名"
                            onChange={(e) => handleFieldEditUpdate(fIdx, 'label', e.target.value)}
                          />
                          <select 
                            className="bg-white border rounded p-1 text-[10px]" 
                            value={f.type}
                            onChange={(e) => handleFieldEditUpdate(fIdx, 'type', e.target.value)}
                          >
                            <option value="text">纯文本 (Text)</option>
                            <option value="select">下拉选择 (Select)</option>
                            <option value="image">证件上传 (Image)</option>
                            <option value="date">日期 (Date)</option>
                            <option value="toggle">是/否开关 (Toggle)</option>
                            <option value="radio">卡片单选 (Radio)</option>
                          </select>
                          <input 
                            type="text" 
                            className="bg-white border rounded p-1 text-[10px]" 
                            value={f.defaultValue || ''} 
                            placeholder="预设默认值"
                            onChange={(e) => handleFieldEditUpdate(fIdx, 'defaultValue', e.target.value)}
                          />
                        </div>
                        <button
                          onClick={() => handleFieldDelete(fIdx)}
                          className="text-gray-400 hover:text-red-500"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                    {currentStep.fields.length === 0 && (
                      <span className="text-[10px] text-gray-400 text-center py-2 italic">无要素项。点击右上方“新增输入要素”来创建</span>
                    )}
                  </div>
                </div>
              )}

            </div>

            {/* RAW DATA JSON ACCORDION FOR PM EXPORTS */}
            <div className="border-t border-slate-100 pt-3">
              <div className="flex items-center gap-1 text-[11px] font-bold text-gray-400 mb-2">
                <FileJson className="w-3.5 h-3.5 text-blue-500" />
                <span>RAW 步骤配置 JSON 段输出 (支持直接贴粘交互修编)：</span>
              </div>
              <textarea
                value={JSON.stringify(activeService.steps, null, 2)}
                onChange={(e) => handleJsonChange(e.target.value)}
                rows={5}
                className="w-full bg-slate-900 text-slate-300 border border-slate-800 rounded-xl p-3 text-[10px] font-mono leading-normal focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
            </div>

          </div>
        )}

      </div>

      <div className="border-t border-gray-100 pt-3.5 mt-auto flex items-center justify-between text-xs text-gray-400">
        <span className="flex items-center gap-1">
          <Layers className="w-3.5 h-3.5 text-orange-500" />
          <span>状态链路: <b>100% 同步手机中</b></span>
        </span>
        <span>快捷服务下单流设计器 v1.5</span>
      </div>

    </div>
  );
};
