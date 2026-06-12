<template>
	<view class="container">
		<!-- 顶部分段控制器 -->
		<view class="header" :style="{ paddingTop: headerTop }">
			<uni-segmented-control
				:current="current"
				:values="items"
				style-type="text"
				active-color="#e4393c"
				@clickItem="onClickItem"
			/>
			<view>
				<SearchBox v-model="keyword" @search="handleSearch" />
			</view>
		</view>
		<!-- 内容区域 -->
		<view :style="{ paddingTop: headerTop }">
			<HomeContent
				ref="homeContentRef"
				v-if="current === 0"
				class="content"
			/>
			<RankingContent
				v-else-if="current === 1"
				ref="rankingContentRef"
				class="content"
			/>
			<CategoryContent v-else-if="current === 2" />
			<KnowledgeContent v-else-if="current === 3" />
		</view>
	</view>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted, nextTick } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import HomeContent from './components/HomeContent.vue'
import RankingContent from './components/RankingContent.vue'
import CategoryContent from './components/CategoryContent.vue'
import KnowledgeContent from './components/KnowledgeContent.vue'

const current = ref(0)
const items = ['推荐', '排行榜', '分类', '每日知识']
const keyword = ref('')
const homeContentRef = ref<any>(null)
const rankingContentRef = ref<any>(null)
const safeAreaTop = ref(0)
const headerTop = computed(() => `${safeAreaTop.value}px`)

const handleSearch = (val: string) => {
	uni.navigateTo({
		url: `/pages/search/search?keyword=${encodeURIComponent(val)}`
	})
}

const onClickItem = (e: any) => {
	if (current.value !== e.currentIndex) {
		current.value = e.currentIndex
	}
}

// 处理从首页跳转到排行榜的事件
const handleSwitchToRank = (data: { key: string }) => {
	// 切换到排行榜 Tab
	if (current.value !== 1) {
		current.value = 1
		// 等待 RankingContent 渲染完成后再调用 setRankType
		nextTick(() => {
			rankingContentRef.value?.setRankType(data.key)
		})
	} else {
		// 已经在排行榜 Tab，直接切换类型
		rankingContentRef.value?.setRankType(data.key)
	}
}

onShow(() => {
	const { safeAreaInsets } = uni.getWindowInfo()
	safeAreaTop.value = safeAreaInsets.top || 0
	if (current.value === 0 && homeContentRef.value) {
		homeContentRef.value.refreshData()
	}
})

// 监听全局事件
onMounted(() => {
	uni.$on('switchToRank', handleSwitchToRank)
})

onUnmounted(() => {
	uni.$off('switchToRank', handleSwitchToRank)
})
</script>

<style lang="scss">
.header {
	position: fixed;
	top: 0;
	left: 0;
	right: 0;
	width: 100%;
	z-index: 999;
	background: #fff;
}
.container {
	min-height: 100vh;
	background: #e5f3ef;
	padding-top: 160rpx; /* 预留 header 高度，根据实际调整 */
}
.content {
	padding: 20rpx;
}
</style>
