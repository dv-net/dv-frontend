import { computed, onUnmounted, ref, toValue, watch, type MaybeRefOrGetter } from "vue";

const pad = (value: number) => String(value).padStart(2, "0");

export const useMnemonicCountdown = (expiresAt: MaybeRefOrGetter<string | undefined>) => {
	const now = ref<number>(Date.now());
	const deadline = computed<number>(() => {
		const value = toValue(expiresAt);
		return value ? Date.parse(value) : NaN;
	});
	const remainingMs = computed<number>(() =>
		Number.isFinite(deadline.value) ? Math.max(deadline.value - now.value, 0) : 0
	);
	const isExpired = computed<boolean>(() => Number.isFinite(deadline.value) && remainingMs.value === 0);
	const formattedTime = computed<string>(() => {
		const totalSeconds = Math.ceil(remainingMs.value / 1000);
		return `${pad(Math.floor(totalSeconds / 60))}:${pad(totalSeconds % 60)}`;
	});

	let interval: ReturnType<typeof setInterval> | null = null;
	const stop = () => {
		if (interval) clearInterval(interval);
		interval = null;
	};

	watch(
		deadline,
		(value) => {
			stop();
			now.value = Date.now();
			if (Number.isFinite(value)) interval = setInterval(() => (now.value = Date.now()), 1000);
		},
		{ immediate: true }
	);
	watch(isExpired, (value) => value && stop());
	onUnmounted(stop);

	return { isExpired, formattedTime };
};
