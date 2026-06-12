<template>
	<view class="coupon-card" :class="couponCardClass">
		<view class="coupon-left">
			<view class="coupon-value">
				<text class="value-text" v-if="coupon.type === 1">
					¥{{ coupon.discountAmount }}
				</text>
				<text class="value-text" v-else-if="coupon.type === 2">
					{{ (coupon.discountPercent * 10).toFixed(0) }}折
				</text>
			</view>
			<view class="coupon-type">
				{{ getCouponTypeText(coupon.type) }}
			</view>
		</view>
		<view class="coupon-right">
			<view class="coupon-name">{{ coupon.name }}</view>
			<view class="coupon-condition">
				<text v-if="coupon.minAmount > 0"
					>满{{ coupon.minAmount }}元可用</text
				>
				<text v-else>无门槛使用</text>
			</view>
			<view class="coupon-time">
				有效期至：{{ formatDate(coupon.expireTime) }}
			</view>
		</view>

		<!-- 使用状态标签 -->
		<view class="coupon-status" :class="getStatusClass(coupon)">
			{{ getStatusText(coupon) }}
		</view>
	</view>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
const props = defineProps({
	coupon: {
		type: Object,
		required: true,
		default: () => ({})
	}
})
const showDetailModal = ref(false)
const couponCardClass = computed(() => {
	const status = getCouponStatus(props.coupon)
	return {
		'coupon-available': status === 'available',
		'coupon-used': status === 'used',
		'coupon-expired': status === 'expired'
	}
})
// 获取优惠券类型文本
const getCouponTypeText = (type: number) => {
	const typeMap = {
		1: '满减券',
		2: '折扣券'
	}
	return typeMap[type] || '未知类型'
}
// 获取使用范围文本
const getUseScopeText = (scope: number) => {
	const scopeMap = {
		1: '全场通用',
		2: '指定分类',
		3: '指定商品'
	}
	return scopeMap[scope] || '未知范围'
}
// 获取优惠券状态
const getCouponStatus = (coupon: any) => {
	const now = new Date()
	const expireTime = new Date(coupon.expireTime)

	if (coupon.status === 2) return 'used' // 已使用
	if (now > expireTime) return 'expired' // 已过期
	if (coupon.status === 1) return 'available' // 可使用
	return 'expired' // 默认已过期
}
// 获取状态文本
const getStatusText = (coupon: any) => {
	const statusMap = {
		available: '可使用',
		used: '已使用',
		expired: '已过期'
	}
	return statusMap[getCouponStatus(coupon)]
}
// 获取状态样式类
const getStatusClass = (coupon: any) => {
	return `status-${getCouponStatus(coupon)}`
}

// 检查是否可用
const isAvailable = (coupon: any) => {
	return getCouponStatus(coupon) === 'available'
}

// 日期格式化
const formatDate = (dateString: string) => {
	const date = new Date(dateString)
	return `${date.getFullYear()}.${date.getMonth() + 1}.${date.getDate()}`
}

const formatDateTime = (dateString: string) => {
	const date = new Date(dateString)
	return date.toLocaleString('zh-CN', {
		year: 'numeric',
		month: '2-digit',
		day: '2-digit',
		hour: '2-digit',
		minute: '2-digit'
	})
}

// 显示详情模态框
const showCouponDetail = () => {
	showDetailModal.value = true
}

// 关闭详情模态框
const closeDetailModal = () => {
	showDetailModal.value = false
}
</script>

<style lang="scss">
	.coupon-card {
	  position: relative;
	  display: flex;
	  height: 250rpx;
	  background: linear-gradient(135deg, #ff6b6b, #ee5a52);
	  border-radius: 15rpx;
	  margin-bottom: 20rpx;
	  overflow: hidden;
	  box-shadow: 0 4rpx 12rpx rgba(0, 0, 0, 0.1);
	}
	/* 不同状态的优惠券样式 */
.coupon-available {
  background: linear-gradient(135deg, #ff6b6b, #ee5a52);
}

.coupon-used {
  background: linear-gradient(135deg, #95a5a6, #7f8c8d);
}

.coupon-expired {
  background: linear-gradient(135deg, #bdc3c7, #95a5a6);
}

/* 左侧样式 */
.coupon-left {
  position: relative;
  width: 180rpx;
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  color: white;
  padding: 15rpx;
}

.coupon-left::after {
  content: '';
  position: absolute;
  right: -10rpx;
  top: 20rpx;
  bottom: 20rpx;
  width: 30rpx;
  background: #fff;
}

.value-text {
  font-size: 60rpx;
  font-weight: bold;
  margin-bottom: 10rpx;
}

.coupon-type {
  font-size: 20rpx;
  opacity: 0.9;
}

/* 右侧样式 */
.coupon-right {
  flex: 1;
  padding: 25rpx;
  background: #fff;
  display: flex;
  flex-direction: column;
  justify-content: center;
}

.coupon-name {
  font-size: 35rpx;
  font-weight: bold;
  margin-bottom: 15rpx;
}

.coupon-condition {
  font-size: 20rpx;
  color: #666;
  margin-bottom: 10px;
}

.coupon-time {
  font-size: 20rpx;
  color: #999;
}

/* 状态标签 */
.coupon-status {
  position: absolute;
  top: 10rpx;
  right: 10rpx;
  padding: 9rpx 24rpx;
  border-radius: 10rpx;
  font-size: 20rpx;
  color: white;
}

.status-available {
  background: rgba(255, 255, 255, 0.3);
}

.status-used {
  background: rgba(149, 165, 166, 0.8);
}

.status-expired {
  background: rgba(189, 195, 199, 0.8);
}
</style>
