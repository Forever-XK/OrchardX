<template>
	<view>
		<view class="header" :style="{ paddingTop: headerTop }">
			<view class="header-icon" @click="handleNavigate('secure')">
				<uni-icons type="locked" size="25"></uni-icons>
				<text>安全</text>
			</view>
			<view class="header-icon" @click="handleNavigate('address')">
				<uni-icons type="location" size="25"></uni-icons>
				<text>地址</text>
			</view>
			<view class="header-icon" @click="handleLogout">
				<uni-icons type="circle-filled" size="25"></uni-icons>
				<text>退出</text>
			</view>
		</view>
		<view class="basic-info" @click="handleNavigate('profile')">
			<view class="avatar">
				<image :src="userAvatar" mode="aspectFill"></image>
			</view>
			<text class="user-name">{{ userName }}</text>
		</view>
		<view class="function-cards">
			<view class="card-row">
				<view
					class="function-card"
					@click="handleNavigate('favorites')"
				>
					<uni-icons
						type="star"
						size="35"
						color="#ffaa00"
					></uni-icons>
					<text>收藏</text>
				</view>
				<view class="function-card" @click="handleNavigate('follow')">
					<uni-icons
						type="heart"
						size="35"
						color="#ffaa00"
					></uni-icons>
					<text>关注</text>
				</view>
				<view class="function-card" @click="handleNavigate('shop')">
					<uni-icons
						type="shop"
						size="35"
						color="#ffaa00"
					></uni-icons>
					<text>店铺</text>
				</view>
				<view class="function-card" @click="handleNavigate('coupon')">
					<uni-icons
						type="flag"
						size="35"
						color="#ffaa00"
					></uni-icons>
					<text>优惠券</text>
				</view>
			</view>
			<view class="card-row">
				<view class="function-card" @click="handleNavigate('order')">
					<uni-icons
						type="calendar"
						size="40"
						color="#ffaa00"
					></uni-icons>
					<text>订单</text>
				</view>
				<view
					class="function-card"
					@click="handleNavigate('inventory')"
				>
					<uni-icons
						type="gift"
						size="40"
						color="#ffaa00"
					></uni-icons>
					<text>库存</text>
				</view>
				<view class="function-card" @click="handleNavigate('comment')">
					<uni-icons
						type="chatbubble"
						size="40"
						color="#ffaa00"
					></uni-icons>
					<text>评价</text>
				</view>
				<view
					class="function-card"
					@click="handleNavigate('afterSale')"
				>
					<uni-icons
						type="phone"
						size="40"
						color="#ffaa00"
					></uni-icons>
					<text>售后</text>
				</view>
			</view>
		</view>
		<view class="order">
			<text class="title">订单</text>
			<view class="content">
				<!-- 待付款 -->
				<view class="content-item" @click="goToOrder('2')">
					<view class="icon-wrapper">
						<uni-icons
							type="wallet"
							size="30"
							color="#00aaff"
						></uni-icons>
						<view class="badge" v-if="pendingPaymentCount > 0">
							{{
								pendingPaymentCount > 99
									? '99+'
									: pendingPaymentCount
							}}
						</view>
					</view>
					<text>待付款</text>
				</view>
				<!-- 待收货 -->
				<view class="content-item" @click="goToOrder('4')">
					<view class="icon-wrapper">
						<uni-icons
							type="notification"
							size="30"
							color="#00aaff"
						></uni-icons>
						<view class="badge" v-if="pendingReceiptCount > 0">
							{{
								pendingReceiptCount > 99
									? '99+'
									: pendingReceiptCount
							}}
						</view>
					</view>
					<text>待收货</text>
				</view>
				<!-- 待评价 -->
				<view class="content-item" @click="goToOrder('5')">
					<view class="icon-wrapper">
						<uni-icons
							type="chatboxes"
							size="30"
							color="#00aaff"
						></uni-icons>
						<view class="badge" v-if="pendingReviewCount > 0">
							{{
								pendingReviewCount > 99
									? '99+'
									: pendingReviewCount
							}}
						</view>
					</view>
					<text>待评价</text>
				</view>
				<!-- 已完成 -->
				<view class="content-item" @click="goToOrder('6')">
					<view class="icon-wrapper">
						<uni-icons
							type="checkbox"
							size="30"
							color="#00aaff"
						></uni-icons>
						<view class="badge" v-if="completedCount > 0">
							{{ completedCount > 99 ? '99+' : completedCount }}
						</view>
					</view>
					<text>已完成</text>
				</view>
				<view class="content-item" @click="handleNavigate('order')">
					<uni-icons type="right" size="25"></uni-icons>
					<text>更多</text>
				</view>
			</view>
		</view>
		<view class="stock">
			<text class="title">库存</text>
			<view class="content">
				<view class="content-item" @click="goToInventory('1')">
					<uni-icons
						type="loop"
						size="30"
						color="#00aaff"
					></uni-icons>
					<text>待售出</text>
				</view>
				<view class="content-item" @click="goToInventory('3')">
					<uni-icons
						type="navigate"
						size="30"
						color="#00aaff"
					></uni-icons>
					<text>待发货</text>
				</view>
				<view class="content-item" @click="goToInventory('4')">
					<uni-icons
						type="notification"
						size="30"
						color="#00aaff"
					></uni-icons>
					<text>待收货</text>
				</view>
				<view class="content-item" @click="goToInventory('8')">
					<uni-icons
						type="paperplane"
						size="30"
						color="#00aaff"
					></uni-icons>
					<text>售后中</text>
				</view>
				<view class="content-item" @click="handleNavigate('inventory')">
					<uni-icons type="right" size="25"></uni-icons>
					<text>更多</text>
				</view>
			</view>
		</view>
	</view>
</template>

<script setup lang="ts">
import { onLoad, onShow } from '@dcloudio/uni-app'
import { ref, computed } from 'vue'
import { useAuthStore } from '@/stores/authStore'
import { orderApi } from '@/apis/order' // 引入订单API

const safeAreaTop = ref(0)
const authStore = useAuthStore()
const headerTop = computed(() => `${safeAreaTop.value}px`)
const userAvatar = computed(() => authStore.userInfo?.avatar)
const userName = computed(() => {
	if (!authStore.isLoggedIn) {
		return '未登录'
	}
	return authStore.userInfo?.username || '用户'
})

// 订单数量状态
const pendingPaymentCount = ref(0) // 待付款 (status=1)
const pendingReceiptCount = ref(0) // 待收货 (status=3)
const pendingReviewCount = ref(0) // 待评价 (status=4)
const completedCount = ref(0) // 已完成 (status=5)

// 获取各个状态的订单数量
const fetchOrderCounts = async () => {
	// 未登录时清零并返回
	if (!authStore.isLoggedIn || !authStore.userInfo?.id) {
		pendingPaymentCount.value = 0
		pendingReceiptCount.value = 0
		pendingReviewCount.value = 0
		completedCount.value = 0
		return
	}

	const userId = authStore.userInfo.id
	// 需要统计的状态码
	const statusList = [
		{ status: 1, target: pendingPaymentCount }, // 待付款
		{ status: 3, target: pendingReceiptCount }, // 待收货
		{ status: 4, target: pendingReviewCount }, // 待评价
		{ status: 5, target: completedCount } // 已完成
	]

	// 并发请求各个状态的订单列表
	const requests = statusList.map(({ status }) =>
		orderApi.getOrderList(userId, status)
	)

	try {
		const responses = await Promise.all(requests)
		responses.forEach((res, index) => {
			const { target } = statusList[index]
			if (res.code === 1 && Array.isArray(res.data)) {
				target.value = res.data.length
			} else {
				target.value = 0
			}
		})
	} catch (error) {
		console.error('获取订单数量失败', error)
		// 请求失败时清零，避免显示错误数量
		pendingPaymentCount.value = 0
		pendingReceiptCount.value = 0
		pendingReviewCount.value = 0
		completedCount.value = 0
	}
}

const handleNavigate = (page: string) => {
	uni.navigateTo({
		url: `/pages/${page}/${page}`
	})
}
const handleLogout = async () => {
	await authStore.logout()
	uni.navigateTo({
		url: '/pages/login/login'
	})
}

const goToInventory = (id: string) => {
	uni.navigateTo({
		url: `/pages/inventory/inventory?id=${id}`
	})
}
const goToOrder = (id: string) => {
	uni.navigateTo({
		url: `/pages/order/order?id=${id}`
	})
}

onLoad(() => {
	const { safeAreaInsets } = uni.getWindowInfo()
	safeAreaTop.value = safeAreaInsets.top || 0
	// 加载订单数量
	fetchOrderCounts()
})

// 每次页面显示时刷新数量（例如从订单页返回后）
onShow(() => {
	fetchOrderCounts()
})
</script>

<style lang="scss">
.header {
	display: flex;
	justify-content: flex-end;
	.header-icon {
		display: flex;
		width: 100rpx;
		flex-direction: column;
		justify-content: center;
		text {
			font-size: 25rpx;
			text-align: center;
		}
	}
}
.basic-info {
	display: flex;
	gap: 20rpx;
	height: 150rpx;
	border-radius: 15rpx;
	margin: 3%;
	background-color: #fff;
	background-image: url('/static/imgs/avatarBgi.png');
	background-size: cover;
	.avatar {
		margin: 25rpx 0 0 25rpx;
		height: 100rpx;
		width: 100rpx;
		image {
			border-radius: 50%;
			height: 100%;
			width: 100%;
			border: 5rpx solid #fff;
		}
	}
	.user-name {
		font-weight: 600;
		height: 100%;
		margin-top: 50rpx;
	}
}
.function-cards {
	padding: 20rpx 16rpx 10rpx 16rpx;
	margin: 3%;
	border-radius: 15rpx;
	background-color: #fff;
	.card-row {
		display: flex;
		justify-content: space-between;
		margin-bottom: 20px;
		.function-card {
			display: flex;
			width: 100rpx;
			flex-direction: column;
			justify-content: center;
			text {
				font-size: 25rpx;
				text-align: center;
			}
		}
	}
}
.order,
.stock {
	border-radius: 15rpx;
	margin: 3%;
	padding: 10rpx 0 10rpx 0;
	background-color: #fff;
	.title {
		display: block;
		margin: 20rpx;
	}
	.content {
		display: flex;
		gap: 20rpx;
		justify-content: space-between;
		.content-item {
			display: flex;
			width: 100rpx;
			flex-direction: column;
			justify-content: center;
			text {
				font-size: 25rpx;
				text-align: center;
			}
			.icon-wrapper {
				position: relative;
				display: inline-block;
				width: 60rpx;
				margin: 0 auto;
				.badge {
					position: absolute;
					top: -12rpx;
					right: -12rpx;
					min-width: 32rpx;
					height: 32rpx;
					line-height: 32rpx;
					padding: 0 8rpx;
					background-color: #ff3b30;
					color: #fff;
					font-size: 20rpx;
					border-radius: 32rpx;
					text-align: center;
					white-space: nowrap;
					box-shadow: 0 0 4rpx rgba(0, 0, 0, 0.2);
				}
			}
		}
	}
}
</style>
