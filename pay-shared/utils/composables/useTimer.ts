import { computed, onMounted, onUnmounted, ref, toValue, watch, type MaybeRefOrGetter } from "vue";
import { useI18n } from "vue-i18n";
import { getTimeUnits } from "@shared/utils/helpers/locale";

export const useTimer = (startDateIso?: MaybeRefOrGetter<string | undefined>) => {
	const { locale } = useI18n();
	const counter = ref<number>(0);
	let intervalId: ReturnType<typeof setInterval> | null = null;

	const formattedTime = computed<string>(() => {
		const { min, s } = getTimeUnits(locale.value);
		const minutes = Math.floor(counter.value / 60);
		const seconds = counter.value % 60;
		const secondsStr = seconds < 10 ? `0${seconds}` : seconds;
		return minutes > 0 ? `${minutes} ${min} ${secondsStr} ${s}` : `${secondsStr} ${s}`;
	});

	const syncFromStart = () => {
		const start = toValue(startDateIso);
		if (!start) return;
		const startTime = new Date(start).getTime();
		if (Number.isNaN(startTime)) return;
		counter.value = Math.max(0, Math.floor((Date.now() - startTime) / 1000));
	};

	watch(() => toValue(startDateIso), syncFromStart);

	onMounted(() => {
		syncFromStart();
		intervalId = setInterval(() => {
			counter.value++;
		}, 1000);
	});

	onUnmounted(() => {
		if (intervalId) clearInterval(intervalId);
	});

	return {
		counter,
		formattedTime
	};
};
