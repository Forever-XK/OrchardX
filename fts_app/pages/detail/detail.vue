<template>
	<view class="container">
		<uni-nav-bar
			:fixed="true"
			background-color="#fff"
			status-bar
			left-icon="left"
			@clickLeft="back"
		/>
		<image :src="fruit.mainImage" mode="aspectFill" class="mainImage" />
		<view class="info">
			<view class="basic-info">
				<view class="line-one">
					<text class="price">¥{{ fruit.price }}</text>
				</view>
				<text class="name">{{ fruit.name }}</text>
			</view>
			<view class="other-info">
				<text class="desc">{{ fruit.detail }}</text>
				<view class="number-box">
					<uni-number-box
						@change="changeValue"
						v-model="quantity"
						:max="fruit.stock"
						:min="1"
					/>
				</view>
				<text class="stock">库存：{{ fruit.stock }}</text>
			</view>
		</view>

		<!-- 评论区域 -->
		<view class="comment-section" v-if="comments.length > 0">
			<view class="comment-header" @click="toggleComments">
				<view class="header-left">
					<uni-icons type="chatbubble" size="25"></uni-icons>
					<text class="comment-title">用户评价</text>
					<text class="comment-count">({{ comments.length }}条)</text>
				</view>
				<view class="header-right">
					<text class="toggle-text">{{
						showAllComments ? '收起' : '展开'
					}}</text>
					<text class="toggle-icon">{{
						showAllComments ? '▲' : '▼'
					}}</text>
				</view>
			</view>

			<view class="comment-list" v-if="showAllComments">
				<view
					v-for="comment in comments"
					:key="comment.id"
					class="comment-item"
				>
					<view class="comment-avatar">
						<image
							:src="comment.userAvatar"
							mode="aspectFill"
						></image>
					</view>
					<view class="comment-content">
						<view class="comment-user">
							<text class="username">{{
								comment.userName || '用户' + comment.customerId
							}}</text>
							<text class="comment-time">{{
								formatTime(comment.createdAt)
							}}</text>
						</view>
						<text class="comment-text">{{
							comment.comment || '暂无评价内容'
						}}</text>
					</view>
				</view>
			</view>
		</view>

		<!-- 暂无评论 -->
		<view class="no-comment" v-else>
			<text>暂无评价，快来成为第一个评价的人吧~</text>
		</view>
		<view class="bottom-placeholder"></view>
		<view class="uni-goods-nav">
			<uni-goods-nav
				:fill="true"
				:options="options"
				:buttonGroup="buttonGroup"
				@click="onClick"
				@buttonClick="buttonClick"
			/>
		</view>
	</view>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import type { Product, SellerInfo } from '@/types/fruitDetailType'
import { favoriteApi } from '@/apis/favorite'
import { useAuthStore } from '@/stores/authStore'
import { useCartStore } from '@/stores/cartStore'
import { useCommentStore } from '@/stores/commentStore'
import { onLoad } from '@dcloudio/uni-app'
import { fruitApi } from '@/apis/fruit'
import type { commentDetailRes } from '@/types/commentType'
import { userApi } from '@/apis/user'

interface EnhancedComment extends commentDetailRes {
	userAvatar: string
	userName: string
}
// 用户信息缓存，避免重复请求
const userCache = new Map<number, { avatar: string; userName: string }>()
const authStore = useAuthStore()
const cartStore = useCartStore()
const commentStore = useCommentStore()
const fruit = ref<Product>({} as Product)
const quantity = ref<number>(1)
const isFavorite = ref<boolean>(false)
const comments = ref<EnhancedComment[]>([])
const showAllComments = ref(false)

const options = reactive<any>([
	{
		icon: 'star',
		text: '收藏'
	},
	{
		icon: 'shop',
		text: '店铺',
		infoColor: 'red'
	}
])
const buttonGroup = reactive([
	{
		text: '加入购物车',
		backgroundColor: '#ff0000',
		color: '#fff'
	},
	{
		text: '立即购买',
		backgroundColor: '#ffa200',
		color: '#fff'
	}
])

// 切换评论展开/折叠
const toggleComments = () => {
	showAllComments.value = !showAllComments.value
}

// 格式化时间
const formatTime = (timeStr: string) => {
	if (!timeStr) return ''
	const date = new Date(timeStr)
	const year = date.getFullYear()
	const month = String(date.getMonth() + 1).padStart(2, '0')
	const day = String(date.getDate()).padStart(2, '0')
	return `${year}-${month}-${day}`
}

const changeValue = (value: any) => {
	console.log(value)
}

const back = () => {
	uni.navigateBack()
}

const onClick = async (e: any) => {
	if (e.index === 0) {
		await toggleFavorite()
		e.content.icon = isFavorite.value ? 'star-filled' : 'star'
		e.content.text = isFavorite.value ? '已收藏' : '收藏'
	} else if (e.index === 1) {
		if (fruit.value.sellerId) {
			uni.navigateTo({
				url: `/pages/otherShop/otherShop?sellerId=${fruit.value.sellerId}`
			})
		}
	}
}

const buttonClick = async (e: any) => {
	if (e.index === 0) {
		await addToCart()
	} else {
		await handleBuyNow()
	}
}

const addToCart = async () => {
	if (!fruit.value.stock || fruit.value.stock <= 0) {
		uni.showToast({
			title: '库存不足！',
			icon: 'none'
		})
		return
	}
	if (!authStore.isLoggedIn) {
		uni.showToast({
			title: '请先登录',
			icon: 'none'
		})
		return
	}
	try {
		const addToCartData = {
			userId: authStore.userInfo!.id,
			productId: fruit.value.id,
			quantity: quantity.value
		}
		await cartStore.addToCart(addToCartData)
		uni.showToast({
			title: `添加成功！`,
			icon: 'success'
		})
	} catch (error) {
		uni.showToast({
			title: `添加商品失败！`,
			icon: 'none'
		})
	}
}
// 购买按钮点击事件
const handleBuyNow = async () => {
	if (!fruit.value.stock || fruit.value.stock <= 0) {
		uni.showToast({
			title: '库存不足！',
			icon: 'none'
		})
		return
	}

	try {
		// 跳转到结算页面，标记为直接购买
		const productId = []
		productId.push(fruit.value.id)
		console.log(productId)
		uni.navigateTo({
			url: `/pages/settle/settle?ids=${productId}&directBuy=true&quantity=${quantity.value}`
		})
	} catch (error) {
		uni.showToast({
			title: `立即购买商品失败！`,
			icon: 'none'
		})
	}
}
// 切换收藏
const toggleFavorite = async () => {
	if (!authStore.isLoggedIn) {
		uni.showToast({
			title: '请先登录！',
			icon: 'none'
		})
		return
	}

	try {
		if (isFavorite.value) {
			const response = await favoriteApi.removeFavorite(fruit.value.id)
			if (response.code === 1) {
				isFavorite.value = false
				uni.showToast({ title: '已取消收藏', icon: 'success' })
			}
		} else {
			const response = await favoriteApi.addFavorite(fruit.value.id)
			if (response.code === 1) {
				isFavorite.value = true
				uni.showToast({ title: '收藏成功', icon: 'success' })
			}
		}
	} catch (error) {
		uni.showToast({
			title: '操作失败！',
			icon: 'none'
		})
	}
}

// 检查收藏状态
const checkFavoriteStatus = async () => {
	if (!authStore.isLoggedIn) return

	try {
		const response = await favoriteApi.checkFavorite(fruit.value.id)
		if (response.code === 1) {
			isFavorite.value = response.data
			options[0].icon = isFavorite.value ? 'star-filled' : 'star'
			options[0].text = isFavorite.value ? '已收藏' : '收藏'
		}
	} catch (error) {
		console.error('检查收藏状态失败:', error)
	}
}
// 获取用户信息（带缓存）
const fetchUserInfo = async (userId: number) => {
	if (userCache.has(userId)) {
		return userCache.get(userId)!
	}
	try {
		const res = await userApi.getUserInfoById(userId)
		if (res.code === 1 && res.data) {
			const info = {
				avatar: res.data.avatar || '/static/default-avatar.png',
				userName: res.data.username || `用户${userId}`
			}
			userCache.set(userId, info)
			return info
		}
	} catch (error) {
		console.error(`获取用户 ${userId} 信息失败`, error)
	}
	// 默认值
	return {
		avatar: '/static/default-avatar.png',
		userName: `用户${userId}`
	}
}
// 加载评论
const loadComments = async () => {
	try {
		const response = await commentStore.loadCommentsByProId(fruit.value.id)
		if (response && response.code === 1 && response.data) {
			const rawComments = response.data as commentDetailRes[]
			// 并行获取所有用户信息
			const enrichedComments = await Promise.all(
				rawComments.map(async (comment) => {
					const userInfo = await fetchUserInfo(comment.customerId)
					return {
						...comment,
						userAvatar: userInfo.avatar,
						userName: userInfo.userName
					} as EnhancedComment
				})
			)
			comments.value = enrichedComments
		}
	} catch (error) {
		console.error('加载评论失败:', error)
	}
}

const loadDetail = async (id: number) => {
	try {
		const res = await fruitApi.getFruitDetail(id)
		fruit.value = res.data
		await Promise.all([checkFavoriteStatus(), loadComments()])
	} catch (e) {
		console.error('加载详情失败', e)
	}
}

onLoad((options: any) => {
	const id = options.id
	if (id) {
		loadDetail(Number(id))
	}
})
</script>

<style lang="scss" scope>
.uni-goods-nav {
	width: 100%;
	position: fixed;
	bottom: 0;
	left: 0;
}
.mainImage {
	height: 500rpx;
	width: 100%;
}
.info {
	.basic-info {
		padding: 25rpx;
		background-color: white;
		margin-bottom: 20rpx;
		.name {
			display: block;
			margin-top: 20rpx;
			font-weight: 600;
		}
		.line-one {
			border-bottom: 2rpx solid #cccccc;
			.price {
				display: block;
				font-size: 50rpx;
				color: #e4393c;
				font-weight: bold;
			}
		}
	}
	.other-info {
		padding: 25rpx;
		background-color: white;
		.desc {
			font-size: 20rpx;
		}
		.number-box {
			margin-top: 25rpx;
			margin-bottom: 20rpx;
		}
		.stock {
			font-size: small;
		}
	}
}

/* 评论区域样式 */
.comment-section {
	background-color: white;
	margin-top: 20rpx;
	padding: 25rpx;
	border-radius: 16rpx;
}

.comment-header {
	display: flex;
	justify-content: space-between;
	align-items: center;
	padding-bottom: 20rpx;
	border-bottom: 1rpx solid #f0f0f0;

	.header-left {
		display: flex;
		align-items: center;
		gap: 8rpx;

		.comment-icon {
			font-size: 32rpx;
		}
		.comment-title {
			font-size: 28rpx;
			font-weight: bold;
			color: #333;
		}
		.comment-count {
			font-size: 24rpx;
			color: #999;
		}
	}

	.header-right {
		display: flex;
		align-items: center;
		gap: 8rpx;

		.toggle-text {
			font-size: 24rpx;
			color: #27ba9b;
		}
		.toggle-icon {
			font-size: 20rpx;
			color: #27ba9b;
		}
	}
}

.comment-list {
	margin-top: 20rpx;
}

.comment-item {
	display: flex;
	gap: 20rpx;
	padding: 20rpx 0;
	border-bottom: 1rpx solid #f5f5f5;

	&:last-child {
		border-bottom: none;
	}

	.comment-avatar {
		width: 60rpx;
		height: 60rpx;
		border-radius: 50%;
		overflow: hidden;
		flex-shrink: 0;
		background-color: #f0f0f0;

		image {
			width: 100%;
			height: 100%;
		}
	}

	.comment-content {
		flex: 1;

		.comment-user {
			display: flex;
			justify-content: space-between;
			align-items: center;
			margin-bottom: 8rpx;

			.username {
				font-size: 26rpx;
				color: #333;
				font-weight: 500;
			}
			.comment-time {
				font-size: 22rpx;
				color: #999;
			}
		}

		.comment-text {
			font-size: 26rpx;
			color: #666;
			line-height: 1.5;
		}
	}
}

/* 评论预览区域 */
.comment-preview {
	margin-top: 20rpx;

	.preview-item {
		display: flex;
		align-items: center;
		gap: 16rpx;
		padding: 16rpx 0;
		border-bottom: 1rpx solid #f5f5f5;

		.preview-avatar {
			font-size: 32rpx;
			flex-shrink: 0;
		}
		.preview-text {
			font-size: 26rpx;
			color: #666;
			line-height: 1.4;
			overflow: hidden;
			text-overflow: ellipsis;
			white-space: nowrap;
		}
	}

	.more-hint {
		text-align: center;
		padding-top: 12rpx;

		text {
			font-size: 24rpx;
			color: #27ba9b;
		}
	}
}

/* 暂无评论 */
.no-comment {
	background-color: white;
	margin-top: 20rpx;
	padding: 60rpx 25rpx;
	text-align: center;
	border-radius: 16rpx;

	text {
		font-size: 26rpx;
		color: #999;
	}
}
.bottom-placeholder {
	height: 100rpx; /* uni-goods-nav 的典型高度，可根据实际情况微调 */
}
</style>
