<template>
	<view class="container" :style="{ paddingTop: headerTop }">
		<view class="header" :style="{ paddingTop: headerTop }">
			<text>购物车({{ totalItems }})</text>
			<uni-icons
				v-if="selectedItemsCount !== 0"
				type="trash"
				size="25"
				color="#86140B"
				class="delete"
				@click="handleDeleteSelected"
			>
			</uni-icons>
		</view>
		<view class="content" :style="{ paddingTop: headerTop }">
			<view class="shop" v-for="shop in shops" :key="shop.id">
				<view class="shop-header">
					<view class="select">
						<checkbox-group @change="handleShopSelect(shop)">
							<label>
								<checkbox
									class="round"
									:checked="shop.selected"
								/>
							</label>
						</checkbox-group>
					</view>
					<text>{{ shop.shopName }}</text>
				</view>
				<view class="shop-items">
					<view
						class="cart-items"
						v-for="item in shop.items"
						:key="item.id"
					>
						<view class="product-info">
							<view class="select">
								<checkbox-group
									@change="handleItemSelect(item, shop)"
								>
									<label>
										<checkbox
											class="round"
											:checked="item.selected"
										/>
									</label>
								</checkbox-group>
							</view>
							<image
								:src="item.fruitImage"
								mode="aspectFill"
							></image>
							<view class="other-info">
								<view class="info-text">
									<text class="fruit-name">{{
										item.fruitName
									}}</text>
									<text class="detail">{{
										item.detail || '暂无描述'
									}}</text>
								</view>
								<text class="price">￥{{ item.price }}</text>
								<text class="price-desc">到手价</text>
								<uni-number-box
									:min="1"
									:max="999"
									v-model="item.quantity"
									@change="updateQuantity(item)"
								></uni-number-box>
							</view>
						</view>
					</view>
				</view>
			</view>
		</view>
		<view class="cart-footer" v-if="shops.length > 0 && !loading">
			<view class="footer-left">
				<checkbox-group @change="handleSelectAll">
					<label>
						<checkbox class="round" :checked="selectAll" />
						全选
					</label></checkbox-group
				>
			</view>
			<view class="footer-right">
				<view class="total">
					<text>￥{{ totalPrice }}</text>
				</view>
				<view class="settle" @click="handleCheckout">
					去结算({{ selectedItemsCount }})
				</view>
			</view>
		</view>
	</view>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, watch } from 'vue'
import { onLoad, onShow } from '@dcloudio/uni-app'
import type { CartDetail } from '@/types/cartType'
import { useCartStore } from '@/stores/cartStore'
import { useAuthStore } from '../../stores/authStore'
import { formatPrice } from '@/utils/format'
const loading = ref<boolean>(false)
const selectAll = ref<boolean>(false)
const cartStore = useCartStore()
const authStore = useAuthStore()
const safeAreaTop = ref(0)
const headerTop = computed(() => `${safeAreaTop.value}px`)
const totalItems = computed(() => {
	return cartStore.totalCount
})
const cartItems = computed(() => cartStore.cartItems)
const shops = computed(() => {
	// 按卖家分组
	const sellerMap: Map<number, any> = new Map()

	cartItems.value.forEach((item) => {
		const sellerId = item.sellerId
		const shopName = item.shopName

		if (!sellerMap.has(sellerId)) {
			sellerMap.set(sellerId, {
				id: sellerId,
				shopName: shopName || `卖家${sellerId}的小店`,
				selected: false, // 初始化为false
				items: []
			})
		}

		const shop = sellerMap.get(sellerId)
		const itemSelected = item.selected === 1 // 后端返回 0/1，转换为 boolean

		shop.items.push({
			id: item.id,
			cartId: item.id,
			productId: item.productId,
			name: item.fruitName,
			fruitName: item.fruitName,
			description: item.detail,
			image: item.fruitImage,
			fruitImage: item.fruitImage,
			price: item.price,
			quantity: item.quantity,
			selected: itemSelected,
			sellerId: item.sellerId,
			shopName: item.shopName
		})

		// 修复：实时计算店铺选中状态
		shop.selected = shop.items.every((shopItem: any) => shopItem.selected)
	})

	return Array.from(sellerMap.values())
})
// 计算选中商品数量
const selectedItemsCount = computed(() => {
	return shops.value
		.flatMap((shop) => shop.items)
		.filter((item) => item.selected).length
})
const totalPrice = computed(() => {
	// 优先使用后端返回的统计信息，如果没有则使用前端计算
	const result = cartStore.summaryTotalAmount || cartStore.selectedTotalPrice
	return formatPrice(result)
})
const handleShopSelect = async (shop: any) => {
	const selectedValue = shop.selected ? 0 : 1

	try {
		// 更新该店铺下所有商品的选中状态
		const updatePromises = shop.items.map((item: any) =>
			cartStore.updateCartSelected(item.productId, selectedValue)
		)

		await Promise.all(updatePromises)

		// 更新本地状态 - 确保一致性
		shop.items.forEach((item: any) => {
			item.selected = !shop.selected
		})

		// 更新全选状态
		updateSelectAllState()
	} catch (error) {
		uni.showToast({
			title: '修改数量失败',
			icon: 'none'
		})
		await loadCartData()
	}
}
// 更新全选状态
const updateSelectAllState = () => {
	if (shops.value.length === 0) {
		selectAll.value = false
		return
	}

	const allItemsSelected = shops.value.every(
		(shop) =>
			shop.items.length > 0 &&
			shop.items.every((item: any) => item.selected)
	)
	selectAll.value = allItemsSelected
}
// 处理全选/取消全选
const handleSelectAll = async () => {
	selectAll.value = !selectAll.value
	const selectedValue = selectAll.value ? 1 : 0

	try {
		// 获取所有商品ID
		const allProductIds = shops.value.flatMap((shop) =>
			shop.items.map((item: any) => item.productId)
		)

		// 批量更新所有商品的选中状态
		const updatePromises = allProductIds.map((productId) =>
			cartStore.updateCartSelected(productId, selectedValue)
		)

		await Promise.all(updatePromises)

		// 更新本地状态
		shops.value.forEach((shop) => {
			shop.selected = selectAll.value
			shop.items.forEach((item: { selected: boolean }) => {
				item.selected = selectAll.value
			})
		})
	} catch (error) {
		uni.showToast({
			title: '操作失败！',
			icon: 'none'
		})
		// 恢复状态
		await loadCartData()
	}
}
const handleItemSelect = async (item: any, shop: any) => {
	const selectedValue = item.selected ? 0 : 1

	try {
		// 更新单个商品的选中状态
		await cartStore.updateCartSelected(item.productId, selectedValue)
		// 重新计算店铺选中状态
		const allSelected = shop.items.every(
			(shopItem: { selected: any }) => shopItem.selected
		)
		shop.selected = allSelected

		// 更新全选状态
		updateSelectAllState()
	} catch (error) {
		uni.showToast({
			title: '更新失败！',
			icon: 'none'
		})
		await loadCartData()
	}
}

// 更新商品数量
const updateQuantity = async (item: any) => {
	const result = await cartStore.updateCartQuantity(
		item.productId,
		item.quantity
	)

	if (!result.success) {
		uni.showToast({
			title: `修改数量失败:${result.msg}`,
			icon: 'none'
		})
		await loadCartData() // 失败时重新加载数据
	}
}
const handleDeleteSelected = async () => {
	const selectedItems = shops.value.flatMap((shop) =>
		shop.items.filter((item: { selected: any }) => item.selected)
	)

	if (selectedItems.length === 0) {
		uni.showToast({
			title: '请选择要删除的商品！',
			icon: 'none'
		})
		return
	}

	try {
		// 使用批量删除接口
		const selectedProductIds = selectedItems.map((item) => item.productId)
		await cartStore.deleteBatchCart(selectedProductIds)
		uni.showToast({
			title: '删除成功！',
			icon: 'success'
		})
		await loadCartData() // 重新加载数据确保一致性
	} catch (error) {
		uni.showToast({
			title: '删除失败！',
			icon: 'none'
		})
	}
}
//去结算
const handleCheckout = () => {
	if (selectedItemsCount.value === 0) {
		uni.showToast({
			title: '您还未选择商品！',
			icon: 'none'
		})
		return
	}

	// 获取选中的商品ID列表
	const selectedProductIds = shops.value.flatMap((shop) =>
		shop.items
			.filter((item: { selected: any }) => item.selected)
			.map((item: { productId: any }) => item.productId)
	)

	console.log('去结算，选中商品ID:', selectedProductIds)
	const productIds = JSON.stringify(selectedProductIds)
	// 跳转到结算页面，传递选中的商品ID
	uni.navigateTo({
		url: `/pages/settle/settle?ids=${productIds}&directBuy=false`
	})
}
// 加载购物车数据
const loadCartData = async () => {
	try {
		loading.value = true

		// 从 Storage 直接获取用户ID
		const userInfoStr = uni.getStorageSync('userInfo')
		let userId = null

		if (userInfoStr) {
			try {
				const userInfo = JSON.parse(userInfoStr)
				userId = userInfo.id
			} catch (error) {
				console.error('解析 userInfo 失败:', error)
			}
		}

		// 如果从 Storage 获取失败，尝试从 authStore 获取
		if (!userId && authStore.userInfo?.id) {
			userId = authStore.userInfo.id
		}

		if (userId) {
			await cartStore.fetchCartList(userId)
			// 初始化全选状态
			updateSelectAllState()
		} else {
			uni.showToast({
				title: '请先登录！',
				icon: 'none'
			})
			uni.navigateTo({
				url: '/pages/index/index'
			})
		}
	} catch (error) {
		console.error('加载购物车数据失败:', error)
		uni.showToast({
			title: '加载数据失败！',
			icon: 'none'
		})
	} finally {
		loading.value = false
	}
}

onShow(() => {
	loadCartData()
	const { safeAreaInsets } = uni.getWindowInfo()
	safeAreaTop.value = safeAreaInsets.top || 0
})
</script>

<style lang="scss">
.container {
	.content {
		margin-top: 20rpx;
		padding: 20rpx;
		padding-bottom: calc(env(safe-area-inset-bottom) - 40rpx);
		padding-bottom: calc(var(--window-bottom) + 100rpx);
	}
}
.header {
	width: 100%;
	position: fixed;
	background-color: #fff;
	z-index: 999;
	top: 0;
	left: 0;
	font-weight: bold;
	padding-left: 20rpx;
	padding-bottom: 20rpx;
	.delete {
		position: absolute;
		right: 10%;
	}
}
.shop {
	margin: 10rpx 0 20rpx 0;
	border-radius: 15rpx;
	background-color: #fff;
}

.shop-header {
	font-weight: bold;
	display: flex;
	padding: 10px 12px;
}
.cart-items {
	display: flex;
	align-items: center;
	flex-direction: column;
	padding: 12rpx;
	.product-info {
		display: flex;
		width: 100%;
		flex: 1;
		margin-bottom: 10rpx;
		.select {
			display: flex;
			align-items: center;
		}
		image {
			border-radius: 15rpx;
			width: 200rpx;
			height: 200rpx;
			margin-right: 15rpx;
		}
		.other-info {
			flex: 1;
			.fruit-name {
				font-size: 30rpx;
				font-weight: bold;
				display: block;
			}
			.detail {
				display: block;
				font-size: small;
				margin: 5rpx;
			}
		}
		.price {
			color: #e4393c;
			font-weight: bold;
		}
		.price-desc {
			color: #e4393c;
			margin-left: 5rpx;
			font-size: smaller;
		}
	}
}
.cart-footer {
	height: 100rpx;
	width: 100%;
	display: flex;
	justify-content: space-between;
	align-items: center;
	position: fixed;
	background-color: #fff;
	left: 0;
	right: 0;
	bottom: 0;
	padding-bottom: calc(env(safe-area-inset-bottom) - 40rpx);
	padding-bottom: var(--window-bottom);
	z-index: 100;
	border-top: 2rpx solid #eee;
	.footer-left {
		margin-left: 20rpx;
	}
	.footer-right {
		display: flex;
		align-items: center;
		gap: 15rpx;
		.total {
			color: #e4393c;
			font-weight: bold;
		}
		.settle {
			height: 85rpx;
			margin: 10rpx;
			border-radius: 15rpx;
			background-color: #e4393c;
			color: #fff;
			display: flex;
			align-items: center; // 垂直居中
			justify-content: center; // 水平居中
			padding: 0 30rpx;
		}
	}
}
uni-checkbox .uni-checkbox-input {
	width: 35rpx;
	height: 35rpx;
	border-radius: 80rpx !important;
}
uni-checkbox.checked .uni-checkbox-input {
	background-color: #e5f3ef !important;
	border-color: #e5f3ef !important;
}
</style>
