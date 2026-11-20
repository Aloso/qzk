import data from '#lib/contentful/data.js'

export async function load({ route }) {
	return {
		navigations: data.navigations,
		importantInfo:
			route.id === '/'
				? {
						de: data.generalInfo.importantInfo,
						en: data.generalInfo.importantInfoEn,
					}
				: undefined,
	}
}
