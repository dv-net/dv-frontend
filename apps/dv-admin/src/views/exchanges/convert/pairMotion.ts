import { nextTick } from "vue";

// Visual feedback only. Match the undirected links used by hasExchangeCycle,
// but leave the direction and order of each configured rule untouched.
export const cycleThroughPair = (pairs: string[], added: string): string[] => {
	const [base, quote] = added.split("/");
	const edges = new Map<string, Map<string, string>>();
	const link = (from: string, to: string, pair: string) => {
		if (!edges.has(from)) edges.set(from, new Map());
		edges.get(from)!.set(to, pair);
	};
	for (const pair of pairs) {
		if (pair === added) continue;
		const [from, to] = pair.split("/");
		link(from, to, pair);
		link(to, from, pair);
	}

	const visited = new Set<string>();
	const path: string[] = [];
	const visit = (symbol: string): boolean => {
		if (symbol === base) return true;
		visited.add(symbol);
		for (const [next, pair] of edges.get(symbol) ?? []) {
			if (visited.has(next)) continue;
			path.push(pair);
			if (visit(next)) return true;
			path.pop();
		}
		return false;
	};
	return visit(quote) ? [...path, added] : [];
};

const visibleBounds = (element: Element | null | undefined, list: string) => {
	const rect = element?.getBoundingClientRect();
	const viewport = element?.closest(list)?.getBoundingClientRect();
	if (!rect?.width || !viewport) return;
	const center = rect.top + rect.height / 2;
	return center >= viewport.top && center <= viewport.bottom ? rect : undefined;
};

const flyCoin = (container: HTMLElement, icon: HTMLElement, from: DOMRect, to: DOMRect) => {
	const bounds = container.getBoundingClientRect();
	const coin = icon.cloneNode(true) as HTMLElement;
	coin.style.cssText = "position:absolute;inset:0 auto auto 0;width:22px;height:22px;z-index:2;pointer-events:none";
	container.append(coin);

	const x = from.left + from.width / 2 - bounds.left - 11;
	const y = from.top + from.height / 2 - bounds.top - 11;
	const dx = to.left + to.width / 2 - from.left - from.width / 2;
	const dy = to.top + to.height / 2 - from.top - from.height / 2;
	const lift = Math.min(31, Math.abs(dy) * 0.15 + 19);
	const frames = Array.from({ length: 15 }, (_, i) => {
		const t = i / 14;
		const arc = 4 * t * (1 - t);
		return {
			opacity: Math.min(1, t * 9, (1 - t) * 6),
			transform: `translate(${x + dx * t}px, ${y + dy * t - arc * lift}px) scale(${0.68 + 0.32 * arc})`
		};
	});
	const flight = coin.animate(frames, { duration: 340, easing: "cubic-bezier(.29,.12,.19,.99)" });
	flight.onfinish = flight.oncancel = () => coin.remove();
};

export const animatePair = async (
	container: HTMLElement | null,
	pair: string,
	adding: boolean,
	cycle: string[] = []
) => {
	if (!container) return;
	const selected = (name: string) => container.querySelector<HTMLElement>(`[data-selected="${CSS.escape(name)}"]`);
	const available = container.querySelector<HTMLElement>(`[data-available="${CSS.escape(pair)}"]`);
	const icon = available?.querySelector<HTMLElement>("[data-pair-icon]");
	const mark = available?.querySelector(".select-pairs__item-button");
	// Take a snapshot before Vue updates or recycles a source row.
	const start = adding
		? visibleBounds(mark, ".select-pairs__list")
		: visibleBounds(selected(pair)?.querySelector("[data-selected-icon]"), ".auto-pairs__list");
	await nextTick();
	if (!container.isConnected) return;
	const row = selected(pair);
	if (adding && row?.parentElement) {
		const list = row.parentElement;
		list.scrollTop = list.scrollHeight;
	}
	if (!container.animate || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

	const end = adding
		? visibleBounds(row?.querySelector("[data-selected-icon]"), ".auto-pairs__list")
		: visibleBounds(mark, ".select-pairs__list");
	if (icon && start && end && available?.dataset.available === pair) {
		flyCoin(container, icon, start, end);
	}
	if (!adding || !row) return;
	const timing = { easing: "cubic-bezier(.22,.8,.2,1)", fill: "backwards" } as const;
	row.animate(
		[
			{ opacity: 0, transform: "translateX(-7px)" },
			{ opacity: 1, transform: "none" }
		],
		{
			...timing,
			duration: 210,
			delay: 122
		}
	);
	const order = cycle.length ? cycle : [pair];
	order.forEach((name, index) => {
		selected(name)
			?.querySelector(".auto-pairs__arrow")
			?.animate(
				[
					{ transform: "scaleX(0)", opacity: 0.2 },
					{ transform: "scaleX(1)", opacity: 0.72 }
				],
				{ ...timing, duration: 220, delay: 195 + Math.min(index * 95, 480) }
			);
	});
};
