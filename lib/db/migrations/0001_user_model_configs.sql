CREATE TABLE IF NOT EXISTS "UserModelConfig" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "userId" uuid NOT NULL REFERENCES "User"("id"),
  "provider" varchar(64) NOT NULL,
  "name" text NOT NULL,
  "baseUrl" text NOT NULL,
  "modelId" text NOT NULL,
  "apiKey" text NOT NULL,
  "description" text,
  "supportsTools" boolean NOT NULL DEFAULT true,
  "supportsVision" boolean NOT NULL DEFAULT false,
  "supportsReasoning" boolean NOT NULL DEFAULT false,
  "enabled" boolean NOT NULL DEFAULT true,
  "createdAt" timestamp DEFAULT now() NOT NULL,
  "updatedAt" timestamp DEFAULT now() NOT NULL
);
