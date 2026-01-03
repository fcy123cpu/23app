
import { GoogleGenAI, Type } from "@google/genai";
import { AIResponse, Task } from "../types";

/**
 * =====================================================================
 * 【API 配置中心 - 豆包 (Doubao/Ark) API】
 * 
 * 代码定位提示：此配置区域位于 services/aiService.ts 第 5 - 40 行左右
 * =====================================================================
 */

// 1. 豆包 API Key (已根据提供信息填入)
const DOUBAO_API_KEY = "84c1d7b2-b7d7-4831-ac4a-e4265871f4df"; 

// 2. 豆包 API 基础地址
const DOUBAO_BASE_URL = "https://ark.cn-beijing.volces.com/api/v3";

// 3. 豆包推理接入点 ID (Endpoint ID)
const DOUBAO_ENDPOINT_ID = "doubao-seed-1-6-251015"; 

// --- 备用 Gemini 配置 (保留环境依赖) ---
const GEMINI_API_KEY = process.env.API_KEY || "";
const initGemini = () => new GoogleGenAI({ apiKey: GEMINI_API_KEY });

/**
 * 豆包 API 请求封装
 */
async function callDoubaoModel(systemPrompt: string, userPrompt: string): Promise<AIResponse> {
  const response = await fetch(`${DOUBAO_BASE_URL}/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${DOUBAO_API_KEY}`
    },
    body: JSON.stringify({
      model: DOUBAO_ENDPOINT_ID,
      max_completion_tokens: 65535,
      reasoning_effort: "medium",
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt }
      ],
      // 强制输出 JSON 对象
      response_format: { type: "json_object" }
    })
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(`Doubao API 调用失败: ${response.status} ${JSON.stringify(errorData)}`);
  }

  const data = await response.json();
  const content = data.choices[0].message.content;
  
  try {
    return JSON.parse(content) as AIResponse;
  } catch (e) {
    console.error("解析 AI 返回的 JSON 失败:", content);
    throw new Error("AI 返回格式错误");
  }
}

/**
 * 智能规划核心入口
 */
export const generateSmartSchedule = async (
  prompt: string, 
  date: string, 
  history: Task[] = []
): Promise<AIResponse> => {
  
  // 提取历史任务摘要以提供“记忆”背景
  const memoryContext = history.length > 0 
    ? history.slice(-15).map(t => `- ${t.date} ${t.time}: ${t.title}`).join('\n')
    : "暂无历史记录";

  const systemInstruction = `
    你是一个极其聪明、有记忆能力的日程规划专家。
    用户会告诉你他的一天安排。你需要将其转化为结构化的 JSON 任务列表。
    
    【记忆 context】：
    这是用户过去的一些日程安排，请根据这些历史规律（例如用户习惯在什么时间锻炼或工作）来优化你的建议：
    ${memoryContext}

    【输出规则】：
    1. 必须返回 JSON 格式，包含 tasks 数组。
    2. 时间格式为 'HH:mm - HH:mm'。
    3. 根据任务描述自动判断 'isUrgent' (是否加急)。
    4. 标题简洁，描述温馨。
    示例格式：
    {
      "tasks": [
        { "time": "09:00 - 10:00", "title": "晨间锻炼", "description": "开启活力一天", "isUrgent": false }
      ]
    }
  `;

  const userContent = `目标日期: ${date}. 用户当前输入: "${prompt}"`;

  // 逻辑判断：如果配置了豆包则优先使用，否则尝试 Gemini
  if (DOUBAO_API_KEY && DOUBAO_ENDPOINT_ID) {
    return await callDoubaoModel(systemInstruction, userContent);
  } else {
    // 降级使用 Gemini
    const ai = initGemini();
    try {
      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: userContent,
        config: {
          systemInstruction,
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              tasks: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    time: { type: Type.STRING },
                    title: { type: Type.STRING },
                    description: { type: Type.STRING },
                    reminderMinutes: { type: Type.INTEGER },
                    isUrgent: { type: Type.BOOLEAN }
                  },
                  required: ["time", "title", "description"]
                }
              }
            },
            required: ["tasks"]
          }
        }
      });
      return JSON.parse(response.text) as AIResponse;
    } catch (error) {
      console.error("Gemini Fallback Error:", error);
      throw error;
    }
  }
};
