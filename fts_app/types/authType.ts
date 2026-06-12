// 注册请求参数
export interface RegisterRequest {
	username: string
	phone: string
	code: string
	password: string
	confirmPassword: string
	email: string
}
export interface UserInfo {
	id: number
	// role:string;
	username: string
	email?: string
	phone: string
	token: string
	avatar?: string
	shopName?: string
	gender?:number
	birthday?:any
	slogan?:string
}
// 登录请求参数
export interface LoginRequest {
	account: string
	password: string
}

// 注册响应数据
export interface RegisterResponseData {
	id: number
	username: string
	email?: string
	phone: string
	token: string
}

// 注册响应
export interface RegisterResponse {
	code: number
	msg: string
	data?: RegisterResponseData
}

// 登录响应数据
export interface LoginResponseData {
	id: number
	username: string
	phone: string
	token: string
}

// 登录响应
export interface LoginResponse {
	code: number
	msg: string
	data?: LoginResponseData
}
//管理员
export interface AdminLoginRequest {
	account: string
	password: string
}

export interface AdminLoginResponse {
	code: number
	msg: string
	data?: {
		token: string
		username: number
	}
}

export interface ResetPSW {
	phone: string
	code: string
	newPassword: string
	confirmPassword: string
}
