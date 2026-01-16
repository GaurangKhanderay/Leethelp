(function initLeetHelp() {
	if (window.__leethelp_injected) return;
	window.__leethelp_injected = true;

	const panel = document.createElement("div");
	panel.id = "leethelp-panel";
	panel.innerHTML = `
		<div class="lh-header" draggable="false">
			<div class="lh-header-left">
				<span class="lh-title">LeetHelp Hints</span>
			</div>
			<div class="lh-header-right">
				<button class="lh-btn lh-move" title="Drag">⠿</button>
				<button class="lh-btn lh-min" title="Minimize">─</button>
				<button class="lh-btn lh-close" title="Close">✕</button>
			</div>
		</div>
		<div class="lh-body">
			<div class="lh-toolbar">
				<button class="lh-refresh" title="Get hints">↻ Fetch</button>
				<div class="lh-spacer"></div>
				<button class="lh-btn-secondary lh-attempt">Mark Attempted</button>
				<button class="lh-btn-primary lh-solved">Mark Solved</button>
			</div>
			<div class="lh-status">Waiting to fetch hints…</div>
			<div class="lh-hints"></div>
		</div>
	`;
	document.body.appendChild(panel);

	const statusEl = panel.querySelector(".lh-status");
	const hintsEl = panel.querySelector(".lh-hints");
	const refreshBtn = panel.querySelector(".lh-refresh");
	const btnMin = panel.querySelector(".lh-min");
	const btnClose = panel.querySelector(".lh-close");
	const btnMove = panel.querySelector(".lh-move");
	const btnAttempt = panel.querySelector(".lh-attempt");
	const btnSolved = panel.querySelector(".lh-solved");

	function text(el){ return el ? el.textContent.trim() : ""; }

	function getProblemContext() {
		const titleEl = document.querySelector('[data-cy="question-title"]') || document.querySelector("h1");
		const title = text(titleEl) || "Unknown Problem";
		const url = location.href;
		const difficultyEl = document.querySelector('div[class*="difficulty"]') || document.querySelector('[diff]');
		const difficulty = text(difficultyEl) || "";
		const constraintHeading = Array.from(document.querySelectorAll('h3,h2')).find(h=>/constraints/i.test(h.textContent||""));
		let constraints = "";
		if (constraintHeading) {
			let s = [];
			let n = constraintHeading.nextElementSibling;
			let steps = 0;
			while (n && steps < 8) {
				s.push(text(n));
				n = n.nextElementSibling;
				steps++;
			}
			constraints = s.join("\n");
		}
		const descriptionEl = document.querySelector("article") || document.querySelector(".content__u3I1.question-content__JfgR");
		const description = text(descriptionEl).slice(0, 1800);
		return { title, url, difficulty, constraints, description };
	}

	function buildPrompt(ctx){
		return `You are an algorithm tutor. Based ONLY on the following problem context, produce STRICT JSON matching this schema and do not include any code fences (no backticks), no markdown, no extra commentary.

Schema (JSON):
{
  "problemTitle": string,
  "summary": string,
  "approach": [string],
  "pseudocode": string,
  "complexity": {"time": string, "space": string},
  "testCases": [{"input": string, "output": string, "explanation": string}],
  "pitfalls": [string]
}

Context:
Title: ${ctx.title}
URL: ${ctx.url}
Difficulty: ${ctx.difficulty}
Constraints:\n${ctx.constraints}
Description:\n${ctx.description}

Rules:
- Do NOT solve with final code.
- Keep answers specific to THIS problem.
- Output must be valid JSON only (no fences, no markdown).
`;
	}

	function renderHints(obj){
		hintsEl.innerHTML = "";
		function section(title, content){
			const wrap = document.createElement("div");
			wrap.className = "lh-hint";
			const h = document.createElement("div"); h.style.fontWeight = "600"; h.textContent = title; wrap.appendChild(h);
			const b = document.createElement("div"); b.style.whiteSpace = "pre-wrap"; b.textContent = content; wrap.appendChild(b);
			hintsEl.appendChild(wrap);
		}
		if (obj.summary) section("Summary", obj.summary);
		if (Array.isArray(obj.approach) && obj.approach.length){ section("Approach", obj.approach.map(a=>`• ${a}`).join("\n")); }
		if (obj.pseudocode) section("Pseudocode", obj.pseudocode);
		if (obj.complexity && (obj.complexity.time || obj.complexity.space)) section("Complexity", `Time: ${obj.complexity.time||""}\nSpace: ${obj.complexity.space||""}`);
		if (Array.isArray(obj.testCases) && obj.testCases.length){
			const lines = obj.testCases.map(t=>`Input: ${t.input}\nOutput: ${t.output}\nWhy: ${t.explanation}`).join("\n\n");
			section("Example Tests", lines);
		}
		if (Array.isArray(obj.pitfalls) && obj.pitfalls.length){ section("Pitfalls", obj.pitfalls.map(p=>`• ${p}`).join("\n")); }
	}

	function extractJson(text){
		if (!text) return null;
		// Strip code fences ```json ... ``` or ``` ... ```
		text = text.replace(/^```json\s*/i, "").replace(/^```\s*/i, "").replace(/```\s*$/i, "");
		// Try to find the first { ... } block
		const start = text.indexOf("{");
		const end = text.lastIndexOf("}");
		if (start !== -1 && end !== -1 && end > start) {
			return text.slice(start, end+1);
		}
		return null;
	}

	async function fetchHints() {
		statusEl.textContent = "Fetching hints…";
		hintsEl.innerHTML = "";
		const ctx = getProblemContext();
		const prompt = buildPrompt(ctx);
		chrome.runtime.sendMessage({ type: "LEETHELP_FETCH_HINTS", payload: { prompt } }, (resp) => {
			if (!resp) { statusEl.textContent = "No response from background."; return; }
			if (resp.error) { statusEl.textContent = resp.error; return; }
			statusEl.textContent = "";
			let raw = resp.text || "";
			let jsonText = extractJson(raw) || raw;
			try{
				const data = JSON.parse(jsonText);
				renderHints(data);
			}catch(e){
				const item = document.createElement("div");
				item.className = "lh-hint";
				item.textContent = raw || "No hints available.";
				hintsEl.appendChild(item);
			}
		});
	}

	// Dragging & state persistence
	const stateKey = `leethelp_panel_state_${location.host}`;
	function loadState(){
		chrome.storage.sync.get([stateKey], (res)=>{
			const s = res?.[stateKey] || {};
			if (typeof s.x === "number" && typeof s.y === "number"){
				panel.style.right = "auto";
				panel.style.bottom = "auto";
				panel.style.left = s.x+"px";
				panel.style.top = s.y+"px";
			}
			if (s.min){ panel.classList.add("lh-minimized"); }
			if (s.hidden){ panel.style.display = "none"; }
		});
	}
	function saveState(patch){
		chrome.storage.sync.get([stateKey], (res)=>{
			const s = { ...(res?.[stateKey]||{}), ...patch };
			chrome.storage.sync.set({ [stateKey]: s });
		});
	}

	let dragging = false; let offsetX = 0; let offsetY = 0;
	function onDown(e){
		dragging = true;
		const rect = panel.getBoundingClientRect();
		offsetX = e.clientX - rect.left;
		offsetY = e.clientY - rect.top;
		document.addEventListener("mousemove", onMove);
		document.addEventListener("mouseup", onUp);
	}
	function onMove(e){
		if (!dragging) return;
		panel.style.left = Math.max(8, e.clientX - offsetX) + "px";
		panel.style.top = Math.max(8, e.clientY - offsetY) + "px";
		panel.style.right = "auto";
		panel.style.bottom = "auto";
	}
	function onUp(){
		if (!dragging) return;
		dragging = false;
		document.removeEventListener("mousemove", onMove);
		document.removeEventListener("mouseup", onUp);
		const rect = panel.getBoundingClientRect();
		saveState({ x: rect.left, y: rect.top });
	}
	btnMove.addEventListener("mousedown", onDown);

	btnMin.addEventListener("click", ()=>{
		panel.classList.toggle("lh-minimized");
		saveState({ min: panel.classList.contains("lh-minimized") });
	});
	btnClose.addEventListener("click", ()=>{
		panel.style.display = "none";
		saveState({ hidden: true });
	});

	btnAttempt.addEventListener("click", ()=>{
		const ctx = getProblemContext();
		chrome.runtime.sendMessage({ type: "LEETHELP_UPDATE_PROGRESS", payload: { action: "attempt", id: ctx.url, title: ctx.title } });
	});
	btnSolved.addEventListener("click", ()=>{
		const ctx = getProblemContext();
		chrome.runtime.sendMessage({ type: "LEETHELP_UPDATE_PROGRESS", payload: { action: "solve", id: ctx.url, title: ctx.title } });
	});

	refreshBtn.addEventListener("click", fetchHints);
	loadState();
	setTimeout(fetchHints, 1000);
})();
