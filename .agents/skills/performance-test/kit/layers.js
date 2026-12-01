async (page) => {
	const cdp = await page.context().newCDPSession(page);
	await cdp.send("DOM.enable");
	await cdp.send("DOM.getDocument", { depth: -1 });
	const got = new Promise((r) => cdp.once("LayerTree.layerTreeDidChange", r));
	await cdp.send("LayerTree.enable");
	const ev = await got;
	const layers = ev.layers ?? [];
	const desc = {};
	for (const l of layers) {
		let label = "no-node";
		if (l.backendNodeId) {
			try {
				const { node } = await cdp.send("DOM.describeNode", {
					backendNodeId: l.backendNodeId,
				});
				const attrs = node.attributes ?? [];
				const cls = attrs[attrs.indexOf("class") + 1] ?? "";
				const tid =
					attrs.indexOf("data-testid") >= 0
						? attrs[attrs.indexOf("data-testid") + 1]
						: "";
				label = `${node.nodeName} ${tid || cls.split(" ")[0].replace(/_[a-zA-Z0-9]+$/, "")}`;
			} catch {
				label = "gone";
			}
		}
		const reasons = [];
		try {
			const r = await cdp.send("LayerTree.compositingReasons", {
				layerId: l.layerId,
			});
			reasons.push(...(r.compositingReasonIds ?? r.compositingReasons ?? []));
		} catch {
			// layer gone between listing and asking: no reasons
		}
		const k = label + " [" + reasons.join(",") + "]";
		desc[k] = (desc[k] ?? 0) + 1;
	}
	await cdp.send("LayerTree.disable");
	await cdp.detach();
	return {
		count: layers.length,
		desc: Object.entries(desc)
			.sort((a, b) => b[1] - a[1])
			.slice(0, 40),
	};
};
