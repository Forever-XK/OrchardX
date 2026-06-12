<template>
	<view>
		<uni-nav-bar
			:fixed="true"
			background-color="#fff"
			status-bar
			left-icon="left"
			title="关注"
			@clickLeft="back"
		/>
		<view class="total"> {{ followingList.length }}人</view>
		<view class="content">
			<view
				class="items"
				v-for="(user, _) in followingList"
				@click="goToShop(user.id)"
			>
				<view class="user-avatar">
					<image
						:src="user.avatar || defaultAvatar"
						mode="aspectFill"
					></image>
					<view class="other-info">
						<view class="shopName">
							{{ user.shopName }}
						</view>
						<view class="slogan">
							{{ user.slogan }}
						</view>
					</view>
				</view>

				<view class="toggle-btn" @click.stop="toggleFollow(user)">
					<uni-icons
						type="heart-filled"
						size="25"
						color="#e4393c"
					></uni-icons>
					已关注
				</view>
			</view>
		</view>
	</view>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { followApi } from '@/apis/follow'
import { onLoad,onShow } from '@dcloudio/uni-app'
import type { FollowUser } from '../../types/followType'
const defaultAvatar =
	'https://fruit-trading-system.oss-cn-beijing.aliyuncs.com/29f5fe22-a883-465d-9140-6323d791b8a4.png'
const followingList = ref<FollowUser[]>([])
const loading = ref(false)
// 加载关注列表
const loadFollowingList = async () => {
	try {
		loading.value = true
		const response = await followApi.getFollowingList()

		if (response.code === 1 && response.data) {
			// 为每个用户添加 isFollowing 状态
			followingList.value = response.data.map((user) => ({
				...user,
				isFollowing: true
			}))
		} else {
			uni.showToast({
				title: '获取列表失败！',
				icon: 'none'
			})
		}
	} catch (error) {
		uni.showToast({
			title: '获取列表失败！',
			icon: 'none'
		})
	} finally {
		loading.value = false
	}
}
// 切换关注状态
const toggleFollow = async (user: any) => {
	try {
		if (user.isFollowing) {
			// 取消关注
			const response = await followApi.removeFollow(user.id)
			if (response.code === 1) {
				user.isFollowing = false
				// 从列表中移除
				followingList.value = followingList.value.filter(
					(u) => u.id !== user.id
				)
			}
		} else {
			// 添加关注
			const response = await followApi.addFollow(user.id)
			if (response.code === 1) {
				user.isFollowing = true
			}
		}
	} catch (error) {
		uni.showToast({
			title: '操作失败！',
			icon: 'none'
		})
	}
}
const goToShop = (userId: number) => {
	uni.navigateTo({
		url: `/pages/otherShop/otherShop?sellerId=${userId}`
	})
}

const back = () => {
	uni.switchTab({
		url: '/pages/my/my'
	})
}
onShow(() => {
	loadFollowingList()
})
</script>

<style lang="scss" scoped>
.total {
	font-weight: bold;
	padding: 20rpx;
}
.content {
	width: 100%;
	padding: 20rpx;
	.items {
		display: flex;
		justify-content: space-between;
		padding: 10rpx 0;
		border-bottom: 3rpx solid rgba(0, 0, 0, 0.1);
		.user-avatar {
			display: flex;
			gap: 20rpx;
			image {
				width: 100rpx;
				height: 100rpx;
				border-radius: 50%;
				border: 5rpx solid #27ba9b;
			}
			.shopName {
				font-size: 32rpx;
				font-weight: bold;
				margin: 10rpx 0 10rpx 5rpx;
			}
			.slogan {
				font-size: 25rpx;
				display: -webkit-box; /* 将对象作为弹性伸缩盒子模型显示 */
				-webkit-box-orient: vertical; /* 设置子元素的排列方式为垂直 */
				-webkit-line-clamp: 1; /* 限制在1行内显示文本 */
				overflow: hidden;
				text-overflow: ellipsis; /* 使用省略号表示文本溢出 */
			}
		}
		.toggle-btn {
			display: flex;
			align-items: center;
			margin-right: 15%;
		}
	}
}
</style>
