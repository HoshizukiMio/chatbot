import type { ChatModel, ModelCapabilities } from "./models";
import type { UserModelConfig } from "../db/schema";

export const USER_MODEL_PREFIX = "user-model:";

export const providerPresets = [
  {
    id: "openai",
    name: "OpenAI",
    baseUrl: "https://api.openai.com/v1",
  },
  {
    id: "openrouter",
    name: "OpenRouter",
    baseUrl: "https://openrouter.ai/api/v1",
  },
  {
    id: "deepseek",
    name: "DeepSeek",
    baseUrl: "https://api.deepseek.com/v1",
  },
  {
    id: "moonshotai",
    name: "Moonshot",
    baseUrl: "https://api.moonshot.cn/v1",
  },
  {
    id: "xai",
    name: "xAI",
    baseUrl: "https://api.x.ai/v1",
  },
  {
    id: "siliconflow",
    name: "SiliconFlow",
    baseUrl: "https://api.siliconflow.cn/v1",
  },
  {
    id: "ollama",
    name: "Ollama",
    baseUrl: "http://127.0.0.1:11434/v1",
  },
  {
    id: "custom",
    name: "Custom",
    baseUrl: "",
  },
] as const;

export function getUserModelPublicId(id: string) {
  return `${USER_MODEL_PREFIX}${id}`;
}

export function parseUserModelPublicId(modelId: string) {
  return modelId.startsWith(USER_MODEL_PREFIX)
    ? modelId.slice(USER_MODEL_PREFIX.length)
    : null;
}

export function getMaskedSecret(secret: string) {
  if (secret.length <= 8) {
    return "••••••••";
  }

  return `${secret.slice(0, 4)}••••${secret.slice(-4)}`;
}

export function getProviderDisplayName(provider: string) {
  return (
    providerPresets.find((preset) => preset.id === provider)?.name ?? provider
  );
}

export function getProviderLogo(provider: string) {
  return provider === "custom" ? "openai" : provider;
}

export function getCapabilitiesFromUserModel(
  model: Pick<
    UserModelConfig,
    "supportsReasoning" | "supportsTools" | "supportsVision"
  >
): ModelCapabilities {
  return {
    reasoning: model.supportsReasoning,
    tools: model.supportsTools,
    vision: model.supportsVision,
  };
}

export function toUserChatModel(model: UserModelConfig): ChatModel {
  return {
    id: getUserModelPublicId(model.id),
    name: model.name,
    provider: getProviderLogo(model.provider),
    description: model.description ?? `Custom model: ${model.modelId}`,
    source: "user",
  };
}
