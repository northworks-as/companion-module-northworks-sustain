// browser_run_code_unsafe (Playwright MCP). React only: installs a stand-in for
// React DevTools' commit hook that counts renders per component, plus a
// requestAnimationFrame counter keyed by the calling source line, then reloads.
// Needs a dev build (component names kept); a minified build shows no names.
// Other frameworks: replace the hook part with the framework's devtools hook.
async (page) => {
	await page.context().addInitScript(() => {
		const counts = {};
		window.__renderCounts = counts;
		window.__commits = 0;
		let id = 0;
		const nameOf = (f) => {
			const t = f.type;
			const raw =
				f.tag === 11
					? (t?.displayName ?? t?.render?.name)
					: (t?.displayName ?? t?.name);
			return raw ? raw.replace(/\d+$/, "") : null;
		};
		const walk = (first) => {
			for (let f = first; f; f = f.sibling) {
				const r = f.alternate === null || (f.flags & 1) !== 0;
				if (r && (f.tag === 0 || f.tag === 11 || f.tag === 15)) {
					const n = nameOf(f);
					if (n) counts[n] = (counts[n] ?? 0) + 1;
				}
				if (f.alternate === null || f.child !== f.alternate.child)
					walk(f.child);
			}
		};
		const ignore = () => undefined;
		window.__REACT_DEVTOOLS_GLOBAL_HOOK__ = {
			renderers: new Map(),
			supportsFiber: true,
			isDisabled: false,
			inject() {
				return ++id;
			},
			checkDCE: ignore,
			onScheduleFiberRoot: ignore,
			onCommitFiberRoot(_i, root) {
				window.__commits++;
				walk(root.current.child);
			},
			onCommitFiberUnmount: ignore,
			onPostCommitFiberRoot: ignore,
		};
		// rAF callers, keyed by the first app frame of the stack.
		window.__raf = {};
		const raf = window.requestAnimationFrame.bind(window);
		window.requestAnimationFrame = (cb) => {
			const line =
				(new Error().stack ?? "").split("\n").find((l) => /\/src\//.test(l)) ??
				"?";
			const k = line.trim().replace(/\?[^:)]*/, "");
			window.__raf[k] = (window.__raf[k] ?? 0) + 1;
			return raf(cb);
		};
	});
	await page.reload();
};
