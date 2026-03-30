import { auth } from "@/app/(auth)/auth";
import {
  chatModels,
  getAllGatewayModels,
  getCapabilities,
  isDemo,
} from "@/lib/ai/models";
import { getEnabledUserModelConfigsByUserId } from "@/lib/db/queries";
import {
  getCapabilitiesFromUserModel,
  toUserChatModel,
} from "@/lib/ai/user-models";

export async function GET() {
  const session = await auth();
  const headers = {
    "Cache-Control": "private, no-store, max-age=0",
  };

  if (session?.user?.id) {
    const userModels = await getEnabledUserModelConfigsByUserId({
      userId: session.user.id,
    });

    if (userModels.length > 0) {
      const models = userModels.map(toUserChatModel);
      const capabilities = Object.fromEntries(
        userModels.map((model) => [
          toUserChatModel(model).id,
          getCapabilitiesFromUserModel(model),
        ])
      );

      return Response.json({ capabilities, models }, { headers });
    }
  }

  const curatedCapabilities = await getCapabilities();

  if (isDemo) {
    const models = (await getAllGatewayModels()).map((model) => ({
      ...model,
      source: "gateway" as const,
    }));
    const capabilities = Object.fromEntries(
      models.map((m) => [m.id, curatedCapabilities[m.id] ?? m.capabilities])
    );

    return Response.json({ capabilities, models }, { headers });
  }

  return Response.json(
    {
      capabilities: curatedCapabilities,
      models: chatModels.map((model) => ({ ...model, source: "curated" })),
    },
    { headers }
  );
}
