import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";

// Initialize express
const app = express();
app.use(express.json());

const PORT = 3000;

// Initialize Gemini SDK with telemetry headers
const getAiClient = () => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    console.warn("WARNING: GEMINI_API_KEY environment variable is not set!");
  }
  return new GoogleGenAI({
    apiKey: apiKey || "MOCK_KEY_FOR_LINT",
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
};

// API Endpoint - Health check
app.get("/api/health", (req, res) => {
  res.json({ status: "ok", mode: process.env.NODE_ENV });
});

// API Endpoint - Generate Service Flow configs using Gemini
app.post("/api/generate-flow", async (req, res) => {
  try {
    const { outline, serviceName } = req.body;

    if (!outline) {
      return res.status(400).json({ error: "outline parameter is required" });
    }

    const ai = getAiClient();
    
    const userPrompt = `
服务名称: ${serviceName || "快捷订制服务"}
原始设计或XMind思维导图流程描述:
${outline}

请根据这段输入以及服务名称，结合移动端快捷下级交付、表单、提示、及订单进度等多态流程，输出一个包含 3 至 6 个状态步骤的高保真 StepConfig JSON 数组。
`;

    const systemInstruction = `
你是一位资深的移动端App快捷服务核心流程设计师、产品经理。
你的职责是：将用户的服务流程文本或XMind思维导图层级，转化为一系列高度符合APP交互物理规则及视觉指标的屏幕状态序列（StepConfig 数组）。

生成的 JSON 数组元素格式必须严密遵循 StepConfig 结构：
\`\`\`ts
interface StepConfig {
  id: string; // 唯一编号如 "01", "02", "03"
  screenName: string; // 界面名称，如 "01 补充必要资料" 
  title: string; // 顶部导航栏显示的业务主名称，如 "代驾呼叫", "车辆年检"
  subtitle?: string; // 顶部解释副标题，对PM演示起核心解释作用
  type: 'form' | 'modal_confirm' | 'progress_status' | 'redirect';
  plateNumber?: string; // 如果是车服类业务，在此写拟真假车牌（如“粤B-88888”），没有留空即可
  
  // type 为 'form' 时必需：
  fields?: {
    id: string; // 字段英文ID
    label: string; // 表单名称/要素标签（如“行驶里程”、“取件地址”）
    type: 'text' | 'select' | 'image' | 'checkbox' | 'radio' | 'date' | 'toggle';
    placeholder?: string; // 提示文字，如“输入内容提示”
    options?: string[]; // 适用于 select, radio, toggle。提供2-4个精简的拟真选项（如 ['普通', '加急'] 或 ['是', '否']）
    required: boolean;
    defaultValue?: any; // 默认填充值使表单体验饱满
  }[];
  submitText?: string; // 底部核心提交按钮文案（如“下一步(估算价)”、“立即办理”）
  nextStepId?: string; // 正常提交后跳转的下一个 Step ID

  // type 为 'modal_confirm' 时必需（用于进行条件确认或高风险弹窗提示，例如纸质标志需要快递非免费的警告）：
  modalConfig?: {
    title: string; // 弹框主标题，如“特别告知”
    content: string; // 富文本提醒文字内容
    primaryText: string; // 主按钮文本，如“继续”
    secondaryText: string; // 辅助按钮文本，如“返回修改”
    nextStepOnPrimary: string; // 点主按钮跳转的 Step ID
    nextStepOnSecondary: string; // 点辅按钮跳转的 Step ID
  };

  // type 为 'progress_status' 时必需（用于展示下单后、审核中、办理结果流转）：
  stages?: {
    name: string; // 流程段落，如 "下单提交"、"后台审核"、"服务中"、"完成" 
    status: 'completed' | 'current' | 'pending' | 'failed'; // 状态
  }[];
  statusMessage?: string; // 主通知文案（如“审核未通过”等）
  statusDetails?: string; // 补充提示（如“您的资料照片过于模糊，请重新拍...”）
  statusImgType?: 'insignia' | 'refused' | 'none'; // 图片样式
  actionText?: string; // 操作按钮，如失败时显示“重新上传”或成功时显示“查收标贴”
  actionNextStepId?: string; // 触发操作按钮后跳转的 Step ID

  // type 为 'redirect' 时必需：
  speechBubble?: string; // 智能小助手顶部的引导语气（如“好的，正在为您打开代驾服务...”）
  redirectCardTitle?: string; // 引导卡片大标题（如“同城代驾大厅”）
  redirectCardSub?: string; // 引导卡片辅助文字说明
  promptKeyword?: string; // 触发该步骤的指令或提示词场景描述（极度还原PM输入的对话提示词场景，例如：“进行车辆年检报价前需要收集使用性质、车辆类型及是否有人伤等必要补充要素。”）
}
\`\`\`

生成原则:
1. 提取核心流程：第一步表单，第二步已填表单，第三步上传凭证或付费确认，第四步审核或进行中。
2. 每一个字段名字必须拟真合理、严谨可读。
3. 务必控制 ID 关系，使各步 nextStep 相互贯通，可以使用户在模拟手机中顺滑测试主路径！
4. 确保每步都有精炼具体的 promptKeyword 描述它的生成指令场景。
5. 保证输出为纯 JSON。
`;

    // Call Gemini with structure enforcement schema
    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: userPrompt,
      config: {
        systemInstruction: systemInstruction,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          description: "An array of structured service screen configurations representing consecutive UI screens.",
          items: {
            type: Type.OBJECT,
            properties: {
              id: { type: Type.STRING },
              screenName: { type: Type.STRING },
              title: { type: Type.STRING },
              subtitle: { type: Type.STRING },
              type: { 
                type: Type.STRING, 
                enum: ["form", "modal_confirm", "progress_status", "redirect"] 
              },
              plateNumber: { type: Type.STRING },
              submitText: { type: Type.STRING },
              nextStepId: { type: Type.STRING },
              fields: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    id: { type: Type.STRING },
                    label: { type: Type.STRING },
                    type: { 
                      type: Type.STRING, 
                      enum: ["text", "select", "image", "checkbox", "radio", "date", "toggle"] 
                    },
                    placeholder: { type: Type.STRING },
                    options: { 
                      type: Type.ARRAY, 
                      items: { type: Type.STRING } 
                    },
                    required: { type: Type.BOOLEAN },
                    defaultValue: { type: Type.STRING }
                  },
                  required: ["id", "label", "type", "required"]
                }
              },
              modalConfig: {
                type: Type.OBJECT,
                properties: {
                  title: { type: Type.STRING },
                  content: { type: Type.STRING },
                  primaryText: { type: Type.STRING },
                  secondaryText: { type: Type.STRING },
                  nextStepOnPrimary: { type: Type.STRING },
                  nextStepOnSecondary: { type: Type.STRING }
                }
              },
              stages: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    name: { type: Type.STRING },
                    status: { 
                      type: Type.STRING, 
                      enum: ["completed", "current", "pending", "failed"] 
                    }
                  }
                }
              },
              statusMessage: { type: Type.STRING },
              statusDetails: { type: Type.STRING },
              statusImgType: { 
                type: Type.STRING, 
                enum: ["insignia", "refused", "none"] 
              },
              actionText: { type: Type.STRING },
              actionNextStepId: { type: Type.STRING },
              speechBubble: { type: Type.STRING },
              redirectCardTitle: { type: Type.STRING },
              redirectCardSub: { type: Type.STRING },
              promptKeyword: { type: Type.STRING }
            },
            required: ["id", "screenName", "title", "type"]
          }
        }
      }
    });

    const resultText = response.text;
    if (!resultText) {
      throw new Error("Gemini response did not contain any text.");
    }

    const steps = JSON.parse(resultText);
    res.json({ success: true, steps });

  } catch (error: any) {
    console.error("Error generating flow from outline:", error);
    res.status(500).json({ error: error.message || "Failed to generate service flow configs." });
  }
});

// Setup Vite Dev server or Production static serving
async function bootstrap() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`[Express] Quick service compiler running on port ${PORT}`);
  });
}

bootstrap();
