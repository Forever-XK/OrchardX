// 地址相关类型定义
export interface Address {
	id?: number
	userId?: number
	receiverName: string
	receiverPhone: string
	province: string
	city: string
	district: string
	detailAddress: string
	isDefault: number // 0-否，1-是
	tag?: string
	createdAt?: string
	updatedAt?: string
	deletedAt?: string
}

export interface AddressDTO {
	id?: number
	userId: number
	receiverName: string
	receiverPhone: string
	region: string
	province: string // 新增
	city: string // 新增
	district: string // 新增
	detailAddress: string
	isDefault?: boolean
	tag?: string
}

// API 响应类型
export interface AddressListResponse {
	code: number
	message: string
	data: Address[]
}

export interface AddressResponse {
	code: number
	message: string
	data: Address
}

export interface BaseResponse {
	code: number
	message: string
	data: any
}
