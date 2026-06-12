const BASE_URL = 'https://www.fruitrade.cn'
// const BASE_URL = 'http://localhost:8081'
const TIMEOUT = 120000
import { getGlobalUserId } from '@/utils/globalUserId'
interface RequestConfig {
	url: string
	method: 'GET' | 'POST' | 'PUT' | 'DELETE'
	data?: any
	params?: any
	header?: Record<string, string>
	timeout?: number
}

interface ResponseWrapper {
	status: number
	data: any
	headers: any
	config: RequestConfig
}

// 拦截器存储
const requestInterceptors: Array<
	(config: RequestConfig) => RequestConfig | Promise<RequestConfig>
> = []
const responseInterceptors: Array<{
	onFulfilled?: (response: ResponseWrapper) => any
	onRejected?: (error: any) => any
}> = []

const request = {
	interceptors: {
		request: {
			use(
				onFulfilled: (
					config: RequestConfig
				) => RequestConfig | Promise<RequestConfig>
			) {
				requestInterceptors.push(onFulfilled)
			}
		},
		response: {
			use(
				onFulfilled: (response: ResponseWrapper) => any,
				onRejected?: (error: any) => any
			) {
				responseInterceptors.push({ onFulfilled, onRejected })
			}
		}
	},

	get(url: string, params?: any): Promise<any> {
		return this._request('GET', url, params)
	},

	post(url: string, data?: any): Promise<any> {
		return this._request('POST', url, data)
	},

	put(url: string, data?: any): Promise<any> {
		return this._request('PUT', url, data)
	},

	delete(url: string, data?: any): Promise<any> {
		return this._request('DELETE', url, data)
	},

	async _request(
		method: 'GET' | 'POST' | 'PUT' | 'DELETE',
		url: string,
		dataOrParams?: any
	): Promise<any> {
		let config: RequestConfig = {
			url: BASE_URL + url,
			method,
			header: {
				'Content-Type': 'application/json'
			},
			timeout: TIMEOUT
		}

		if (method === 'GET') {
			config.params = dataOrParams
		} else {
			config.data = dataOrParams
		}

		// 执行请求拦截器
		for (const interceptor of requestInterceptors) {
			const result = interceptor(config)
			config = await Promise.resolve(result)
		}

		// GET 请求参数拼接到 URL
		if (config.method === 'GET' && config.params) {
			const query = Object.entries(config.params)
				.filter(([, v]) => v !== undefined && v !== null)
				.map(
					([k, v]) =>
						`${encodeURIComponent(k)}=${encodeURIComponent(
							String(v)
						)}`
				)
				.join('&')
			if (query) {
				config.url += (config.url.includes('?') ? '&' : '?') + query
			}
		}

		return new Promise((resolve, reject) => {
			uni.request({
				url: config.url,
				method: config.method,
				data: config.data,
				header: config.header,
				timeout: config.timeout,
				success: (res) => {
					// 包装成类 axios 的 response 对象
					const response: ResponseWrapper = {
						status: res.statusCode,
						data: res.data,
						headers: res.header,
						config
					}

					// 链式执行响应拦截器
					let promise: Promise<any> = Promise.resolve(response)
					for (const interceptor of responseInterceptors) {
						if (interceptor.onFulfilled) {
							promise = promise.then(interceptor.onFulfilled)
						}
						if (interceptor.onRejected) {
							promise = promise.catch(interceptor.onRejected)
						}
					}
					promise.then(resolve).catch(reject)
				},
				fail: (err) => {
					// 链式执行错误拦截器
					let promise: Promise<any> = Promise.reject(err)
					for (const interceptor of responseInterceptors) {
						if (interceptor.onRejected) {
							promise = promise.catch(interceptor.onRejected)
						}
					}
					promise.catch(reject)
				}
			})
		})
	}
}

// ========== 注册拦截器（保持原业务逻辑） ==========

// 请求拦截器：自动带上 token
request.interceptors.request.use((config) => {
	const token = uni.getStorageSync('token')
	if (token) {
		config.header = config.header || {}
		config.header.token = token
	}
	const userId = getGlobalUserId() + ''
	if (userId) {
		config.header = config.header || {}
		config.header.userId = userId
	}
	return config
})

// 响应拦截器：统一处理状态码
request.interceptors.response.use(
	(response) => {
		// HTTP 状态码 200
		if (response.status === 200) {
			const { data } = response
			// 业务状态码 200
			if (data && data.code === 1) {
				return Promise.resolve(data)
			} else {
				// 业务错误（如参数校验失败）
				uni.showToast({ title: data.msg || '请求失败', icon: 'none' })
				return Promise.reject(data)
			}
		} else {
			// HTTP 非 200（401/403/500 等）
			if (response.status === 401) {
				uni.showToast({ title: '登录已过期，请重新登录', icon: 'none' })
				uni.removeStorageSync('token')
				uni.removeStorageSync('userInfo')

				const pages = getCurrentPages()
				const currentRoute = pages[pages.length - 1]?.route
				if (currentRoute !== 'pages/login/login') {
					uni.navigateTo({ url: '/pages/login/login' })
				}
			}
			if (response.status === 403) {
				uni.showToast({ title: '没有权限访问', icon: 'none' })
			}
			if (response.status === 500) {
				uni.showToast({ title: '服务器内部错误', icon: 'none' })
			}
			return Promise.reject(response)
		}
	},
	async (error) => {
		// 网络错误、超时等（uni.request 的 fail 回调）
		// uni.showToast({
		// 	title: '网络异常，请检查网络',
		// 	duration: 2000,
		// 	icon: 'none'
		// })
		return Promise.reject(error)
	}
)

export default request
