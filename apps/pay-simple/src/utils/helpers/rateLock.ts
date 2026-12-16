import { formatDollars, getCurrentCoin } from "@shared/utils/helpers/general";
import { getFiatPrefix } from "@pay-shared/utils/helpers/fiat";
import type { IPaySimpleRateLock } from "@pay-simple/utils/types/paySimple";

export const formatLockedRate = (lock: IPaySimpleRateLock, fiatCurrency: string): string => {
	const rate = formatDollars(lock.locked_rate, {
		currency: getFiatPrefix(fiatCurrency),
		countPartMoreOneDollar: 2,
		countPartLessOneDollar: 6
	});
	return `1 ${getCurrentCoin(lock.locked_currency)} = ${rate}`;
};
