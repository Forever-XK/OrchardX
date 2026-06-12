<template>
	<view class="knowledge-page">
		<!-- 顶部横幅 -->
		<view class="page-banner">
			<view class="banner-content">
				<view class="banner-text">
					<text class="banner-desc"
						>探索水果世界的奇妙秘密，每天学习一个有趣的冷知识</text
					>
				</view>
				<view class="banner-stats">
					<view class="stat-item">
						<text class="stat-number">{{
							knowledgeList.length
						}}</text>
						<text class="stat-label">知识条目</text>
					</view>
					<view class="stat-item">
						<text class="stat-number">{{ categoryCount }}</text>
						<text class="stat-label">知识分类</text>
					</view>
					<view class="stat-item">
						<text class="stat-number">{{ totalLikes }}</text>
						<text class="stat-label">总点赞数</text>
					</view>
				</view>
			</view>
		</view>

		<!-- 主内容区域（滚动） -->
		<view class="main-content">
			<!-- 今日主推知识卡片 -->
			<view class="featured-card">
				<view class="card-header">
					<view class="date-display">
						<text class="date-day">{{ currentDay }}</text>
						<text class="date-week">{{ currentWeek }}</text>
						<text class="date-month-year">{{
							currentMonthYear
						}}</text>

						<view class="category-tags">
							<view
								class="category-tag"
								:style="{
									background: safeCurrentColor.light,
									color: safeCurrentColor.main
								}"
							>
								{{ currentKnowledge.category }}
							</view>
							<view
								v-if="currentKnowledge.season"
								class="season-tag"
							>
								📅 {{ getSeasonMonth(currentKnowledge.season) }}
							</view>
						</view>
					</view>
					<view class="header-info">
						<text class="knowledge-title">{{
							currentKnowledge.title
						}}</text>
						<view class="meta-info">
							<text class="meta-item"
								>🔥 热度:
								{{ getHeatLevel(currentKnowledge.likes) }}</text
							>
						</view>
					</view>
				</view>

				<view class="card-body">
					<view class="content-section">
						<view class="section-header">
							<text class="section-icon">📖</text>
							<text class="section-title">知识要点</text>
						</view>
						<text class="knowledge-content">{{
							currentKnowledge.content
						}}</text>
					</view>

					<!-- 详细信息网格 -->
					<view class="details-grid">
						<view
							v-if="currentKnowledge.nutrition"
							class="detail-card"
						>
							<view
								class="detail-header"
								:style="{ background: safeCurrentColor.light }"
							>
								<text class="detail-icon">🥗</text>
								<text class="detail-title">营养分析</text>
							</view>
							<view class="detail-content">
								<text>{{ currentKnowledge.nutrition }}</text>
							</view>
						</view>

						<view
							v-if="currentKnowledge.season"
							class="detail-card"
						>
							<view
								class="detail-header"
								:style="{ background: safeCurrentColor.light }"
							>
								<text class="detail-icon">📅</text>
								<text class="detail-title">时令季节</text>
							</view>
							<view class="detail-content">
								<text class="season-period">{{
									currentKnowledge.season
								}}</text>
								<view class="season-progress">
									<view
										class="progress-bar"
										:style="{
											width:
												getSeasonProgress(
													currentKnowledge.season
												) + '%',
											background: safeCurrentColor.main
										}"
									></view>
								</view>
								<text class="season-tip">{{
									getSeasonTip(currentKnowledge.season)
								}}</text>
							</view>
						</view>

						<view
							v-if="currentKnowledge.origin"
							class="detail-card"
						>
							<view
								class="detail-header"
								:style="{ background: safeCurrentColor.light }"
							>
								<text class="detail-icon">🌍</text>
								<text class="detail-title">地理起源</text>
							</view>
							<view class="detail-content">
								<text class="origin-place">{{
									currentKnowledge.origin
								}}</text>
							</view>
						</view>
					</view>

					<!-- 相关扩展知识 -->
					<view
						v-if="relatedKnowledge.length > 0"
						class="expansion-section"
					>
						<view class="section-header">
							<text class="section-icon">🔗</text>
							<text class="section-title">相关扩展</text>
						</view>
						<view class="expansion-list">
							<view
								v-for="item in relatedKnowledge"
								:key="item.id"
								class="expansion-item"
								@click="selectKnowledge(item)"
							>
								<view
									class="expansion-category"
									:style="{
										background: getCategoryColor(
											item.category
										).main
									}"
								>
									{{ item.category }}
								</view>
								<text class="expansion-title">{{
									item.title
								}}</text>
								<text class="expansion-excerpt"
									>{{
										item.content.substring(0, 50)
									}}...</text
								>
							</view>
						</view>
					</view>
				</view>

				<view class="card-footer">
					<view class="footer-left">
						<text class="source-info"
							>📄 来源: {{ currentKnowledge.source }}</text
						>
						<text class="publish-date"
							>📅 最后更新: {{ lastUpdated }}</text
						>
					</view>
					<view class="footer-right">
						<view
							class="action-btn"
							:class="{ liked: isLiked }"
							@click="handleLike"
						>
							<text>{{ isLiked ? '❤️ 已赞' : '👍 点赞' }}</text>
							<text class="like-count">{{
								currentKnowledge.likes
							}}</text>
						</view>
						<view class="action-btn" @click="handleShare">
							<text>📤 分享</text>
						</view>
					</view>
				</view>
			</view>

			<!-- 快捷操作栏 -->
			<view class="quick-nav">
				<view class="nav-btn" @click="refreshKnowledge">
					<text>🎲 随机冷知识</text>
				</view>
				<view class="nav-btn" @click="scrollToTop">
					<text>⬆️ 回到顶部</text>
				</view>
				<view class="nav-btn" @click="exportKnowledge">
					<text>📥 导出为笔记</text>
				</view>
			</view>

			<!-- 分类标签（横向滚动） -->
			<view class="category-filter">
				<scroll-view
					scroll-x
					class="filter-scroll"
					show-scrollbar="false"
				>
					<view class="filter-tags">
						<view
							class="tag-item"
							:class="{ active: activeCategory === '' }"
							@click="toggleCategory('')"
						>
							全部
						</view>
						<view
							v-for="(color, cat) in categoryColors"
							:key="cat"
							class="tag-item"
							:class="{ active: activeCategory === cat }"
							:style="{
								background:
									activeCategory === cat
										? color.main
										: color.light,
								color:
									activeCategory === cat ? '#fff' : color.main
							}"
							@click="toggleCategory(cat)"
						>
							{{ cat }} ({{ getCategoryCount(cat) }})
						</view>
					</view>
				</scroll-view>
			</view>

			<!-- 热门知识（横向滑动） -->
			<view class="popular-section">
				<view class="section-title-row">
					<text class="section-icon">🔥</text>
					<text class="section-title">热门知识</text>
				</view>
				<scroll-view
					scroll-x
					class="popular-scroll"
					show-scrollbar="false"
				>
					<view class="popular-list">
						<view
							v-for="(item, index) in popularKnowledge"
							:key="item.id"
							class="popular-item"
							@click="selectKnowledge(item)"
						>
							<view
								class="rank-badge"
								:style="{
									background: getCategoryColor(item.category)
										.main
								}"
								>{{ index + 1 }}</view
							>
							<view class="item-content">
								<view class="item-header">
									<view
										class="item-category"
										:style="{
											background: getCategoryColor(
												item.category
											).light,
											color: getCategoryColor(
												item.category
											).main
										}"
									>
										{{ item.category }}
									</view>
									<text class="item-likes"
										>❤️ {{ item.likes }}</text
									>
								</view>
								<text class="item-title">{{ item.title }}</text>
								<text class="item-excerpt"
									>{{
										item.content.substring(0, 35)
									}}...</text
								>
							</view>
						</view>
					</view>
				</scroll-view>
			</view>

			<!-- 当前分类下的知识列表 -->
			<view class="knowledge-list-section">
				<view class="section-title-row">
					<text class="section-icon">📚</text>
					<text class="section-title"
						>{{
							activeCategory ? activeCategory : '全部'
						}}知识</text
					>
				</view>
				<view class="knowledge-list">
					<view
						v-for="item in filteredKnowledge"
						:key="item.id"
						class="knowledge-list-item"
						@click="selectKnowledge(item)"
					>
						<view class="list-item-header">
							<view
								class="list-category"
								:style="{
									background: getCategoryColor(item.category)
										.light,
									color: getCategoryColor(item.category).main
								}"
							>
								{{ item.category }}
							</view>
							<text class="list-likes">❤️ {{ item.likes }}</text>
						</view>
						<text class="list-title">{{ item.title }}</text>
						<text class="list-excerpt"
							>{{ item.content.substring(0, 60) }}...</text
						>
					</view>
				</view>
			</view>
		</view>
	</view>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted, nextTick } from 'vue'
import {
	knowledgeList as knowledgeData,
	categoryColors,
	type Knowledge,
	type ColorScheme
} from '@/types/fruit-knowledge'

// 响应式数据
const knowledgeList = ref<Knowledge[]>(knowledgeData)
const currentKnowledge = ref<Knowledge>(knowledgeData[0])
const isLiked = ref(false)
const activeCategory = ref('')

// 地图相关
const mapPopup = ref()
const mapContainer = ref<HTMLElement | null>(null)
let chartInstance: any = null

// 默认颜色
const defaultColor: ColorScheme = { main: '#52b788', light: '#e9f5ef' }

// 辅助函数
const getCategoryColor = (category: string): ColorScheme => {
	return (
		categoryColors[category as keyof typeof categoryColors] || defaultColor
	)
}

const safeCurrentColor = computed(() =>
	getCategoryColor(currentKnowledge.value.category)
)

// 计算属性
const totalLikes = computed(() =>
	knowledgeList.value.reduce((sum, k) => sum + k.likes, 0)
)
const categoryCount = computed(
	() => new Set(knowledgeList.value.map((k) => k.category)).size
)
const currentDay = computed(() => new Date().getDate())
const currentWeek = computed(() => {
	const weeks = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']
	return weeks[new Date().getDay()]
})
const currentMonthYear = computed(() => {
	const d = new Date()
	return `${d.getMonth() + 1}月 ${d.getFullYear()}年`
})
const lastUpdated = computed(() => {
	const d = new Date()
	return `${d.getMonth() + 1}月${d.getDate()}日 ${d.getHours()}:${d
		.getMinutes()
		.toString()
		.padStart(2, '0')}`
})
const popularKnowledge = computed(() =>
	[...knowledgeList.value].sort((a, b) => b.likes - a.likes).slice(0, 6)
)
const relatedKnowledge = computed(() =>
	knowledgeList.value
		.filter(
			(k) =>
				k.category === currentKnowledge.value.category &&
				k.id !== currentKnowledge.value.id
		)
		.slice(0, 3)
)
const filteredKnowledge = computed(() => {
	if (!activeCategory.value) return knowledgeList.value
	return knowledgeList.value.filter(
		(k) => k.category === activeCategory.value
	)
})

// 方法
const getCategoryCount = (cat: string) =>
	knowledgeList.value.filter((k) => k.category === cat).length
const getHeatLevel = (likes: number) => {
	if (likes > 200) return '🔥 火爆'
	if (likes > 100) return '⭐️ 热门'
	return '📖 一般'
}
const getSeasonMonth = (season: string) => {
	if (!season) return ''
	const start = season.split('-')[0]
	return `${start}月当季`
}
const getSeasonProgress = (season: string) => {
	if (!season) return 0
	const [startStr, endStr] = season.split('-')
	const start = parseInt(startStr!)
	const end = parseInt(endStr!)
	const cur = new Date().getMonth() + 1
	if (cur >= start && cur <= end) return 100
	if (cur < start) return Math.max(10, 100 - (start - cur) * 30)
	return Math.max(10, 100 - (cur - end) * 30)
}
const getSeasonTip = (season: string) => {
	if (!season) return ''
	const [startStr] = season.split('-')
	const start = parseInt(startStr!)
	const cur = new Date().getMonth() + 1
	if (cur < start) return `距离${start}月上市还有${start - cur}个月`
	if (cur > parseInt(season.split('-')[1]!)) return '当前季节已过，期待明年'
	return '正是最佳品尝季节'
}

const selectKnowledge = (knowledge: Knowledge) => {
	currentKnowledge.value = knowledge
	isLiked.value = false
	uni.pageScrollTo({ scrollTop: 0, duration: 300 })
}

const toggleCategory = (cat: string) => {
	activeCategory.value = cat
}

const refreshKnowledge = () => {
	const random = Math.floor(Math.random() * knowledgeList.value.length)
	currentKnowledge.value = knowledgeList.value[random]
	isLiked.value = false
	uni.showToast({ title: '已切换随机知识', icon: 'none' })
}

const handleLike = () => {
	if (!isLiked.value) {
		const idx = knowledgeList.value.findIndex(
			(k) => k.id === currentKnowledge.value.id
		)
		if (idx !== -1) {
			knowledgeList.value[idx].likes++
			currentKnowledge.value = { ...knowledgeList.value[idx] }
		}
		isLiked.value = true
		uni.showToast({ title: '感谢喜欢！', icon: 'success' })
	}
}

const handleShare = () => {
	const text = `【${currentKnowledge.value.title}】\n${currentKnowledge.value.content}\n——来自水果冷知识`
	uni.setClipboardData({
		data: text,
		success: () =>
			uni.showToast({ title: '已复制到剪贴板', icon: 'success' })
	})
}

const exportKnowledge = () => {
	const content = `# ${currentKnowledge.value.title}\n\n${
		currentKnowledge.value.content
	}\n\n## 详细信息\n- 分类: ${currentKnowledge.value.category}\n- 营养: ${
		currentKnowledge.value.nutrition || '无'
	}\n- 季节: ${currentKnowledge.value.season || '无'}\n- 产地: ${
		currentKnowledge.value.origin || '无'
	}\n- 来源: ${
		currentKnowledge.value.source
	}\n\n导出时间: ${new Date().toLocaleString()}`
	// 保存为 txt 文件（uni-app 只支持保存到本地）
	uni.setClipboardData({
		data: content,
		success: () =>
			uni.showToast({ title: '内容已复制，可粘贴到笔记', icon: 'none' })
	})
}

const scrollToTop = () => {
	uni.pageScrollTo({ scrollTop: 0, duration: 300 })
}

const createMapOption = (origin: string, isFull: boolean) => {
	if (!origin) return {}
	// 简化：将起源名称映射到坐标（示例仅演示）
	const centerMap: Record<string, [number, number]> = {
		中国: [105, 35],
		东南亚: [100, 15],
		南美洲: [-60, -15],
		非洲: [20, 0],
		欧洲: [10, 50],
		北美洲: [-100, 40],
		印度: [80, 20],
		马来西亚: [110, 5],
		日本: [135, 35]
	}
	const center = centerMap[origin] || [20, 0]
	return {
		title: {
			text: `起源: ${origin}`,
			left: 'center',
			top: 10,
			textStyle: { fontSize: 12 }
		},
		tooltip: { trigger: 'item', formatter: '{b}' },
		geo: {
			map: 'world',
			roam: true,
			zoom: 1.2,
			center,
			itemStyle: { areaColor: '#eef0f2', borderColor: '#ccc' }
		},
		series: [{ type: 'map', map: 'world', geoIndex: 0, data: [] }]
	}
}

const onPopupChange = (e: any) => {
	if (!e.show && chartInstance) chartInstance.dispose()
}
const exportFullMap = () => {
	if (chartInstance) {
		const img = chartInstance.getDataURL({ type: 'png', pixelRatio: 2 })
		// 保存图片到相册
		uni.saveImageToPhotosAlbum({
			filePath: img,
			success: () =>
				uni.showToast({ title: '已保存到相册', icon: 'success' }),
			fail: () => uni.showToast({ title: '保存失败', icon: 'none' })
		})
	}
}

// 生命周期
onMounted(() => {
	// 设定滚动区域高度（减去顶部banner高度，动态计算）
	const systemInfo = uni.getSystemInfoSync()
	const bannerHeight = 180 // 预估px，实际可动态获取

	const today = new Date().getDate()
	const idx = today % knowledgeList.value.length
	currentKnowledge.value = knowledgeList.value[idx]
})
onUnmounted(() => {
	if (chartInstance) chartInstance.dispose()
})
</script>

<style lang="scss" scoped>
.knowledge-page {
	min-height: 100vh;
	padding-bottom: 40rpx; /* 底部留白 */
}

/* 顶部横幅 */
.page-banner {
	background: #fff;
	padding: 40rpx 30rpx;
	box-shadow: 0 4rpx 20rpx rgba(0, 0, 0, 0.05);
}
.banner-content {
	display: flex;
	flex-direction: column;
	gap: 20rpx;
}
.banner-text {
	.banner-title {
		font-size: 44rpx;
		font-weight: bold;
		background: linear-gradient(135deg, #34ad54, #337eff);
		background-clip: text;
		color: transparent;
		display: flex;
		align-items: center;
		gap: 12rpx;
	}
	.banner-desc {
		font-size: 28rpx;
		color: #666;
		margin-top: 12rpx;
	}
}
.banner-stats {
	display: flex;
	gap: 40rpx;
	.stat-item {
		text-align: center;
		.stat-number {
			font-size: 48rpx;
			font-weight: bold;
			color: #ffb300;
		}
		.stat-label {
			font-size: 24rpx;
			color: #666;
			margin-left: 8rpx;
		}
	}
}

/* 主滚动区域 */
.main-content {
	padding: 20rpx;
}

/* 主卡片 */
.featured-card {
	background: #fff;
	border-radius: 32rpx;
	box-shadow: 0 8rpx 24rpx rgba(0, 0, 0, 0.08);
	overflow: hidden;
	margin-bottom: 30rpx;
}
.card-header {
	padding: 30rpx;
	border-bottom: 1rpx solid #f0f0f0;
}
.date-display {
	display: flex;
	text-align: center;
	min-width: 100rpx;
	.date-day {
		font-size: 52rpx;
		font-weight: bold;
		color: #333;
	}
	.date-week {
		display: flex;
		align-items: center;
		font-size: 26rpx;
		color: #888;
	}
	.date-month-year {
		display: flex;
		align-items: center;
		font-size: 24rpx;
		color: #aaa;
	}
	.category-tags {
		display: flex;
		align-items: center;
		gap: 12rpx;
		margin-bottom: 16rpx;
		.category-tag,
		.season-tag {
			padding: 6rpx 16rpx;
			border-radius: 40rpx;
			font-size: 24rpx;
		}
	}
}
.header-info {
	.knowledge-title {
		font-size: 36rpx;
		font-weight: bold;
		text-align: center;
		color: #2c3e4e;
		margin-bottom: 12rpx;
		display: block;
	}
	.meta-info {
		display: flex;
		justify-content: center;
		.meta-item {
			font-size: 26rpx;
			color: #888;
		}
	}
}

.card-body {
	padding: 30rpx;
}
.section-header {
	display: flex;
	align-items: center;
	gap: 12rpx;
	margin-bottom: 20rpx;
	.section-icon {
		font-size: 32rpx;
	}
	.section-title {
		font-size: 32rpx;
		font-weight: bold;
	}
}
.knowledge-content {
	font-size: 28rpx;
	line-height: 1.6;
	color: #444;
}
.details-grid {
	display: flex;
	flex-direction: column;
	gap: 20rpx;
	margin: 30rpx 0;
}
.detail-card {
	border: 1rpx solid #eef0f2;
	border-radius: 24rpx;
	overflow: hidden;
	.detail-header {
		padding: 16rpx 24rpx;
		display: flex;
		align-items: center;
		gap: 12rpx;
		.detail-icon {
			font-size: 32rpx;
		}
		.detail-title {
			font-size: 28rpx;
			font-weight: bold;
		}
	}
	.detail-content {
		padding: 20rpx 24rpx;
		font-size: 26rpx;
		.season-progress {
			margin: 12rpx 0;
			height: 8rpx;
			background: #e0e0e0;
			border-radius: 4rpx;
			.progress-bar {
				height: 100%;
				border-radius: 4rpx;
				width: 0;
			}
		}
		.origin-map {
			margin-top: 12rpx;
			color: #337eff;
			text-decoration: underline;
		}
	}
}
.expansion-section {
	margin-top: 30rpx;
	.expansion-list {
		display: flex;
		flex-direction: column;
		gap: 16rpx;
		.expansion-item {
			background: #f8fafc;
			padding: 20rpx;
			border-radius: 20rpx;
			.expansion-category {
				display: inline-block;
				padding: 4rpx 16rpx;
				border-radius: 24rpx;
				color: #fff;
				font-size: 22rpx;
				margin-bottom: 10rpx;
			}
			.expansion-title {
				font-size: 28rpx;
				font-weight: bold;
				display: block;
				margin: 8rpx 0;
			}
			.expansion-excerpt {
				font-size: 24rpx;
				color: #666;
			}
		}
	}
}
.card-footer {
	display: flex;
	flex-direction: column;
	justify-content: space-between;
	align-items: center;
	padding: 20rpx 30rpx;
	background: #fafbfc;
	border-top: 1rpx solid #eee;
	.footer-left {
		font-size: 22rpx;
		color: #888;
		margin-bottom: 20rpx;
	}
	.footer-right {
		display: flex;
		gap: 20rpx;
		.action-btn {
			display: flex;
			align-items: center;
			gap: 8rpx;
			padding: 10rpx 20rpx;
			border-radius: 40rpx;
			background: #f0f0f0;
			font-size: 26rpx;
			&.liked {
				background: #ffebee;
				color: #e74c3c;
			}
		}
	}
}

/* 快捷操作 */
.quick-nav {
	display: flex;
	gap: 20rpx;
	margin-bottom: 30rpx;
	.nav-btn {
		flex: 1;
		text-align: center;
		padding: 20rpx;
		background: #fff;
		border-radius: 60rpx;
		box-shadow: 0 2rpx 8rpx rgba(0, 0, 0, 0.05);
		font-size: 28rpx;
		font-weight: 500;
	}
}

/* 分类标签横向滚动 */
.category-filter {
	margin-bottom: 30rpx;
	.filter-scroll {
		white-space: nowrap;
	}
	.filter-tags {
		display: inline-flex;
		gap: 16rpx;
		padding: 8rpx 0;
		.tag-item {
			display: inline-block;
			padding: 12rpx 28rpx;
			border-radius: 60rpx;
			font-size: 26rpx;
			background: #f0f0f0;
			color: #666;
			&.active {
				color: #fff;
				background: #52b788;
			}
		}
	}
}

/* 热门知识横向滑动 */
.popular-section {
	margin-bottom: 30rpx;
	.popular-scroll {
		white-space: nowrap;
	}
	.popular-list {
		display: inline-flex;
		gap: 20rpx;
		padding: 8rpx 0;
		.popular-item {
			display: inline-flex;
			width: 560rpx;
			background: #fff;
			border-radius: 24rpx;
			padding: 20rpx;
			box-shadow: 0 4rpx 12rpx rgba(0, 0, 0, 0.05);
			gap: 16rpx;
			.rank-badge {
				width: 48rpx;
				height: 48rpx;
				border-radius: 50%;
				background: #52b788;
				color: #fff;
				text-align: center;
				line-height: 48rpx;
				font-weight: bold;
			}
			.item-content {
				flex: 1;
				.item-header {
					display: flex;
					justify-content: space-between;
					align-items: center;
					margin-bottom: 12rpx;
					.item-category {
						padding: 4rpx 16rpx;
						border-radius: 24rpx;
						font-size: 22rpx;
					}
					.item-likes {
						font-size: 22rpx;
						color: #e74c3c;
					}
				}
				.item-title {
					font-size: 28rpx;
					font-weight: bold;
					display: block;
					margin-bottom: 8rpx;
				}
				.item-excerpt {
					font-size: 24rpx;
					color: #666;
				}
			}
		}
	}
}

/* 知识列表 */
.knowledge-list-section {
	margin-top: 10rpx;
	.knowledge-list {
		display: flex;
		flex-direction: column;
		gap: 20rpx;
		.knowledge-list-item {
			background: #fff;
			border-radius: 24rpx;
			padding: 24rpx;
			.list-item-header {
				display: flex;
				justify-content: space-between;
				margin-bottom: 12rpx;
				.list-category {
					padding: 4rpx 16rpx;
					border-radius: 24rpx;
					font-size: 22rpx;
				}
				.list-likes {
					font-size: 22rpx;
					color: #e74c3c;
				}
			}
			.list-title {
				font-size: 30rpx;
				font-weight: bold;
				display: block;
				margin-bottom: 12rpx;
			}
			.list-excerpt {
				font-size: 26rpx;
				color: #666;
			}
		}
	}
}

/* 地图模态框样式 */
.map-modal {
	width: 90vw;
	background: #fff;
	border-radius: 32rpx;
	overflow: hidden;
	.map-header {
		display: flex;
		justify-content: space-between;
		padding: 30rpx;
		background: #f8fafc;
		border-bottom: 1rpx solid #eee;
		.map-title {
			font-size: 32rpx;
			font-weight: bold;
		}
		.map-close {
			font-size: 44rpx;
			color: #999;
		}
	}
	.map-container {
		width: 100%;
		height: 500rpx;
	}
	.map-footer {
		padding: 20rpx;
		text-align: center;
		.map-tip {
			font-size: 24rpx;
			color: #888;
		}
		.map-actions {
			margin-top: 16rpx;
			.map-btn {
				background: #52b788;
				color: #fff;
				padding: 12rpx 24rpx;
				border-radius: 40rpx;
				font-size: 26rpx;
			}
		}
	}
}
</style>
