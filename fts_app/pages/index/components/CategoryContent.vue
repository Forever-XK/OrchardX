<template>
	<view class="category-page">
		<!-- 左侧分类侧边栏（固定区域，内部可滚动） -->
		<scroll-view scroll-y class="category-sidebar" :show-scrollbar="false">
			<view
				v-for="item in categories"
				:key="item.id"
				class="category-item"
				:class="{ active: currentCategory === item.name }"
				@click="switchCategory(item.name)"
			>
				<text class="category-name">{{ item.name }}</text>
			</view>
		</scroll-view>

		<!-- 右侧内容区 -->
		<view class="main-content">
			<!-- 顶部栏：标题+排序（固定） -->
			<view class="header-bar">
				<text class="product-count"
					>共{{ filteredProducts.length }}件商品</text
				>
				<view class="sort-btn" @click="showSortOptions">
					<text class="sort-text">{{ currentSortText }}</text>
					<text class="sort-icon">▼</text>
				</view>
			</view>

			<!-- 商品列表（独立滚动） -->
			<scroll-view
				scroll-y
				class="product-list"
				@scrolltolower="loadMore"
				:show-scrollbar="false"
			>
				<view v-if="loading" class="loading-container">
					<text>加载中...</text>
				</view>
				<view
					v-else-if="filteredProducts.length === 0"
					class="empty-container"
				>
					<text>暂无商品</text>
				</view>
				<view v-else class="product-items">
					<view
						v-for="product in paginatedProducts"
						:key="product.id"
						class="product-card"
						@click="goDetail(product.id)"
					>
						<image
							:src="
								product.mainImage || '/static/default-img.png'
							"
							class="product-img"
							mode="aspectFill"
						></image>
						<view class="product-info">
							<text class="product-name">{{ product.name }}</text>
							<text class="product-desc">{{
								product.detail ||
								product.description ||
								'新鲜水果，品质保证'
							}}</text>
							<view class="price-row">
								<text class="product-price"
									>¥{{ product.price }}</text
								>
								<view class="action-buttons">
									<view
										class="action-btn evaluate-btn"
										:class="{
											selected: isInCompare(product.id)
										}"
										@click.stop="toggleCompare(product)"
									>
										<text>{{
											isInCompare(product.id)
												? '已选'
												: '评估'
										}}</text>
									</view>
								</view>
							</view>
						</view>
					</view>
				</view>
				<view v-if="hasMore" class="load-more">
					<text>上拉加载更多</text>
				</view>
				<view v-else-if="filteredProducts.length > 0" class="no-more">
					<text>没有更多了</text>
				</view>
			</scroll-view>
		</view>

		<!-- 排序选项弹窗 -->
		<uni-popup ref="sortPopup" type="bottom">
			<view class="sort-popup">
				<view class="popup-header">
					<text class="popup-title">排序方式</text>
					<text class="popup-close" @click="closeSortPopup">×</text>
				</view>
				<view class="sort-options">
					<view
						v-for="option in sortOptions"
						:key="option.value"
						class="sort-option"
						:class="{ active: currentSort === option.value }"
						@click="selectSort(option.value, option.text)"
					>
						<text>{{ option.text }}</text>
						<text
							v-if="currentSort === option.value"
							class="check-mark"
							>✓</text
						>
					</view>
				</view>
			</view>
		</uni-popup>

		<!-- 底部对比栏 -->
		<view v-if="compareItems.length > 0" class="compare-bar">
			<view class="compare-info">
				<text class="compare-count"
					>已选 {{ compareItems.length }}/5 件商品</text
				>
				<view class="compare-actions">
					<text class="clear-compare" @click="clearCompare"
						>清空</text
					>
					<text class="start-compare" @click="startCompare"
						>开始对比</text
					>
				</view>
			</view>
		</view>
	</view>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import { fruitApi } from '@/apis/fruit'
import { useCartStore } from '@/stores/cartStore'
import { useAuthStore } from '@/stores/authStore'
interface Category {
	id: number
	name: string
}

interface FruitDetail {
	id: number
	name: string
	price: number
	mainImage: string
	detail?: string
	description?: string
	rating?: number
	saleCount?: number
	type?: string
	sweetness?: string
	origin?: string
	stock?: number
}

interface CompareItem {
	id: number
	name: string
	price: number
	image: string
	rating?: number
	type?: string
	sweetness?: string
	origin?: string
	bestValueScore?: number
	qualityScore?: number
	hotScore?: number
	potentialScore?: number
	unitValueScore?: number
	comprehensiveScore?: number
}

// Store
const cartStore = useCartStore()
const authStore = useAuthStore()

// 分类数据
const categories = ref<Category[]>([])
const currentCategory = ref('')

// 商品数据
const allProducts = ref<FruitDetail[]>([])
const loading = ref(false)

// 分页
const pageSize = 10
const currentPage = ref(1)
const paginatedProducts = computed(() => {
	const start = 0
	const end = currentPage.value * pageSize
	return filteredProducts.value.slice(0, end)
})
const hasMore = computed(() => {
	return paginatedProducts.value.length < filteredProducts.value.length
})

// 排序
interface SortOption {
	value: string
	text: string
}
const sortOptions: SortOption[] = [
	{ value: 'default', text: '默认排序' },
	{ value: 'price-asc', text: '价格从低到高' },
	{ value: 'price-desc', text: '价格从高到低' },
	{ value: 'rating', text: '评分最高' },
	{ value: 'sales', text: '销量最高' }
]
const currentSort = ref('default')
const currentSortText = ref('默认排序')

// 对比功能
const compareItems = ref<CompareItem[]>([])

// 计算属性：筛选和排序后的商品
const filteredProducts = computed(() => {
	let result = [...allProducts.value]

	// 按分类筛选
	if (currentCategory.value) {
		result = result.filter(
			(product) => product.type === currentCategory.value
		)
	}

	// 排序
	switch (currentSort.value) {
		case 'price-asc':
			result.sort((a, b) => a.price - b.price)
			break
		case 'price-desc':
			result.sort((a, b) => b.price - a.price)
			break
		case 'rating':
			result.sort((a, b) => (b.rating || 0) - (a.rating || 0))
			break
		case 'sales':
			result.sort((a, b) => (b.saleCount || 0) - (a.saleCount || 0))
			break
		default:
			// 默认按ID排序
			result.sort((a, b) => b.id - a.id)
			break
	}

	return result
})

// 排序弹窗
const sortPopup = ref()

// 获取用户信息
const getUserInfo = () => {
	try {
		const userInfoStr = uni.getStorageSync('userInfo')
		if (userInfoStr) {
			return typeof userInfoStr === 'string'
				? JSON.parse(userInfoStr)
				: userInfoStr
		}
		return null
	} catch (error) {
		console.error('获取用户信息失败:', error)
		return null
	}
}

// 加载分类数据
// 加载分类数据（直接使用本地数据）
const loadCategories = async () => {
	// 基于截图中的分类列表
	const fallbackCategories: Category[] = [
		{ id: 1, name: '苹果' },
		{ id: 2, name: '香蕉' },
		{ id: 3, name: '橙子' },
		{ id: 4, name: '葡萄' },
		{ id: 5, name: '西瓜' },
		{ id: 6, name: '草莓' },
		{ id: 7, name: '菠萝' },
		{ id: 8, name: '芒果' },
		{ id: 9, name: '梨' },
		{ id: 10, name: '桃子' },
		{ id: 11, name: '猕猴桃' },
		{ id: 12, name: '柠檬' },
		{ id: 13, name: '樱桃' },
		{ id: 14, name: '蓝莓' },
		{ id: 15, name: '石榴' },
		{ id: 16, name: '火龙果' },
		{ id: 17, name: '榴莲' },
		{ id: 18, name: '哈密瓜' },
		{ id: 19, name: '荔枝' },
		{ id: 20, name: '柿子' },
		{ id: 22, name: '椰子' },
		{ id: 21, name: '牛油果' }
	]
	categories.value = fallbackCategories
	currentCategory.value = fallbackCategories[0].name
}

// 加载所有商品
const loadAllProducts = async () => {
	loading.value = true
	try {
		const response = await fruitApi.getAllFruits()
		if (response && response.code === 1) {
			allProducts.value = response.data || []
		} else if (Array.isArray(response)) {
			allProducts.value = response
		} else {
			allProducts.value = []
		}
	} catch (error) {
		console.error('获取商品失败:', error)
		uni.showToast({
			title: '获取商品失败',
			icon: 'none'
		})
	} finally {
		loading.value = false
	}
}

// 切换分类
const switchCategory = (categoryName: string) => {
	currentCategory.value = categoryName
	currentPage.value = 1
}

// 显示排序选项
const showSortOptions = () => {
	sortPopup.value.open()
}

// 关闭排序弹窗
const closeSortPopup = () => {
	sortPopup.value.close()
}

// 选择排序
const selectSort = (value: string, text: string) => {
	currentSort.value = value
	currentSortText.value = text
	currentPage.value = 1
	closeSortPopup()
}

// 加载更多
const loadMore = () => {
	if (hasMore.value && !loading.value) {
		currentPage.value++
	}
}

// 检查是否在对比列表中
const isInCompare = (productId: number) => {
	return compareItems.value.some((item) => item.id === productId)
}

// 切换对比状态
const toggleCompare = (product: FruitDetail) => {
	const existingIndex = compareItems.value.findIndex(
		(item) => item.id === product.id
	)

	if (existingIndex !== -1) {
		compareItems.value.splice(existingIndex, 1)
		uni.showToast({
			title: '已移除对比',
			icon: 'none'
		})
	} else {
		if (compareItems.value.length >= 5) {
			uni.showToast({
				title: '最多只能选择5个商品进行对比',
				icon: 'none'
			})
			return
		}

		compareItems.value.push({
			id: product.id,
			name: product.name,
			price: product.price,
			image: product.mainImage,
			rating: product.rating,
			type: product.type,
			sweetness: product.sweetness,
			origin: product.origin
		})
		uni.showToast({
			title: '已添加到对比列表',
			icon: 'success'
		})
	}
}

// 清空对比
const clearCompare = () => {
	compareItems.value = []
}

// 获取商品智能得分
const getSmartScores = async (id: number) => {
	try {
		const response = await fruitApi.getSmartComparisonScores(id)
		return response.data || response
	} catch (error) {
		console.error(`获取商品 ${id} 得分失败:`, error)
		try {
			const response = await fruitApi.getFruitScore(id)
			return { comprehensiveScore: response.data || response }
		} catch (error2) {
			return {}
		}
	}
}

// 执行对比分析
const performAnalysis = async (items: CompareItem[]) => {
	if (items.length < 2) return '请至少选择2个商品进行对比分析'

	// 获取各商品得分
	const itemsWithScores = await Promise.all(
		items.map(async (item) => {
			const scores = await getSmartScores(item.id)
			return {
				...item,
				...scores,
				comprehensiveScore:
					scores.comprehensiveScore ||
					(item.rating || 0) * 20 - item.price / 10,
				bestValueScore:
					scores.bestValueScore ||
					(((item.rating || 0) * 20) / (item.price + 0.01)) * 10
			}
		})
	)

	// 价格分析
	const prices = itemsWithScores.map((item) => item.price)
	const avgPrice = prices.reduce((a, b) => a + b, 0) / prices.length
	const minPrice = Math.min(...prices)
	const maxPrice = Math.max(...prices)

	// 评分分析
	const ratings = itemsWithScores
		.map((item) => item.rating)
		.filter((r) => r !== undefined)
	const avgRating =
		ratings.length > 0
			? ratings.reduce((a, b) => a + b, 0) / ratings.length
			: 0

	// 找出性价比最高的商品
	const bestValueItem = [...itemsWithScores].sort(
		(a, b) => (b.bestValueScore || 0) - (a.bestValueScore || 0)
	)[0]

	// 生成报告
	let summary = `🍎 智能水果分析报告 🍎\n\n`
	summary += `📊 综合概览\n`
	summary += `• 分析商品数量: ${items.length} 个\n`
	summary += `• 价格区间: ¥${minPrice.toFixed(2)} - ¥${maxPrice.toFixed(2)}\n`
	summary += `• 平均价格: ¥${avgPrice.toFixed(2)}\n`
	summary += `• 平均评分: ${avgRating.toFixed(1)}/5.0\n\n`

	summary += `🔍 商品详情分析\n`
	itemsWithScores.forEach((item) => {
		summary += `• ${item.name}：¥${item.price.toFixed(2)}，评分${
			item.rating || '暂无'
		}/5`
		if (item.type) summary += `，类型：${item.type}`
		if (item.sweetness) summary += `，甜度：${item.sweetness}`
		if (item.origin) summary += `，产地：${item.origin}`
		summary += `\n  综合得分：${(item.comprehensiveScore || 0).toFixed(
			2
		)}，性价比：${(item.bestValueScore || 0).toFixed(2)}\n`
	})

	summary += `\n💡 购买建议\n`
	if (bestValueItem) {
		summary += `极致性价比之选：${bestValueItem.name}\n`
		summary += `价格：¥${bestValueItem.price.toFixed(
			2
		)}，性价比得分：${bestValueItem.bestValueScore?.toFixed(2)}\n`
	}

	return summary
}

// 开始对比
const startCompare = async () => {
	if (compareItems.value.length < 2) {
		uni.showToast({
			title: '请至少选择2个商品进行对比',
			icon: 'none'
		})
		return
	}

	uni.showLoading({ title: '分析中...', mask: true })
	try {
		const analysisResult = await performAnalysis(compareItems.value)
		uni.hideLoading()

		// 显示对比结果
		uni.showModal({
			title: '智能对比分析',
			content: analysisResult,
			confirmText: '确定',
			showCancel: false,
			success: (res) => {
				if (res.confirm) {
					console.log('用户确认')
				}
			}
		})
	} catch (error) {
		uni.hideLoading()
		console.error('对比分析失败:', error)
		uni.showToast({
			title: '分析失败，请重试',
			icon: 'none'
		})
	}
}

// 跳转详情
const goDetail = (id: number) => {
	uni.navigateTo({
		url: `/pages/detail/detail?id=${id}`
	})
}

// 初始化数据
onLoad(() => {
	loadCategories()
	loadAllProducts()
})
</script>

<style lang="scss" scoped>
.category-page {
	display: flex;
	flex-direction: row;
	background-color: #f5f5f5;
	height: 100vh;
	width: 100%;
	overflow: hidden; /* 防止页面整体滚动 */
}

/* 左侧分类侧边栏（固定区域，内部可滚动） */
.category-sidebar {
	width: 200rpx;
	background-color: #fff;
	border-right: 1px solid #eee;
	flex-shrink: 0;
	height: 100%;
}

.category-item {
	padding: 32rpx 20rpx;
	text-align: center;
	border-bottom: 1px solid #f0f0f0;
	position: relative;

	&.active {
		background-color: #f5f5f5;

		.category-name {
			color: #27ba9b;
			font-weight: 600;
		}

		&::before {
			content: '';
			position: absolute;
			left: 0;
			top: 50%;
			transform: translateY(-50%);
			width: 6rpx;
			height: 40rpx;
			background-color: #27ba9b;
			border-radius: 0 6rpx 6rpx 0;
		}
	}
}

.category-name {
	font-size: 28rpx;
	color: #333;
	transition: color 0.3s;
}

/* 右侧主内容区 */
.main-content {
	flex: 1;
	display: flex;
	flex-direction: column;
	height: 100%;
	overflow: hidden;
}

/* 顶部栏（固定） */
.header-bar {
	display: flex;
	justify-content: space-between;
	align-items: center;
	padding: 20rpx 24rpx;
	background-color: #fff;
	border-bottom: 1px solid #eee;
	flex-shrink: 0;

	.product-count {
		font-size: 24rpx;
		color: #999;
	}

	.sort-btn {
		display: flex;
		align-items: center;
		gap: 8rpx;
		padding: 8rpx 16rpx;
		background-color: #f5f5f5;
		border-radius: 32rpx;

		.sort-text {
			font-size: 26rpx;
			color: #333;
		}

		.sort-icon {
			font-size: 20rpx;
			color: #999;
			transform: scale(0.8);
		}
	}
}

/* 商品列表（独立滚动） */
.product-list {
	flex: 1;
	padding: 0 20rpx;
	height: 100%;
}

.product-items {
	padding-bottom: 20rpx;
}

.product-card {
	display: flex;
	background-color: #fff;
	border-radius: 16rpx;
	margin-top: 20rpx;
	margin-right: 40rpx;
	padding: 20rpx;
	box-shadow: 0 2rpx 12rpx rgba(0, 0, 0, 0.05);
}

.product-img {
	width: 180rpx;
	height: 180rpx;
	border-radius: 12rpx;
	background-color: #f0f0f0;
	flex-shrink: 0;
}

.product-info {
	flex: 1;
	margin-left: 20rpx;
	display: flex;
	flex-direction: column;
	justify-content: space-between;
}

.product-name {
	font-size: 32rpx;
	font-weight: 600;
	color: #333;
	display: -webkit-box;
	-webkit-box-orient: vertical;
	-webkit-line-clamp: 1;
	overflow: hidden;
}

.product-desc {
	font-size: 24rpx;
	color: #999;
	margin: 8rpx 0;
	display: -webkit-box;
	-webkit-box-orient: vertical;
	-webkit-line-clamp: 2;
	overflow: hidden;
}

.price-row {
	display: flex;
	justify-content: space-between;
	align-items: center;
	margin-top: 12rpx;
}

.product-price {
	font-size: 36rpx;
	font-weight: bold;
	color: #e4393c;
}

.action-buttons {
	display: flex;
	gap: 16rpx;
}

.action-btn {
	padding: 10rpx 20rpx;
	border-radius: 32rpx;
	font-size: 24rpx;

	&.cart-btn {
		background-color: #27ba9b;
		color: #fff;
	}

	&.evaluate-btn {
		background-color: #f5f5f5;
		color: #666;

		&.selected {
			background-color: #ff9800;
			color: #fff;
		}
	}
}

/* 加载状态 */
.loading-container,
.empty-container {
	display: flex;
	justify-content: center;
	align-items: center;
	padding: 100rpx 0;
	color: #999;
	font-size: 28rpx;
}

.load-more,
.no-more {
	text-align: center;
	padding: 30rpx 0;
	color: #999;
	font-size: 24rpx;
}

/* 排序弹窗 */
.sort-popup {
	background-color: #fff;
	border-radius: 32rpx 32rpx 0 0;
	padding-bottom: 40rpx;
}

.popup-header {
	display: flex;
	justify-content: space-between;
	align-items: center;
	padding: 30rpx 32rpx;
	border-bottom: 1px solid #eee;

	.popup-title {
		font-size: 32rpx;
		font-weight: 600;
		color: #333;
	}

	.popup-close {
		font-size: 48rpx;
		color: #999;
		line-height: 1;
	}
}

.sort-options {
	padding: 16rpx 0;
}

.sort-option {
	display: flex;
	justify-content: space-between;
	align-items: center;
	padding: 28rpx 32rpx;
	font-size: 28rpx;
	color: #333;

	&.active {
		color: #27ba9b;
		font-weight: 500;
	}

	.check-mark {
		color: #27ba9b;
		font-size: 32rpx;
	}
}

/* 底部对比栏 */
.compare-bar {
	position: fixed;
	bottom: 0;
	left: 0;
	right: 0;
	background-color: #fff;
	box-shadow: 0 -4rpx 20rpx rgba(0, 0, 0, 0.1);
	padding: 20rpx 32rpx;
	z-index: 100;

	.compare-info {
		display: flex;
		justify-content: space-between;
		align-items: center;

		.compare-count {
			font-size: 28rpx;
			color: #333;
		}

		.compare-actions {
			display: flex;
			gap: 32rpx;

			.clear-compare {
				font-size: 28rpx;
				color: #999;
			}

			.start-compare {
				font-size: 28rpx;
				color: #27ba9b;
				font-weight: 600;
			}
		}
	}
}
</style>
