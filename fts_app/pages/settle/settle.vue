<template>
	<view>
		<uni-nav-bar
			:fixed="true"
			background-color="#fff"
			status-bar
			left-icon="left"
			title="结算"
			@clickLeft="back"
		/>
		<view class="checkout-content">
			<!-- 基本信息 -->
			<view class="order-info">
				<view
					v-if="sellerGroups && sellerGroups.length > 0"
					class="seller-groups"
				>
					<view
						v-for="sellerGroup in sellerGroups"
						:key="sellerGroup.sellerId"
						class="seller-group"
					>
						<view class="seller-header">
							{{ sellerGroup.sellerName }}
						</view>
						<view
							class="order-item"
							v-for="item in sellerGroup.items"
							:key="item.id"
						>
							<view class="item-img">
								<image
									:src="item.fruitImage"
									mode="aspectFilla"
								></image>
							</view>
							<view class="item-info">
								<view class="item-name">{{
									item.fruitName
								}}</view>

								<view class="row-two">
									<view class="item-price"
										>¥{{ item.price.toFixed(2) }}</view
									>
									<view class="item-quantity"
										>×{{ item.quantity }}</view
									>
								</view>
							</view>
						</view>
						<view class="seller-subtotal">
							小计：¥{{ sellerGroup.subtotal.toFixed(2) }}
						</view>
					</view>
				</view>
			</view>
			<CouponSelector
				v-if="sellerGroups && sellerGroups.length"
				:coupons="availableCoupons"
				:seller-groups="sellerGroups"
				:selected-coupon="selectedCoupon"
				:selected-coupon-for-seller-id="selectedCouponForSellerId"
				@select-coupon="selectCoupon"
				@select-seller="handleSelectSellerForCoupon"
				@clear-coupon="clearCoupon"
			/>
			<!-- 地址选择卡片 -->
			<view class="address-card" @click="chooseAddress">
				<view class="address-info" v-if="selectedAddressObj">
					<view class="address-name-row">
						<text class="receiver">{{
							selectedAddressObj.name
						}}</text>
						<text class="phone">{{
							selectedAddressObj.phone
						}}</text>
					</view>
					<view class="address-detail">
						{{ selectedAddressObj.region }}
						{{ selectedAddressObj.detail }}
					</view>
				</view>
				<view class="address-placeholder" v-else>
					请选择收货地址
					<uni-icons type="arrowright" size="16" color="#999" />
				</view>
			</view>
			<!-- 总结 -->
			<view class="order-summary">
				<view class="summary-row">
					<text class="summary-label">商品金额</text>
					<text class="summary-value"
						>￥{{ orderSummary.subtotal.toFixed(2) }}</text
					>
				</view>
				<view class="summary-row">
					<text class="summary-label">运费</text>
					<text class="summary-value"
						>￥{{ orderSummary.shipping.toFixed(2) }}</text
					>
				</view>
				<view class="summary-row">
					<text class="summary-label">优惠券折扣</text>
					<text class="summary-value"
						>-￥{{ orderSummary.discount.toFixed(2) }}</text
					>
				</view>
			</view>
			<!-- 支付方式 -->
			<view class="payment-methods">
				<view
					v-for="method in paymentMethods"
					:key="method.id"
					class="payment-method"
					@click="selectPaymentMethod(method.id)"
				>
					<view class="payment-name">
						<image :src="method.icon" mode="aspectFill"></image>
						{{ method.name }}
					</view>
					<uni-icons
						:type="
							method.id === selectedPaymentMethod
								? 'checkbox-filled'
								: 'circle'
						"
						:color="
							method.id === selectedPaymentMethod
								? '#5eb69c'
								: '#333'
						"
						size="25"
					></uni-icons>
				</view>
			</view>
		</view>
		<view class="bottom-btn-container">
			<view class="total-amount">
				应付金额：￥{{ orderSummary.total.toFixed(2) }}
			</view>
			<view class="confirm-btn" @click="handleNextStep()">
				立即支付
			</view>
		</view>
		<Loading
			:show="isLoading"
			:bgColor="'transparent'"
			:text="'免密支付中'"
			:textSize="35"
			:icon-name="'circle-breath'"
		/>
	</view>
</template>

<script setup lang="ts">
import { reactive, ref, computed } from 'vue'
import { onLoad, onReady, onUnload } from '@dcloudio/uni-app'
import { useOrderStore } from '@/stores/orderStore'
import { useAddressStore } from '@/stores/addressStore'
import { useCartStore } from '@/stores/cartStore'
import { useAuthStore } from '@/stores/authStore'
import { useCouponStore } from '@/stores/couponStore'
import { addressApi } from '@/apis/address'
import { paymentApi } from '@/apis/payment'
import { formatPrice } from '@/utils/format'
import { fruitApi } from '../../apis/fruit'
import { userApi } from '../../apis/user'

const orderStore = useOrderStore()
const addressStore = useAddressStore()
const cartStore = useCartStore()
const authStore = useAuthStore()
const couponStore = useCouponStore()
// state
const isLoading = ref(false)
const isDirectBuy = ref<boolean>(false)
const nextStepLoading = ref(false)
const productIds = ref([])
const directBuyQuantity = ref(1)
const selectedAddressId = ref<number | null>(null)
const selectedAddressObj = ref<any>(null)
const selectedPaymentMethod = ref(1)
const orderNos = ref<string[]>([]) //创建订单返回的订单号
const paymentMethods = ref([
	{
		id: 1,
		name: '支付宝',
		icon: '/static/imgs/zfb-pay.webp',
		description: '推荐使用'
	},
	{
		id: 2,
		name: '微信支付',
		icon: '/static/imgs/wx-pay.webp',
		description: '便捷支付'
	}
])
// computed
// 基本信息
const orderItems = computed(() => orderStore.orderItems)
const sellerGroups = computed(
	() => orderStore.settlementData?.sellerGroups || []
)
const orderSummary = computed(() => orderStore.orderSummary)

// 优惠券相关
const selectedCoupon = computed(() => orderStore.selectedCoupon)
const selectedCouponForSellerId = computed(
	() => orderStore.selectedCouponForSellerId
)
const availableCoupons = computed(() => couponStore.availableCoupons)
// 地址相关
const addresses = computed(() => addressStore.getTransformedAddressList())
// 默认地址（如果存在默认地址则选中，否则选中第一个地址）
const selectedAddress = computed(() => {
	if (addresses.value.length === 0) return null
	const defaultAddr = addresses.value.find((addr) => addr.isDefault)
	if (defaultAddr) {
		return defaultAddr.id
	}
	return addresses.value[0]?.id || null
})
const selectCoupon = (coupon: any) => {
	orderStore.selectCoupon(coupon)
	uni.showToast({ title: `已选择优惠券: ${coupon.name}`, icon: 'none' })
}

const clearCoupon = () => {
	orderStore.clearCoupon()
	uni.showToast({ title: '已取消使用优惠券', icon: 'none' })
}

const handleSelectSellerForCoupon = (sellerId: number) => {
	orderStore.setCouponForSellerId(sellerId)
}

// method
const loadAddressData = async () => {
	try {
		await addressStore.fetchAddressList()
	} catch (error) {
		console.error('加载地址数据失败:', error)
	}
}
const cleanupCartAfterOrder = async () => {
	console.log(isDirectBuy.value)
	if (!isDirectBuy.value && productIds.value.length > 0) {
		try {
			console.log(productIds.value)
			const res = await cartStore.deleteBatchCart(productIds.value)
			console.log(res)
			const userId = authStore.userInfo?.id
			if (userId) {
				await cartStore.fetchCartList(userId)
			}
		} catch (error) {
			uni.showToast({
				title: '清理购物车失败！',
				icon: 'none'
			})
		}
	}
}
// 选择地址：跳转到地址页（选择模式）
const chooseAddress = () => {
	uni.navigateTo({
		url: '/pages/address/address?selectMode=true'
	})
}

// 地址页回调函数（由地址页调用）
const onAddressSelected = (id: number) => {
	selectedAddressId.value = id
	console.log(id)
	// 从地址列表中找到完整的地址对象并存储
	const addr = addresses.value.find((a) => a.id === id)
	if (addr) {
		selectedAddressObj.value = addr
	}
}
// 加载地址列表（确保列表是最新的）
const loadAddressList = async () => {
	try {
		await addressStore.fetchAddressList()
		// 如果之前有选中的地址，但地址列表刷新后需要重新同步对象
		if (selectedAddressId.value) {
			const addr = addresses.value.find(
				(a) => a.id === selectedAddressId.value
			)
			if (addr) selectedAddressObj.value = addr
		}
	} catch (error) {
		console.error('加载地址失败', error)
	}
}
const handleSelectAddress = async (data: { addressId: number }) => {
	selectedAddressId.value = data.addressId
	let addr = addresses.value.find((a) => a.id === data.addressId)
	if (!addr) {
		// 如果本地列表还没有该地址（例如刚新增），则主动请求详情
		try {
			const res = await addressApi.getAddressById(data.addressId)
			if (res.code === 1 && res.data) {
				addr = {
					id: res.data.id,
					name: res.data.receiverName,
					phone: res.data.receiverPhone,
					region: `${res.data.province} ${res.data.city} ${res.data.district}`,
					detail: res.data.detailAddress,
					isDefault: res.data.isDefault === 1,
					tag: res.data.tag
				}
			}
		} catch (e) {
			console.error('获取地址详情失败', e)
		}
	}
	if (addr) {
		selectedAddressObj.value = addr
	}
}

// 选择支付方式
const selectPaymentMethod = (methodId: number) => {
	selectedPaymentMethod.value = methodId
}

const handleNextStep = async () => {
	if (isLoading.value) return
	// 验证地址
	if (!selectedAddressObj.value) {
		uni.showToast({ title: '请选择收货地址', icon: 'none' })
		return
	}

	// 获取选中的地址
	const selectedAddr = addresses.value.find(
		(addr) => addr.id === selectedAddress.value
	)
	if (!selectedAddr) {
		uni.showToast({
			title: '请选择有效地址',
			icon: 'none'
		})
		return
	}

	const totalAmount = orderSummary.value.total

	nextStepLoading.value = true
	try {
		isLoading.value = true

		// 直接购买分支
		if (isDirectBuy.value) {
			const result = await orderStore.createDirectOrder({
				productId: Number(productIds.value),
				quantity: directBuyQuantity.value,
				receiverName: selectedAddr.name,
				receiverPhone: selectedAddr.phone,
				receiverAddress: `${selectedAddr.region} ${selectedAddr.detail}`,
				buyerMessage: '',
				userCouponId: selectedCoupon.value?.userCouponId,
				couponForSellerId: selectedCouponForSellerId.value
			})
			if (result.success && result.orderNo) {
				orderNos.value = [result.orderNo] // 设置订单号数组
				await handlePayment() // 调用支付
				uni.showToast({ title: '支付成功！', icon: 'success' })
				setTimeout(() => {
					uni.navigateBack()
				}, 2000)
			} else {
				uni.showToast({
					title: result.message || '支付失败！',
					icon: 'none'
				})
			}
		} else {
			// 购物车结算流程
			const result = await orderStore.createOrder({
				selectedAddr: selectedAddr,
				couponId: selectedCoupon.value?.userCouponId,
				couponForSellerId: selectedCouponForSellerId.value,
				buyerMessage: ''
			})
			if (
				result.success &&
				result.orderNos &&
				result.orderNos.length > 0
			) {
				await cleanupCartAfterOrder()
				orderNos.value = result.orderNos
				await handlePayment()
				uni.showToast({
					title: '支付成功！',
					icon: 'success'
				})
				setTimeout(() => {
					uni.navigateBack()
				}, 2000)
			} else {
				uni.showToast({
					title: '支付失败！',
					icon: 'none'
				})
			}
		}
	} catch (err) {
		uni.showToast({
			title: '支付失败！',
			icon: 'none'
		})
	} finally {
		nextStepLoading.value = false
		isLoading.value = false
	}
}

// 处理支付
const handlePayment = async () => {
	if (!selectedPaymentMethod.value) {
		uni.showToast({
			title: '请选择支付方式',
			icon: 'none'
		})
		return
	}

	if (orderNos.value.length === 0) {
		uni.showToast({
			title: '订单信息缺失',
			icon: 'none'
		})
		return
	}

	try {
		// 调用支付接口，传递多个订单号
		const response = await paymentApi.createPayment({
			userId: authStore.userInfo?.id || 1,
			orderNos: orderNos.value,
			payWay: selectedPaymentMethod.value
		})

		console.log('支付创建响应:', response)

		if (response.code === 1) {
			await paymentApi.mockCallback(response.data.paymentNo)
		} else {
			uni.showToast({
				title: '支付失败！',
				icon: 'none'
			})
		}
	} catch (error) {
		uni.showToast({
			title: '支付失败！',
			icon: 'none'
		})
	}
}
// 构建直接购买的结算数据
const buildDirectSettlement = async (productId: number, quantity: number) => {
	try {
		const response = await fruitApi.getFruitDetail(productId)
		if (response.code === 1 && response.data) {
			const product = response.data
			// 获取卖家名称
			let sellerName = `卖家${product.sellerId}`
			try {
				const sellerRes = await userApi.getUserInfoById(
					product.sellerId
				)
				if (sellerRes.code === 1 && sellerRes.data) {
					sellerName = sellerRes.data.shopName || sellerName
				}
			} catch (err) {
				console.warn('获取卖家信息失败', err)
			}

			const settlementData = {
				sellerGroups: [
					{
						sellerId: product.sellerId,
						sellerName: sellerName,
						subtotal: product.price * quantity,
						items: [
							{
								id: product.id,
								productId: product.id,
								fruitName: product.name,
								fruitImage: product.mainImage || product.image,
								price: product.price,
								quantity: quantity,
								sellerId: product.sellerId
							}
						]
					}
				],
				shippingFee: 0,
				discountAmount: 0
			}
			orderStore.settlementData = settlementData
			// 自动设置优惠券应用的商家ID
			if (product.sellerId) {
				orderStore.setCouponForSellerId(product.sellerId)
			}
			return true
		}
		return false
	} catch (error) {
		console.error('构建直接购买结算数据失败', error)
		return false
	}
}

const loadSettlementData = async () => {
	if (isDirectBuy.value) {
		// 直接购买：构建结算数据
		const productId = productIds.value
		if (!productId) {
			uni.showToast({ title: '商品信息缺失', icon: 'none' })
			return
		}
		await buildDirectSettlement(Number(productId), directBuyQuantity.value)
		await loadAddressData()
		if (orderStore.settlementData) {
			await couponStore.fetchCoupons(1)
		}
	} else {
		// 购物车结算
		try {
			await orderStore.initSettlement(productIds.value)
			await loadAddressData()
			if (orderStore.settlementData) {
				await couponStore.fetchCoupons(1)
			}
		} catch (error) {
			console.error(error)
		}
	}
}
const back = () => {
	uni.navigateBack()
}

onUnload(() => {
	uni.$off('selectAddress', handleSelectAddress)
})
onLoad((options: any) => {
	if (options.directBuy) {
		isDirectBuy.value = options.directBuy === 'true'
	}
	if (options.ids) {
		console.log(options.ids)
		productIds.value = options.ids
	}
	if (options.quantity) {
		directBuyQuantity.value = options.quantity
	}
	uni.$on('selectAddress', handleSelectAddress)
	loadSettlementData()
	loadAddressList()
})
</script>

<style lang="scss">
.checkout-content {
	padding-bottom: 120rpx;
}
.order-info {
	background-color: #fff;
	.seller-groups {
		display: flex;
		flex-direction: column;
		gap: 20rpx;
		.seller-group {
			padding: 20rpx;
			border-bottom: 3rpx solid rgba(0, 0, 0, 0.1);
			.seller-header {
				padding-bottom: 10rpx;
				font-weight: bold;
			}
			.order-item {
				display: flex;
				padding-bottom: 15rpx;
				.item-img {
					width: 120rpx;
					height: 120rpx;
					margin-right: 15rpx;
					image {
						width: 100%;
						height: 100%;
						border-radius: 15rpx;
					}
				}
				.item-info {
					flex: 1;
					.item-name {
						font-weight: bold;
						font-size: small;
						margin-bottom: 10rpx;
					}
					.row-two {
						display: flex;
						justify-content: space-between;
						margin-bottom: 10rpx;
						.item-price {
							color: #e60012;
							font-weight: bold;
						}
						.item-quantity {
							color: #666;
						}
					}
				}
			}
			.seller-subtotal {
				font-size: small;
			}
		}
	}
	margin-bottom: 30rpx;
}
.address-card {
	background-color: #fff;
	margin: 20rpx 0;
	padding: 30rpx;
	box-shadow: 0 4rpx 12rpx rgba(0, 0, 0, 0.05);
	.address-info {
		.address-name-row {
			display: flex;
			gap: 20rpx;
			font-weight: bold;
			margin-bottom: 10rpx;
		}
		.address-detail {
			font-size: 28rpx;
			color: #666;
		}
	}
	.address-placeholder {
		color: #999;
		display: flex;
		justify-content: space-between;
		align-items: center;
	}
}
.order-summary {
	margin: 20rpx 0;
	padding: 0 20rpx;
	background-color: #fff;
	.summary-row {
		display: flex;
		justify-content: space-between;
		padding: 15rpx 0;
		border-bottom: 3rpx solid rgba(0, 0, 0, 0.1);
		.summary-label {
			font-weight: bold;
		}
		.summary-value {
			color: #666;
		}
	}
}
.payment-methods {
	background-color: #fff;
	padding: 0 20rpx;
	.payment-method {
		display: flex;
		justify-content: space-between;
		padding: 10rpx 0;
		.payment-name {
			display: flex;
			align-items: center;
			gap: 10rpx;
			image {
				height: 43rpx;
				width: 43rpx;
			}
		}
		&:nth-child(1) {
			border-bottom: 3rpx solid rgba(0, 0, 0, 0.1);
		}
	}
}
.bottom-btn-container {
	display: flex;
	position: fixed;
	bottom: 0;
	left: 0;
	right: 0;
	height: 100rpx;
	background-color: #fff;
	box-shadow: 0 -2rpx 10rpx rgba(0, 0, 0, 0.05);
	z-index: 100;
	.total-amount {
		flex: 1;
		display: flex;
		align-items: center;
		justify-content: center;
		font-weight: bold;
		color: #e60012;
	}
	.confirm-btn {
		flex: 1;
		background-color: #27ba9b;
		display: flex;
		align-items: center;
		justify-content: center;
		color: #fff;
		font-size: 32rpx;
		border: none;
		&::after {
			border: none;
		}
	}
}
</style>
