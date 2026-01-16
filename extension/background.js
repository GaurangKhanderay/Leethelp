const SYSTEM_PREAMBLE = "You are a precise algorithm tutor. Return STRICT JSON only. No markdown, no code fences, no backticks, no extra commentary.";

const MODEL_CANDIDATES = [
	{ apiVersion: "v1beta", model: "gemini-1.5-flash" },
	{ apiVersion: "v1", model: "gemini-1.5-flash" },
	{ apiVersion: "v1", model: "gemini-1.5-flash-latest" },
	{ apiVersion: "v1beta", model: "gemini-pro" },
	{ apiVersion: "v1", model: "gemini-pro" }
];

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

function updateProgress({ action, id, title }){
	return new Promise((resolve)=>{
		chrome.storage.sync.get(["progressByProblem","progressTotals"], (res)=>{
			const by = res.progressByProblem || {};
			const totals = res.progressTotals || { attempted:0, solved:0 };
			const now = Date.now();
			if (!by[id]) by[id] = { id, title, attempted:0, solved:0, lastUpdated: now };
			if (action === "attempt") { by[id].attempted += 1; totals.attempted += 1; }
			if (action === "solve")   { by[id].solved += 1; totals.solved += 1; }
			by[id].lastUpdated = now;
			chrome.storage.sync.set({ progressByProblem: by, progressTotals: totals }, ()=>{
				resolve({ ok:true, by, totals });
			});
		});
	});
}

function exportProgress(){
	return new Promise((resolve)=>{
		chrome.storage.sync.get(["progressByProblem","progressTotals"], (res)=>{
			resolve({
				version: 1,
				exportedAt: new Date().toISOString(),
				progressByProblem: res.progressByProblem || {},
				progressTotals: res.progressTotals || { attempted:0, solved:0 }
			});
		});
	});
}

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
		updateProgress(message.payload).then(sendResponse);
		return true;
	}
	if (message?.type === "LEETHELP_EXPORT_PROGRESS") {
		exportProgress().then(sendResponse);
		return true;
	}
});
