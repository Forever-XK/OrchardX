<template>
	<uni-popup ref="popupRef" type="center" :mask-click="false">
		<view class="modal-container">
			<view class="modal-header">
				<text class="title">系统评估结果</text>
				<view class="close-btn" @click="closeModal">✕</view>
			</view>

			<scroll-view scroll-y class="modal-body">
				<!-- 水果类型 -->
				<view class="result-item">
					<text class="result-label">水果类型识别</text>
					<view class="type-result">
						<text class="type-tag">{{
							analysisResult.type || '未知类型'
						}}</text>
					</view>
				</view>

				<!-- 质量分析 -->
				<view class="result-item">
					<text class="result-label">质量品相分析</text>
					<view class="quality-result">
						<text class="quality-tag" :class="qualityTagClass">{{
							qualityText
						}}</text>
						<text class="quality-desc">{{
							qualityDescription
						}}</text>
					</view>
				</view>

				<!-- 图文一致性分析 -->
				<view class="result-item">
					<view class="result-label">
						<text>图文一致性分析</text>
						<text
							v-if="analysisResult.consistencyScore"
							class="score-badge"
							>{{
								analysisResult.consistencyScore.toFixed(1)
							}}%</text
						>
					</view>
					<view class="consistency-result">
						<view class="progress-bar">
							<view
								class="progress-fill"
								:style="{ width: consistencyPercent }"
								:class="consistencyLevel"
							></view>
						</view>
						<view class="consistency-text">
							<text :class="consistencyColorClass">{{
								analysisResult.consistency || '未评估'
							}}</text>
						</view>
						<text
							v-if="analysisResult.consistencyDetails"
							class="consistency-desc"
							>{{ analysisResult.consistencyDetails }}</text
						>
					</view>
				</view>

				<!-- 上架建议 -->
				<view class="suggestion-box">
					<view class="suggestion-title">
						<text>📋 上架建议</text>
					</view>
					<text class="suggestion-text">{{ suggestion }}</text>
					<text
						v-if="analysisResult.consistencyScore < 50"
						class="consistency-warning"
					>
						⚠️ 图文一致性较低，可能会影响买家信任度
					</text>
				</view>
			</scroll-view>

			<view class="modal-footer">
				<button class="cancel-btn" @click="closeModal">取消</button>
				<button
					class="confirm-btn"
					@click="confirmUpload"
					:disabled="analysisResult.consistencyScore < 30"
				>
					确认上架
				</button>
			</view>
		</view>
	</uni-popup>
</template>

<script setup>
import { ref, computed, watch } from 'vue'

const props = defineProps({
	modelValue: Boolean,
	analysisResult: {
		type: Object,
		default: () => ({
			type: '',
			quality: '',
			consistency: '',
			consistencyScore: 0,
			consistencyDetails: ''
		})
	}
})
const emit = defineEmits(['update:modelValue', 'confirm-upload'])

const popupRef = ref(null)
const show = ref(false)

watch(
	() => props.modelValue,
	(val) => {
		if (val) popupRef.value?.open()
		else popupRef.value?.close()
	}
)

const closeModal = () => {
	emit('update:modelValue', false)
}

const confirmUpload = () => {
	emit('confirm-upload')
	closeModal()
}

// 质量相关
const qualityText = computed(() => {
	const q = props.analysisResult.quality
	if (!q) return '未评估'
	if (q.includes('excellent')) return '优秀'
	if (q.includes('good')) return '良好'
	if (q.includes('fair')) return '一般'
	if (q.includes('poor')) return '较差'
	if (q.includes('bad')) return '很差'
	return q
})
const qualityTagClass = computed(() => {
	const q = props.analysisResult.quality
	if (!q) return 'tag-info'
	if (q.includes('excellent')) return 'tag-success'
	if (q.includes('good')) return 'tag-primary'
	if (q.includes('fair')) return 'tag-warning'
	return 'tag-danger'
})
const qualityDescription = computed(() => {
	const q = props.analysisResult.quality
	if (!q) return '等待质量分析结果'
	if (q.includes('excellent')) return '水果外观完美，色泽鲜艳，无瑕疵'
	if (q.includes('good')) return '水果外观良好，色泽均匀，轻微瑕疵'
	if (q.includes('fair')) return '水果外观一般，色泽尚可，有明显瑕疵'
	return '水果外观较差，建议谨慎上架'
})

// 一致性相关
const consistencyPercent = computed(
	() => `${Math.min(100, props.analysisResult.consistencyScore)}%`
)
const consistencyLevel = computed(() => {
	const score = props.analysisResult.consistencyScore
	if (score >= 80) return 'high'
	if (score >= 60) return 'medium'
	if (score >= 30) return 'low'
	return 'very-low'
})
const consistencyColorClass = computed(() => {
	const score = props.analysisResult.consistencyScore
	if (score >= 80) return 'text-success'
	if (score >= 60) return 'text-warning'
	return 'text-danger'
})

// 总体建议
const suggestion = computed(() => {
	const quality = props.analysisResult.quality
	let suggestions = []
	if (!quality) suggestions.push('请等待评估结果')
	else if (quality.includes('excellent'))
		suggestions.push('水果质量优秀，建议立即上架并适当提高定价。')
	else if (quality.includes('good'))
		suggestions.push('水果质量良好，可以正常上架销售。')
	else if (quality.includes('fair'))
		suggestions.push('水果质量一般，建议适当降低定价。')
	else suggestions.push('水果质量较差，建议重新筛选。')

	if (props.analysisResult.consistencyScore > 0) {
		if (props.analysisResult.consistencyScore >= 80)
			suggestions.push('图文一致性很高，有助于提升买家信任度。')
		else if (props.analysisResult.consistencyScore >= 60)
			suggestions.push('图文一致性良好，可以正常上架。')
		else if (props.analysisResult.consistencyScore >= 40)
			suggestions.push('图文一致性一般，可能会影响购买决策。')
		else suggestions.push('图文一致性较低，建议调整描述或更换图片。')
	}
	return suggestions.join(' ')
})
</script>

<style scoped>
.modal-container {
	width: 600rpx;
	max-width: 90vw;
	background: #fff;
	border-radius: 32rpx;
	overflow: hidden;
	display: flex;
	flex-direction: column;
	max-height: 80vh;
}
.modal-header {
	display: flex;
	justify-content: space-between;
	align-items: center;
	padding: 30rpx;
	background: linear-gradient(135deg, #22c55e, #38bdf8);
}
.title {
	font-size: 36rpx;
	font-weight: bold;
	color: white;
}
.close-btn {
	font-size: 48rpx;
	color: white;
	line-height: 1;
	padding: 0 12rpx;
}
.modal-body {
	padding: 30rpx;
	max-height: 60vh;
}
.result-item {
	margin-bottom: 30rpx;
	border-bottom: 1px solid #f0f0f0;
	padding-bottom: 20rpx;
}
.result-label {
	font-size: 30rpx;
	font-weight: 600;
	color: #2c3e50;
	margin-bottom: 16rpx;
	display: flex;
	justify-content: space-between;
	align-items: center;
}
.score-badge {
	background: #f0f0f0;
	border-radius: 30rpx;
	padding: 6rpx 16rpx;
	font-size: 24rpx;
	color: #27ba9b;
	font-weight: normal;
}
.type-tag {
	background: #ecfdf5;
	color: #27ba9b;
	border-radius: 40rpx;
	padding: 12rpx 28rpx;
	font-size: 32rpx;
	font-weight: 500;
	display: inline-block;
}
.quality-result {
	display: flex;
	flex-direction: column;
	gap: 12rpx;
}
.quality-tag {
	display: inline-block;
	padding: 8rpx 24rpx;
	border-radius: 40rpx;
	font-size: 28rpx;
	font-weight: 500;
	width: fit-content;
}
.tag-success {
	background: #e6f7e6;
	color: #2e7d32;
}
.tag-primary {
	background: #e3f2fd;
	color: #1565c0;
}
.tag-warning {
	background: #fff3e0;
	color: #ef6c00;
}
.tag-danger {
	background: #ffebee;
	color: #c62828;
}
.tag-info {
	background: #e8eaf6;
	color: #3949ab;
}
.quality-desc {
	font-size: 26rpx;
	color: #666;
}
.progress-bar {
	height: 12rpx;
	background: #e0e0e0;
	border-radius: 6rpx;
	overflow: hidden;
	margin: 12rpx 0;
}
.progress-fill {
	height: 100%;
	border-radius: 6rpx;
	transition: width 0.2s;
}
.progress-fill.high {
	background: linear-gradient(90deg, #67c23a, #8ce0a3);
}
.progress-fill.medium {
	background: linear-gradient(90deg, #e6a23c, #f0c78a);
}
.progress-fill.low {
	background: linear-gradient(90deg, #f56c6c, #f8a5a5);
}
.progress-fill.very-low {
	background: #909399;
}
.consistency-text {
	margin: 12rpx 0 8rpx;
}
.text-success {
	color: #67c23a;
	font-weight: 500;
}
.text-warning {
	color: #e6a23c;
	font-weight: 500;
}
.text-danger {
	color: #f56c6c;
	font-weight: 500;
}
.consistency-desc {
	font-size: 26rpx;
	color: #777;
	background: #f8f9fa;
	padding: 16rpx;
	border-radius: 16rpx;
	margin-top: 10rpx;
	display: block;
}
.suggestion-box {
	background: #fff8e7;
	border-radius: 24rpx;
	padding: 24rpx;
	margin-top: 20rpx;
}
.suggestion-title {
	font-size: 30rpx;
	font-weight: bold;
	color: #e67e22;
	margin-bottom: 12rpx;
}
.suggestion-text {
	font-size: 28rpx;
	color: #555;
	line-height: 1.5;
}
.consistency-warning {
	display: block;
	margin-top: 16rpx;
	padding: 12rpx;
	background: #fff2f2;
	color: #f56c6c;
	border-radius: 16rpx;
	font-size: 24rpx;
}
.modal-footer {
	display: flex;
	gap: 20rpx;
	padding: 20rpx 30rpx 30rpx;
	border-top: 1px solid #eee;
}
.cancel-btn,
.confirm-btn {
	flex: 1;
	height: 80rpx;
	line-height: 80rpx;
	border-radius: 48rpx;
	font-size: 30rpx;
	text-align: center;
}
.cancel-btn {
	background: #f5f5f5;
	color: #333;
}
.confirm-btn {
	background: linear-gradient(135deg, #22c55e, #38bdf8);
	color: white;
}
.confirm-btn[disabled] {
	opacity: 0.5;
}
</style>
