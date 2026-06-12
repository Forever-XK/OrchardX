const BASE_URL = 'https://www.fruitrade.cn'
export interface UploadResult {
	success: boolean
	url?: string
	urls?: string[]
	message?: string
}

/**
 * 单张图片上传（uni-app 版本）
 * @param filePath - uni.chooseImage 返回的临时文件路径
 * @returns Promise<UploadResult>
 */
export const uploadImage = async (filePath: string): Promise<UploadResult> => {
	try {
		// 验证文件大小（需要先获取文件信息）
		const fileInfo = await new Promise<{ size: number }>(
			(resolve, reject) => {
				uni.getFileInfo({
					filePath,
					success: (res) => resolve(res),
					fail: (err) => reject(err)
				})
			}
		)

		// 5MB = 5 * 1024 * 1024
		if (fileInfo.size > 5 * 1024 * 1024) {
			return {
				success: false,
				message: '图片大小不能超过 5MB'
			}
		}

		// 上传图片
		const uploadRes = await new Promise<any>((resolve, reject) => {
			uni.uploadFile({
				url: BASE_URL + '/upload', // 确保 baseURL 正确
				filePath: filePath,
				name: 'image',
				header: {
					token: uni.getStorageSync('token') || ''
				},
				success: (res) => {
					try {
						const data = JSON.parse(res.data)
						resolve(data)
					} catch (e) {
						reject(new Error('解析响应失败'))
					}
				},
				fail: (err) => reject(err)
			})
		})

		if (uploadRes && uploadRes.code === 1 && uploadRes.data) {
			return {
				success: true,
				url: uploadRes.data // 后端返回的图片 URL
			}
		} else {
			return {
				success: false,
				message: uploadRes?.msg || '上传失败'
			}
		}
	} catch (error) {
		console.error('上传图片失败:', error)
		return {
			success: false,
			message: '上传失败，请重试'
		}
	}
}

/**
 * 选择并上传单张图片（一步到位）
 * @returns Promise<string | null> 返回图片 URL 或 null
 */
export const chooseAndUploadImage = async (): Promise<string | null> => {
	// 选择图片
	const chooseRes = await new Promise<{ tempFilePaths: string[] }>(
		(resolve, reject) => {
			uni.chooseImage({
				count: 1,
				sizeType: ['compressed'],
				sourceType: ['album', 'camera'],
				success: (res) => resolve(res),
				fail: (err) => reject(err)
			})
		}
	)

	const filePath = chooseRes.tempFilePaths[0]
	if (!filePath) return null

	// 上传
	const uploadRes = await uploadImage(filePath)
	if (uploadRes.success && uploadRes.url) {
		return uploadRes.url
	} else {
		uni.showToast({ title: uploadRes.message || '上传失败', icon: 'none' })
		return null
	}
}

// 保留原有的多图上传等功能（按需实现，本例不展开）
export const uploadMultipleImages = async (
	filePaths: string[]
): Promise<UploadResult> => {
	// 略，原理相同
	return { success: false, message: '暂未实现' }
}
