import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Sparkles, 
  AlertCircle, 
  Compass, 
  HelpCircle,
  Lightbulb,
  CheckCircle,
  Smartphone,
  ChevronRight,
  Monitor
} from 'lucide-react';
import { PRESET_SERVICES, ServiceTemplate, StepConfig } from './data';
import { PhoneSimulator } from './components/PhoneSimulator';
import { PMWorkspace } from './components/PMWorkspace';

export default function App() {
  const [activeService, setActiveService] = useState<ServiceTemplate>(PRESET_SERVICES[0]);
  const [activeStepIndex, setActiveStepIndex] = useState<number>(0);
  const [formValues, setFormValues] = useState<Record<string, any>>({});
  const [isLoadingAi, setIsLoadingAi] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successBanner, setSuccessBanner] = useState<string | null>(null);

  // Initialize standard form values when active service or active step shifts
  useEffect(() => {
    const initialized: Record<string, any> = {};
    activeService.steps.forEach(step => {
      if (step.fields) {
        step.fields.forEach(field => {
          if (field.defaultValue !== undefined) {
            initialized[field.id] = field.defaultValue;
          }
        });
      }
    });
    setFormValues(initialized);
    setActiveStepIndex(0);
  }, [activeService]);

  const handleFormUpdate = (fieldId: string, value: any) => {
    setFormValues(prev => ({
      ...prev,
      [fieldId]: value
    }));
  };

  const handleStepSelect = (idx: number) => {
    if (idx >= 0 && idx < activeService.steps.length) {
      setActiveStepIndex(idx);
    }
  };

  const handleNavigate = (nextStepId: string) => {
    const idx = activeService.steps.findIndex(s => s.id === nextStepId);
    if (idx !== -1) {
      setActiveStepIndex(idx);
    } else {
      console.warn(`Target step ID ${nextStepId} was not found.`);
    }
  };

  const handleServiceUpdate = (updatedTemplate: ServiceTemplate) => {
    setActiveService(updatedTemplate);
  };

  // Process AI flow conversion via the backend
  const handleAiGeneration = async (outline: string, serviceName: string) => {
    setIsLoadingAi(true);
    setErrorMessage(null);
    setSuccessBanner(null);

    try {
      const response = await fetch('/api/generate-flow', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ outline, serviceName })
      });

      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.error || '后端转换流程失败');
      }

      const data = await response.json();
      if (data.success && data.steps && Array.isArray(data.steps)) {
        // Construct custom service template
        const customService: ServiceTemplate = {
          id: `custom-${Date.now()}`,
          name: serviceName,
          description: `基于 AI 提炼自思维导图的服务流程，经设计规范自动对标审理完毕。`,
          category: 'custom',
          steps: data.steps
        };

        setActiveService(customService);
        setActiveStepIndex(0);
        setSuccessBanner(`🎉 AI 已成功提炼 “${serviceName}” 流程并合规注入手机！请在右侧查阅。`);
        
        // Let success banner fade automatically
        setTimeout(() => setSuccessBanner(null), 6000);
      } else {
        throw new Error('未获取到符合格式的步骤序列配置');
      }
    } catch (err: any) {
      console.error(err);
      setErrorMessage(err.message || '网络或核心生成调用故障，请稍后重试。');
    } finally {
      setIsLoadingAi(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 flex flex-col font-sans transition-all">
      
      {/* Premium Dark Navigation Header */}
      <header className="bg-slate-950/80 backdrop-blur border-b border-slate-800 px-6 py-4.5 flex justify-between items-center z-10 sticky top-0 shadow-md">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-orange-500 to-orange-600 flex items-center justify-center text-white shadow-md shadow-orange-500/10">
            <Smartphone className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-base font-extrabold text-white tracking-tight">快捷服务下单流大师</h1>
              <span className="text-[10px] bg-orange-500/20 text-[#FF6B00] border border-orange-500/40 px-1.5 py-0.5 rounded font-bold uppercase tracking-wider">PM COPILOT</span>
            </div>
            <p className="text-[11px] text-slate-400 mt-0.5">XMind 导图流程极速对标 APP UI 规范生成及高高保真交互模拟器</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="hidden sm:flex items-center gap-1 bg-slate-900 border border-slate-800 px-3 py-1.5 rounded-lg text-[11px]">
            <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
            <span className="text-slate-400 font-medium">设计规范对标体系：</span>
            <span className="text-white font-extrabold">Active</span>
          </div>
          <a
            href="#pm-workspace"
            className="text-xs font-bold text-orange-400 hover:text-orange-300 transition-colors bg-orange-500/10 hover:bg-orange-500/15 border border-orange-500/20 px-3.5 py-1.5 rounded-lg shrink-0"
          >
            去导入流程
          </a>
        </div>
      </header>

      {/* Main Container */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 md:p-6 lg:p-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        
        {/* Left PM workspace with custom widgets */}
        <div className="lg:col-span-7 xl:col-span-8 flex flex-col gap-4">
          
          {/* Notification banner layers */}
          <AnimatePresence mode="wait">
            {successBanner && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="bg-green-950/40 border border-green-800 px-4 py-3.5 rounded-2xl flex items-start gap-2.5 text-green-300 text-xs"
              >
                <CheckCircle className="w-5 h-5 text-green-400 shrink-0" />
                <div className="font-medium">{successBanner}</div>
              </motion.div>
            )}

            {errorMessage && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="bg-red-950/45 border border-red-900 px-4 py-3.5 rounded-2xl flex items-start gap-2.5 text-red-300 text-xs"
              >
                <AlertCircle className="w-5 h-5 text-red-400 shrink-0" />
                <div className="font-semibold">{errorMessage}</div>
              </motion.div>
            )}
          </AnimatePresence>

          <PMWorkspace
            activeService={activeService}
            onServiceSelect={setActiveService}
            activeStepIndex={activeStepIndex}
            onStepIndexSelect={handleStepSelect}
            onServiceUpdate={handleServiceUpdate}
            onAiGeneration={handleAiGeneration}
            isLoadingAi={isLoadingAi}
          />
        </div>

        {/* Right High Fidelity Phone View wrapper */}
        <div className="lg:col-span-5 xl:col-span-4 lg:sticky lg:top-24 flex flex-col items-center">
          
          <div className="text-center mb-3">
            <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">手机视窗高保真渲染 (支持全步骤可点真实交互)</span>
          </div>

          <div className="relative">
            {isLoadingAi && (
              <div className="absolute inset-0 bg-slate-950/90 rounded-[48px] border-[12px] border-gray-900 z-50 flex flex-col items-center justify-center p-8 text-center gap-4">
                <div className="relative w-16 h-16">
                  <div className="absolute inset-0 rounded-full border-4 border-slate-800 border-t-orange-500 animate-spin" />
                  <Sparkles className="w-6 h-6 text-orange-400 absolute inset-0 m-auto animate-pulse" />
                </div>
                <div className="space-y-1">
                  <div className="text-sm font-black text-white">AI 下单流拼装中...</div>
                  <p className="text-[10px] text-slate-400 leading-normal">
                    正基于 App 端 “我要办年检” 橙色圆角主按钮、顶部浮动半透明常驻胶囊和横向状态追踪 Timeline 等规范极速合成交互代码。
                  </p>
                </div>
              </div>
            )}

            <AnimatePresence mode="wait">
              <motion.div
                key={activeService.id}
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.98 }}
                transition={{ duration: 0.25, ease: 'easeOut' }}
              >
                <PhoneSimulator
                  steps={activeService.steps}
                  activeStepIndex={activeStepIndex}
                  onNavigate={handleNavigate}
                  onFormUpdate={handleFormUpdate}
                  formValues={formValues}
                  activeService={activeService}
                  onServiceSelect={setActiveService}
                  onStepIndexSelect={setActiveStepIndex}
                />
              </motion.div>
            </AnimatePresence>
          </div>

          {/* Quick tips for client onboarding */}
          <div className="bg-slate-950 p-4 rounded-2xl border border-slate-800 mt-4 max-w-[375px] w-full flex gap-3 text-[10px] tracking-tight leading-relaxed">
            <Lightbulb className="w-5 h-5 text-orange-400 shrink-0 mt-0.5" />
            <div>
              <span className="font-bold text-white block mb-0.5">真机行为仿真提示：</span>
              <p className="text-slate-400">
                点击手机内的下拉选项、单选、日期和文本框可切换数据。点击底部的橙色按钮将按您的 nextStep 规则动态演进步骤！
              </p>
            </div>
          </div>

        </div>

      </main>

      <footer className="bg-slate-950 border-t border-slate-850 px-6 py-6 mt-12 text-center text-[11px] text-slate-500">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row justify-between items-center gap-4">
          <p className="text-slate-500">
            快捷服务下单流生成器由 <b>AI 驱动技术栈</b> + <b>APP高保真标准设计对标指引</b> 呈现。
          </p>
          <div className="flex gap-4">
            <span className="hover:text-slate-400 transition-colors cursor-help">服务下单规范说明</span>
            <span>|</span>
            <span className="hover:text-slate-400 transition-colors cursor-help">PM合规验证手册</span>
          </div>
        </div>
      </footer>

    </div>
  );
}
