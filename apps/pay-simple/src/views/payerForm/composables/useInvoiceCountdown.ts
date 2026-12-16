import { computed, onUnmounted, ref, toValue, watch, type MaybeRefOrGetter } from "vue";

const URGENT_THRESHOLD_MS = 5 * 60 * 1000;

const pad = (value: number) => String(value).padStart(2, "0");

export const useInvoiceCountdown = (
	expiresAt: MaybeRefOrGetter<string>,
	startedAt: MaybeRefOrGetter<string>,
	{ urgentThresholdMs = URGENT_THRESHOLD_MS }: { urgentThresholdMs?: number } = {}
) => {
	const now = ref<number>(Date.now());
	const deadline = computed<number>(() => Date.parse(toValue(expiresAt)));
	const remainingMs = computed<number>(() => Math.max(deadline.value - now.value, 0));
	const totalMs = computed<number>(() =>
		Math.max(deadline.value - Date.parse(toValue(startedAt)), remainingMs.value, 1)
	);
	const progress = computed<number>(() => Math.min(remainingMs.value / totalMs.value, 1));
	const isOver = computed<boolean>(() => remainingMs.value === 0);
	const isUrgent = computed<boolean>(() => !isOver.value && remainingMs.value <= urgentThresholdMs);
	/** Shown only if the deadline was still ahead on mount; reaching zero keeps it visible */
	const isVisible = ref<boolean>(Number.isFinite(deadline.value) && deadline.value > now.value);

	const formattedTime = computed<string>(() => {
		const totalSeconds = Math.ceil(remainingMs.value / 1000);
		const hours = Math.floor(totalSeconds / 3600);
		const minutes = Math.floor((totalSeconds % 3600) / 60);
		const seconds = totalSeconds % 60;
		return hours ? `${hours}:${pad(minutes)}:${pad(seconds)}` : `${pad(minutes)}:${pad(seconds)}`;
	});

	let interval: ReturnType<typeof setInterval> | null = null;
	const tick = () => (now.value = Date.now());
	const startTicking = () => {
		if (!interval && !isOver.value) interval = setInterval(tick, 1000);
	};
	const stopTicking = () => {
		if (interval) clearInterval(interval);
		interval = null;
	};

	if (isVisible.value) startTicking();
	watch(isOver, (value) => value && stopTicking());
	watch(deadline, () => {
		tick();
		startTicking();
	});
	onUnmounted(stopTicking);

	return { progress, isOver, isUrgent, isVisible, formattedTime };
};
