async (page) => {
	const cdp = await page.context().newCDPSession(page);
	const events = [];
	cdp.on("Tracing.dataCollected", (e) => {
		for (const ev of e.value) events.push(ev);
	});
	const done = new Promise((r) => cdp.once("Tracing.tracingComplete", r));
	await cdp.send("Tracing.start", {
		categories:
			"devtools.timeline,disabled-by-default-devtools.timeline,v8.execute,blink.user_timing",
		transferMode: "ReportEvents",
	});
	await page.waitForTimeout(5000);
	await cdp.send("Tracing.end");
	await done;
	await cdp.detach();
	// find renderer main thread
	const names = {};
	for (const ev of events)
		if (ev.name === "thread_name") names[ev.pid + ":" + ev.tid] = ev.args.name;
	const mainKeys = Object.entries(names)
		.filter(([, n]) => n === "CrRendererMain")
		.map(([k]) => k);
	const agg = {};
	for (const ev of events) {
		if (ev.ph !== "X" || !ev.dur) continue;
		const k = ev.pid + ":" + ev.tid;
		if (!mainKeys.includes(k)) continue;
		agg[ev.name] = agg[ev.name] ?? { n: 0, ms: 0 };
		agg[ev.name].n++;
		agg[ev.name].ms += ev.dur / 1000;
	}
	const top = Object.entries(agg)
		.sort((a, b) => b[1].ms - a[1].ms)
		.slice(0, 25)
		.map(([n, v]) => `${n}: ${v.ms.toFixed(0)}ms x${v.n}`);
	// function call attribution: FunctionCall/TimerFire/EventDispatch with args
	const fc = {};
	for (const ev of events) {
		if (ev.ph !== "X" || !mainKeys.includes(ev.pid + ":" + ev.tid)) continue;
		if (
			ev.name === "FunctionCall" ||
			ev.name === "TimerFire" ||
			ev.name === "FireAnimationFrame" ||
			ev.name === "EventDispatch"
		) {
			const d = ev.args?.data ?? {};
			const key =
				ev.name +
				" " +
				(d.functionName || d.type || "") +
				" " +
				(d.url ? d.url.split("/").slice(-2).join("/").split("?")[0] : "") +
				":" +
				(d.lineNumber ?? "");
			fc[key] = fc[key] ?? { n: 0, ms: 0 };
			fc[key].n++;
			fc[key].ms += ev.dur / 1000;
		}
	}
	const topFc = Object.entries(fc)
		.sort((a, b) => b[1].ms - a[1].ms)
		.slice(0, 20)
		.map(([n, v]) => `${n}: ${v.ms.toFixed(0)}ms x${v.n}`);
	return { mainKeys, top, topFc };
};
