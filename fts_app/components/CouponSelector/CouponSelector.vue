<template>
	<view class="coupon-selector">
		<!-- 当前选中的优惠券展示 -->
		<view
			class="coupon-card"
			:class="{ 'has-coupon': selectedCoupon }"
			@click="openModal"
		>
			<view class="coupon-info" v-if="selectedCoupon">
				<view class="coupon-value">
					<text v-if="selectedCoupon.type === 1"
						>¥{{ selectedCoupon.discountAmount }}</text
					>
					<text v-else-if="selectedCoupon.type === 2"
						>{{
							(selectedCoupon.discountPercent * 10).toFixed(0)
						}}折</text
					>
				</view>
				<view class="coupon-details">
					<view class="coupon-name">{{ selectedCoupon.name }}</view>
					<view
						v-if="sellerGroups && sellerGroups.length > 1"
						class="coupon-apply-to"
					>
						应用到：<text class="seller-name">{{
							getSelectedSellerName(selectedCouponForSellerId)
						}}</text>
					</view>
					<view class="coupon-condition">
						<text v-if="selectedCoupon.minAmount > 0"
							>满{{ selectedCoupon.minAmount }}元可用</text
						>
						<text v-else>无门槛使用</text>
					</view>
					<view class="coupon-expire"
						>有效期至:
						{{ formatDate(selectedCoupon.expireTime) }}</view
					>
				</view>
				<view class="change-btn">更换</view>
			</view>
			<view class="no-coupon" v-else>
				<view class="select-coupon-btn">
					请选择优惠券
				</view>
				<view
					class="coupon-count"
					v-if="availableCouponsForCurrentSettlement.length > 0"
				>
					有 {{ availableCouponsForCurrentSettlement.length }} 张可用
				</view>
			</view>
		</view>

		<!-- 优惠券选择模态框 -->
		<view class="modal-mask" v-if="showModal" @click="closeModal">
			<view class="modal-container" @click.stop>
				<view class="modal-header">
					<text class="title">选择优惠券</text>
					<text
						v-if="sellerGroups && sellerGroups.length > 1"
						class="rule-hint"
						>只能选择一个订单使用</text
					>
					<text class="close" @click="closeModal">×</text>
				</view>

				<!-- 多商家时选择商家 -->
				<view
					class="seller-section"
					v-if="sellerGroups && sellerGroups.length > 1"
				>
					<view class="section-title">选择应用到哪个订单：</view>
					<scroll-view scroll-x class="seller-scroll">
						<view class="seller-options">
							<view
								v-for="seller in sellerGroups"
								:key="seller.sellerId"
								class="seller-option"
								:class="{
									selected:
										tempSelectedSellerId === seller.sellerId
								}"
								@click="tempSelectedSellerId = seller.sellerId"
							>
								<view class="seller-info">
									<text class="seller-name">{{
										seller.sellerName
									}}</text>
									<text class="seller-subtotal"
										>订单金额：¥{{
											seller.subtotal.toFixed(2)
										}}</text
									>
								</view>
								<view
									class="seller-check"
									v-if="
										tempSelectedSellerId === seller.sellerId
									"
								>
									<text class="iconfont icon-check"></text>
								</view>
							</view>
						</view>
					</scroll-view>
					<view v-if="!tempSelectedSellerId" class="seller-hint">
						<text class="iconfont icon-info"></text>
						请先选择一个订单
					</view>
				</view>

				<!-- 单商家提示 -->
				<view
					v-else-if="sellerGroups && sellerGroups.length === 1"
					class="single-seller-hint"
				>
					<text class="iconfont icon-store"></text>
					商家：{{ sellerGroups[0]?.sellerName }}
				</view>

				<!-- 优惠券列表 -->
				<scroll-view scroll-y class="coupon-list" v-if="canShowList">
					<view
						v-for="coupon in filteredCoupons"
						:key="coupon.userCouponId"
						class="coupon-item"
						:class="{
							available: canUseCoupon(coupon),
							disabled: !canUseCoupon(coupon),
							selected:
								tempSelectedCoupon?.userCouponId ===
								coupon.userCouponId
						}"
						@click="selectCouponItem(coupon)"
					>
						<view class="coupon-left">
							<view class="coupon-value">
								<text v-if="coupon.type === 1"
									>¥{{ coupon.discountAmount }}</text
								>
								<text v-else-if="coupon.type === 2"
									>{{
										(coupon.discountPercent * 10).toFixed(
											0
										)
									}}折</text
								>
							</view>
							<view class="coupon-type">{{
								coupon.type === 1 ? '满减券' : '折扣券'
							}}</view>
						</view>
						<view class="coupon-right">
							<view class="coupon-name">{{ coupon.name }}</view>
							<view class="coupon-condition">
								<text v-if="coupon.minAmount > 0"
									>满{{ coupon.minAmount }}元可用</text
								>
								<text v-else>无门槛使用</text>
							</view>
							<view class="coupon-time"
								>有效期至:
								{{ formatDate(coupon.expireTime) }}</view
							>
							<view
								class="coupon-apply-info"
								v-if="sellerGroups && sellerGroups.length > 1"
							>
								将应用于：{{
									getSelectedSellerName(tempSelectedSellerId)
								}}
							</view>
							<view class="coupon-discount">
								预计节省: ¥{{
									calculateDiscount(coupon).toFixed(2)
								}}
							</view>
						</view>
						<view
							class="coupon-status"
							:class="{ available: canUseCoupon(coupon) }"
						>
							{{ canUseCoupon(coupon) ? '可使用' : '不可用' }}
						</view>
						<view
							v-if="
								tempSelectedCoupon?.userCouponId ===
								coupon.userCouponId
							"
							class="selected-mark"
						>
							<text class="iconfont icon-check-circle"></text>
						</view>
					</view>

					<view
						v-if="filteredCoupons.length === 0"
						class="empty-coupons"
					>
						<text class="iconfont icon-ticket"></text>
						<text>暂无可用优惠券</text>
					</view>
				</scroll-view>

				<!-- 底部操作 -->
				<view class="modal-footer" v-if="filteredCoupons.length > 0">
					<button
						class="btn-cancel"
						@click="clearSelected"
						v-if="selectedCoupon"
					>
						不使用优惠券
					</button>
					<button
						class="btn-confirm"
						@click="confirmSelection"
						:disabled="
							sellerGroups &&
							sellerGroups.length > 1 &&
							!tempSelectedSellerId
						"
					>
						确认选择
					</button>
				</view>
			</view>
		</view>
	</view>
</template>

<script setup>
import { ref, computed, watch } from 'vue'

const props = defineProps({
	coupons: { type: Array, default: () => [] }, // 所有可用优惠券
	sellerGroups: { type: Array, default: () => [] }, // 商家分组列表
	selectedCoupon: { type: Object, default: null }, // 当前选中的优惠券
	selectedCouponForSellerId: { type: Number, default: null } // 优惠券应用的商家ID
})

const emit = defineEmits(['select-coupon', 'clear-coupon', 'select-seller'])

// 内部状态
const showModal = ref(false)
const tempSelectedSellerId = ref(null)
const tempSelectedCoupon = ref(null)

// 计算属性：当前结算可用的优惠券（基于所有商家订单金额门槛过滤，并标注可用商家列表）
const availableCouponsForCurrentSettlement = computed(() => {
	if (!props.coupons.length || !props.sellerGroups.length) return []

	const couponMap = new Map()
	props.sellerGroups.forEach((seller) => {
		const amount = seller.subtotal
		props.coupons.forEach((coupon) => {
			if (amount >= (coupon.minAmount || 0)) {
				const key = coupon.userCouponId
				if (!couponMap.has(key)) {
					couponMap.set(key, {
						...coupon,
						availableSellers: [seller.sellerId]
					})
				} else {
					const existing = couponMap.get(key)
					if (!existing.availableSellers.includes(seller.sellerId)) {
						existing.availableSellers.push(seller.sellerId)
					}
				}
			}
		})
	})
	return Array.from(couponMap.values())
})

// 是否可以展示优惠券列表（多商家需要先选商家）
const canShowList = computed(() => {
	if (props.sellerGroups.length <= 1) return true
	return tempSelectedSellerId.value !== null
})

// 过滤后的优惠券（根据选中的商家）
const filteredCoupons = computed(() => {
	if (!props.sellerGroups.length) return []
	// 单商家直接返回所有可用优惠券
	if (props.sellerGroups.length === 1) {
		const seller = props.sellerGroups[0]
		return availableCouponsForCurrentSettlement.value.filter((c) =>
			c.availableSellers.includes(seller.sellerId)
		)
	}
	// 多商家
	if (tempSelectedSellerId.value) {
		return availableCouponsForCurrentSettlement.value.filter((c) =>
			c.availableSellers.includes(tempSelectedSellerId.value)
		)
	}
	return []
})

// 获取商家名称
const getSelectedSellerName = (sellerId) => {
	if (!sellerId) return ''
	const seller = props.sellerGroups.find((s) => s.sellerId === sellerId)
	return seller?.sellerName || `卖家${sellerId}`
}

// 格式化日期
const formatDate = (dateStr) => {
	if (!dateStr) return ''
	const date = new Date(dateStr)
	return `${date.getFullYear()}.${(date.getMonth() + 1)
		.toString()
		.padStart(2, '0')}.${date.getDate().toString().padStart(2, '0')}`
}

// 检查优惠券是否可用于当前选中的商家
const canUseCoupon = (coupon) => {
	if (props.sellerGroups.length === 1) {
		const seller = props.sellerGroups[0]
		return coupon.availableSellers?.includes(seller.sellerId) || false
	}
	if (tempSelectedSellerId.value) {
		return (
			coupon.availableSellers?.includes(tempSelectedSellerId.value) ||
			false
		)
	}
	return false
}

// 计算优惠券可节省金额
const calculateDiscount = (coupon) => {
	let orderAmount = 0
	if (props.sellerGroups.length === 1) {
		orderAmount = props.sellerGroups[0]?.subtotal || 0
	} else if (tempSelectedSellerId.value) {
		const seller = props.sellerGroups.find(
			(s) => s.sellerId === tempSelectedSellerId.value
		)
		orderAmount = seller?.subtotal || 0
	} else {
		return 0
	}
	if (orderAmount < (coupon.minAmount || 0)) return 0
	if (coupon.type === 1) {
		return coupon.discountAmount || 0
	} else if (coupon.type === 2) {
		const discount = orderAmount * (1 - (coupon.discountPercent || 0))
		if (coupon.maxDiscountAmount)
			return Math.min(discount, coupon.maxDiscountAmount)
		return discount
	}
	return 0
}

// 打开模态框
const openModal = () => {
	tempSelectedSellerId.value = props.selectedCouponForSellerId || null
	tempSelectedCoupon.value = props.selectedCoupon || null
	// 单商家自动选中该商家
	if (props.sellerGroups.length === 1 && !tempSelectedSellerId.value) {
		tempSelectedSellerId.value = props.sellerGroups[0].sellerId
	}
	showModal.value = true
}

const closeModal = () => {
	showModal.value = false
	tempSelectedSellerId.value = null
	tempSelectedCoupon.value = null
}

// 选择优惠券项
const selectCouponItem = (coupon) => {
	if (!canUseCoupon(coupon)) {
		uni.showToast({ title: '该优惠券不满足使用条件', icon: 'none' })
		return
	}
	if (tempSelectedCoupon.value?.userCouponId === coupon.userCouponId) {
		tempSelectedCoupon.value = null
	} else {
		tempSelectedCoupon.value = coupon
	}
}

// 清除优惠券
const clearSelected = () => {
	emit('clear-coupon')
	closeModal()
	uni.showToast({ title: '已取消使用优惠券', icon: 'none' })
}

// 确认选择
const confirmSelection = () => {
	if (props.sellerGroups.length > 1 && !tempSelectedSellerId.value) {
		uni.showToast({ title: '请选择要应用优惠券的订单', icon: 'none' })
		return
	}
	if (!tempSelectedCoupon.value) {
		uni.showToast({ title: '请选择优惠券', icon: 'none' })
		return
	}
	let sellerId = tempSelectedSellerId.value
	if (props.sellerGroups.length === 1 && !sellerId) {
		sellerId = props.sellerGroups[0].sellerId
	}
	emit('select-coupon', tempSelectedCoupon.value)
	if (sellerId) {
		emit('select-seller', sellerId)
	}
	closeModal()
}

// 监听外部选中的优惠券变化，同步内部临时状态
watch(
	() => props.selectedCoupon,
	(newVal) => {
		if (!newVal) tempSelectedCoupon.value = null
	}
)
</script>

<style lang="scss" scoped>
.coupon-selector {
	margin: 20rpx 0;
}

.coupon-card {
	background: #fff;
	padding: 30rpx;
	box-shadow: 0 4rpx 12rpx rgba(0, 0, 0, 0.05);
	transition: all 0.3s;

	&.has-coupon {
		background: linear-gradient(135deg, #ff6b6b, #ee5a52);
		color: #fff;
	}

	.coupon-info {
		display: flex;
		align-items: center;
		gap: 20rpx;

		.coupon-value {
			font-size: 44rpx;
			font-weight: bold;
			min-width: 120rpx;
		}

		.coupon-details {
			flex: 1;

			.coupon-name {
				font-weight: 600;
				font-size: 30rpx;
				margin-bottom: 8rpx;
			}

			.coupon-apply-to,
			.coupon-condition,
			.coupon-expire {
				font-size: 24rpx;
				opacity: 0.9;
			}

			.seller-name {
				color: #fff;
				font-weight: 500;
			}
		}

		.change-btn {
			background: rgba(255, 255, 255, 0.2);
			padding: 12rpx 24rpx;
			border-radius: 30rpx;
			font-size: 26rpx;
			border: 1rpx solid rgba(255, 255, 255, 0.5);
		}
	}

	.no-coupon {
		display: flex;
		justify-content: space-between;
		align-items: center;

		.select-coupon-btn {
			color: #999;
			display: flex;
			align-items: center;
			gap: 12rpx;
		}

		.coupon-count {
			color: #666;
			font-size: 26rpx;
		}
	}
}

/* 模态框样式 */
.modal-mask {
	position: fixed;
	top: 0;
	left: 0;
	right: 0;
	bottom: 0;
	background: rgba(0, 0, 0, 0.5);
	display: flex;
	align-items: center;
	justify-content: center;
	z-index: 1000;
}

.modal-container {
	width: 85%;
	max-height: 80vh;
	background: #fff;
	border-radius: 32rpx;
	display: flex;
	flex-direction: column;
	overflow: hidden;
}

.modal-header {
	padding: 30rpx;
	border-bottom: 1rpx solid #eee;
	display: flex;
	align-items: center;
	justify-content: space-between;
	position: relative;

	.title {
		font-size: 36rpx;
		font-weight: bold;
	}

	.rule-hint {
		font-size: 24rpx;
		color: #ff6b6b;
		margin-left: 20rpx;
	}

	.close {
		font-size: 48rpx;
		color: #999;
		padding: 0 10rpx;
	}
}

.seller-section {
	padding: 20rpx 30rpx;
	border-bottom: 1rpx solid #f0f0f0;

	.section-title {
		font-size: 28rpx;
		color: #333;
		margin-bottom: 20rpx;
	}
}

.seller-scroll {
	white-space: nowrap;
}

.seller-options {
	display: inline-flex;
	gap: 20rpx;
}

.seller-option {
	display: inline-flex;
	align-items: center;
	justify-content: space-between;
	padding: 20rpx;
	border: 1rpx solid #ddd;
	border-radius: 16rpx;
	min-width: 260rpx;
	background: #f8f8f8;

	&.selected {
		border-color: #27ba9b;
		background: #f0f9f7;
	}

	.seller-info {
		.seller-name {
			font-weight: bold;
			display: block;
			margin-bottom: 8rpx;
		}
		.seller-subtotal {
			font-size: 24rpx;
			color: #666;
		}
	}
	.seller-check {
		color: #27ba9b;
		font-size: 36rpx;
	}
}

.seller-hint {
	margin-top: 20rpx;
	padding: 16rpx;
	background: #fff3cd;
	border-radius: 12rpx;
	color: #856404;
	font-size: 26rpx;
	display: flex;
	align-items: center;
	gap: 10rpx;
}

.single-seller-hint {
	padding: 24rpx 30rpx;
	background: #f8f9fa;
	font-size: 28rpx;
	display: flex;
	align-items: center;
	gap: 12rpx;
	border-bottom: 1rpx solid #eee;
}

.coupon-list {
	flex: 1;
	max-height: 500rpx;
	padding: 20rpx;
}

.coupon-item {
	position: relative;
	display: flex;
	height: 160rpx;
	background: linear-gradient(135deg, #ff6b6b, #ee5a52);
	border-radius: 16rpx;
	margin-bottom: 20rpx;
	overflow: hidden;

	&.available {
		background: linear-gradient(135deg, #ff6b6b, #ee5a52);
	}
	&.disabled {
		opacity: 0.6;
		background: #95a5a6;
	}
	&.selected {
		box-shadow: 0 0 0 2rpx #27ba9b;
	}

	.coupon-left {
		width: 140rpx;
		display: flex;
		flex-direction: column;
		justify-content: center;
		align-items: center;
		color: #fff;
		position: relative;
		&::after {
			content: '';
			position: absolute;
			right: -10rpx;
			top: 20rpx;
			bottom: 20rpx;
			width: 20rpx;
			background: radial-gradient(
						circle at 0 20rpx,
						transparent 10rpx,
						#fff 10rpx
					)
					0 20rpx,
				radial-gradient(
						circle at 0 60rpx,
						transparent 10rpx,
						#fff 10rpx
					)
					0 60rpx,
				radial-gradient(
						circle at 0 100rpx,
						transparent 10rpx,
						#fff 10rpx
					)
					0 100rpx,
				radial-gradient(
						circle at 0 140rpx,
						transparent 10rpx,
						#fff 10rpx
					)
					0 140rpx;
			background-size: 20rpx 20rpx;
			background-repeat: repeat-y;
		}
		.coupon-value {
			font-size: 40rpx;
			font-weight: bold;
		}
		.coupon-type {
			font-size: 22rpx;
		}
	}
	.coupon-right {
		flex: 1;
		background: #fff;
		padding: 16rpx;
		display: flex;
		flex-direction: column;
		justify-content: center;
		.coupon-name {
			font-weight: bold;
			font-size: 28rpx;
		}
		.coupon-condition,
		.coupon-time,
		.coupon-apply-info {
			font-size: 22rpx;
			color: #666;
		}
		.coupon-discount {
			font-size: 24rpx;
			color: #e60012;
			margin-top: 6rpx;
		}
	}
	.coupon-status {
		position: absolute;
		top: 12rpx;
		right: 12rpx;
		padding: 4rpx 12rpx;
		border-radius: 20rpx;
		font-size: 22rpx;
		color: #fff;
		background: rgba(0, 0, 0, 0.3);
		&.available {
			background: rgba(255, 255, 255, 0.3);
		}
	}
	.selected-mark {
		position: absolute;
		top: 8rpx;
		right: 8rpx;
		color: #27ba9b;
		font-size: 40rpx;
	}
}

.empty-coupons {
	text-align: center;
	padding: 60rpx;
	color: #999;
	.iconfont {
		font-size: 60rpx;
		margin-bottom: 20rpx;
		display: block;
	}
}

.modal-footer {
	padding: 24rpx 30rpx;
	border-top: 1rpx solid #eee;
	display: flex;
	gap: 20rpx;
	button {
		flex: 1;
		height: 80rpx;
		border-radius: 40rpx;
		font-size: 28rpx;
		border: none;
	}
	.btn-cancel {
		background: #f5f5f5;
		color: #666;
	}
	.btn-confirm {
		background: #27ba9b;
		color: #fff;
		&:disabled {
			background: #ccc;
		}
	}
}
</style>
