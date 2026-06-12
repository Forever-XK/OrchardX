// global.d.ts
declare module 'static/area.js' {
	interface AreaItem {
		name: string
		city: Array<{
			name: string
			area: string[]
		}>
	}

	const data: AreaItem[]
	export default data
}
