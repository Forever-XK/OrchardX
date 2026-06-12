/**
 * 计算密码强度分数（五项各14分，满分70）
 * @param password 待检测的密码字符串
 * @returns 分数（0-70）
 */
export const calculatePasswordStrength = (password: string): number => {
  if (!password || typeof password !== 'string') return 0

  let score = 0

  // 1. 长度 ≥ 6 字符（14分）
  if (password.length >= 6) score += 14

  // 2. 包含数字（14分）
  if (/\d/.test(password)) score += 14

  // 3. 包含大写字母（14分）
  if (/[A-Z]/.test(password)) score += 14

  // 4. 包含小写字母（14分）
  if (/[a-z]/.test(password)) score += 14

  // 5. 包含特殊字符（14分）
  if (/[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?~]/.test(password)) score += 14

  return score
}