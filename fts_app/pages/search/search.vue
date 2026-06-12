<template>
	<view>
		<uni-nav-bar
			:fixed="true"
			background-color="#fff"
			status-bar
			left-icon="left"
			title="搜索结果"
			@clickLeft="back"
		/>
		<SearchBox v-model="searchKeyword" @search="onSearch" />

		<!-- 使用 scroll-view 监听滚动到底部 -->
		<scroll-view
			scroll-y
			:style="{ height: scrollViewHeight }"
			@scrolltolower="loadMore"
			lower-threshold="100"
		>
			<view class="items">
				<view v-for="item in productList" :key="item.id" class="item">
					<FruitCard
						:id="item.id"
						:name="item.name"
						:image="item.image"
						:price="item.price"
						:rating="item.rating"
						:tag="item.tag"
						:stock="item.stock"
					/>
				</view>
			</view>

			<!-- 加载状态提示 -->
			<view v-if="loadingMore" class="loading-tip">加载中...</view>
			<view v-else-if="!hasMore && productList.length > 0" class="no-more-tip">没有更多了</view>
		</scroll-view>
	</view>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { onLoad, onReady } from '@dcloudio/uni-app'
import { useFruitStore } from '@/stores/fruitStore'

const fruitStore = useFruitStore()
const searchKeyword = ref('')
const keyword = ref('')
const productList = ref<any[]>([])

// 分页状态
const pageNum = ref(1)
const pageSize = 10
const total = ref(0)
const loading = ref(false)       // 初次加载/刷新
const loadingMore = ref(false)   // 加载更多中
const hasMore = computed(() => productList.value.length < total.value)

// 动态计算 scroll-view 高度（占满剩余屏幕）
const scrollViewHeight = ref('100vh')
onReady(() => {
	// 获取屏幕高度减去导航栏和搜索框高度（需要根据实际元素调整）
	const systemInfo = uni.getSystemInfoSync()
	const windowHeight = systemInfo.windowHeight
	// 假设头部占 150px（可动态测量）
	scrollViewHeight.value = `${windowHeight - 150}px`
})

// 获取搜索结果（是否重置）
const fetchSearchResults = async (isReset = true) => {
	if (!searchKeyword.value.trim()) {
		productList.value = []
		total.value = 0
		pageNum.value = 1
		return
	}

	if (isReset) {
		pageNum.value = 1
		productList.value = []
		loading.value = true
	} else {
		loadingMore.value = true
	}

	try {
		const params = {
			keyword: searchKeyword.value.trim(),
			pageNum: pageNum.value,
			pageSize: pageSize
		}
		const response = await fruitStore.searchFruits(params)
		if (response.code === 1 && response.data) {
			const newList = response.data.list.map((item: any) => ({
				id: item.id,
				name: item.name,
				price: item.price,
				stock: item.stock,
				image: item.mainImage || item.image,
				rating: item.rating || 0,
				tag: item.tag || (item.rating >= 4.5 ? '高分' : '推荐'),
				description: item.description
			}))
			if (isReset) {
				productList.value = newList
			} else {
				productList.value.push(...newList)
			}
			total.value = response.data.total || 0
		} else {
			if (isReset) productList.value = []
			total.value = 0
		}
	} catch (error) {
		console.error(error)
		if (isReset) productList.value = []
		total.value = 0
	} finally {
		loading.value = false
		loadingMore.value = false
	}
}

// 触底加载更多
const loadMore = () => {
	if (loadingMore.value || !hasMore.value) return
	pageNum.value++
	fetchSearchResults(false)
}

// 搜索（重置列表）
const onSearch = (val: string) => {
	searchKeyword.value = val
	fetchSearchResults(true)
}

// 接收首页参数
onLoad((options: any) => {
	if (options?.keyword) {
		keyword.value = decodeURIComponent(options.keyword)
		if (keyword.value) {
			searchKeyword.value = keyword.value
			fetchSearchResults(true)
		}
	}
})

const back = () => {
	uni.switchTab({ url: '/pages/home/home' })
}
</script>

<style lang="scss" scoped>
.items {
	display: flex;
	flex-wrap: wrap;
	width: 100%;
}
.item {
	width: 50%;
	box-sizing: border-box;
	padding: 10rpx;
}
.loading-tip, .no-more-tip {
	text-align: center;
	padding: 20rpx;
	font-size: 28rpx;
	color: #999;
}
</style>