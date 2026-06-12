<template>
	<view class="secure-container">
		<uni-nav-bar
			:fixed="true"
			background-color="#fff"
			status-bar
			left-icon="left"
			title="安全中心"
			@clickLeft="back"
		/>

		<scroll-view scroll-y class="content">
			<!-- 总分仪表盘 -->
			<view class="score-dashboard">
				<canvas
					canvas-id="scoreCanvas"
					id="scoreCanvas"
					class="canvas"
					:style="{
						width: canvasSize + 'px',
						height: canvasSize + 'px'
					}"
				></canvas>
				<view class="total-score-text">
					<text class="score-number">{{ totalScore }}</text>
					<text class="score-total">/100</text>
				</view>
			</view>
		</scroll-view>
		<!-- 明细卡片 -->
		<view class="detail-cards">
			<!-- 密码强度卡片 -->
			<view class="card">
				<view class="card-header">
					<uni-icons type="locked" size="22" color="#27ba9b" />
					<text class="card-title">密码强度</text>
					<text class="card-score">{{ passwordScore }} / 70</text>
				</view>
				<view class="card-desc">
					包含数字、大小写字母、特殊符号，长度≥6
				</view>
				<button class="modify-btn" @click="togglePasswordForm">
					修改密码
				</button>
			</view>
			<!-- 修改密码表单（折叠） -->
			<view class="password-form" v-if="showPasswordForm">
				<view class="form-group">
					<text class="label">原密码</text>
					<input
						type="password"
						v-model="oldPassword"
						placeholder="请输入原密码"
						class="input"
					/>
				</view>
				<view class="form-group">
					<text class="label">新密码</text>
					<input
						type="password"
						v-model="newPassword"
						placeholder="请输入新密码"
						class="input"
						@input="onPasswordInput"
					/>
					<view class="strength-bar">
						<view
							class="strength-fill"
							:style="{
								width: passwordStrengthPercent + '%'
							}"
							:class="strengthClass"
						></view>
					</view>
					<text class="strength-text">强度：{{ strengthText }}</text>
				</view>
				<view class="form-group">
					<text class="label">确认密码</text>
					<input
						type="password"
						v-model="confirmPassword"
						placeholder="请再次输入新密码"
						class="input"
					/>
				</view>
				<button
					class="submit-btn"
					:disabled="!canSubmit"
					@click="submitPasswordChange"
				>
					确认修改
				</button>
			</view>

			<!-- 绑定邮箱卡片 -->
			<view class="card">
				<view class="card-header">
					<uni-icons type="email" size="22" color="#27ba9b" />
					<text class="card-title">绑定邮箱</text>
					<text class="card-score">{{ emailScore }} / 15</text>
				</view>
				<view class="card-desc">
					<text v-if="userInfo?.email">已绑定：{{ maskEmail }}</text>
					<text v-else>未绑定邮箱</text>
				</view>
				<button
					class="bind-btn"
					:class="{ 'bind-btn-primary': !userInfo?.email }"
					@click="goToProfile"
				>
					{{ userInfo?.email ? '更换邮箱' : '去绑定' }}
				</button>
			</view>

			<!-- 绑定手机卡片 -->
			<view class="card">
				<view class="card-header">
					<uni-icons type="phone" size="22" color="#27ba9b" />
					<text class="card-title">绑定手机</text>
					<text class="card-score">{{ phoneScore }} / 15</text>
				</view>
				<view class="card-desc">
					<text>已绑定：{{ maskPhone }}</text>
				</view>
				<button
					class="bind-btn"
					:class="{ 'bind-btn-primary': !userInfo?.phone }"
					@click="goToProfile"
				>
					更换手机号
				</button>
			</view>
		</view>
	</view>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, watch } from 'vue'
import { useAuthStore } from '@/stores/authStore'
import { userApi } from '@/apis/user'
import { calculatePasswordStrength } from '@/utils/passwordStrength'

const authStore = useAuthStore()
const userInfo = computed(() => authStore.userInfo)

// 仪表盘画布大小
const canvasSize = ref(200)

// 总分
const totalScore = computed(() => authStore.totalScore)
const passwordScore = computed(() => authStore.passwordScore)
const emailScore = computed(() => authStore.emailScore)
const phoneScore = computed(() => authStore.phoneScore)

// 邮箱和手机号脱敏
const maskEmail = computed(() => {
	const email = userInfo.value?.email
	if (!email) return ''
	const [name, domain] = email.split('@')
	if (name.length <= 2) return email
	return name[0] + '***' + name.slice(-1) + '@' + domain
})
const maskPhone = computed(() => {
	const phone = userInfo.value?.phone
	if (!phone || phone.length < 7) return phone
	return phone.slice(0, 3) + '****' + phone.slice(-4)
})

// 修改密码表单折叠状态
const showPasswordForm = ref(false)
const oldPassword = ref('')
const newPassword = ref('')
const confirmPassword = ref('')
const passwordStrength = ref(0) // 0-70

// 实时强度计算
const onPasswordInput = () => {
	passwordStrength.value = calculatePasswordStrength(newPassword.value)
}
const passwordStrengthPercent = computed(
	() => (passwordStrength.value / 70) * 100
)
const strengthText = computed(() => {
	if (passwordStrength.value < 28) return '弱'
	if (passwordStrength.value < 56) return '中'
	return '强'
})
const strengthClass = computed(() => {
	if (passwordStrength.value < 28) return 'weak'
	if (passwordStrength.value < 56) return 'medium'
	return 'strong'
})

// 表单验证
const canSubmit = computed(() => {
	return (
		oldPassword.value.trim() !== '' &&
		newPassword.value.trim() !== '' &&
		confirmPassword.value.trim() !== '' &&
		newPassword.value === confirmPassword.value &&
		passwordStrength.value >= 28 // 至少中等强度
	)
})

// 提交修改密码
const submitPasswordChange = async () => {
	if (!canSubmit.value) {
		uni.showToast({ title: '请检查密码输入', icon: 'none' })
		return
	}
	try {
		const res = await userApi.updatePassword({
			oldPassword: oldPassword.value,
			newPassword: newPassword.value,
			confirmPassword: confirmPassword.value
		})
		if (res.code === 1) {
			// 更新密码强度分数到 store
			authStore.setPasswordStrengthScore(passwordStrength.value)
			uni.showToast({ title: '修改成功，请重新登录', icon: 'success' })
			// 清除登录状态并跳转到登录页
			await authStore.logout()
			setTimeout(() => {
				uni.reLaunch({ url: '/pages/login/login' })
			}, 2000)
		} else {
			uni.showToast({ title: res.msg || '修改失败', icon: 'none' })
		}
	} catch (error) {
		// uni.showToast({ title: '网络错误', icon: 'none' })
	}
}

const togglePasswordForm = () => {
	showPasswordForm.value = !showPasswordForm.value
	// 重置表单
	if (!showPasswordForm.value) {
		oldPassword.value = ''
		newPassword.value = ''
		confirmPassword.value = ''
		passwordStrength.value = 0
	}
}

const goToProfile = () => {
	uni.navigateTo({ url: '/pages/profile/profile' })
}

const back = () => {
	uni.navigateBack()
}

// 绘制圆形仪表盘（总分百分比）
const drawScoreCanvas = () => {
	const ctx = uni.createCanvasContext('scoreCanvas')
	const width = canvasSize.value
	const height = canvasSize.value
	const centerX = width / 2
	const centerY = height / 2
	const radius = width * 0.38
	const percent = totalScore.value / 100

	// 背景圆环
	ctx.beginPath()
	ctx.arc(centerX, centerY, radius, 0, 2 * Math.PI)
	ctx.setStrokeStyle('#e0e0e0')
	ctx.setLineWidth(12)
	ctx.stroke()

	// 前景圆环（动态比例）
	const startAngle = -Math.PI / 2
	const endAngle = startAngle + 2 * Math.PI * percent
	ctx.beginPath()
	ctx.arc(centerX, centerY, radius, startAngle, endAngle)
	ctx.setStrokeStyle('#27ba9b')
	ctx.setLineWidth(12)
	ctx.stroke()

	ctx.draw()
}

// 监听总分变化重新绘图
watch(totalScore, () => {
	drawScoreCanvas()
})

onMounted(() => {
	drawScoreCanvas()
})
</script>

<style lang="scss" scoped>
.secure-container {
	display: flex;
	flex-direction: column;
	height: 100vh;

	.content {
		flex: 1;
		padding: 20rpx;
	}

	.score-dashboard {
		position: relative;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		margin: 30rpx auto;
		width: 200px;
		height: 200px;

		.canvas {
			position: absolute;
			top: 0;
			left: 0;
		}

		.total-score-text {
			position: absolute;
			top: 50%;
			left: 50%;
			transform: translate(-50%, -60%);
			text-align: center;

			.score-number {
				font-size: 48rpx;
				font-weight: bold;
				color: #27ba9b;
			}
			.score-total {
				font-size: 28rpx;
				color: #999;
			}
		}
	}

	.detail-cards {
		.card {
			background: white;
			border-radius: 24rpx;
			padding: 30rpx;
			margin: 20rpx;
			box-shadow: 0 4rpx 12rpx rgba(0, 0, 0, 0.05);

			.card-header {
				display: flex;
				align-items: center;
				margin-bottom: 20rpx;

				.card-title {
					flex: 1;
					font-size: 32rpx;
					font-weight: 600;
					margin-left: 12rpx;
				}
				.card-score {
					font-size: 28rpx;
					color: #27ba9b;
					font-weight: 500;
				}
			}
			.card-desc {
				font-size: 26rpx;
				color: #666;
				margin-bottom: 30rpx;
			}
			.modify-btn,
			.bind-btn {
				width: 100%;
				background: #f0f0f0;
				color: #333;
				border-radius: 44rpx;
				font-size: 28rpx;
				&::after {
					border: none;
				}
			}
			.bind-btn-primary {
				background: #27ba9b;
				color: white;
			}
			.disabled {
				background: #f0f0f0;
				color: #aaa;
			}
		}
	}
}
.password-form {
	background: white;
	border-radius: 24rpx;
	padding: 30rpx;
	margin: 20rpx;

	.form-group {
		margin-bottom: 30rpx;
		.label {
			display: block;
			font-size: 28rpx;
			margin-bottom: 12rpx;
			color: #333;
		}
		.input {
			border: 1px solid #ddd;
			border-radius: 12rpx;
			padding: 20rpx;
			font-size: 28rpx;
		}
		.strength-bar {
			height: 8rpx;
			background: #eee;
			border-radius: 4rpx;
			margin-top: 16rpx;
			overflow: hidden;
			.strength-fill {
				height: 100%;
				width: 0;
				transition: width 0.2s;
				&.weak {
					background: #f56c6c;
				}
				&.medium {
					background: #e6a23c;
				}
				&.strong {
					background: #67c23a;
				}
			}
		}
		.strength-text {
			display: block;
			font-size: 24rpx;
			margin-top: 8rpx;
			color: #999;
		}
	}
	.submit-btn {
		background: #27ba9b;
		color: white;
		border-radius: 44rpx;
		margin-top: 20rpx;
		&[disabled] {
			background: #ccc;
		}
	}
}
</style>
