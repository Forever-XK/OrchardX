<template>
	<view class="container">
		<uni-nav-bar
			:fixed="true"
			background-color="#fff"
			status-bar
			left-icon="left"
			title="优惠券"
			@clickLeft="back"
		/>
		<!-- 优惠券标签页 -->
		<view class="coupon-tabs">
			<view
				v-for="tab in tabs"
				:key="tab.id"
				class="tab-item"
				:class="{ active: activeTab === tab.id }"
				@click="switchTab(tab.id)"
			>
				{{ tab.name }}
			</view>
		</view>

		<!-- 优惠券列表 -->
		<view class="coupon-list">
			<CouponCard
				v-for="coupon in filteredCoupons"
				:key="coupon.userCouponId"
				:coupon="coupon"
			/>

			<!-- 空状态 -->
			<view v-if="filteredCoupons.length === 0" class="empty-state">
				<uni-icons type="mail-open" size="20"></uni-icons>
				<text>暂无优惠券</text>
			</view>
		</view>
	</view>
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import { useCouponStore } from '@/stores/couponStore'
import { onLoad } from '@dcloudio/uni-app'
const couponStore = useCouponStore()
// 响应式数据
const activeTab = ref<string>('available')
const loading = ref<boolean>(false)
const error = ref<string>('')

// 标签页数据
const tabs = ref([
	{ id: 'available', name: '可使用' },
	{ id: 'used', name: '已使用' },
	{ id: 'expired', name: '已过期' }
])
const filteredCoupons = computed(() => {
	const now = new Date()

	return couponStore.coupons.filter((coupon) => {
		const expireTime = new Date(coupon.expireTime)

		switch (activeTab.value) {
			case 'available':
				return coupon.status === 1 && expireTime > now
			case 'used':
				return coupon.status === 2
			case 'expired':
				return coupon.status === 3 || expireTime <= now
			default:
				return true
		}
	})
})
const switchTab = (tabId: string) => {
	activeTab.value = tabId
}
const back = () => {
	uni.switchTab({
		url:"/pages/my/my"
	})
}
// 加载优惠券数据
const loadCoupons = async () => {
	loading.value = true
	error.value = ''
	try {
		// 根据当前标签获取对应的状态
		let status
		switch (activeTab.value) {
			case 'available':
				status = 1 // 未使用
				break
			case 'used':
				status = 2 // 已使用
				break
			case 'expired':
				status = 3 // 已过期
				break
			default:
				status = undefined
		}

		const success = await couponStore.fetchCoupons(status)
		if (!success) {
			error.value = couponStore.error || '获取优惠券失败'
		}
	} catch (err) {
		error.value = '网络错误，请稍后重试'
		console.error('加载优惠券失败:', err)
	} finally {
		loading.value = false
	}
}
watch(activeTab, () => {
	loadCoupons()
})
onLoad(() => {
	loadCoupons()
})
</script>

<style lang="scss">
	.container{
		padding: 20rpx;
	}
	.coupon-tabs {
	  display: flex;
	  background: #F8F9FA;
	  border-radius: 15rpx;
	  padding: 5rpx;
	  margin-bottom: 20rpx;
	  box-shadow: 0 2rpx 8rpx rgba(0, 0, 0, 0.05);
	}
	
	.tab-item {
	  flex: 1;
	  text-align: center;
	  padding: 25rpx;
	  border-radius: 15rpx;
	  font-weight: 500;
	  color: #666;
	}
	
	.tab-item.active {
	  background: linear-gradient(135deg, #ff6b6b, #ee5a52);
	  color: white;
	  box-shadow: 0 2rpx 8rpx rgba(255, 107, 107, 0.3);
	}
	.empty-state {
	  text-align: center;
	  padding: 60rpx 20rpx;
	  background: #E8E9EA;
	  border-radius: 15rpx;
	  box-shadow: 0 2rpx 8rpx rgba(0, 0, 0, 0.05);
	}
</style>
