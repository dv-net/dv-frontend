export type TFormErrorType = "error" | "store-disabled" | "wrong-host" | "expired" | "cancelled";

export interface IPayerFormTimelineItem {
	id: number;
	label: string;
	isActive: boolean;
	callback?: () => number | false;
	isAvailable?: () => boolean;
}
