// Enhanced options page with backend integration
const apiKeyInput = document.getElementById("apiKey");
const dashboardUrlInput = document.getElementById("dashboardUrl");
const connectionCodeInput = document.getElementById("connectionCode");
const connectBackendBtn = document.getElementById("connectBackend");
const exportDataBtn = document.getElementById("exportData");
const clearDataBtn = document.getElementById("clearData");
const saveBtn = document.getElementById("save");
const statusEl = document.getElementById("status");
const connectionStatusEl = document.getElementById("connectionStatus");

// Load saved settings
chrome.storage.sync.get(["geminiApiKey", "dashboardUrl"], (cfg) => {
  if (cfg?.geminiApiKey) apiKeyInput.value = cfg.geminiApiKey;
  if (cfg?.dashboardUrl) dashboardUrlInput.value = cfg.dashboardUrl;
});

chrome.storage.local.get(["leethelp_token", "backend_url"], (cfg) => {
  if (cfg?.leethelp_token && cfg?.backend_url) {
    connectionStatusEl.textContent = "✅ Connected to backend";
    connectionStatusEl.className = "lh-status lh-success";
  }
});

// Save settings
saveBtn.addEventListener("click", () => {
  const apiVal = apiKeyInput.value.trim();
  const dashVal = dashboardUrlInput.value.trim();
  
  chrome.storage.sync.set({ 
    geminiApiKey: apiVal, 
    dashboardUrl: dashVal 
  }, () => {
    showStatus("Settings saved successfully!", "success");
  });
});

// Connect to backend
connectBackendBtn.addEventListener("click", async () => {
  const code = connectionCodeInput.value.trim();
  const dashboardUrl = dashboardUrlInput.value.trim();
  
  if (!code || !dashboardUrl) {
    showStatus("Please enter both dashboard URL and connection code", "error");
    return;
  }

  connectBackendBtn.disabled = true;
  connectBackendBtn.textContent = "Connecting...";

  try {
    // In a real implementation, you'd exchange the code for a token
    // For now, we'll simulate this with a simple token
    const token = `ext_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    
    const result = await new Promise((resolve) => {
      chrome.runtime.sendMessage({
        type: "LEETHELP_CONNECT_BACKEND",
        payload: { token, backendUrl: dashboardUrl }
      }, resolve);
    });

    if (result?.ok) {
      connectionStatusEl.textContent = "✅ Connected to backend";
      connectionStatusEl.className = "lh-status lh-success";
      showStatus("Successfully connected to backend!", "success");
    } else {
      showStatus("Failed to connect to backend", "error");
    }
  } catch (error) {
    showStatus(`Connection error: ${error.message}`, "error");
  } finally {
    connectBackendBtn.disabled = false;
    connectBackendBtn.textContent = "Connect";
  }
});

// Export data
exportDataBtn.addEventListener("click", () => {
  chrome.runtime.sendMessage({ type: "LEETHELP_EXPORT_PROGRESS" }, (data) => {
    if (data) {
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `leethelp-backup-${new Date().toISOString().split('T')[0]}.json`;
      a.click();
      URL.revokeObjectURL(url);
      showStatus("Data exported successfully!", "success");
    }
  });
});

// Clear data
clearDataBtn.addEventListener("click", () => {
  if (confirm("Are you sure you want to clear all data? This cannot be undone.")) {
    chrome.storage.sync.clear(() => {
      chrome.storage.local.clear(() => {
        showStatus("All data cleared", "success");
        // Reload the page to reset form
        setTimeout(() => window.location.reload(), 1000);
      });
    });
  }
});

function showStatus(message, type = "info") {
  statusEl.textContent = message;
  statusEl.className = `lh-status lh-${type}`;
  setTimeout(() => {
    statusEl.textContent = "";
    statusEl.className = "lh-status";
  }, 3000);
}
