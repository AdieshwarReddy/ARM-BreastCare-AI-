const API_URL =
  import.meta.env.VITE_API_URL ||
  (typeof window !== "undefined" && window.location.hostname !== "localhost" && window.location.hostname !== "127.0.0.1"
    ? ""
    : "http://127.0.0.1:8000");

export const api = {
  async predict(features) {
    const res = await fetch(`${API_URL}/api/predict`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(features)
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({ detail: res.statusText }));
      throw new Error(err.detail || "Prediction request failed");
    }
    return res.json();
  },

  async getModelInfo() {
    const res = await fetch(`${API_URL}/api/model-info`);
    if (!res.ok) throw new Error("Failed to fetch model info");
    return res.json();
  },

  async getSampleData() {
    const res = await fetch(`${API_URL}/api/sample-data`);
    if (!res.ok) throw new Error("Failed to fetch sample data");
    return res.json();
  },

  async getHealth() {
    const res = await fetch(`${API_URL}/health`);
    if (!res.ok) throw new Error("Backend is not reachable");
    return res.json();
  },

  async getPredictions(limit = 50) {
    const res = await fetch(`${API_URL}/api/predictions?limit=${limit}`);
    if (!res.ok) throw new Error("Failed to fetch predictions history");
    return res.json();
  },

  async deletePrediction(id) {
    const res = await fetch(`${API_URL}/api/predictions/${id}`, {
      method: "DELETE"
    });
    if (!res.ok) throw new Error("Failed to delete prediction record");
    return res.json();
  }
};
