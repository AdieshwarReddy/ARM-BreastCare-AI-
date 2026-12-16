const API_URL =
  import.meta.env.VITE_API_URL ||
  (typeof window !== "undefined" &&
  window.location.hostname !== "localhost" &&
  window.location.hostname !== "127.0.0.1"
    ? ""
    : "http://127.0.0.1:8000");

async function parseJsonOrThrow(res, fallbackMsg) {
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: res.statusText }));
    const msg = typeof err.detail === "string" ? err.detail : JSON.stringify(err.detail || fallbackMsg);
    throw new Error(msg || fallbackMsg);
  }
  return res.json();
}

export const api = {
  baseUrl: API_URL,

  async getHealth() {
    const res = await fetch(`${API_URL}/health`);
    return parseJsonOrThrow(res, "Backend is not reachable");
  },

  async getReady() {
    const res = await fetch(`${API_URL}/api/ready`);
    return parseJsonOrThrow(res, "Backend models not ready");
  },

  async getModels() {
    const res = await fetch(`${API_URL}/api/models`);
    return parseJsonOrThrow(res, "Failed to fetch models");
  },

  async getModelInfo() {
    const res = await fetch(`${API_URL}/api/model/info`);
    return parseJsonOrThrow(res, "Failed to fetch model info");
  },

  async getMetrics() {
    const res = await fetch(`${API_URL}/api/metrics`);
    return parseJsonOrThrow(res, "Failed to fetch evaluation metrics");
  },

  async getDataset() {
    const res = await fetch(`${API_URL}/api/dataset`);
    return parseJsonOrThrow(res, "Failed to fetch dataset summary");
  },

  async getSamples({ split = "all", label = "all", limit = 100, offset = 0 } = {}) {
    const params = new URLSearchParams({ split, label, limit: String(limit), offset: String(offset) });
    const res = await fetch(`${API_URL}/api/samples?${params.toString()}`);
    return parseJsonOrThrow(res, "Failed to fetch public samples");
  },

  async getSampleData() {
    const res = await fetch(`${API_URL}/api/sample-data`);
    return parseJsonOrThrow(res, "Failed to fetch sample data");
  },

  async predict(features, { modelKey = null, saveHistory = true } = {}) {
    const params = new URLSearchParams({ save_history: String(saveHistory) });
    if (modelKey) params.set("model_key", modelKey);
    const res = await fetch(`${API_URL}/api/predict?${params.toString()}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(features),
    });
    return parseJsonOrThrow(res, "Classification request failed");
  },

  async explain(features, { modelKey = null, topK = 30 } = {}) {
    const res = await fetch(`${API_URL}/api/explain`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...features, model_key: modelKey, top_k: topK }),
    });
    return parseJsonOrThrow(res, "Explainability calculation failed");
  },

  getBatchTemplateUrl() {
    return `${API_URL}/api/batch-template`;
  },

  async batchPredict(file, modelKey = null) {
    const form = new FormData();
    form.append("file", file);
    if (modelKey) form.append("model_key", modelKey);
    const res = await fetch(`${API_URL}/api/batch-predict`, {
      method: "POST",
      body: form,
    });
    return parseJsonOrThrow(res, "Batch CSV classification failed");
  },

  async downloadReport(payload) {
    const res = await fetch(`${API_URL}/api/report`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({ detail: res.statusText }));
      throw new Error(err.detail || "Report generation failed");
    }
    const blob = await res.blob();
    const disposition = res.headers.get("Content-Disposition") || "";
    const match = disposition.match(/filename="?([^"]+)"?/);
    const filename = match ? match[1] : `arm_breastcare_report.${payload.format || "pdf"}`;
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.URL.revokeObjectURL(url);
  },

  async getPredictions({ limit = 50, offset = 0, prediction = "", model = "", search = "", sort = "newest" } = {}) {
    const params = new URLSearchParams({ limit: String(limit), offset: String(offset), sort });
    if (prediction) params.set("prediction", prediction);
    if (model) params.set("model", model);
    if (search) params.set("search", search);
    const res = await fetch(`${API_URL}/api/predictions?${params.toString()}`);
    return parseJsonOrThrow(res, "Failed to fetch research history");
  },

  getPredictionsExportUrl() {
    return `${API_URL}/api/predictions/export`;
  },

  async deletePrediction(id) {
    const res = await fetch(`${API_URL}/api/predictions/${id}`, { method: "DELETE" });
    return parseJsonOrThrow(res, "Failed to delete record");
  },

  async deleteAllPredictions() {
    const res = await fetch(`${API_URL}/api/predictions`, { method: "DELETE" });
    return parseJsonOrThrow(res, "Failed to clear research history");
  },
};
