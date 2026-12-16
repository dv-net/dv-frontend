import dayjs from "dayjs";

/** `14.12, 15:02` in the payer's time zone; empty for a missing or invalid date */
export const formatDeadline = (iso: string | null | undefined): string => {
	const date = dayjs(iso ?? undefined);
	return iso && date.isValid() ? date.format("DD.MM, HH:mm") : "";
};
