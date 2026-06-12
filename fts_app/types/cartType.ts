export interface AddToCartDTO {
	userId: number
	productId: number
	quantity: number
}

export interface CartDetail {
	id: number
	userId: number
	productId: number
	quantity: number
	fruitName: string
	detail: string
	price: number
	fruitImage: string
	createdAt: string
	updateTime: string
	sellerId: number
	shopName?: string
	selected?: number // 0=未选中，1=选中
}
export interface UpdateCartDTO {
	userId: number
	productId: number
	quantity: number
}
