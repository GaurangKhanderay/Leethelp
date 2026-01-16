const apiKeyInput = document.getElementById("apiKey");
const dashboardUrlInput = document.getElementById("dashboardUrl");
const statusEl = document.getElementById("status");

chrome.storage.sync.get(["geminiApiKey","dashboardUrl"], (cfg) => {
	if (cfg?.geminiApiKey) apiKeyInput.value = cfg.geminiApiKey;
	if (cfg?.dashboardUrl) dashboardUrlInput.value = cfg.dashboardUrl;
});

document.getElementById("save").addEventListener("click", () => {
	const apiVal = apiKeyInput.value.trim();
	const dashVal = dashboardUrlInput.value.trim();
	chrome.storage.sync.set({ geminiApiKey: apiVal, dashboardUrl: dashVal }, () => {
		statusEl.textContent = "Saved.";
		setTimeout(() => (statusEl.textContent = ""), 1200);
	});
});
