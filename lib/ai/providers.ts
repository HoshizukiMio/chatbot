import { customProvider, gateway } from "ai";
import { createOpenAI } from "@ai-sdk/openai";
import {
  DEFAULT_CHAT_MODEL,
  chatModels,
  type ChatModel,
  type ModelCapabilities,
} from "./models";
import {
  getCapabilitiesFromUserModel,
  getUserModelPublicId,
  parseUserModelPublicId,
} from "./user-models";
import { isTestEnvironment } from "../constants";
import {
  getEnabledUserModelConfigsByUserId,
  getUserModelConfigById,
} from "../db/queries";
import type { UserModelConfig } from "../db/schema";
import { decryptSecret } from "../crypto";

export const myProvider = isTestEnvironment
  ? (() => {
      const { chatModel, titleModel } = require("./models.mock");
      return customProvider({
        languageModels: {
          "chat-model": chatModel,
          "title-model": titleModel,
        },
      });
    })()
  : null;

type ResolvedLanguageModel = {
  capabilities: ModelCapabilities;
  model: ReturnType<typeof gateway.languageModel>;
  modelId: string;
  modelRecord?: ChatModel;
  source: "curated" | "user" | "test";
  supportsTools: boolean;
};

function createUserLanguageModel(config: UserModelConfig) {
  const provider = createOpenAI({
    apiKey: decryptSecret(config.apiKey),
    baseURL: config.baseUrl,
    name: config.provider === "custom" ? "openai" : config.provider,
  });

  return provider(config.modelId);
}

function getCuratedCapabilities(modelId: string) {
  const model = chatModels.find((item) => item.id === modelId);
  return {
    reasoning: Boolean(model?.reasoningEffort && model.reasoningEffort !== "none"),
    tools: true,
    vision: /vision|image/i.test(model?.description ?? ""),
  };
}

export async function resolveLanguageModel(
  modelId: string,
  userId?: string
): Promise<ResolvedLanguageModel> {
  if (isTestEnvironment && myProvider) {
    return {
      capabilities: { reasoning: false, tools: true, vision: false },
      model: myProvider.languageModel(modelId),
      modelId,
      source: "test",
      supportsTools: true,
    };
  }

  if (userId) {
    const userModelId = parseUserModelPublicId(modelId);
    const userConfigs = await getEnabledUserModelConfigsByUserId({ userId });

    if (userModelId) {
      const config = await getUserModelConfigById({ id: userModelId, userId });

      if (config?.enabled) {
        const capabilities = getCapabilitiesFromUserModel(config);
        return {
          capabilities,
          model: createUserLanguageModel(config),
          modelId: modelId,
          source: "user",
          supportsTools: capabilities.tools,
        };
      }
    }

    const [firstUserConfig] = userConfigs;
    if (firstUserConfig) {
      const capabilities = getCapabilitiesFromUserModel(firstUserConfig);
      return {
        capabilities,
        model: createUserLanguageModel(firstUserConfig),
        modelId: getUserModelPublicId(firstUserConfig.id),
        source: "user",
        supportsTools: capabilities.tools,
      };
    }
  }

  const fallbackModelId =
    chatModels.find((model) => model.id === modelId)?.id ?? DEFAULT_CHAT_MODEL;

  return {
    capabilities: getCuratedCapabilities(fallbackModelId),
    model: gateway.languageModel(fallbackModelId),
    modelId: fallbackModelId,
    modelRecord: chatModels.find((model) => model.id === fallbackModelId),
    source: "curated",
    supportsTools: true,
  };
}

export async function getLanguageModel(modelId: string, userId?: string) {
  const resolved = await resolveLanguageModel(modelId, userId);
  return resolved.model;
}

export function getTitleModel() {
  if (isTestEnvironment && myProvider) {
    return myProvider.languageModel("title-model");
  }
  return gateway.languageModel("mistral/mistral-small");
}
