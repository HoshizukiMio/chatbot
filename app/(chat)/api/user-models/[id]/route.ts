import { z } from "zod";
import { auth } from "@/app/(auth)/auth";
import { getCapabilitiesFromUserModel, getMaskedSecret } from "@/lib/ai/user-models";
import { decryptSecret, encryptSecret } from "@/lib/crypto";
import {
  deleteUserModelConfigById,
  getUserModelConfigById,
  updateUserModelConfigById,
} from "@/lib/db/queries";
import { ChatbotError } from "@/lib/errors";

const updateUserModelSchema = z.object({
  provider: z.string().trim().min(1).max(64),
  name: z.string().trim().min(1).max(120),
  baseUrl: z.string().trim().url(),
  modelId: z.string().trim().min(1).max(256),
  apiKey: z.string().trim().max(4096).optional(),
  description: z.string().trim().max(512).optional().or(z.literal("")),
  enabled: z.boolean(),
  supportsTools: z.boolean(),
  supportsVision: z.boolean(),
  supportsReasoning: z.boolean(),
});

function serializeConfig(config: NonNullable<Awaited<ReturnType<typeof getUserModelConfigById>>>) {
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

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();

  if (!session?.user?.id) {
    return new ChatbotError("unauthorized:models").toResponse();
  }

  try {
    const { id } = await params;
    const input = updateUserModelSchema.parse(await request.json());

    const updated = await updateUserModelConfigById({
      id,
      userId: session.user.id,
      values: {
        provider: input.provider,
        name: input.name,
        baseUrl: input.baseUrl,
        modelId: input.modelId,
        ...(input.apiKey
          ? {
              apiKey: encryptSecret(input.apiKey),
            }
          : {}),
        description: input.description || null,
        enabled: input.enabled,
        supportsTools: input.supportsTools,
        supportsVision: input.supportsVision,
        supportsReasoning: input.supportsReasoning,
      },
    });

    if (!updated) {
      return new ChatbotError("not_found:models").toResponse();
    }

    return Response.json({ config: serializeConfig(updated) });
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

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();

  if (!session?.user?.id) {
    return new ChatbotError("unauthorized:models").toResponse();
  }

  const { id } = await params;
  const deleted = await deleteUserModelConfigById({
    id,
    userId: session.user.id,
  });

  if (!deleted) {
    return new ChatbotError("not_found:models").toResponse();
  }

  return Response.json({ ok: true });
}
