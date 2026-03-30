"use client";

import { PlusIcon, Trash2Icon } from "lucide-react";
import { useEffect, useState } from "react";
import useSWR, { useSWRConfig } from "swr";
import { toast } from "sonner";
import { fetcher } from "@/lib/utils";
import { providerPresets } from "@/lib/ai/user-models";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { LoaderIcon } from "./icons";

type UserModelConfig = {
  id: string;
  provider: string;
  name: string;
  baseUrl: string;
  modelId: string;
  description: string;
  enabled: boolean;
  supportsTools: boolean;
  supportsVision: boolean;
  supportsReasoning: boolean;
  maskedApiKey: string;
};

type ModelConfigFormState = {
  provider: string;
  name: string;
  baseUrl: string;
  modelId: string;
  apiKey: string;
  description: string;
  enabled: boolean;
  supportsTools: boolean;
  supportsVision: boolean;
  supportsReasoning: boolean;
};

const userModelsKey = `${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/api/user-models`;
const modelsKey = `${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/api/models`;

function getDefaultDraft(): ModelConfigFormState {
  return {
    provider: providerPresets[0].id,
    name: "",
    baseUrl: providerPresets[0].baseUrl,
    modelId: "",
    apiKey: "",
    description: "",
    enabled: true,
    supportsTools: true,
    supportsVision: false,
    supportsReasoning: false,
  };
}

function toFormState(config: UserModelConfig): ModelConfigFormState {
  return {
    provider: config.provider,
    name: config.name,
    baseUrl: config.baseUrl,
    modelId: config.modelId,
    apiKey: "",
    description: config.description,
    enabled: config.enabled,
    supportsTools: config.supportsTools,
    supportsVision: config.supportsVision,
    supportsReasoning: config.supportsReasoning,
  };
}

function getPresetBaseUrl(provider: string) {
  return providerPresets.find((preset) => preset.id === provider)?.baseUrl ?? "";
}

function CapabilityCheckbox({
  checked,
  description,
  label,
  onChange,
}: {
  checked: boolean;
  description: string;
  label: string;
  onChange: (checked: boolean) => void;
}) {
  return (
    <label className="flex items-start gap-2 rounded-xl border border-border/50 bg-muted/20 px-3 py-2">
      <input
        checked={checked}
        className="mt-0.5 size-4 rounded border-border"
        onChange={(event) => onChange(event.target.checked)}
        type="checkbox"
      />
      <span className="space-y-1">
        <span className="block text-sm font-medium">{label}</span>
        <span className="block text-xs text-muted-foreground">
          {description}
        </span>
      </span>
    </label>
  );
}

function ModelConfigFields({
  apiKeyPlaceholder,
  form,
  onChange,
}: {
  apiKeyPlaceholder?: string;
  form: ModelConfigFormState;
  onChange: (next: ModelConfigFormState) => void;
}) {
  return (
    <div className="space-y-4">
      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-2">
          <Label>Provider</Label>
          <Select
            onValueChange={(value) =>
              onChange({
                ...form,
                provider: value,
                baseUrl: getPresetBaseUrl(value) || form.baseUrl,
              })
            }
            value={form.provider}
          >
            <SelectTrigger className="w-full rounded-xl">
              <SelectValue placeholder="Select provider" />
            </SelectTrigger>
            <SelectContent>
              {providerPresets.map((preset) => (
                <SelectItem key={preset.id} value={preset.id}>
                  {preset.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label>Display name</Label>
          <Input
            onChange={(event) =>
              onChange({ ...form, name: event.target.value })
            }
            placeholder="GPT-4o / DeepSeek V3 / My Ollama"
            value={form.name}
          />
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-2">
          <Label>Base URL</Label>
          <Input
            onChange={(event) =>
              onChange({ ...form, baseUrl: event.target.value })
            }
            placeholder="https://api.openai.com/v1"
            value={form.baseUrl}
          />
        </div>
        <div className="space-y-2">
          <Label>Model ID</Label>
          <Input
            onChange={(event) =>
              onChange({ ...form, modelId: event.target.value })
            }
            placeholder="gpt-4o-mini / deepseek-chat / qwen-plus"
            value={form.modelId}
          />
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-2">
          <Label>API Key</Label>
          <Input
            onChange={(event) =>
              onChange({ ...form, apiKey: event.target.value })
            }
            placeholder={apiKeyPlaceholder ?? "sk-..."}
            type="password"
            value={form.apiKey}
          />
        </div>
        <div className="space-y-2">
          <Label>Status</Label>
          <label className="flex h-9 items-center gap-2 rounded-xl border border-border/50 bg-muted/20 px-3 text-sm">
            <input
              checked={form.enabled}
              className="size-4 rounded border-border"
              onChange={(event) =>
                onChange({ ...form, enabled: event.target.checked })
              }
              type="checkbox"
            />
            <span>{form.enabled ? "Enabled" : "Disabled"}</span>
          </label>
        </div>
      </div>

      <div className="space-y-2">
        <Label>Description</Label>
        <Textarea
          onChange={(event) =>
            onChange({ ...form, description: event.target.value })
          }
          placeholder="Optional note shown in the model selector."
          value={form.description}
        />
      </div>

      <div className="grid gap-3 md:grid-cols-3">
        <CapabilityCheckbox
          checked={form.supportsTools}
          description="Allow tool calls such as weather and document actions."
          label="Tools"
          onChange={(checked) =>
            onChange({ ...form, supportsTools: checked })
          }
        />
        <CapabilityCheckbox
          checked={form.supportsVision}
          description="Enable image/file attachment support for this model."
          label="Vision"
          onChange={(checked) =>
            onChange({ ...form, supportsVision: checked })
          }
        />
        <CapabilityCheckbox
          checked={form.supportsReasoning}
          description="Mark the model as a reasoning model for UI hints."
          label="Reasoning"
          onChange={(checked) =>
            onChange({ ...form, supportsReasoning: checked })
          }
        />
      </div>
    </div>
  );
}

function ExistingConfigCard({
  config,
  onChanged,
}: {
  config: UserModelConfig;
  onChanged: () => Promise<void>;
}) {
  const [form, setForm] = useState<ModelConfigFormState>(() => toFormState(config));
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    setForm(toFormState(config));
  }, [config]);

  const handleSave = async () => {
    setIsSaving(true);

    try {
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/api/user-models/${config.id}`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(form),
        }
      );

      if (!response.ok) {
        const body = await response.json();
        throw new Error(body.cause || body.message || "Failed to update provider");
      }

      await onChanged();
      toast.success("Provider updated");
      setForm((current) => ({ ...current, apiKey: "" }));
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to update provider"
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!window.confirm(`Delete provider "${config.name}"?`)) {
      return;
    }

    setIsDeleting(true);

    try {
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/api/user-models/${config.id}`,
        {
          method: "DELETE",
        }
      );

      if (!response.ok) {
        const body = await response.json();
        throw new Error(body.cause || body.message || "Failed to delete provider");
      }

      await onChanged();
      toast.success("Provider deleted");
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to delete provider"
      );
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="space-y-4 rounded-2xl border border-border/60 bg-card/70 p-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold">{config.name}</h3>
          <p className="text-xs text-muted-foreground">
            {config.modelId} · {config.maskedApiKey}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            onClick={handleSave}
            size="sm"
            type="button"
            variant="outline"
          >
            {isSaving ? (
              <span className="animate-spin">
                <LoaderIcon size={16} />
              </span>
            ) : (
              "Save"
            )}
          </Button>
          <Button
            onClick={handleDelete}
            size="icon-sm"
            type="button"
            variant="destructive"
          >
            {isDeleting ? (
              <span className="animate-spin">
                <LoaderIcon size={16} />
              </span>
            ) : (
              <Trash2Icon className="size-4" />
            )}
          </Button>
        </div>
      </div>

      <ModelConfigFields
        apiKeyPlaceholder={`${config.maskedApiKey} (leave blank to keep current key)`}
        form={form}
        onChange={setForm}
      />
    </div>
  );
}

export function ApiSettingsDialog({
  onOpenChange,
  open,
}: {
  onOpenChange: (open: boolean) => void;
  open: boolean;
}) {
  const { mutate: globalMutate } = useSWRConfig();
  const { data, isLoading, mutate } = useSWR<{ configs: UserModelConfig[] }>(
    open ? userModelsKey : null,
    fetcher,
    {
      revalidateOnFocus: false,
    }
  );
  const [draft, setDraft] = useState<ModelConfigFormState>(getDefaultDraft);
  const [isCreating, setIsCreating] = useState(false);

  const refresh = async () => {
    await Promise.all([mutate(), globalMutate(modelsKey)]);
  };

  const handleCreate = async () => {
    setIsCreating(true);

    try {
      const response = await fetch(userModelsKey, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(draft),
      });

      if (!response.ok) {
        const body = await response.json();
        throw new Error(body.cause || body.message || "Failed to add provider");
      }

      await refresh();
      toast.success("Provider added");
      setDraft(getDefaultDraft());
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to add provider"
      );
    } finally {
      setIsCreating(false);
    }
  };

  return (
    <Dialog onOpenChange={onOpenChange} open={open}>
      <DialogContent className="max-h-[85vh] overflow-hidden rounded-3xl sm:max-w-[920px]">
        <DialogHeader>
          <DialogTitle>API Settings</DialogTitle>
          <DialogDescription>
            Add one or more provider/model connections. Keys are encrypted on the
            server and used only for your account.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6 overflow-y-auto pr-1">
          <section className="space-y-3">
            <div>
              <h3 className="text-sm font-semibold">Configured providers</h3>
              <p className="text-xs text-muted-foreground">
                These models will replace the default server-side list for your
                account.
              </p>
            </div>

            {isLoading ? (
              <div className="flex items-center gap-2 rounded-2xl border border-border/60 bg-card/70 p-4 text-sm text-muted-foreground">
                <span className="animate-spin">
                  <LoaderIcon size={16} />
                </span>
                Loading your provider settings...
              </div>
            ) : data?.configs?.length ? (
              <div className="space-y-4">
                {data.configs.map((config) => (
                  <ExistingConfigCard
                    config={config}
                    key={config.id}
                    onChanged={refresh}
                  />
                ))}
              </div>
            ) : (
              <div className="rounded-2xl border border-dashed border-border/70 bg-muted/10 p-4 text-sm text-muted-foreground">
                No providers configured yet. Add your first API provider below.
              </div>
            )}
          </section>

          <section className="space-y-4 rounded-2xl border border-border/60 bg-card/70 p-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-semibold">Add provider</h3>
                <p className="text-xs text-muted-foreground">
                  One entry corresponds to one selectable model in the chat
                  model picker.
                </p>
              </div>
              <Button onClick={handleCreate} size="sm" type="button">
                {isCreating ? (
                  <span className="animate-spin">
                    <LoaderIcon size={16} />
                  </span>
                ) : (
                  <PlusIcon className="size-4" />
                )}
                Add
              </Button>
            </div>

            <ModelConfigFields form={draft} onChange={setDraft} />
          </section>
        </div>
      </DialogContent>
    </Dialog>
  );
}
