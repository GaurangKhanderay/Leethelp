// Enhanced background script for multi-user backend integration
const GEMINI_MODEL = "gemini-1.5-flash";
const GEMINI_API_URL = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`;

const MODEL_CANDIDATES = [
  { apiVersion: "v1beta", model: "gemini-1.5-flash" },
  { apiVersion: "v1", model: "gemini-1.5-flash" },
  { apiVersion: "v1", model: "gemini-1.5-flash-latest" },
  { apiVersion: "v1beta", model: "gemini-pro" },
  { apiVersion: "v1", model: "gemini-pro" }
];

const SYSTEM_PREAMBLE = "You are a precise algorithm tutor. Return STRICT JSON only. No markdown, no code fences, no backticks, no extra commentary.";

function buildGeminiUrl(apiVersion, model){
  return `https://generativelanguage.googleapis.com/${apiVersion}/models/${model}:generateContent`;
}

async function callGeminiOnce({ apiKey, prompt, apiVersion, model }){
  const url = `${buildGeminiUrl(apiVersion, model)}?key=${apiKey}`;
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [
        { role: "user", parts: [{ text: SYSTEM_PREAMBLE + "\n\n" + prompt }] }
      ]
    })
  });
  return res;
}

async function listModels(apiKey){
  const url = `https://generativelanguage.googleapis.com/v1beta/models?key=${apiKey}`;
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`ListModels failed: ${res.status}`);
  }
  return res.json();
}

function pickBestModel(models){
  if (!Array.isArray(models)) return null;
  const supported = models.filter(m => Array.isArray(m.supportedGenerationMethods) && m.supportedGenerationMethods.includes("generateContent"));
  if (supported.length === 0) return null;
  supported.sort((a,b)=>{
    const score = (name)=>{
      let s = 0;
      if (/1\.5/.test(name)) s += 3;
      if (/flash/.test(name)) s += 2;
      if (/pro/.test(name)) s += 1;
      return s;
    };
    return score(b.name) - score(a.name);
  });
  return supported[0];
}

async function fetchHintsWithGemini(prompt, apiKey) {
  if (!apiKey) {
    return { error: "Missing Gemini API key. Set it in Options." };
  }
  let lastErrorDetail = "";
  for (const candidate of MODEL_CANDIDATES) {
    try {
      const res = await callGeminiOnce({ apiKey, prompt, apiVersion: candidate.apiVersion, model: candidate.model });
      if (res.ok) {
        const data = await res.json();
        const text = data?.candidates?.[0]?.content?.parts?.map(p => p.text).join("\n") || "";
        return { text, model: candidate.model, apiVersion: candidate.apiVersion };
      } else {
        const detail = await res.text().catch(() => "");
        lastErrorDetail = `Gemini API error: ${res.status} (${candidate.apiVersion}/${candidate.model})${detail ? ` - ${detail}` : ""}`;
        if (res.status !== 404) return { error: lastErrorDetail };
      }
    } catch (err) {
      lastErrorDetail = `Network error (${candidate.apiVersion}/${candidate.model}): ${String(err)}`;
    }
  }
  try {
    const data = await listModels(apiKey);
    const best = pickBestModel(data?.models);
    if (!best || !best.name) {
      return { error: lastErrorDetail || "No suitable Gemini model found for generateContent." };
    }
    const modelName = best.name.replace(/^models\//, "");
    const res = await callGeminiOnce({ apiKey, prompt, apiVersion: "v1beta", model: modelName });
    if (!res.ok) {
      const detail = await res.text().catch(()=>"");
      return { error: `Gemini API error: ${res.status} (v1beta/${modelName})${detail ? ` - ${detail}` : ""}` };
    }
    const out = await res.json();
    const text = out?.candidates?.[0]?.content?.parts?.map(p => p.text).join("\n") || "";
    return { text, model: modelName, apiVersion: "v1beta" };
  } catch (err) {
    return { error: lastErrorDetail || `Discovery error: ${String(err)}` };
  }
}

// Backend integration
async function sendEventToBackend({ problemSlug, eventType, metadata = {} }) {
  const { leethelp_token: token, backend_url: backendUrl } = await chrome.storage.local.get(["leethelp_token", "backend_url"]);
  if (!token || !backendUrl) {
    console.log("No backend token or URL configured");
    return { error: "Not connected to backend" };
  }

  try {
    const response = await fetch(`${backendUrl}/api/events`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${token}`
      },
      body: JSON.stringify({
        problemSlug,
        eventType,
        metadata: { ...metadata, source: "extension" }
      })
    });

    if (!response.ok) {
      const errorText = await response.text();
      return { error: `Backend error: ${response.status} - ${errorText}` };
    }

    return await response.json();
  } catch (error) {
    return { error: `Network error: ${error.message}` };
  }
}

// Event queue for offline support
async function queueEvent(event) {
  const { events_queue: queue = [] } = await chrome.storage.local.get(["events_queue"]);
  queue.push({ ...event, timestamp: Date.now() });
  await chrome.storage.local.set({ events_queue: queue.slice(-50) }); // Keep last 50 events
}

async function flushEventQueue() {
  const { events_queue: queue = [] } = await chrome.storage.local.get(["events_queue"]);
  if (queue.length === 0) return;

  const { leethelp_token: token, backend_url: backendUrl } = await chrome.storage.local.get(["leethelp_token", "backend_url"]);
  if (!token || !backendUrl) return;

  const successful = [];
  for (const event of queue) {
    const result = await sendEventToBackend(event);
    if (!result.error) {
      successful.push(event);
    }
  }

  // Remove successful events from queue
  const remaining = queue.filter(e => !successful.some(s => s.timestamp === e.timestamp));
  await chrome.storage.local.set({ events_queue: remaining });
}

// Message handlers
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message?.type === "LEETHELP_FETCH_HINTS") {
    chrome.storage.sync.get(["geminiApiKey"], async (cfg) => {
      const apiKey = cfg?.geminiApiKey;
      const prompt = message.payload?.prompt || "";
      const result = await fetchHintsWithGemini(prompt, apiKey);
      sendResponse(result);
    });
    return true;
  }

  if (message?.type === "LEETHELP_UPDATE_PROGRESS") {
    const { action, id, title } = message.payload;
    const problemSlug = extractProblemSlug(id);
    
    // Send to backend
    const backendResult = await sendEventToBackend({
      problemSlug,
      eventType: action,
      metadata: { title, url: id }
    });

    // Also update local storage for backward compatibility
    chrome.storage.sync.get(["progressByProblem", "progressTotals"], (res) => {
      const by = res.progressByProblem || {};
      const totals = res.progressTotals || { attempted: 0, solved: 0 };
      
      if (!by[id]) by[id] = { id, title, attempted: 0, solved: 0, lastUpdated: Date.now() };
      if (action === "attempt") { by[id].attempted += 1; totals.attempted += 1; }
      if (action === "solve") { by[id].solved += 1; totals.solved += 1; }
      by[id].lastUpdated = Date.now();
      
      chrome.storage.sync.set({ progressByProblem: by, progressTotals: totals });
    });

    sendResponse({ ok: true, backend: backendResult });
    return true;
  }

  if (message?.type === "LEETHELP_EXPORT_PROGRESS") {
    chrome.storage.sync.get(["progressByProblem", "progressTotals"], (res) => {
      const data = {
        version: 1,
        exportedAt: new Date().toISOString(),
        progressByProblem: res.progressByProblem || {},
        progressTotals: res.progressTotals || { attempted: 0, solved: 0 }
      };
      sendResponse(data);
    });
    return true;
  }

  if (message?.type === "LEETHELP_CONNECT_BACKEND") {
    const { token, backendUrl } = message.payload;
    await chrome.storage.local.set({ leethelp_token: token, backend_url: backendUrl });
    
    // Flush any queued events
    await flushEventQueue();
    
    sendResponse({ ok: true });
    return true;
  }
});

function extractProblemSlug(url) {
  const match = url.match(/leetcode\.com\/problems\/([^\/]+)/);
  return match ? match[1] : "unknown";
}

// Flush queue on startup
chrome.runtime.onStartup.addListener(() => {
  flushEventQueue();
});

// Periodic queue flush
setInterval(flushEventQueue, 30000); // Every 30 seconds
