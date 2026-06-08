import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  ChevronLeft, 
  ChevronRight, 
  Wifi, 
  Battery, 
  Signal, 
  FileText, 
  Upload, 
  Check, 
  X, 
  QrCode, 
  Mic, 
  ShieldCheck, 
  AlertCircle,
  HelpCircle,
  Sparkles,
  RefreshCcw,
  CheckCircle2,
  MapPin,
  Calendar,
  CreditCard,
  ExternalLink,
  Send
} from 'lucide-react';
import { StepConfig, ServiceTemplate, PRESET_SERVICES } from '../data';

interface PhoneSimulatorProps {
  steps: StepConfig[];
  activeStepIndex: number;
  onNavigate: (stepId: string) => void;
  onFormUpdate?: (fieldId: string, value: any) => void;
  formValues: Record<string, any>;
  activeService?: ServiceTemplate;
  onServiceSelect?: (service: ServiceTemplate) => void;
  onStepIndexSelect?: (idx: number) => void;
}

export const PhoneSimulator: React.FC<PhoneSimulatorProps> = ({
  steps,
  activeStepIndex,
  onNavigate,
  onFormUpdate,
  formValues,
  activeService,
  onServiceSelect,
  onStepIndexSelect
}) => {
  const [activeTime, setActiveTime] = useState('14:30');
  const [zoomImg, setZoomImg] = useState<string | null>(null);
  const [chatInput, setChatInput] = useState('');
  
  // Local state to track which service is highlighted in simulator
  const [localServiceId, setLocalServiceId] = useState<string | null>(null);
  const [isConversationStarted, setIsConversationStarted] = useState(false);
  const isFirstMount = useRef(true);

  // Mark first mount as false on a separate general effect block running after mount
  useEffect(() => {
    isFirstMount.current = false;
  }, []);

  // Sync with activeService changes from left workspace
  useEffect(() => {
    if (activeService) {
      if (isFirstMount.current) {
        // Absolutely skip setting conversation started on first mount
        setLocalServiceId(null);
        setIsConversationStarted(false);
        setChatHistory([]);
      } else {
        setLocalServiceId(activeService.id);
        setIsConversationStarted(true);
        setChatHistory([
          {
            sender: 'bot' as const,
            text: `🎯 已为您匹配并载入 “${activeService.name}” 服务。请在下方卡片中继续您的办理业务：`
          }
        ]);
      }
    }
  }, [activeService?.id]);

  // Sync if activeStepIndex changes on the left PM workspace (for PM inspection flow)
  useEffect(() => {
    if (!isFirstMount.current && activeService) {
      setLocalServiceId(activeService.id);
      setIsConversationStarted(true);
    }
  }, [activeStepIndex]);
  
  // Local chat thread to record historical dialogue interaction (start empty, no unsolicited robotic welcomes)
  const [chatHistory, setChatHistory] = useState<Array<{
    sender: 'user' | 'bot' | 'system';
    text?: string;
    isStepCard?: boolean;
    stepIndex?: number;
    stepConfig?: StepConfig;
  }>>([]);

  const scrollContainerRef = useRef<HTMLDivElement>(null);

  // Synchronize OS clock
  useEffect(() => {
    const timer = setInterval(() => {
      const now = new Date();
      const hrs = String(now.getHours()).padStart(2, '0');
      const mins = String(now.getMinutes()).padStart(2, '0');
      setActiveTime(`${hrs}:${mins}`);
    }, 10000);
    return () => clearInterval(timer);
  }, []);

  // Handle auto scrolling whenever the visible steps list changes or progresses
  useEffect(() => {
    if (scrollContainerRef.current) {
      setTimeout(() => {
        scrollContainerRef.current?.scrollTo({
          top: scrollContainerRef.current.scrollHeight,
          behavior: 'smooth'
        });
      }, 100);
    }
  }, [activeStepIndex, chatHistory.length, localServiceId]);

  // Parse keyword inputs and switch services
  const handleSendMessage = (textToSend?: string) => {
    const query = textToSend !== undefined ? textToSend : chatInput;
    if (!query.trim()) return;

    // Set conversation started!
    setIsConversationStarted(true);

    // Append user message
    const updatedHistory = [...chatHistory, { sender: 'user' as const, text: query }];
    setChatHistory(updatedHistory);
    setChatInput('');

    let matched: ServiceTemplate | undefined = undefined;

    // Search for keywords
    const lowerQuery = query.toLowerCase();
    
    // Check if the query matches the name of our currently active custom service first
    if (activeService && activeService.id.startsWith('custom') && (
      lowerQuery.includes(activeService.name.toLowerCase()) ||
      activeService.name.toLowerCase().includes(lowerQuery) ||
      lowerQuery.includes('自主') || lowerQuery.includes('自定义') || lowerQuery.includes('导图') || lowerQuery.includes('思维导图')
    )) {
      matched = activeService;
    } else if (lowerQuery.includes('年检') || lowerQuery.includes('车检') || lowerQuery.includes('得检') || lowerQuery.includes('年审') || lowerQuery.includes('检')) {
      matched = PRESET_SERVICES.find(s => s.id === 'annual-inspection');
    } else if (lowerQuery.includes('代驾') || lowerQuery.includes('叫代驾') || lowerQuery.includes('酒') || lowerQuery.includes('醉')) {
      matched = PRESET_SERVICES.find(s => s.id === 'designated-driver');
    } else if (lowerQuery.includes('接送') || lowerQuery.includes('送机') || lowerQuery.includes('机场') || lowerQuery.includes('飞机') || lowerQuery.includes('高铁')) {
      matched = PRESET_SERVICES.find(s => s.id === 'airport-shuttle');
    }

    // Delay bot response slightly
    setTimeout(() => {
      if (matched && onServiceSelect) {
        onServiceSelect(matched);
        setLocalServiceId(matched.id);
        if (onStepIndexSelect) onStepIndexSelect(0);
        
        setChatHistory(prev => [
          ...prev,
          {
            sender: 'bot' as const,
            text: `🎯 已为您匹配并载入 “${matched?.name}” 服务。请在下方卡片中继续您的办理业务：`
          }
        ]);
      } else {
        setChatHistory(prev => [
          ...prev,
          {
            sender: 'bot' as const,
            text: `💡 抱歉，未能识别您的具体指令。您可以说“我要办理年检”或“帮我叫个代驾”，智能助理将立即为您拉出高保真办理流程。`
          }
        ]);
      }
    }, 300);
  };

  const handleFieldChange = (fieldId: string, val: any) => {
    if (onFormUpdate) {
      onFormUpdate(fieldId, val);
    }
  };

  const currentStep = steps[activeStepIndex] || steps[0];
  const isDriverService = activeService?.id === 'designated-driver' || steps[0]?.id?.startsWith('dd-');
  const isAirportService = activeService?.id === 'airport-shuttle' || steps[0]?.id?.startsWith('ap-');

  // Helper to trace precise path and prune conflicting sibling branches dynamically
  const getStepPath = (allSteps: StepConfig[], targetIdx: number, formVals: Record<string, any>): StepConfig[] => {
    if (targetIdx < 0 || targetIdx >= allSteps.length) return [];
    
    const path: StepConfig[] = [];
    let current = allSteps[0];
    const visited = new Set<string>();
    
    while (current) {
      if (visited.has(current.id)) break;
      visited.add(current.id);
      path.push(current);
      
      if (current.id === allSteps[targetIdx].id) {
        break;
      }
      
      let nextId: string | undefined = undefined;
      
      // Strict branching rules for predefined "车辆年检代办" service
      if (current.id === '01' || current.id === '02') {
        const carType = formVals['carType'];
        if (carType && carType !== '客车（含小型轿车和其他客车）') {
          nextId = '07';
        } else {
          nextId = current.nextStepId || (current.id === '01' ? '02' : '03');
        }
      } else if (current.id === '03') {
        const decalType = formVals['decalType'];
        if (decalType === '官方电子标') {
          nextId = '05';
        } else {
          nextId = '04';
        }
      } else if (current.id === '04') {
        nextId = '05';
      } else if (current.id === '05') {
        const targetId = allSteps[targetIdx].id;
        if (targetId === '06') {
          nextId = '06';
        } else if (targetId === '08') {
          nextId = '08';
        } else {
          nextId = undefined;
        }
      } else {
        nextId = current.nextStepId;
      }
      
      // Linear fallback if no explicit routing found
      if (!nextId) {
        const currentIdx = allSteps.findIndex(s => s.id === current.id);
        if (currentIdx !== -1 && currentIdx < targetIdx) {
          nextId = allSteps[currentIdx + 1]?.id;
        }
      }
      
      if (nextId) {
        const nextStep = allSteps.find(s => s.id === nextId);
        current = nextStep || null;
      } else {
        current = null;
      }
    }
    
    if (!path.some(s => s.id === allSteps[targetIdx].id)) {
      path.push(allSteps[targetIdx]);
    }
    
    return path;
  };

  const visibleSteps = getStepPath(steps, activeStepIndex, formValues);

  // Compute overall current phase progress to display in status bar
  let currentPhase = 1;
  const currentId = currentStep.id;
  if (currentId === '03' || currentId === '04' || currentId.startsWith('dd-02') || currentId.startsWith('ap-02')) {
    currentPhase = 2;
  } else if (currentId === '05' || currentId === '06' || currentId === '08' || currentId.startsWith('dd-03') || currentId.startsWith('ap-03')) {
    currentPhase = 3;
  }

  return (
    <div className="relative mx-auto w-[375px] h-[780px] bg-slate-900 rounded-[48px] shadow-[0_25px_60px_-15px_rgba(0,0,0,0.8)] border-[12px] border-slate-950 overflow-hidden flex flex-col font-sans select-none text-slate-900">
      
      {/* 1. Phone Camera Notch */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-36 h-[26px] bg-slate-950 rounded-b-2xl z-50 flex items-center justify-center">
        <div className="w-3 h-3 rounded-full bg-black mr-2 animate-pulse" />
        <div className="w-12 h-1 bg-slate-800 rounded-full" />
      </div>

      {/* 2. OS Status Bar (WeChat Standard Top Styling) */}
      <div className="px-6 pt-3.5 pb-2 bg-white flex justify-between items-center text-xs text-slate-800 z-40 relative border-b border-slate-50">
        <span className="font-extrabold tracking-tight">{activeTime}</span>
        <div className="flex items-center gap-1.5">
          <Signal className="w-3 h-3 stroke-[2.5]" />
          <span className="font-bold text-[9px] tracking-tighter">5G</span>
          <Wifi className="w-3.5 h-3.5 stroke-[2]" />
          <div className="relative flex items-center gap-0.5">
            <span className="text-[9px] font-bold">100%</span>
            <Battery className="w-[18px] h-[10px] text-slate-800" />
          </div>
        </div>
      </div>

      {/* 3. WeChat Mini-Program Header (Strictly Display "快捷服务") */}
      <div className="py-3 px-4 flex items-center justify-between bg-white border-b border-slate-100 sticky top-0 z-30 shadow-3xs">
        <div className="flex items-center gap-1.5 flex-1 min-w-0">
          {isConversationStarted && localServiceId && (
            <button 
              onClick={() => {
                setLocalServiceId(null);
                setIsConversationStarted(false);
                setChatHistory([]);
              }}
              className="p-1 -ml-1 rounded-full text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
              title="返回快捷服务首页"
            >
              <ChevronLeft className="w-5 h-5 stroke-[2.5]" />
            </button>
          )}
          <span className="font-extrabold text-[15.5px] text-slate-900 tracking-tight block">
            快捷服务
          </span>
        </div>

        {/* Floating action pill in header resembling mini-program indicators */}
        <div className="bg-[#FF6B00]/10 border border-[#FF6B00]/20 px-2 py-0.5 rounded-full text-[9px] font-black text-[#FF6B00] flex items-center gap-0.5 select-none shrink-0">
          <Sparkles className="w-2.5 h-2.5 text-[#FF6B00] fill-[#FF6B00]/40" />
          <span>智能精选</span>
        </div>

        {/* WeChat standard capsules on the top-right corner */}
        <div className="ml-2.5 bg-slate-100/90 border border-slate-200/50 rounded-full py-1 px-2.5 flex items-center gap-2.5 shadow-3xs cursor-pointer">
          <div className="flex gap-0.5 items-center">
            <span className="w-1.5 h-1.5 rounded-full bg-slate-800" />
            <span className="w-1.5 h-1.5 rounded-full bg-slate-800" />
            <span className="w-1.5 h-1.5 rounded-full bg-slate-800" />
          </div>
          <div className="w-[1px] h-2.5 bg-slate-200" />
          <div className="w-2.5 h-2.5 rounded-full border border-slate-850 flex items-center justify-center">
            <span className="w-1.5 h-1.5 rounded-full bg-slate-850" />
          </div>
        </div>
      </div>

      {/* 4. Scrollable Conversational & Q&A Steps Feed Area */}
      <div 
        ref={scrollContainerRef}
        className="flex-1 overflow-y-auto bg-slate-50 flex flex-col pb-32 pt-4 px-3.5 gap-4 shadow-inner"
      >
        {/* Render Landing Portal Screen if NO active service is selected yet on simulated display */}
        {!isConversationStarted ? (
          <div className="flex-1 flex flex-col items-center justify-center p-6 text-center animate-fade-in my-auto min-h-[350px]">
            {/* Glowing AI visual circle */}
            <div className="w-20 h-20 rounded-full bg-gradient-to-tr from-[#FF6B00] to-orange-400 flex items-center justify-center text-white shadow-xl shadow-orange-500/10 mb-6 relative animate-pulse">
              <Sparkles className="w-9 h-9 text-white fill-white/20" />
              <div className="absolute inset-0 rounded-full bg-gradient-to-tr from-[#FF6B00] to-orange-400 animate-ping opacity-10" />
            </div>
            
            <h3 className="text-base font-black text-slate-800 tracking-tight leading-snug">
              您要办理什么业务？
            </h3>
            
            <p className="text-[10px] text-slate-400 font-bold leading-normal mt-3 max-w-[220px]">
              您可以在底部输入服务名称或者点击麦克风发送语音命令（例如“我要办理年检”或“代驾”），智能代办引擎即刻为您拼装呈现下单链条。
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Render dynamic dialogue logs only after user explicitly starts chatting */}
            {chatHistory.map((chat, i) => {
              if (chat.sender === 'user') {
                return (
                  <div key={i} className="flex justify-end">
                    <div className="bg-[#FF6B00] text-white p-2.5 px-3.5 rounded-2xl rounded-tr-none shadow-3xs max-w-[75%] text-[10.5px] font-bold">
                      {chat.text}
                    </div>
                  </div>
                );
              } else {
                return (
                  <div key={i} className="flex items-start gap-2.5">
                    <div className="w-8 h-8 rounded-full bg-[#FF6B00] text-white font-extrabold text-[10px] flex items-center justify-center shadow-md shrink-0">
                      AI
                    </div>
                    <div className="bg-slate-100 border border-slate-200/50 p-2.5 rounded-2xl shadow-3xs max-w-[80%] text-[10.5px] text-slate-700 font-bold leading-normal text-left">
                      {chat.text}
                    </div>
                  </div>
                );
              }
            })}

            {/* Slices of all steps completed up to the current active step (CONSECUTIVE FEED) */}
            {visibleSteps.map((s, idx) => {
              const isPastStep = idx < visibleSteps.length - 1;
              const stepTitle = s.title || activeService?.name || '快捷服务';

              return (
                <div key={s.id} className="w-full mt-2 flex flex-col gap-1 shrink-0 animate-fade-in">
                  
                  {/* COMPLETELY ELIMINATED ALL PM SIMULATION COMMAND NOTICES */}

                  {/* THE HIGH CONTRAST ORANGE OUTLINED CARD: Pixel Perfect Rounding [24px] & White interior */}
                  <div className={`border-2 border-[#FF6B00] rounded-[24px] bg-white shadow-sm overflow-hidden relative flex flex-col transition-all duration-300 ${
                    isPastStep ? 'opacity-85 pointer-events-none' : 'ring-4 ring-orange-100'
                  }`}>
                    
                    {/* Card Outer Top orange header showing the service name */}
                    <div className="bg-[#FF6B00] px-4 py-3 text-white flex justify-between items-center select-none shrink-0 rounded-t-[20px] text-left">
                      <div className="flex items-center gap-1.5">
                        <div className="bg-white text-[#FF6B00] rounded-full w-4.5 h-4.5 text-[9.5px] font-black flex items-center justify-center">
                          {idx + 1}
                        </div>
                        <span className="font-extrabold text-[12px] tracking-wide text-white">
                          {activeService?.name === '车辆年检代办' ? '年检代办' : activeService?.name || '快捷服务'}
                        </span>
                      </div>

                      {/* Step current state info badge */}
                      {isPastStep ? (
                        <span className="bg-white/20 border border-white/20 text-white px-2 py-0.5 rounded-md text-[8px] font-black tracking-tight flex items-center gap-0.5">
                          <Check className="w-2.5 h-2.5 stroke-[3.5]" />
                          已完成
                        </span>
                      ) : (
                        <div className="flex items-center gap-1">
                          <span className="bg-yellow-400 text-slate-900 font-extrabold px-1.5 py-0.5 rounded text-[8px] tracking-tight shrink-0 animate-pulse">
                            进行中
                          </span>
                          <span className="text-[8.5px] text-white/80 font-mono font-bold shrink-0">
                            {s.id}
                          </span>
                        </div>
                      )}
                    </div>

                    {/* Card Body - Pure White (卡片内部是白色的, 圆角底) */}
                    <div className="bg-white p-4 space-y-4 rounded-b-[22px] text-left">
                      
                      {/* Step screen caption / title */}
                      <div className="flex justify-between items-start gap-1">
                        <div>
                          <h4 className="text-[12px] font-black text-slate-900 leading-snug">
                            {s.screenName}
                          </h4>
                          {s.subtitle && (
                            <p className="text-[9.5px] text-slate-500 font-semibold leading-relaxed mt-1">
                              {s.subtitle}
                            </p>
                          )}
                        </div>
                        {s.plateNumber && (
                          <div className="bg-blue-600 text-white rounded border border-white shadow-2xs px-1.5 py-0.5 font-mono text-[9px] font-bold flex items-center shrink-0">
                            <span className="text-[7.5px] bg-yellow-400 text-slate-950 rounded-[1px] px-0.5 mr-0.5 font-sans scale-90">粤</span>
                            <span>B·9876G</span>
                          </div>
                        )}
                      </div>

                      {/* RENDER BY TYPE A: FORM FIELDS */}
                      {s.type === 'form' && s.fields && (
                        <div className="space-y-3">
                          <div className="bg-slate-50/75 rounded-2xl border border-slate-100 p-3 divide-y divide-slate-100/60 shadow-3xs">
                            {s.fields.map((field) => {
                              const val = formValues[field.id] !== undefined ? formValues[field.id] : (field.defaultValue || '');
                              
                              return (
                                <div 
                                  key={field.id} 
                                  className={`py-2.5 first:pt-1 last:pb-1 flex text-[11px] ${
                                    field.type === 'image' 
                                      ? 'flex-col gap-1' 
                                      : 'flex-row items-center justify-between gap-2'
                                  }`}
                                >
                                  {/* Left side label for inputs */}
                                  {field.type !== 'image' && (
                                    <div className="flex items-center gap-0.5 shrink-0 text-slate-700 font-extrabold select-none">
                                      <span>{field.label}</span>
                                      {field.required && <span className="text-[#FF6B00] font-black">*</span>}
                                    </div>
                                  )}

                                  {field.type === 'select' && (
                                    <div className="relative flex-1 max-w-[155px]">
                                      <select
                                        disabled={isPastStep}
                                        value={val}
                                        onChange={(e) => handleFieldChange(field.id, e.target.value)}
                                        className="w-full bg-slate-100/85 text-[10px] text-slate-800 py-1.5 pl-2.5 pr-6 rounded-lg border border-slate-200/40 focus:outline-none focus:ring-1 focus:ring-[#FF6B00] font-semibold cursor-pointer"
                                      >
                                        <option value="">{field.placeholder || "请选择"}</option>
                                        {field.options?.map((opt) => (
                                          <option key={opt} value={opt}>{opt}</option>
                                        ))}
                                      </select>
                                      <ChevronRight className="w-3.5 h-3.5 text-slate-400 absolute right-1.5 top-1/2 -translate-y-1/2 pointer-events-none rotate-90" />
                                    </div>
                                  )}

                                  {field.type === 'text' && (
                                    <input
                                      type="text"
                                      disabled={isPastStep}
                                      placeholder={field.placeholder || "请输入"}
                                      value={val}
                                      onChange={(e) => handleFieldChange(field.id, e.target.value)}
                                      className="flex-1 max-w-[155px] bg-slate-100/85 text-[10px] text-slate-800 py-1.5 px-2.5 rounded-lg border border-slate-200/40 focus:outline-none focus:ring-1 focus:ring-[#FF6B00] font-semibold text-right"
                                    />
                                  )}

                                  {field.type === 'date' && (
                                    <input
                                      type="date"
                                      disabled={isPastStep}
                                      value={val}
                                      onChange={(e) => handleFieldChange(field.id, e.target.value)}
                                      className="flex-1 max-w-[155px] bg-slate-100/85 text-[10px] text-slate-800 py-1.5 px-2 px-2.5 rounded-lg border border-slate-200/40 focus:outline-none focus:ring-1 focus:ring-[#FF6B00] font-semibold text-right"
                                    />
                                  )}

                                  {field.type === 'toggle' && (
                                    <div className="flex bg-slate-100 p-0.5 rounded-lg w-fit">
                                      {field.options?.map((opt) => {
                                        const active = val === opt;
                                        return (
                                          <button
                                            key={opt}
                                            disabled={isPastStep}
                                            type="button"
                                            onClick={() => handleFieldChange(field.id, opt)}
                                            className={`px-3 py-1 text-[9.5px] rounded-lg font-black transition-all cursor-pointer ${
                                              active 
                                                ? 'bg-[#FF6B00] text-white shadow-3xs' 
                                                : 'text-slate-500 hover:bg-slate-200/50'
                                            }`}
                                          >
                                            {opt}
                                          </button>
                                        );
                                      })}
                                    </div>
                                  )}

                                  {field.type === 'radio' && (
                                    <div className="flex items-center gap-1.5">
                                      {field.options?.map((opt) => {
                                        const active = val === opt;
                                        return (
                                          <div 
                                            key={opt}
                                            onClick={() => {
                                              if (!isPastStep) handleFieldChange(field.id, opt);
                                            }}
                                            className={`flex items-center gap-1 px-2 py-1 rounded-lg border cursor-pointer transition-all ${
                                              active 
                                                ? 'border-[#FF6B00] bg-orange-50/20 text-[#FF6B00] font-extrabold' 
                                                : 'border-slate-200 bg-white text-slate-500 hover:bg-slate-50'
                                            }`}
                                          >
                                            <span className="text-[9.5px] font-bold leading-none">{opt}</span>
                                            <div className={`w-2.5 h-2.5 rounded-full border flex items-center justify-center shrink-0 ${
                                              active ? 'border-[#FF6B00]' : 'border-slate-300'
                                            }`}>
                                              {active && <span className="w-1 h-1 rounded-full bg-[#FF6B00]" />}
                                            </div>
                                          </div>
                                        );
                                      })}
                                    </div>
                                  )}

                                  {field.type === 'checkbox' && (
                                    <label className="flex items-center justify-end gap-2 w-full py-1 cursor-pointer">
                                      <input
                                        type="checkbox"
                                        disabled={isPastStep}
                                        checked={!!val}
                                        onChange={(e) => handleFieldChange(field.id, e.target.checked)}
                                        className="rounded border-slate-300 text-[#FF6B00] focus:ring-[#FF6B00] w-3.5 h-3.5 cursor-pointer"
                                      />
                                      <span className="text-[9.5px] text-slate-500 font-bold leading-normal">
                                        {field.placeholder || "我已认真阅读并知晓有关事项。"}
                                      </span>
                                    </label>
                                  )}

                                  {field.type === 'image' && (
                                    <div className="flex items-center gap-2 bg-white p-2.5 rounded-xl border border-dashed border-slate-250 mt-1 cursor-pointer hover:bg-slate-50/50 transition-colors">
                                      <div className="w-7 h-7 bg-[#FF6B00]/10 rounded-md flex items-center justify-center text-[#FF6B00]">
                                        <Upload className="w-3.5 h-3.5" />
                                      </div>
                                      <div className="flex-1 min-w-0">
                                        <div className="text-[10px] font-extrabold text-slate-800 truncate">{field.label}</div>
                                        <div className="text-[8px] text-slate-400">核实后点击快速上传</div>
                                      </div>
                                      <div className="bg-emerald-50 text-emerald-600 text-[8px] font-black px-1.5 py-0.5 rounded border border-emerald-100 flex items-center gap-0.5 shrink-0">
                                        <Check className="w-2.5 h-2.5 stroke-[3]" />
                                        <span>已上传</span>
                                      </div>
                                    </div>
                                  )}

                                </div>
                              );
                            })}
                          </div>

                          {/* Special Pricing banner block for Year inspection Step 3 */}
                          {s.id === '03' && (
                            <div className="bg-white p-3 rounded-2xl border border-slate-100 flex flex-col gap-1.5 text-[10px] shadow-3xs">
                              <div className="flex justify-between items-center font-bold text-slate-500">
                                <span>免上线服务办理费</span>
                                <span className="text-red-500 bg-red-50 px-1.5 py-0.5 rounded text-[8px] font-black animate-pulse">限时专享全免</span>
                              </div>
                              <div className="h-px bg-slate-105" />
                              <div className="flex justify-between items-center pt-0.5">
                                <div className="flex items-baseline gap-1">
                                  <span className="text-[13px] text-[#FF6B00] font-black">¥0.00</span>
                                  <span className="text-[8.5px] text-slate-400 line-through">¥30.00</span>
                                </div>
                                <span className="text-[8.5px] text-[#FF6B00] font-bold">
                                  粤籍车牌享受极高专项补贴
                                </span>
                              </div>
                            </div>
                          )}

                          {/* Card Footer Submit Button: Pill Rounded */}
                          {!isPastStep && (
                            <button
                              type="button"
                              onClick={() => {
                                // Dynamic branching routing rules
                                if (activeService?.id === 'annual-inspection' && (s.id === '01' || s.id === '02')) {
                                  const carType = formValues['carType'] || '客车（含小型轿车和其他客车）';
                                  if (carType !== '客车（含小型轿车和其他客车）') {
                                    onNavigate('07'); // Offline branch
                                    return;
                                  }
                                }
                                if (activeService?.id === 'annual-inspection' && s.id === '03') {
                                  const decalType = formValues['decalType'] || '纸质标';
                                  if (decalType === '官方电子标') {
                                    onNavigate('05'); // Direct to Audit
                                    return;
                                  }
                                }

                                if (s.nextStepId) {
                                  onNavigate(s.nextStepId);
                                }
                              }}
                              className="w-full h-11 rounded-full bg-[#FF6B00] hover:bg-[#E55C00] text-white font-extrabold text-[12px] tracking-wide active:scale-[0.98] transition-all flex items-center justify-center gap-1 shadow-sm cursor-pointer mt-2"
                            >
                              <span>{s.submitText || "确定，生成下一步步骤"}</span>
                              <ChevronRight className="w-3.5 h-3.5 stroke-[3]" />
                            </button>
                          )}
                        </div>
                      )}

                      {/* RENDER BY TYPE B: MODAL DOUBLE CONFIRM DIALOG */}
                      {s.type === 'modal_confirm' && s.modalConfig && (
                        <div className="bg-amber-50/50 border border-amber-200/50 rounded-2xl p-4 text-center space-y-4 shadow-3xs">
                          <div className="w-10 h-10 bg-amber-100 text-amber-600 rounded-full flex items-center justify-center mx-auto shadow-sm">
                            <AlertCircle className="w-5 h-5 animate-pulse" />
                          </div>
                          <div className="space-y-1.5">
                            <h5 className="text-[12px] font-black text-slate-900">
                              {s.modalConfig.title}
                            </h5>
                            <p className="text-[10px] text-slate-500 leading-normal font-bold">
                              {s.modalConfig.content}
                            </p>
                          </div>
                          
                          {!isPastStep && (
                            <div className="flex flex-col gap-2 pt-1">
                              <button
                                onClick={() => onNavigate(s.modalConfig!.nextStepOnPrimary)}
                                className="w-full py-2.5 rounded-full bg-[#FF6B00] hover:bg-[#E55C00] text-white text-[11px] font-black tracking-wide shadow-sm"
                              >
                                {s.modalConfig.primaryText}
                              </button>
                              <button
                                onClick={() => onNavigate(s.modalConfig!.nextStepOnSecondary)}
                                className="w-full py-2.5 rounded-full border border-slate-200 bg-white text-slate-500 text-[11px] font-extrabold"
                              >
                                {s.modalConfig.secondaryText}
                              </button>
                            </div>
                          )}
                        </div>
                      )}

                      {/* RENDER BY TYPE C: STATUS TRACKING TIMELINE */}
                      {s.type === 'progress_status' && (
                        <div className="space-y-4">
                          
                          {/* Horizontal Milestone Timeline chart */}
                          {s.stages && (
                            <div className="bg-slate-50 p-3 rounded-2xl border border-slate-100 shadow-3xs">
                              <div className="relative flex justify-between items-start">
                                {/* Background Connector Bar Line */}
                                <div className="absolute top-2 left-4 right-4 h-[2px] bg-slate-200 z-0">
                                  <div 
                                    className="h-full bg-emerald-500 transition-all duration-500"
                                    style={{
                                      width: `${
                                        (s.stages.filter(st => st.status === 'completed').length / (s.stages.length - 1)) * 100
                                      }%`
                                    }}
                                  />
                                </div>

                                {s.stages.map((stage) => {
                                  let labelStyle = 'text-slate-400';
                                  let iconEl = <div className="w-4 h-4 rounded-full border border-slate-200 bg-white z-10 relative" />;
                                  
                                  if (stage.status === 'completed') {
                                    labelStyle = 'text-slate-800 font-extrabold';
                                    iconEl = (
                                      <div className="w-4 h-4 rounded-full bg-emerald-500 flex items-center justify-center text-white z-10 relative">
                                        <Check className="w-2.5 h-2.5 stroke-[3]" />
                                      </div>
                                    );
                                  } else if (stage.status === 'current') {
                                    labelStyle = 'text-[#FF6B00] font-extrabold';
                                    iconEl = (
                                      <div className="w-4 h-4 rounded-full border-2 border-[#FF6B00] bg-white flex items-center justify-center z-10 relative">
                                        <span className="w-1.5 h-1.5 rounded-full bg-[#FF6B00] animate-ping" />
                                      </div>
                                    );
                                  } else if (stage.status === 'failed') {
                                    labelStyle = 'text-red-500 font-extrabold';
                                    iconEl = (
                                      <div className="w-4 h-4 rounded-full bg-rose-500 text-white text-[9px] font-black flex items-center justify-center z-10 relative animate-bounce">
                                        !
                                      </div>
                                    );
                                  }

                                  return (
                                    <div key={stage.name} className="flex flex-col items-center flex-1 relative z-10">
                                      {iconEl}
                                      <span className={`text-[8px] mt-1.5 text-center leading-tight tracking-tight max-w-[50px] ${labelStyle}`}>
                                        {stage.name}
                                      </span>
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                          )}

                          {/* Status visual result body block */}
                          <div className="bg-slate-50/55 rounded-2xl border border-slate-100 p-4 text-center flex flex-col items-center gap-3 shadow-3xs">
                            {s.statusImgType === 'insignia' ? (
                              <div 
                                className="relative cursor-pointer hover:brightness-95 active:scale-98 transition-all"
                                onClick={() => setZoomImg('insignia')}
                              >
                                <div className="w-24 h-24 rounded-2xl bg-sky-50 border border-sky-100 flex flex-col items-center justify-center p-2 mb-2 mx-auto">
                                  <QrCode className="w-10 h-10 text-sky-900" />
                                  <span className="text-[7.5px] font-black text-sky-850 mt-1">电子合格章印 (已发)</span>
                                  <span className="text-[6.5px] text-sky-400 font-mono mt-0.5">粤B-9876G</span>
                                </div>
                                <span className="text-[8.5px] text-[#FF6B00] font-black flex items-center justify-center gap-0.5 animate-pulse">
                                  🔍 点击放大合格标志大章进行验证
                                </span>
                              </div>
                            ) : s.statusImgType === 'refused' ? (
                              <div className="w-10 h-10 rounded-full bg-rose-50 border border-rose-100 text-rose-500 flex items-center justify-center">
                                <AlertCircle className="w-5 h-5 animate-bounce" />
                              </div>
                            ) : (
                              <div className="w-10 h-10 rounded-full bg-orange-50 border border-orange-100 text-[#FF6B00] flex items-center justify-center">
                                <ShieldCheck className="w-5 h-5" />
                              </div>
                            )}

                            <div className="space-y-1">
                              <h5 className="text-[10.5px] font-black text-slate-900">
                                {s.statusMessage || "办件信息已受理"}
                              </h5>
                              {s.statusDetails && (
                                <p className="text-[9px] text-slate-500 leading-normal font-bold">
                                  {s.statusDetails}
                                </p>
                              )}
                            </div>
                          </div>

                          {/* Simulation branch selectors only on active progress step '05' for high-fidelity simulation */}
                          {!isPastStep && s.id === '05' && (
                            <div className="flex flex-col gap-1.5 w-full pt-1.5 border-t border-dashed border-slate-100">
                              <span className="text-[9.5px] font-extrabold text-center text-slate-400 select-none">
                                📢 作为产品经理，在此步骤模拟不同后台审批流：
                              </span>
                              <div className="grid grid-cols-2 gap-2">
                                <button
                                  type="button"
                                  onClick={() => onNavigate('06')}
                                  className="py-2.5 px-2 rounded-xl bg-green-50 hover:bg-green-100/80 border border-green-200 text-green-700 text-[10px] font-extrabold shadow-3xs flex items-center justify-center gap-1 cursor-pointer transition-colors"
                                >
                                  <CheckCircle2 className="w-3.5 h-3.5 text-green-600" />
                                  <span>审批成功取得电子印章</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => onNavigate('08')}
                                  className="py-2.5 px-2 rounded-xl bg-red-50 hover:bg-red-100/80 border border-red-200 text-red-700 text-[10px] font-extrabold shadow-3xs flex items-center justify-center gap-1 cursor-pointer transition-colors"
                                >
                                  <X className="w-3.5 h-3.5 text-red-650" />
                                  <span>审批拒绝需要回退更正</span>
                                </button>
                              </div>
                            </div>
                          )}

                          {/* Next Action rescue button */}
                          {!isPastStep && s.actionText && s.actionNextStepId && (
                            <button
                              onClick={() => onNavigate(s.actionNextStepId!)}
                              className="w-full h-11 rounded-full bg-gradient-to-r from-[#FF6B00] to-orange-600 text-white text-[11px] font-black tracking-wide shadow-sm flex items-center justify-center gap-0.5"
                            >
                              <span>{s.actionText}</span>
                              <ChevronRight className="w-3.5 h-3.5 stroke-[3]" />
                            </button>
                          )}
                        </div>
                      )}

                      {/* RENDER BY TYPE D: REDIRECT SPEECH BUBBLE & TICKET CARD */}
                      {s.type === 'redirect' && (
                        <div className="space-y-3">
                          <div className="bg-orange-50/50 border border-orange-100/50 p-3 rounded-2xl flex gap-2 font-semibold">
                            <div className="w-5 h-5 rounded-full bg-[#FF6B00] text-white font-extrabold text-[8px] flex items-center justify-center shrink-0 animate-pulse">
                              AI
                            </div>
                            <p className="text-[10px] text-slate-700 font-bold leading-normal">
                              {s.speechBubble || "车辆检测不合规，正为您引导至大厅..."}
                            </p>
                          </div>

                          <div 
                            onClick={() => {
                              if (onStepIndexSelect) onStepIndexSelect(0);
                            }}
                            className="bg-slate-50 hover:bg-slate-100/80 p-3.5 rounded-2xl border border-slate-150 flex items-center justify-between cursor-pointer transition-all active:scale-[0.99] shadow-3xs"
                          >
                            <div className="flex items-center gap-2.5">
                              <div className="w-7 h-7 bg-orange-500/10 text-[#FF6B00] rounded-xl flex items-center justify-center">
                                <FileText className="w-4 h-4" />
                              </div>
                              <div>
                                <div className="text-[11px] font-black text-slate-800">
                                  {s.redirectCardTitle || "线下办理预约票根"}
                                </div>
                                <div className="text-[9px] text-slate-400 mt-0.5">
                                  {s.redirectCardSub || "点击可重置当前流案"}
                                </div>
                              </div>
                            </div>
                            <ChevronRight className="w-3.5 h-3.5 text-[#FF6B00] stroke-[3]" />
                          </div>
                        </div>
                      )}

                    </div>
                  </div>

                </div>
              );
            })}

          </div>
        )}
      </div>



      {/* 5. OS Footer Glowing Voice / Text Keyboard Assistant Bar with Search trigger */}
      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 w-[92%] bg-white/95 backdrop-blur-md px-3 py-2 rounded-2xl border border-slate-200/80 shadow-lg flex items-center gap-2 z-40 transition-all hover:border-[#FF6B00]/60">
        
        {/* Glowing MIC orb for multi-modal trigger inside simulator page */}
        <div 
          onClick={() => {
            const presets = ['我要办理年检', '帮我叫个代驾', '机场豪华专车接送'];
            const chosen = presets[Math.floor(Math.random() * presets.length)];
            handleSendMessage(chosen);
          }}
          className="w-7.5 h-7.5 rounded-full bg-gradient-to-tr from-pink-500 via-orange-500 to-[#FF6B00] flex items-center justify-center text-white cursor-pointer voice-orb-glow shadow-sm shrink-0 active:scale-90 transition-transform"
          title="点击随机注入 AI 指令并立即触发智能代理卡片"
        >
          <Mic className="w-3.5 h-3.5 stroke-[2.5]" />
        </div>

        {/* Text Field Search */}
        <input
          type="text"
          value={chatInput}
          onChange={(e) => setChatInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') handleSendMessage();
          }}
          placeholder="输入业务：年检 / 代驾 / 机场专车..."
          className="flex-1 bg-slate-50 text-[10.5px] text-slate-800 py-1.5 px-2.5 rounded-xl border border-slate-200/60 focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#FF6B00] font-semibold"
        />

        {/* Send Button */}
        <button
          onClick={() => handleSendMessage()}
          className="p-1.5 rounded-xl bg-orange-50 hover:bg-orange-100 text-[#FF6B00] transition-colors cursor-pointer shrink-0"
        >
          <Send className="w-3.5 h-3.5 stroke-[2.5]" />
        </button>

      </div>

      {/* Touch-Screen Bottom Horizontal Bar Indicator */}
      <div className="absolute bottom-1.5 left-1/2 -translate-x-1/2 w-28 h-1 bg-slate-900 rounded-full z-50 pointer-events-none" />

      {/* 6. Image Zoom Viewer Overlay for inspector verification */}
      {zoomImg && (
        <div 
          className="fixed inset-0 bg-black/95 z-[100] flex items-center justify-center p-4 cursor-pointer" 
          onClick={() => setZoomImg(null)}
        >
          <div 
            className="bg-blue-50 max-w-[340px] w-full rounded-[32px] p-6 text-center border-4 border-sky-300 flex flex-col items-center shadow-2xl relative" 
            onClick={e => e.stopPropagation()}
          >
            <button 
              className="absolute right-4 top-4 p-1 rounded-full bg-white text-slate-400 shadow-sm hover:text-slate-700 transition" 
              onClick={() => setZoomImg(null)}
            >
              <X className="w-4 h-4 stroke-[2.5]" />
            </button>
            <div className="border-2 border-sky-200 rounded-2xl p-4 bg-white shadow mt-3 shrink-0">
              <QrCode className="w-32 h-32 text-sky-950 mx-auto" />
            </div>
            <div className="text-[12px] font-black text-sky-900 mt-4">免车检审验合格核发章 (电子版)</div>
            <span className="text-[10px] text-sky-600 mt-1 font-bold block">车牌号码：粤B-9876G</span>
            <span className="text-[8.5px] text-slate-400 mt-4 leading-normal block">
              本证电子章效力对标纸质，核发日期 2026-06-03 | 深圳市交通管理局监制
            </span>
          </div>
        </div>
      )}

    </div>
  );
};
