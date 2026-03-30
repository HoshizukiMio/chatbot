import { z } from "zod";
import { auth } from "@/app/(auth)/auth";
import { getCapabilitiesFromUserModel, getMaskedSecret } from "@/lib/ai/user-models";
import { decryptSecret, encryptSecret } from "@/lib/crypto";
import {
  createUserModelConfig,
  getUserModelConfigsByUserId,
} from "@/lib/db/queries";
import { ChatbotError } from "@/lib/errors";

const createUserModelSchema = z.object({
  provider: z.string().trim().min(1).max(64),
  name: z.string().trim().min(1).max(120),
  baseUrl: z.string().trim().url(),
  modelId: z.string().trim().min(1).max(256),
  apiKey: z.string().trim().min(1).max(4096),
  description: z.string().trim().max(512).optional().or(z.literal("")),
  enabled: z.boolean().optional().default(true),
  supportsTools: z.boolean().optional().default(true),
  supportsVision: z.boolean().optional().default(false),
  supportsReasoning: z.boolean().optional().default(false),
});

function serializeConfig(config: Awaited<ReturnType<typeof getUserModelConfigsByUserId>>[number]) {
  return {
    id: config.id,
    provider: config.provider,
    name: config.name,
    baseUrl: config.baseUrl,
    modelId: config.modelId,
    description: config.description ?? "",
    enabled: config.enabled,
    supportsTools: config.supportsTools,
    supportsVision: config.supportsVision,
    supportsReasoning: config.supportsReasoning,
    hasApiKey: true,
    maskedApiKey: getMaskedSecret(decryptSecret(config.apiKey)),
    capabilities: getCapabilitiesFromUserModel(config),
    createdAt: config.createdAt,
    updatedAt: config.updatedAt,
  };
}

export async function GET() {
  const session = await auth();

  if (!session?.user?.id) {
    return new ChatbotError("unauthorized:models").toResponse();
  }

  const configs = await getUserModelConfigsByUserId({ userId: session.user.id });

  return Response.json({ configs: configs.map(serializeConfig) }, {
    headers: {
      "Cache-Control": "private, no-store, max-age=0",
    },
  });
}

export async function POST(request: Request) {
  const session = await auth();

  if (!session?.user?.id) {
    return new ChatbotError("unauthorized:models").toResponse();
  }

  try {
    const input = createUserModelSchema.parse(await request.json());

    const created = await createUserModelConfig({
      userId: session.user.id,
      provider: input.provider,
      name: input.name,
      baseUrl: input.baseUrl,
      modelId: input.modelId,
      apiKey: encryptSecret(input.apiKey),
      description: input.description || null,
      enabled: input.enabled,
      supportsTools: input.supportsTools,
      supportsVision: input.supportsVision,
      supportsReasoning: input.supportsReasoning,
    });

    return Response.json({ config: serializeConfig(created) }, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return new ChatbotError("bad_request:api", error.issues[0]?.message).toResponse();
    }

    if (error instanceof ChatbotError) {
      return error.toResponse();
    }

    throw error;
  }
}
