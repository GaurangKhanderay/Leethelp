function renderStats(totals) {
	const el = document.getElementById("stats");
	const attempted = totals?.attempted || 0;
	const solved = totals?.solved || 0;
	el.textContent = `Attempted: ${attempted} • Solved: ${solved}`;
}

function loadTotals(){
	chrome.storage.sync.get(["progressTotals"], (res) => {
		renderStats(res.progressTotals || {});
	});
}

function download(filename, data){
	const blob = new Blob([data], { type: "application/json" });
	const url = URL.createObjectURL(blob);
	const a = document.createElement("a");
	a.href = url; a.download = filename; a.click();
	URL.revokeObjectURL(url);
}

chrome.storage.onChanged.addListener((changes, area)=>{
	if (area === "sync" && changes.progressTotals) loadTotals();
});

loadTotals();

document.getElementById("openOptions").addEventListener("click", (e) => {
	e.preventDefault();
	chrome.runtime.openOptionsPage();
});

document.getElementById("exportJson")?.addEventListener("click", (e)=>{
	e.preventDefault();
	chrome.runtime.sendMessage({ type: "LEETHELP_EXPORT_PROGRESS" }, (data)=>{
		if (!data) return;
		download(`leethelp-progress-${Date.now()}.json`, JSON.stringify(data, null, 2));
	});
});

document.getElementById("openDashboard")?.addEventListener("click", (e)=>{
	e.preventDefault();
	chrome.storage.sync.get(["dashboardUrl"], (cfg)=>{
		const url = cfg?.dashboardUrl || "";
		if (url) chrome.tabs.create({ url });
		else chrome.runtime.openOptionsPage();
	});
});
