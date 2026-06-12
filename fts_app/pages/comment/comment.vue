<template>
	<view class="comments-page">
		<uni-nav-bar
			:fixed="true"
			background-color="#fff"
			status-bar
			left-icon="left"
			title="我的评论"
			@clickLeft="back"
		/>

		<!-- 评论列表 -->
		<view
			class="comments-scroll"
			:refresher-enabled="true"
			:refresher-triggered="refreshing"
			@refresherrefresh="onRefresh"
		>
			<view v-if="commentList.length > 0" class="comments-list">
				<view
					v-for="item in commentList"
					:key="item.id"
					class="comment-card"
					@click="goDetail(item.fruitId)"
				>
					<!-- 商品信息区域 -->
					<view class="product-info">
						<image
							class="product-image"
							:src="getFruitImage(item.fruitId)"
							mode="aspectFill"
						/>
						<view class="product-details">
							<text class="product-name">{{
								getFruitName(item.fruitId)
							}}</text>
							<text class="comment-time">{{
								formatTime(item.createdAt)
							}}</text>
						</view>
					</view>

					<!-- 评论内容区域 -->
					<view class="comment-content">
						<text class="comment-text">{{
							item.comment || '该用户没有留下评论'
						}}</text>
					</view>
				</view>
			</view>

			<!-- 空状态 -->
			<view v-else class="empty-state">
				<image
					class="empty-icon"
					src="/static/empty-comment.png"
					mode="aspectFit"
				/>
				<text class="empty-text">暂无评论记录</text>
				<text class="empty-hint">去购买商品并发表你的评价吧~</text>
			</view>
		</view>
		<Loading :show="loading" />
	</view>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { commentApi } from '@/apis/comment'
import { fruitApi } from '@/apis/fruit'
import type { commentDetailRes } from '@/types/commentType'
import { getGlobalUserId } from '../../utils/globalUserId'

// 响应式数据
const loading = ref(false)
const refreshing = ref(false)
const commentList = ref<commentDetailRes[]>([])
const fruitMap = ref<Map<number, { name: string; image: string }>>(new Map())

// 格式化时间
const formatTime = (timeStr: string): string => {
	if (!timeStr) return ''
	const date = new Date(timeStr)
	const year = date.getFullYear()
	const month = String(date.getMonth() + 1).padStart(2, '0')
	const day = String(date.getDate()).padStart(2, '0')
	const hour = String(date.getHours()).padStart(2, '0')
	const minute = String(date.getMinutes()).padStart(2, '0')
	return `${year}-${month}-${day} ${hour}:${minute}`
}

// 获取水果名称
const getFruitName = (fruitId: number): string => {
	const fruit = fruitMap.value.get(fruitId)
	return fruit?.name || `商品ID: ${fruitId}`
}

// 获取水果图片
const getFruitImage = (fruitId: number): string => {
	const fruit = fruitMap.value.get(fruitId)
	return fruit?.image || '/static/default-fruit.png'
}
const goDetail = (id: number) => {
	uni.navigateTo({
		url: `/pages/detail/detail?id=${id}`
	})
}
// 加载水果详情（批量）
const loadFruitDetails = async (fruitIds: number[]) => {
	// 去重
	const uniqueIds = [...new Set(fruitIds)]
	// 过滤已经加载过的
	const needLoadIds = uniqueIds.filter((id) => !fruitMap.value.has(id))

	if (needLoadIds.length === 0) return

	// 并发请求水果详情
	const promises = needLoadIds.map((fruitId) =>
		fruitApi
			.getFruitDetail(fruitId)
			.then((res) => {
				if (res.code === 1 && res.data) {
					fruitMap.value.set(fruitId, {
						name: res.data.name,
						image: res.data.mainImage || '/static/default-fruit.png'
					})
				} else {
					// 加载失败，设置默认值
					fruitMap.value.set(fruitId, {
						name: `商品ID: ${fruitId}`,
						image: '/static/default-fruit.png'
					})
				}
			})
			.catch(() => {
				fruitMap.value.set(fruitId, {
					name: `商品ID: ${fruitId}`,
					image: '/static/default-fruit.png'
				})
			})
	)

	await Promise.all(promises)
}

// 加载评论列表
const loadComments = async () => {
	const userId = getGlobalUserId()
	loading.value = true
	if (!userId) {
		uni.showToast({
			title: '请先登录',
			icon: 'none'
		})
		loading.value = false
		return
	}

	try {
		const response = await commentApi.getCommentsByUserId(userId)

		if (response.code === 1 && response.data) {
			// 按时间倒序排列（最新的在前）
			const sortedList = [...response.data].sort(
				(a, b) =>
					new Date(b.createdAt).getTime() -
					new Date(a.createdAt).getTime()
			)
			commentList.value = sortedList

			// 提取所有水果ID并加载详情
			const fruitIds = sortedList.map((item) => item.fruitId)
			if (fruitIds.length > 0) {
				await loadFruitDetails(fruitIds)
			}
		} else {
			uni.showToast({
				title: response.msg || '加载评论失败',
				icon: 'none'
			})
		}
	} catch (error) {
		console.error('加载评论失败:', error)
		uni.showToast({
			title: '网络错误，请稍后重试',
			icon: 'none'
		})
	} finally {
		loading.value = false
		refreshing.value = false
	}
}

// 下拉刷新
const onRefresh = async () => {
	refreshing.value = true
	await loadComments()
}
const back = () => {
	uni.switchTab({
		url: '/pages/my/my'
	})
}
onMounted(() => {
	loadComments()
})
</script>

<style lang="scss" scoped>
.comments-page {
	min-height: 100vh;
}

.loading-container {
	display: flex;
	flex-direction: column;
	align-items: center;
	justify-content: center;
	padding-top: 200rpx;
}

.loading-icon {
	width: 60rpx;
	height: 60rpx;
	border: 4rpx solid #e0e0e0;
	border-top-color: #27ba9b;
	border-radius: 50%;
	animation: spin 0.8s linear infinite;
}

@keyframes spin {
	to {
		transform: rotate(360deg);
	}
}

.loading-text {
	margin-top: 20rpx;
	font-size: 28rpx;
	color: #999;
}

.comments-scroll {
	height: 100vh;
}

.comments-list {
	padding: 24rpx;
}

.comment-card {
	background-color: #fff;
	border-radius: 24rpx;
	padding: 28rpx;
	margin-bottom: 24rpx;
	box-shadow: 0 4rpx 12rpx rgba(0, 0, 0, 0.04);
	transition: all 0.3s ease;

	&:active {
		transform: scale(0.98);
	}
}

.product-info {
	display: flex;
	align-items: center;
	margin-bottom: 20rpx;
	padding-bottom: 20rpx;
	border-bottom: 1rpx solid #f0f0f0;
}

.product-image {
	width: 96rpx;
	height: 96rpx;
	border-radius: 16rpx;
	background-color: #f8f8f8;
	margin-right: 20rpx;
}

.product-details {
	flex: 1;
	display: flex;
	flex-direction: column;
	gap: 8rpx;
}

.product-name {
	font-size: 30rpx;
	font-weight: 600;
	color: #1a1a1a;
	line-height: 1.4;
}

.comment-time {
	font-size: 24rpx;
	color: #999;
}

.comment-content {
	padding-top: 8rpx;
}

.comment-text {
	font-size: 28rpx;
	line-height: 1.5;
	color: #333;
	word-break: break-all;
}

.empty-state {
	display: flex;
	flex-direction: column;
	align-items: center;
	justify-content: center;
	padding-top: 200rpx;
}

.empty-icon {
	width: 200rpx;
	height: 200rpx;
	opacity: 0.6;
}

.empty-text {
	margin-top: 32rpx;
	font-size: 32rpx;
	font-weight: 500;
	color: #666;
}

.empty-hint {
	margin-top: 16rpx;
	font-size: 26rpx;
	color: #999;
}
</style>
