const { useEffect, useMemo, useState, useRef } = React;

function loadProgress(){
	try{ return JSON.parse(localStorage.getItem("leethelp_progress")||"{}"); }catch{return {};}
}
function saveProgress(p){ localStorage.setItem("leethelp_progress", JSON.stringify(p)); }

function Stat({label,value}){
	return React.createElement('div',{className:'p-4 rounded-xl bg-slate-800 border border-slate-700 transition hover:scale-[1.01]'},[
		React.createElement('div',{className:'text-slate-400 text-sm'},label),
		React.createElement('div',{className:'text-2xl font-semibold'},String(value))
	]);
}

function useAnimateOnMount(){
	const ref = useRef(null);
	useEffect(()=>{
		const el = ref.current; if (!el) return;
		el.classList.add('opacity-0','translate-y-2');
		requestAnimationFrame(()=>{
			el.classList.add('transition','duration-300');
			el.classList.remove('opacity-0','translate-y-2');
		});
	},[]);
	return ref;
}

function App(){
	const [store,setStore] = useState(loadProgress());
	useEffect(()=>{ saveProgress(store); },[store]);

	const totals = store.totals||{attempted:0,solved:0};
	const problems = store.problems||{};

	const refHeader = useAnimateOnMount();

	function onImport(e){
		const file = e.target.files?.[0]; if (!file) return;
		const reader = new FileReader();
		reader.onload = ()=>{
			try{
				const data = JSON.parse(String(reader.result||'{}'));
				const by = data.progressByProblem || {};
				const tot = data.progressTotals || {attempted:0, solved:0};
				setStore({ totals: tot, problems: by });
			}catch(err){ alert('Invalid file'); }
		};
		reader.readAsText(file);
	}

	return React.createElement('div',{className:'max-w-6xl mx-auto p-6 space-y-6'},[
		React.createElement('header',{ref:refHeader,className:'flex items-center justify-between'},[
			React.createElement('h1',{className:'text-xl font-semibold'},'LeetHelp Dashboard'),
			React.createElement('label',{className:'px-3 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 cursor-pointer'},[
				'Import JSON',
				React.createElement('input',{type:'file',accept:'application/json',className:'hidden',onChange:onImport})
			])
		]),
		React.createElement('div',{className:'grid grid-cols-2 md:grid-cols-4 gap-4'},[
			React.createElement(Stat,{label:'Attempted',value:totals.attempted}),
			React.createElement(Stat,{label:'Solved',value:totals.solved}),
			React.createElement(Stat,{label:'Solve Rate',value: totals.attempted ? Math.round(100*totals.solved/Math.max(1,totals.attempted))+'%' : '0%'}),
			React.createElement(Stat,{label:'Tracked Problems',value:Object.keys(problems).length})
		]),
		React.createElement('section',{className:'p-4 rounded-xl bg-slate-800 border border-slate-700'},[
			React.createElement('div',{className:'mb-2 text-slate-300 font-medium'},'Recent Activity'),
			React.createElement('div',{className:'grid gap-2'},
				Object.values(problems)
					.sort((a,b)=>b.lastUpdated - a.lastUpdated)
					.slice(0,12)
					.map(p=>React.createElement('div',{key:p.id,className:'p-3 rounded-lg bg-slate-900 border border-slate-700'},[
						React.createElement('div',{className:'font-medium'},p.title||p.id),
						React.createElement('div',{className:'text-slate-400 text-sm'},`Attempted: ${p.attempted} • Solved: ${p.solved}`)
					]))
			)
		]),
		React.createElement('section',{className:'p-4 rounded-xl bg-slate-800 border border-slate-700'},[
			React.createElement('div',{className:'mb-2 text-slate-300 font-medium'},'Charts (coming soon)'),
			React.createElement('div',{className:'text-slate-400 text-sm'},'Hook up your own charting library (e.g., Chart.js) with this data.')
		])
	]);
}

ReactDOM.createRoot(document.getElementById('root')).render(React.createElement(App));
