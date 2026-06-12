<template>
	<view class="sell-universe">
		<!-- 宇宙背景（星星） -->
		<view class="cosmic-bg">
			<view
				v-for="i in 20"
				:key="i"
				class="star"
				:style="getStarStyle(i)"
			/>
		</view>

		<!-- 标题区 -->
		<view class="hero">
			<text class="glow">🚀 水果上架中心</text>
			<text class="subtitle">将你的优质水果，发射到宇宙级市场</text>
		</view>

		<!-- 基础信息 -->
		<view class="panel">
			<text class="panel-title">🌌 基础信息</text>
			<view class="row">
				<view class="form-item half">
					<text class="label">水果种类</text>
					<picker
						mode="selector"
						:range="fruitTypes"
						@change="onFruitTypesChange"
					>
						<view class="picker">{{
							formData.type || '请选择水果种类'
						}}</view>
					</picker>
				</view>
			</view>
			<view class="form-item">
				<text class="label">水果名称</text>
				<input
					v-model="formData.fruitName"
					placeholder="例如：阿尔法星系苹果"
					class="input"
				/>
			</view>
			<view class="form-item">
				<text class="label">水果副标题</text>
				<input
					v-model="formData.subtitle"
					placeholder="例如：果园严选苹果"
					class="input"
				/>
			</view>
			<view class="row">
				<view class="form-item half">
					<text class="label">存储方式</text>
					<input
						v-model="formData.storageMethod"
						placeholder="冷冻/常温"
						class="input"
					/>
				</view>
				<view class="form-item half">
					<text class="label">销售单位</text>
					<picker
						mode="selector"
						:range="unitOptions"
						@change="onUnitChange"
					>
						<view class="picker">{{
							formData.unit || '请选择单位'
						}}</view>
					</picker>
				</view>
			</view>
			<view class="row">
				<view class="form-item half">
					<text class="label">产地</text>
					<picker
						mode="selector"
						:range="originOptions"
						@change="onOriginChange"
					>
						<view class="picker">{{
							formData.originPlace || '请选择产地'
						}}</view>
					</picker>
				</view>
			</view>
		</view>

		<!-- 价格&库存 -->
		<view class="panel floating">
			<text class="panel-title">💫 价格 & 库存</text>
			<view class="row">
				<view class="form-item half">
					<text class="label">售价 (¥)</text>
					<input
						v-model="formData.price"
						type="digit"
						placeholder="10.50"
						class="input"
					/>
				</view>
				<view class="form-item half">
					<text class="label">库存数量</text>
					<input
						v-model="formData.stock"
						type="number"
						placeholder="100"
						class="input"
					/>
				</view>
			</view>
			<view class="row">
				<view class="form-item half">
					<text class="label">重量 (千克)</text>
					<input
						v-model="formData.weight"
						type="digit"
						placeholder="1.0"
						class="input"
					/>
				</view>
				<view class="form-item half">
					<text class="label">保质期 (天)</text>
					<input
						v-model="formData.shelfLife"
						type="number"
						placeholder="30"
						class="input"
					/>
				</view>
			</view>
		</view>

		<!-- 描述 -->
		<view class="panel">
			<text class="panel-title">🪐 水果描述</text>
			<textarea
				v-model="formData.fruitDescription"
				placeholder="描述你的星际级商品…"
				class="textarea"
			/>
		</view>
		<view class="panel">
			<text class="panel-title">营养信息</text>
			<textarea
				v-model="formData.nutritionInfo"
				placeholder="如：富含维生素C"
				class="textarea"
			/>
		</view>

		<!-- 图片上传 -->
		<view class="panel neon">
			<text class="panel-title">📸 水果影像</text>
			<view class="upload-section">
				<view class="upload-area" @click="chooseImage">
					<view class="upload-inner">
						<text class="upload-icon">📷</text>
						<text class="upload-text">点击上传图片</text>
						<text class="upload-hint">支持 JPG、PNG，最多5张</text>
					</view>
				</view>
				<view class="image-preview">
					<view
						v-for="(img, idx) in uploadedImages"
						:key="idx"
						class="preview-item"
					>
						<image
							:src="img.url"
							mode="aspectFill"
							class="preview-img"
						/>
						<view
							v-if="img.uploadStatus === 'uploading'"
							class="status-mask"
							>上传中...</view
						>
						<view
							v-if="img.uploadStatus === 'error'"
							class="status-mask error"
							>失败</view
						>
						<view class="remove-btn" @click.stop="removeImage(idx)"
							>×</view
						>
					</view>
				</view>
			</view>
		</view>

		<!-- 操作按钮 -->
		<view class="actions">
			<button class="reset-btn" @click="resetForm">重置表单</button>
			<button
				class="launch"
				@click="handleConfirmUpload"
				:loading="uploadLoading"
			>
				🚀 立即上架
			</button>
		</view>

		<!-- 评估模态框 -->
		<!-- <EvaluationModal
			v-model="showResultModal"
			:analysisResult="analysisResult"
			@confirm-upload="handleConfirmUpload"
		/> -->
	</view>
</template>

<script setup>
import { reactive, ref, computed } from 'vue'
import { useFruitStore } from '@/stores/fruitStore'
import EvaluationModal from './EvaluationModal.vue'
import { fruitApi } from '@/apis/fruit'
import { uploadImage } from '@/utils/upload'

const fruitStore = useFruitStore()
// const showResultModal = ref(false)
const uploadLoading = ref(false)

// 分析结果
// const analysisResult = reactive({
// 	type: '',
// 	quality: '',
// 	consistency: '',
// 	consistencyScore: 0,
// 	consistencyDetails: ''
// })

// 表单数据
const formData = reactive({
	fruitName: '',
	subtitle: '',
	fruitDescription: '',
	price: '',
	stock: '',
	unit: '',
	weight: '',
	type: '',
	quality: '',
	shelfLife: '',
	originPlace: '',
	nutritionInfo: '',
	storageMethod: ''
})

const uploadedImages = ref([]) // { url, file, serverUrl, uploadStatus }

const unitOptions = ['斤', '公斤', '个', '箱', '盒', '袋']
const originOptions = ['国内', '进口']
const fruitTypes = [
	'苹果',
	'香蕉',
	'橙子',
	'葡萄',
	'西瓜',
	'草莓',
	'菠萝',
	'芒果',
	'梨',
	'桃子',
	'猕猴桃',
	'柠檬',
	'樱桃',
	'蓝莓',
	'石榴',
	'火龙果',
	'榴莲',
	'哈密瓜',
	'荔枝',
	'柿子',
	'椰子',
	'牛油果'
]

const onUnitChange = (e) => {
	formData.unit = unitOptions[e.detail.value]
}
const onOriginChange = (e) => {
	formData.originPlace = originOptions[e.detail.value]
}
const onFruitTypesChange = (e) => {
	formData.type = fruitTypes[e.detail.value]
}
const successImages = computed(() =>
	uploadedImages.value.filter((i) => i.uploadStatus === 'success')
)

const getUserInfo = () => {
	const userInfoStr = uni.getStorageSync('userInfo')
	return userInfoStr ? JSON.parse(userInfoStr) : null
}

// 选择图片（uni-app）
const chooseImage = () => {
	if (uploadedImages.value.length >= 5) {
		uni.showToast({ title: '最多上传5张图片', icon: 'none' })
		return
	}
	uni.chooseImage({
		count: 5 - uploadedImages.value.length,
		sizeType: ['compressed'],
		sourceType: ['album', 'camera'],
		success: async (res) => {
			for (let tempPath of res.tempFilePaths) {
				// 添加临时预览
				const idx = uploadedImages.value.length
				uploadedImages.value.push({
					url: tempPath,
					file: tempPath,
					serverUrl: null,
					uploadStatus: 'uploading'
				})
				// 上传
				try {
					const uploadRes = await uploadImage(tempPath) // 需实现返回 { success, url }
					if (uploadRes.success && uploadRes.url) {
						uploadedImages.value[idx].serverUrl = uploadRes.url
						uploadedImages.value[idx].uploadStatus = 'success'
					} else {
						throw new Error(uploadRes.message || '上传失败')
					}
				} catch (err) {
					uploadedImages.value[idx].uploadStatus = 'error'
					uni.showToast({ title: '图片上传失败', icon: 'none' })
				}
			}
		}
	})
}

const removeImage = (index) => {
	uploadedImages.value.splice(index, 1)
}

// const submitForm = async () => {
// 	if (!formData.fruitName || !formData.fruitDescription) {
// 		uni.showToast({ title: '请填写完整信息', icon: 'none' })
// 		return
// 	}
// 	if (uploadedImages.value.some((i) => i.uploadStatus === 'uploading')) {
// 		uni.showToast({ title: '请等待图片上传完成', icon: 'none' })
// 		return
// 	}
// 	if (successImages.value.length === 0) {
// 		uni.showToast({ title: '请至少上传一张图片', icon: 'none' })
// 		return
// 	}
// 	const userInfo = getUserInfo()
// 	if (!userInfo?.id) {
// 		uni.showToast({ title: '请重新登录', icon: 'none' })
// 		return
// 	}

// 	uploadLoading.value = true
// 	try {
// 		const mainImage = successImages.value[0].serverUrl
// 		// 1. 水果类型&质量分析
// 		const fruitRes = await fruitApi.analyseFruit(mainImage)
// 		if (fruitRes.code === 1 && fruitRes.data) {
// 			analysisResult.type = fruitRes.data.type
// 			analysisResult.quality = fruitRes.data.quality || 'fair'
// 			formData.type = analysisResult.type
// 			formData.quality = analysisResult.quality
// 		} else {
// 			throw new Error('水果分析失败')
// 		}

// 		// 2. 图文一致性分析
// 		const consisRes = await fruitApi.analyseConsis({
// 			imageInput: mainImage,
// 			inputType: 'URL',
// 			textDescription: formData.fruitDescription,
// 			stream: false,
// 			temperature: 0.3,
// 			maxTokens: 512
// 		})
// 		if (consisRes.success) {
// 			analysisResult.consistencyScore =
// 				consisRes.similarityPercentage || 0
// 			analysisResult.consistency = convertScoreToText(
// 				analysisResult.consistencyScore
// 			)
// 			analysisResult.consistencyDetails = consisRes.analysisResult || ''
// 		} else {
// 			throw new Error('一致性分析失败')
// 		}
// 		showResultModal.value = true
// 	} catch (err) {
// 		console.error(err)
// 		uni.showToast({ title: err.message || '分析失败', icon: 'none' })
// 	} finally {
// 		uploadLoading.value = false
// 	}
// }

const convertScoreToText = (score) => {
	if (score >= 80) return '高度一致'
	if (score >= 60) return '基本一致'
	if (score >= 40) return '部分一致'
	return '一致性较低'
}

const resetForm = () => {
	Object.keys(formData).forEach((k) => (formData[k] = ''))
	uploadedImages.value = []
	analysisResult.type = ''
	analysisResult.quality = ''
	analysisResult.consistency = ''
	analysisResult.consistencyScore = 0
	analysisResult.consistencyDetails = ''
	showResultModal.value = false
}

const generateProductNo = () =>
	`FR${Date.now()}${Math.floor(Math.random() * 1000)}`

const handleConfirmUpload = async () => {
	if (!formData.type) {
		uni.showToast({ title: '请填写水果种类', icon: 'none' })
		return
	}
	if (!formData.fruitName || !formData.fruitDescription) {
		uni.showToast({ title: '请填写完整信息', icon: 'none' })
		return
	}
	if (uploadedImages.value.some((i) => i.uploadStatus === 'uploading')) {
		uni.showToast({ title: '请等待图片上传完成', icon: 'none' })
		return
	}
	if (successImages.value.length === 0) {
		uni.showToast({ title: '请至少上传一张图片', icon: 'none' })
		return
	}
	const userInfo = getUserInfo()
	const submitData = {
		productNo: generateProductNo(),
		name: formData.fruitName,
		subtitle: formData.subtitle,
		type: formData.type,
		price: parseFloat(formData.price) || 0,
		stock: parseInt(formData.stock) || 0,
		unit: formData.unit,
		weight: parseFloat(formData.weight) || 0,
		detail: formData.fruitDescription,
		mainImage: successImages.value[0]?.serverUrl || '',
		subImages: successImages.value.map((i) => i.serverUrl).join(','),
		sellerId: userInfo.id,
		quality: formData.quality,
		shelfLife: formData.shelfLife,
		originPlace: formData.originPlace,
		nutritionInfo: formData.nutritionInfo,
		storageMethod: formData.storageMethod
	}
	try {
		const res = await fruitStore.addFruit(submitData)
		if (res.code === 1) {
			uni.showToast({ title: '上架成功！', icon: 'success' })
			resetForm()
		} else {
			uni.showToast({ title: res.msg || '上架失败', icon: 'none' })
		}
	} catch (err) {
		// uni.showToast({ title: '网络错误', icon: 'none' })
	}
}

// 星星样式辅助
const getStarStyle = (i) => {
	const top = Math.random() * 100
	const left = Math.random() * 100
	return `top: ${top}%; left: ${left}%; animation-delay: ${i * 0.2}s`
}
</script>

<style scoped>
.sell-universe {
	min-height: 100vh;
	background: radial-gradient(
			circle at 20% 10%,
			rgba(229, 243, 239, 0.55),
			transparent 40%
		),
		radial-gradient(
			circle at 80% 0%,
			rgba(39, 186, 155, 0.55),
			transparent 40%
		),
		linear-gradient(180deg, #ecfeff, #f0fdf4 40%, #fff);
	position: relative;
	overflow-x: hidden;
	padding: 20rpx;
}

.cosmic-bg {
	position: fixed;
	top: 0;
	left: 0;
	width: 100%;
	height: 100%;
	pointer-events: none;
	z-index: 0;
}
.star {
	position: absolute;
	width: 4rpx;
	height: 4rpx;
	background: white;
	border-radius: 50%;
	opacity: 0.6;
	animation: twinkle 3s infinite;
}
@keyframes twinkle {
	0%,
	100% {
		opacity: 0.2;
	}
	50% {
		opacity: 1;
	}
}

.hero {
	text-align: center;
	padding: 60rpx 20rpx 40rpx;
	position: relative;
	z-index: 1;
}
.glow {
	font-size: 48rpx;
	font-weight: bold;
	background: linear-gradient(90deg, #22c55e, #38bdf8, #facc15);
	background-clip: text;
	-webkit-background-clip: text;
	color: transparent;
	display: block;
}
.subtitle {
	font-size: 26rpx;
	color: #064e3b;
	margin-top: 10rpx;
	display: block;
}

.glass-card {
	/* background: rgba(255, 255, 255, 0.85); */
	backdrop-filter: blur(18rpx);
	border-radius: 40rpx;
	margin: 20rpx;
	padding: 20rpx;
	/* box-shadow: 0 20rpx 60rpx rgba(34, 197, 94, 0.2); */
	position: relative;
	z-index: 1;
	max-height: 80vh;
}
.form-scroll {
	max-height: 70vh;
	padding: 0 10rpx;
}

.panel {
	background: rgba(255, 255, 255, 0.8);
	border-radius: 30rpx;
	padding: 30rpx;
	margin-bottom: 30rpx;
	box-shadow: 0 8rpx 24rpx rgba(0, 0, 0, 0.05);
}
.panel-title {
	font-size: 34rpx;
	font-weight: bold;
	color: #064e3b;
	display: block;
	margin-bottom: 30rpx;
}
.row {
	display: flex;
	gap: 20rpx;
}
.form-item {
	margin-bottom: 24rpx;
	flex: 1;
}
.half {
	width: 50%;
}
.label {
	font-size: 28rpx;
	color: #333;
	margin-bottom: 8rpx;
	display: block;
}
.input,
.picker,
.textarea {
	border: 1px solid #ddd;
	border-radius: 16rpx;
	padding: 16rpx 0;
	font-size: 28rpx;
	background: #fff;
	width: 100%;
}
.textarea {
	height: 180rpx;
}
.picker {
	background: #fff;
	color: #333;
}

.upload-section {
	margin-top: 16rpx;
}
.upload-area {
	border: 2rpx dashed #38bdf8;
	border-radius: 24rpx;
	padding: 40rpx;
	text-align: center;
	background: rgba(255, 255, 255, 0.6);
	margin-bottom: 30rpx;
}
.upload-inner {
	display: flex;
	flex-direction: column;
	align-items: center;
}
.upload-icon {
	font-size: 60rpx;
}
.upload-text {
	font-size: 30rpx;
	margin-top: 10rpx;
	color: #064e3b;
}
.upload-hint {
	font-size: 24rpx;
	color: #666;
	margin-top: 8rpx;
}

.image-preview {
	display: flex;
	flex-wrap: wrap;
	gap: 20rpx;
}
.preview-item {
	width: 160rpx;
	height: 160rpx;
	border-radius: 20rpx;
	overflow: hidden;
	position: relative;
	background: #f5f5f5;
}
.preview-img {
	width: 100%;
	height: 100%;
}
.status-mask {
	position: absolute;
	top: 0;
	left: 0;
	right: 0;
	bottom: 0;
	background: rgba(0, 0, 0, 0.6);
	color: #fff;
	font-size: 22rpx;
	display: flex;
	align-items: center;
	justify-content: center;
}
.status-mask.error {
	background: rgba(244, 67, 54, 0.8);
}
.remove-btn {
	position: absolute;
	top: 4rpx;
	right: 8rpx;
	width: 40rpx;
	height: 40rpx;
	border-radius: 50%;
	background: rgba(0, 0, 0, 0.5);
	color: white;
	font-size: 32rpx;
	line-height: 36rpx;
	text-align: center;
	z-index: 2;
}

.actions {
	display: flex;
	gap: 20rpx;
	margin: 40rpx 0 30rpx;
}
.reset-btn,
.launch {
	flex: 1;
	border-radius: 60rpx;
	height: 88rpx;
	line-height: 88rpx;
	font-size: 32rpx;
	text-align: center;
	border: none;
}
.reset-btn {
	background: #fff;
	color: #064e3b;
	border: 1px solid #27ba9b;
}
.launch {
	background: linear-gradient(135deg, #22c55e, #38bdf8);
	color: white;
}
</style>
