class GlobalUserIdManager {
  private userId: number | null = null

  setUserId(id: number) {
    this.userId = id
    console.log('设置全局用户ID:', id)
  }

  getUserId(): number | null {
    // 如果内存中没有，尝试从 Storage 获取
    if (!this.userId) {
      const savedId = uni.getStorageSync('id')
      if (savedId) {
        this.userId = parseInt(savedId)
      } else {
        const userInfoStr = uni.getStorageSync('userInfo')
        if (userInfoStr) {
          try {
            const userInfo = JSON.parse(userInfoStr)
            if (userInfo.id) {
              this.userId = userInfo.id
              uni.setStorageSync('id', userInfo.id.toString())
            }
          } catch (error) {
            console.error('解析 userInfo 失败:', error)
          }
        }
      }
    }
    return this.userId
  }

  clearUserId() {
    this.userId = null
    uni.removeStorageSync('id')
    console.log('清除全局用户ID')
  }
}

// 创建单例实例
export const globalUserIdManager = new GlobalUserIdManager()

// 便捷函数
export const setGlobalUserId = (userId: number) => {
  globalUserIdManager.setUserId(userId)
}

export const getGlobalUserId = (): number | null => {
  return globalUserIdManager.getUserId()
}

export const clearGlobalUserId = () => {
  globalUserIdManager.clearUserId()
}