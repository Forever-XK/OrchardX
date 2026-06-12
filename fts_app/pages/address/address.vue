<template>
	<view>
		<uni-nav-bar
			:fixed="true"
			background-color="#fff"
			status-bar
			left-icon="left"
			right-icon="plus"
			:title="isSelectMode ? '选择收货地址' : '收货地址'"
			@clickLeft="back"
			@clickRight="addNewAddress"
		/>
		<view class="address-list">
			<view class="main-content" v-for="address in addresses">
				<view class="row-one">
					<text class="address-name">{{ address.name }}</text>
					<text class="phone">{{ address.phone }}</text>
				</view>
				<text class="row-two">{{ address.region }}</text>
				<view class="row-three">
					<!-- 选择模式：显示选择按钮 -->
					<view
						v-if="isSelectMode"
						class="select-btn"
						@click="selectAddress(address.id)"
					>
						选　择
					</view>
					<!-- 普通模式：显示默认地址勾选、编辑、删除 -->
					<template v-else>
						<uni-icons
							:type="
								address.isDefault
									? 'checkbox-filled'
									: 'checkbox'
							"
							:color="address.isDefault ? '#27ba9b' : '#333'"
							size="15"
							@click="setDefault(address.id)"
							>默认地址</uni-icons
						>
						<view class="btns">
							<uni-icons
								type="compose"
								size="15"
								@click="editAddress(address.id)"
								>编辑</uni-icons
							>
							<uni-icons
								type="trash"
								size="15"
								@click="deleteAddress(address.id)"
								>删除</uni-icons
							>
						</view>
					</template>
				</view>
			</view>
		</view>
	</view>
</template>

<script setup lang="ts">
import { ref, reactive, computed } from 'vue'
import { useAddressStore } from '@/stores/addressStore'
import { useAuthStore } from '@/stores/authStore'
import { onShow,onLoad } from '@dcloudio/uni-app'

const addressStore = useAddressStore()
const authStore = useAuthStore()

const isSelectMode = ref(false)

const addresses = computed(() => addressStore.getTransformedAddressList())
// 加载地址列表
const loadAddresses = async () => {
	try {
		const success = await addressStore.fetchAddressList()
		if (!success) {
			uni.showToast({
				title: '加载地址列表失败',
				icon: 'none'
			})
		}
	} catch (error) {
		uni.showToast({
			title: '加载地址列表失败',
			icon: 'none'
		})
	}
}
// 选择地址（选择模式专用）
const selectAddress = (id: number) => {
  uni.$emit('selectAddress', { addressId: id })
  uni.navigateBack()
}
const addNewAddress = () => {
	uni.navigateTo({
		url: `/pages/addressForm/addressForm`
	})
}
const editAddress = (id: number) => {
	uni.navigateTo({
		url: `/pages/addressForm/addressForm?id=${id}`
	})
}
// 删除地址
const deleteAddress = async (id: number) => {
	try {
		await addressStore.deleteAddress(id)
	} catch (error) {
		uni.showToast({
			title: '删除失败！',
			icon: 'none'
		})
	}
}
// 设为默认地址
const setDefault = async (id: number) => {
	try {
		await addressStore.setDefaultAddress(id)
	} catch (error) {
		uni.showToast({
			title: '删除失败！',
			icon: 'none'
		})
	}
}
const back = () => {
	uni.navigateBack()
}
onLoad((options: any) => {
	if (options && options.selectMode === 'true') {
		isSelectMode.value = true
	}
	loadAddresses()
})
</script>

<style lang="scss" scoped>
.main-content {
	background-color: #fff;
	margin-bottom: 20rpx;
	box-shadow: 0 10rpx 20rpx rgba(0, 0, 0, 0.1);
	.row-one {
		display: flex;
		gap: 20rpx;
		.phone,
		.address-name {
			display: block;
			font-size: 35rpx;
			font-weight: bold;
			padding: 20rpx;
		}
	}
	.row-two {
		display: block;
		color: #666;
		margin: 0 20rpx;
		padding-bottom: 20rpx;
		font-size: 30rpx;
		font-style: italic;
		border-bottom: 3rpx solid rgba(0, 0, 0, 0.1);
	}
	.row-three {
		display: flex;
		justify-content: space-between;
		padding: 25rpx;
		.btns {
			display: flex;
			gap: 20rpx;
		}
	}
}
.select-btn {
	background-color: #27ba9b;
	color: #fff;
	padding: 6rpx 30rpx;
	border-radius: 40rpx;
	font-size: 28rpx;
	display: inline-flex;
	align-items: center;
	justify-content: center;
}
</style>
