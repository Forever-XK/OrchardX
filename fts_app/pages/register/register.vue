<template>
	<view class="main">
		<view class="welcome"></view>
		<view class="form-section">
			<view class="register-form">
				<!-- 用户名 -->
				<view class="form-group">
					<view class="text">
						<uni-icons type="contact" size="25"></uni-icons>
						<label class="form-label">用户名</label>
					</view>
					<input
						type="text"
						v-model="formData.username"
						class="form-input"
						placeholder="3-20位字母、数字、下划线"
						@blur="validateField('username')"
					/>
					<text class="error-msg">{{ errors.username }}</text>
				</view>

				<!-- 邮箱 -->
				<view class="form-group">
					<view class="text">
						<uni-icons type="email" size="25"></uni-icons>
						<label class="form-label">邮箱地址</label>
					</view>
					<input
						type="email"
						v-model="formData.email"
						class="form-input"
						placeholder="请输入常用邮箱"
						@blur="validateField('email')"
					/>
					<text class="error-msg">{{ errors.email }}</text>
				</view>

				<!-- 手机号 -->
				<view class="form-group">
					<view class="text">
						<uni-icons type="phone" size="25"></uni-icons>
						<label class="form-label">手机号码</label>
					</view>
					<input
						type="tel"
						v-model="formData.phone"
						class="form-input"
						placeholder="11位手机号码"
						@blur="validateField('phone')"
					/>
					<text class="error-msg">{{ errors.phone }}</text>
				</view>

				<!-- 验证码 -->
				<view class="form-group">
					<view class="text">
						<uni-icons type="chatbubble" size="25"></uni-icons>
						<label class="form-label">短信验证码</label>
					</view>
					<view class="code-wrapper">
						<input
							type="text"
							v-model="formData.code"
							class="form-input code-input"
							placeholder="6位验证码"
							@blur="validateField('code')"
						/>
						<button
							@click="sendSmsCode"
							:disabled="
								isCounting ||
								!formData.phone ||
								errors.phone !== ''
							"
							class="send-code-btn"
						>
							{{ countdown > 0 ? `${countdown}s` : '获取验证码' }}
						</button>
					</view>
					<text class="error-msg">{{ errors.code }}</text>
				</view>

				<!-- 密码 -->
				<view class="form-group">
					<view class="text">
						<uni-icons type="locked" size="25"></uni-icons>
						<label class="form-label">设置密码</label>
					</view>
					<view class="password-wrapper">
						<input
							:type="passwordVisible ? 'text' : 'password'"
							v-model="formData.password"
							class="form-input"
							placeholder="8-20位，包含字母和数字"
							@blur="validateField('password')"
						/>
						<uni-icons
							:type="passwordVisible ? 'eye-filled' : 'eye'"
							size="22"
							color="#999"
							class="password-toggle"
							@click="togglePasswordVisibility('password')"
						/>
					</view>
					<text class="error-msg">{{ errors.password }}</text>
					<!-- 密码强度条 -->
					<view class="password-strength" v-if="formData.password">
						<view
							class="strength-bar"
							:class="passwordStrength"
						></view>
						<text class="strength-text">{{ strengthText }}</text>
					</view>
				</view>

				<!-- 确认密码 -->
				<view class="form-group">
					<view class="text">
						<uni-icons type="locked" size="25"></uni-icons>
						<label class="form-label">确认密码</label>
					</view>
					<view class="password-wrapper">
						<input
							:type="confirmPasswordVisible ? 'text' : 'password'"
							v-model="formData.confirmPassword"
							class="form-input"
							placeholder="请再次输入密码"
							@blur="validateField('confirmPassword')"
						/>
						<uni-icons
							:type="
								confirmPasswordVisible ? 'eye-filled' : 'eye'
							"
							size="22"
							color="#999"
							class="password-toggle"
							@click="togglePasswordVisibility('confirm')"
						/>
					</view>
					<text class="error-msg">{{ errors.confirmPassword }}</text>
				</view>

				<!-- 同意协议 -->
				<view class="check-box">
					<checkbox-group @change="onAgreementChange">
						<label>
							<checkbox
								value="agreement"
								:checked="agreement"
								style="transform: scale(0.7)"
							/>已阅读并同意
							<text
								class="agreement-link"
								@click.stop="showAgreement"
								>《用户服务协议》</text
							>
						</label>
					</checkbox-group>
				</view>

				<button
					@click="handleRegister"
					class="register-btn"
					:disabled="loading"
				>
					{{ loading ? '注册中...' : '立即注册' }}
				</button>

				<view class="actions">
					<text @click="goToLogin">已有账号？立即登录</text>
				</view>
			</view>
		</view>
	</view>
</template>

<script setup lang="ts">
import { reactive, ref, computed } from 'vue'
import { useAuthStore } from '@/stores/authStore'
import { authApi } from '@/apis/auth'

const authStore = useAuthStore()
const loading = ref(false)
const agreement = ref(false)
const countdown = ref(0)
const passwordVisible = ref(false)
const confirmPasswordVisible = ref(false)

const formData = reactive({
	username: '',
	email: '',
	phone: '',
	code: '',
	password: '',
	confirmPassword: ''
})

const errors = reactive({
	username: '',
	email: '',
	phone: '',
	code: '',
	password: '',
	confirmPassword: ''
})

// 倒计时计算属性
const isCounting = computed(() => countdown.value > 0)

// 密码强度计算
const passwordStrength = computed(() => {
	const pwd = formData.password
	if (!pwd) return 'empty'
	let strength = 0
	if (pwd.length >= 8) strength++
	if (/[a-z]/.test(pwd)) strength++
	if (/[A-Z]/.test(pwd)) strength++
	if (/\d/.test(pwd)) strength++
	if (/[^A-Za-z0-9]/.test(pwd)) strength++
	if (strength < 2) return 'weak'
	if (strength < 4) return 'medium'
	return 'strong'
})

const strengthText = computed(() => {
	switch (passwordStrength.value) {
		case 'weak':
			return '密码强度：弱'
		case 'medium':
			return '密码强度：中'
		case 'strong':
			return '密码强度：强'
		default:
			return ''
	}
})

// 表单验证规则
const validationRules = {
	username: {
		test: (val: string) => /^[a-zA-Z0-9_]{3,20}$/.test(val),
		message: '用户名必须是3-20位字母、数字或下划线'
	},
	email: {
		test: (val: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val),
		message: '邮箱格式不正确'
	},
	phone: {
		test: (val: string) => /^1[3-9]\d{9}$/.test(val),
		message: '手机号格式不正确'
	},
	code: {
		test: (val: string) => /^\d{6}$/.test(val),
		message: '验证码必须是6位数字'
	},
	password: {
		test: (val: string) => /^(?=.*[A-Za-z])(?=.*\d).{8,20}$/.test(val),
		message: '密码必须包含字母和数字，长度8-20位'
	},
	confirmPassword: {
		test: (val: string) => val === formData.password,
		message: '两次输入的密码不一致'
	}
}

// 字段验证
const validateField = (field: keyof typeof formData) => {
	const value = formData[field]
	const rule = validationRules[field]
	if (!value) {
		errors[field] = '此字段不能为空'
	} else if (!rule.test(value)) {
		errors[field] = rule.message
	} else {
		errors[field] = ''
	}
}

// 切换密码可见性
const togglePasswordVisibility = (type: 'password' | 'confirm') => {
	if (type === 'password') {
		passwordVisible.value = !passwordVisible.value
	} else {
		confirmPasswordVisible.value = !confirmPasswordVisible.value
	}
}

// 同意协议
const onAgreementChange = (e: any) => {
	agreement.value = e.detail.value.includes('agreement')
}

// 显示协议（可扩展为弹窗）
const showAgreement = () => {
	uni.showToast({
		title: '《用户服务协议》',
		icon: 'none'
	})
}

// 发送验证码
const sendSmsCode = async () => {
	validateField('phone')
	if (errors.phone || !formData.phone) {
		uni.showToast({ title: '请填写正确的手机号', icon: 'none' })
		return
	}
	if (countdown.value > 0) return

	try {
		const response = await authApi.sendSmsCode(formData.phone)
		if (response.code === 1) {
			uni.showToast({ title: '验证码已发送', icon: 'success' })
			// 倒计时60秒
			countdown.value = 60
			const timer = setInterval(() => {
				countdown.value--
				if (countdown.value <= 0) clearInterval(timer)
			}, 1000)
		} else {
			uni.showToast({ title: response.msg || '发送失败', icon: 'none' })
		}
	} catch (error) {
		uni.showToast({ title: '发送失败，请重试', icon: 'none' })
	}
}

// 注册提交
const handleRegister = async () => {
	// 全量验证
	Object.keys(formData).forEach((field) => {
		validateField(field as keyof typeof formData)
	})
	const hasError = Object.values(errors).some((err) => err !== '')
	if (hasError || !agreement.value) {
		if (!agreement.value) {
			uni.showToast({ title: '请同意用户服务协议', icon: 'none' })
		} else {
			uni.showToast({ title: '请完善表单信息', icon: 'none' })
		}
		return
	}

	loading.value = true
	try {
		const result = await authStore.register(formData)
		if (result.success) {
			uni.showToast({ title: '注册成功', icon: 'success' })
			setTimeout(() => {
				uni.navigateTo({ url: '/pages/login/login' })
			}, 1500)
		} else {
			uni.showToast({ title: result.msg || '注册失败', icon: 'none' })
		}
	} catch (error: any) {
		uni.showToast({ title: error.message || '注册失败', icon: 'none' })
	} finally {
		loading.value = false
	}
}

const goToLogin = () => {
	uni.navigateTo({ url: '/pages/login/login' })
}
</script>

<style lang="scss" scoped>
.main {
	position: relative;
	height: 100vh;
	background-color: #fff;
	overflow-y: auto;
}

.welcome {
	background-image: url('/static/imgs/login.png');
	width: 100%;
	height: 500rpx;
	background-size: cover;
}

.form-section {
	background-color: #fff;
	border-radius: 30rpx 30rpx 0 0;
	padding: 40rpx 50rpx;
	margin-top: -30rpx;
	box-shadow: 0 -4rpx 20rpx rgba(0, 0, 0, 0.05);
}

.register-form {
	width: 100%;
}

.form-group {
	padding: 20rpx 0;
	border-bottom: 3rpx solid rgba(0, 0, 0, 0.05);
	margin-bottom: 10rpx;

	.text {
		display: flex;
		gap: 10rpx;
		margin-bottom: 16rpx;

		.form-label {
			display: flex;
			align-items: center;
			font-size: 28rpx;
			color: #333;
		}
	}

	.form-input {
		width: 100%;
		font-size: 28rpx;
		color: #666;
		padding: 8rpx 0;
	}

	.error-msg {
		font-size: 22rpx;
		color: #f56c6c;
		margin-top: 8rpx;
		display: block;
	}
}

.code-wrapper {
	display: flex;
	align-items: center;
	gap: 20rpx;

	.code-input {
		flex: 1;
	}

	.send-code-btn {
		background: linear-gradient(135deg, #5eb69c 0%, #34ad54 100%);
		color: white;
		border: none;
		border-radius: 40rpx;
		padding: 12rpx 24rpx;
		font-size: 26rpx;
		font-weight: 500;
		white-space: nowrap;
		box-shadow: 0 2rpx 6rpx rgba(0, 0, 0, 0.1);

		&:disabled {
			background: #ccc;
			opacity: 0.6;
		}
	}
}

.password-wrapper {
	position: relative;

	.password-toggle {
		position: absolute;
		right: 12rpx;
		top: 50%;
		transform: translateY(-50%);
		padding: 8rpx;
	}
}

.password-strength {
	margin-top: 16rpx;

	.strength-bar {
		height: 6rpx;
		border-radius: 6rpx;
		margin-bottom: 8rpx;
		transition: all 0.2s;

		&.weak {
			width: 30%;
			background-color: #f56c6c;
		}
		&.medium {
			width: 60%;
			background-color: #e6a23c;
		}
		&.strong {
			width: 100%;
			background-color: #67c23a;
		}
	}

	.strength-text {
		font-size: 22rpx;
		color: #999;
	}
}

.check-box {
	margin: 30rpx 0 20rpx;
	font-size: 26rpx;
	color: #666;

	.agreement-link {
		color: #34ad54;
		text-decoration: underline;
	}
}

.register-btn {
	width: 100%;
	padding: 24rpx;
	background: linear-gradient(135deg, #5eb69c 0%, #34ad54 100%);
	color: white;
	border: none;
	border-radius: 50rpx;
	font-size: 32rpx;
	font-weight: 600;
	margin: 20rpx 0;
	box-shadow: 0 4rpx 12rpx rgba(52, 173, 84, 0.3);
}

.actions {
	text-align: center;
	color: #34ad54;
	font-size: 28rpx;
	margin-top: 20rpx;
}
</style>
