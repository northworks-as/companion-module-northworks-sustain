// browser_run_code_unsafe. One 10 s window of the current screen: renders per
// component, commits, rAF callers and Chromium's own counters. Needs
// install-render-counter.js first. Change SECS for a shorter/longer window.
async (page) => {
	const SECS = 10;
	const cdp = await page.context().newCDPSession(page);
	await cdp.send("Performance.enable");
	const m = async () =>
		Object.fromEntries(
			(await cdp.send("Performance.getMetrics")).metrics.map((x) => [
				x.name,
				x.value,
			]),
		);
	await page.evaluate(() => {
		for (const o of [window.__renderCounts, window.__raf])
			for (const k of Object.keys(o ?? {})) delete o[k];
		window.__commits = 0;
	});
	const a = await m();
	await page.waitForTimeout(SECS * 1000);
	const b = await m();
	const d = (k) => +(b[k] - a[k]).toFixed(3);
	const r = await page.evaluate(() => ({
		commits: window.__commits,
		counts: { ...window.__renderCounts },
		raf: { ...window.__raf },
	}));
	const top = (o, n) =>
		Object.entries(o)
			.sort((x, y) => y[1] - x[1])
			.slice(0, n);
	await cdp.detach();
	return {
		secs: SECS,
		busyPct: +((d("TaskDuration") / SECS) * 100).toFixed(1),
		TaskDuration: d("TaskDuration"),
		ScriptDuration: d("ScriptDuration"),
		LayoutCount: d("LayoutCount"),
		LayoutDuration: d("LayoutDuration"),
		RecalcStyleCount: d("RecalcStyleCount"),
		RecalcStyleDuration: d("RecalcStyleDuration"),
		JSHeapUsedMB: +(b.JSHeapUsedSize / 1e6).toFixed(1),
		Nodes: b.Nodes,
		commits: r.commits,
		renders: top(r.counts, 25),
		raf: top(r.raf, 10),
	};
};
