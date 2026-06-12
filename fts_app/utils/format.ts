export const formatPrice = (price: unknown): string => {
	const num = Number(price)
	return isNaN(num) ? '0.00' : num.toFixed(2)
}
