"use client";

import { useCallback, useEffect, useState } from "react";
import { apiFetch } from "@/client/lib/api";

type VisionProvider = "openai" | "deepseek" | "google" | "gemini-openai";

interface VisionConfigResponse {
  config: {
    provider: string;
    model: string;
    baseUrl: string;
    maskedApiKey: string;
    isApiKeySet: boolean;
    systemPrompt: string;
    temperature: number;
    maxTokens: number;
    isDbOverride: boolean;
  };
}

interface VisionTestResponse {
  success?: boolean;
  isMock?: boolean;
  latencyMs?: number;
  model?: string;
  provider?: string;
  reply?: string;
}

const PRESETS: Record<VisionProvider, { baseUrl: string; model: string }> = {
  openai: { baseUrl: "https://api.openai.com/v1", model: "gpt-4o-mini" },
  deepseek: { baseUrl: "https://api.deepseek.com", model: "deepseek-flash" },
  google: {
    baseUrl: "https://generativelanguage.googleapis.com/v1beta/interactions",
    model: "gemini-4-hydrogen",
  },
  "gemini-openai": {
    baseUrl: "https://generativelanguage.googleapis.com/v1beta/openai",
    model: "gemini-3.1-flash-lite",
  },
};

const PRESET_BASE_URLS = new Set(
  Object.values(PRESETS).map((p) => p.baseUrl)
);

export default function VisionConfigTab() {
  const [provider, setProvider] = useState<VisionProvider>("openai");
  const [model, setModel] = useState("");
  const [baseUrl, setBaseUrl] = useState("");
  const [apiKeyInput, setApiKeyInput] = useState("");
  const [systemPrompt, setSystemPrompt] = useState("");
  const [temperature, setTemperature] = useState("0.1");
  const [maxTokens, setMaxTokens] = useState("400");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saveStatus, setSaveStatus] = useState("");

  const [testPrompt, setTestPrompt] = useState(
    "Sebutkan satu jenis makanan dan estimasi gizinya."
  );
  const [testImageBase64, setTestImageBase64] = useState("");
  const [testImageName, setTestImageName] = useState("");
  const [testRunning, setTestRunning] = useState(false);
  const [testResult, setTestResult] = useState<VisionTestResponse | null>(null);

  const fetchConfig = useCallback(async () => {
    try {
      const data = await apiFetch<VisionConfigResponse>(
        "/api/admin/vision-config",
        { method: "GET" }
      );
      const c = data.config;
      setProvider((c.provider as VisionProvider) || "openai");
      setModel(c.model);
      setBaseUrl(c.baseUrl);
      setSystemPrompt(c.systemPrompt);
      setTemperature(String(c.temperature));
      setMaxTokens(String(c.maxTokens));
      setApiKeyInput(c.maskedApiKey || "");
    } catch (e) {
      setSaveStatus(e instanceof Error ? e.message : "Gagal memuat konfigurasi.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchConfig();
  }, [fetchConfig]);

  const onProviderChange = (next: VisionProvider) => {
    setProvider(next);
    const preset = PRESETS[next];
    if (!baseUrl || PRESET_BASE_URLS.has(baseUrl)) {
      setBaseUrl(preset.baseUrl);
    }
    if (!model || Object.values(PRESETS).some((p) => p.model === model)) {
      setModel(preset.model);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSaveStatus("");
    try {
      await apiFetch("/api/admin/vision-config", {
        method: "PUT",
        body: JSON.stringify({
          provider,
          model,
          baseUrl: baseUrl || undefined,
          apiKey: apiKeyInput || undefined,
          systemPrompt,
          temperature: Number(temperature),
          maxTokens: Number(maxTokens),
        }),
      });
      setSaveStatus("Konfigurasi tersimpan.");
      setApiKeyInput("");
      fetchConfig();
    } catch (err) {
      setSaveStatus(err instanceof Error ? err.message : "Gagal menyimpan.");
    } finally {
      setSaving(false);
    }
  };

  const handleTestImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) {
      setTestImageBase64("");
      setTestImageName("");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === "string" ? reader.result : "";
      setTestImageBase64(result.replace(/^data:[^;]+;base64,/, ""));
      setTestImageName(file.name);
    };
    reader.readAsDataURL(file);
  };

  const handleTest = async () => {
    setTestRunning(true);
    setTestResult(null);
    try {
      const data = await apiFetch<VisionTestResponse>(
        "/api/admin/vision-config/test",
        {
          method: "POST",
          body: JSON.stringify({
            testPrompt,
            imageBase64: testImageBase64 || undefined,
          }),
        }
      );
      setTestResult(data);
    } catch (err) {
      setTestResult({
        reply: err instanceof Error ? err.message : "Gagal menguji.",
      });
    } finally {
      setTestRunning(false);
    }
  };

  if (loading) {
    return (
      <div className="rounded-xl border border-dashed border-[#CBD5E1] bg-white p-8 text-center">
        <p className="text-xs font-bold text-[#64748B]">Memuat konfigurasi vision...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="border-b border-[#f1f5f9] pb-3">
        <h1 className="text-xl font-black text-[#047857]">Vision — Analisis Foto Makanan</h1>
        <p className="text-xs text-[#64748B] mt-0.5">
          Konfigurasi model vision untuk estimasi gizi dari foto makanan. Mendukung OpenAI, DeepSeek, dan Google Gemini.
        </p>
      </div>

      <form onSubmit={handleSave} className="rounded-xl border border-[#f1f5f9] bg-white p-5 shadow-sm space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-bold text-[#0F172A]">Provider Vision</label>
            <select
              value={provider}
              onChange={(e) => onProviderChange(e.target.value as VisionProvider)}
              className="mt-1 w-full rounded border border-[#CBD5E1] bg-white p-2 text-xs font-bold text-[#047857]"
            >
              <option value="openai">OpenAI</option>
              <option value="deepseek">DeepSeek (deepseek-flash)</option>
              <option value="google">Google Gemini (Interactions)</option>
              <option value="gemini-openai">
                Gemini via OpenAI-compatible (gratis)
              </option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-bold text-[#0F172A]">Nama Model</label>
            <input
              type="text"
              value={model}
              onChange={(e) => setModel(e.target.value)}
              className="mt-1 w-full rounded border border-[#CBD5E1] bg-white p-2 text-xs font-mono"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold text-[#0F172A]">Endpoint (Base URL)</label>
          <input
            type="text"
            value={baseUrl}
            onChange={(e) => setBaseUrl(e.target.value)}
            className="mt-1 w-full rounded border border-[#CBD5E1] bg-white p-2 text-xs font-mono"
          />
          <p className="mt-1 text-[10px] text-[#64748B]">
            DeepSeek &amp; OpenAI memakai format chat/completions; Google memakai endpoint interactions.
          </p>
        </div>

        <div>
          <label className="block text-xs font-bold text-[#0F172A]">API Key</label>
          <input
            type="password"
            value={apiKeyInput}
            onChange={(e) => setApiKeyInput(e.target.value)}
            placeholder="Kosongkan untuk mempertahankan key tersimpan"
            className="mt-1 w-full rounded border border-[#CBD5E1] bg-white p-2 text-xs font-mono"
          />
        </div>

        <div>
          <label className="block text-xs font-bold text-[#0F172A]">Prompt (instruksi output)</label>
          <textarea
            rows={5}
            value={systemPrompt}
            onChange={(e) => setSystemPrompt(e.target.value)}
            className="mt-1 w-full rounded border border-[#CBD5E1] bg-white p-2 text-xs font-mono leading-relaxed"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-bold text-[#0F172A]">Temperature</label>
            <input
              type="number"
              step="0.1"
              min="0"
              max="2"
              value={temperature}
              onChange={(e) => setTemperature(e.target.value)}
              className="mt-1 w-full rounded border border-[#CBD5E1] bg-white p-2 text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-[#0F172A]">Max Tokens</label>
            <input
              type="number"
              min="50"
              max="4000"
              value={maxTokens}
              onChange={(e) => setMaxTokens(e.target.value)}
              className="mt-1 w-full rounded border border-[#CBD5E1] bg-white p-2 text-xs"
            />
          </div>
        </div>

        <div className="flex items-center justify-between border-t border-[#F1F5F9] pt-3">
          {saveStatus && <span className="text-xs font-bold text-emerald-700">{saveStatus}</span>}
          <button
            type="submit"
            disabled={saving}
            className="ml-auto rounded bg-[#047857] px-5 py-2 text-xs font-bold text-white hover:bg-[#059669]"
          >
            {saving ? "Menyimpan..." : "Simpan Konfigurasi"}
          </button>
        </div>
      </form>

      <div className="rounded-xl border border-[#f1f5f9] bg-white p-5 shadow-sm space-y-3">
        <h3 className="text-sm font-black text-[#047857]">Uji Vision</h3>
        <p className="text-[10px] text-[#64748B]">
          Tanpa gambar = uji koneksi teks. Dengan gambar = uji analisis foto makanan
          (hasil JSON nutrisi).
        </p>
        <div className="flex gap-2">
          <input
            type="text"
            value={testPrompt}
            onChange={(e) => setTestPrompt(e.target.value)}
            className="flex-1 rounded border border-[#CBD5E1] bg-white p-2 text-xs"
          />
          <button
            type="button"
            onClick={handleTest}
            disabled={testRunning}
            className="rounded bg-[#144E83] px-4 py-2 text-xs font-bold text-white hover:bg-[#00335E]"
          >
            {testRunning ? "Menguji..." : "Kirim Uji"}
          </button>
        </div>

        <div>
          <label className="block text-xs font-bold text-[#0F172A]">
            Gambar uji (opsional)
          </label>
          <input
            type="file"
            accept="image/*"
            onChange={handleTestImageChange}
            className="mt-1 w-full rounded border border-[#CBD5E1] bg-white p-2 text-xs"
          />
          {testImageName && (
            <p className="mt-1 text-[10px] text-[#64748B]">
              Dipilih: {testImageName}{" "}
              <button
                type="button"
                onClick={() => {
                  setTestImageBase64("");
                  setTestImageName("");
                }}
                className="font-bold text-rose-600 hover:underline"
              >
                hapus
              </button>
            </p>
          )}
        </div>

        {testResult && (
          <div className="rounded bg-[#f8fafc] p-3 text-xs border border-[#E9ECEF]">
            {testResult.reply && <p className="font-medium text-[#0F172A] whitespace-pre-wrap">{testResult.reply}</p>}
            {typeof testResult.latencyMs === "number" && (
              <p className="mt-1 text-[10px] text-[#64748B] font-mono">
                Latensi: {testResult.latencyMs}ms ({testResult.isMock ? "Mocked" : "Live API"})
                {testResult.model ? ` · ${testResult.model}` : ""}
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
