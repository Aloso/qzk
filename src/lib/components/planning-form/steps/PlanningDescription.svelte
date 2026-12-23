<script lang="ts">
	import Insert from '#lib/components/Insert.svelte'
	import type { FormValuesDescription } from '#lib/hooks/createEventPlanningDefaults.svelte.js'
	import { m } from '#lib/paraglide/messages.js'
	import { getLocale } from '#lib/paraglide/runtime.js'
	import { translate } from '#lib/translation/index.js'
	import TipTapEditor from '../../TipTapEditor.svelte'

	interface Props {
		values: FormValuesDescription
		valid: boolean
		professional?: boolean
	}

	let { values = $bindable(), valid = $bindable(), professional }: Props = $props()
	let currentLanguage = $state<'de' | 'en'>(getLocale())
	let autoTranslate = $state(
		!(
			values.titleDe.trim() &&
			values.titleEn.trim() &&
			values.descDe.trim() &&
			values.descEn.trim()
		),
	)
	let showHelp = $state(false)
	let translationError = $state<string>()
	type TranslationTarget = 'titleDe' | 'titleEn' | 'summaryDe' | 'summaryEn' | 'descDe' | 'descEn'
	const autoTranslatedFields = new Set<TranslationTarget>()
	const oppositeField: Record<TranslationTarget, TranslationTarget> = {
		titleDe: 'titleEn',
		titleEn: 'titleDe',
		summaryDe: 'summaryEn',
		summaryEn: 'summaryDe',
		descDe: 'descEn',
		descEn: 'descDe',
	}

	let validContent = $derived(
		(!!values.titleDe.trim() || !!values.titleEn.trim()) &&
			(isDescriptionValid(values.descDe) || isDescriptionValid(values.descEn)),
	)

	$effect(() => {
		valid = validContent
	})

	function isDescriptionValid(desc?: string) {
		return !!desc?.trim() && desc.trim() !== '<p></p>'
	}

	function updateField(field: TranslationTarget, value: string) {
		values[field] = value
		autoTranslatedFields.delete(field)
		if (!autoTranslate) return

		const opposite = oppositeField[field]
		if (autoTranslatedFields.has(opposite)) {
			values[opposite] = ''
			autoTranslatedFields.delete(opposite)
		} else if (values[opposite].trim()) {
			autoTranslate = false
		}
	}

	function setAutoTranslate(enabled: boolean) {
		autoTranslate = enabled
		if (!enabled) return

		const fields =
			currentLanguage === 'de'
				? (['titleDe', 'summaryDe', 'descDe'] as const)
				: (['titleEn', 'summaryEn', 'descEn'] as const)
		for (const field of fields) {
			const opposite = oppositeField[field]
			if (values[field].trim()) {
				values[opposite] = ''
				autoTranslatedFields.delete(opposite)
			}
		}
	}

	async function selectLanguage(targetLang: 'de' | 'en') {
		if (targetLang === currentLanguage) return
		const sourceLang = currentLanguage
		const fields: { source: string; target: TranslationTarget; html: boolean }[] =
			targetLang === 'en'
				? [
						{ source: values.titleDe, target: 'titleEn', html: false },
						{ source: values.summaryDe, target: 'summaryEn', html: false },
						{ source: values.descDe, target: 'descEn', html: true },
					]
				: [
						{ source: values.titleEn, target: 'titleDe', html: false },
						{ source: values.summaryEn, target: 'summaryDe', html: false },
						{ source: values.descEn, target: 'descDe', html: true },
					]
		const missingFields = fields.filter(
			field => !!field.source.trim() && !values[field.target].trim(),
		)

		if (autoTranslate && missingFields.length) {
			translationError = undefined
			const results = await translate(
				missingFields.map(field => ({ text: field.source, html: field.html })),
				sourceLang,
				targetLang,
			)
			if (typeof results === 'string') {
				switch (results) {
					case 'TOO_MANY_REQUESTS':
						translationError = m.translate_error_too_many_requests()
						break
					case 'QUOTA_EXCEEDED':
						translationError = m.translate_error_quota_exceeded()
						break
					case 'CONTENT_TOO_LARGE':
						translationError = m.translate_error_content_too_large()
						break
					case 'INTERNAL':
					default:
						translationError = m.translate_error_internal()
						break
				}
			} else {
				missingFields.forEach((field, index) => {
					values[field.target] = results[index].text
					autoTranslatedFields.add(field.target)
				})
			}
		}
		currentLanguage = targetLang
	}
</script>

<div class="language-bar">
	<div class="language-tabs" role="tablist" aria-label={m.pf_language_tabs()}>
		<button
			type="button"
			role="tab"
			aria-selected={currentLanguage === 'de'}
			class:active={currentLanguage === 'de'}
			onclick={() => selectLanguage('de')}>{m.pf_language_german()}</button
		>
		<button
			type="button"
			role="tab"
			aria-selected={currentLanguage === 'en'}
			class:active={currentLanguage === 'en'}
			onclick={() => selectLanguage('en')}>{m.pf_language_english()}</button
		>
	</div>
	<label class="auto-translate">
		<input type="checkbox" bind:checked={() => autoTranslate, setAutoTranslate} />
		{m.pf_auto_translate()}
	</label>
</div>

{#if currentLanguage === 'de'}
	<label>
		<em class="required">{m.pf_event_name()}</em>
		<input
			class="full-width"
			type="text"
			bind:value={() => values.titleDe, value => updateField('titleDe', value)}
			required={!values.titleEn.trim()}
		/>
	</label>
	<label>
		<em>{m.pf_summary()} <i>– {m.pf_optional()}</i></em>
		<textarea
			class="full-width"
			bind:value={
				() => values.summaryDe, value => updateField('summaryDe', value.replaceAll('\n', ''))
			}
			maxlength="170"
			rows="3"></textarea>
		{#if values.summaryDe.length > 120}
			<div class="length-warning">{170 - values.summaryDe.length} Zeichen verbleiben</div>
		{/if}
	</label>
	<label for="desc-input-de">
		<em class="required">{m.pf_description()}</em>
		<TipTapEditor
			id="desc-input-de"
			bind:htmlValue={() => values.descDe, value => updateField('descDe', value)}
			bind:showHelp
			headingLevels={[2, 3, 4, 5]}
		/>
	</label>
{:else}
	<label>
		<em class="required">{m.pf_event_name()}</em>
		<input
			class="full-width"
			type="text"
			bind:value={() => values.titleEn, value => updateField('titleEn', value)}
			required={!values.titleDe.trim()}
		/>
	</label>
	<label>
		<em>{m.pf_summary()} <i>– {m.pf_optional()}</i></em>
		<textarea
			class="full-width"
			bind:value={
				() => values.summaryEn, value => updateField('summaryEn', value.replaceAll('\n', ''))
			}
			maxlength="170"
			rows="3"></textarea>
		{#if values.summaryEn.length > 120}
			<div class="length-warning">{170 - values.summaryEn.length} Zeichen verbleiben</div>
		{/if}
	</label>
	<label for="desc-input-en">
		<em class="required">{m.pf_description()}</em>
		<TipTapEditor
			id="desc-input-en"
			bind:htmlValue={() => values.descEn, value => updateField('descEn', value)}
			bind:showHelp
			headingLevels={[2, 3, 4, 5]}
		/>
	</label>
{/if}

<div class="hint">
	<button type="button" class="a" onclick={() => (showHelp = !showHelp)}>{m.help()}</button>
</div>

{#if translationError}
	<div class="translation-error">
		<button class="close-t-error" onclick={() => (translationError = undefined)}>×</button>
		{@html translationError}
	</div>
{/if}
{#if !professional}
	<Insert template={m.pf_description_help()}>
		{#snippet placeholder(type, content)}
			{#if type === 'p'}
				<p>{content}</p>
			{:else if type === 'ul'}
				<ul>
					{#each content!.split('|') as item, i (i)}
						<li>{item}</li>
					{/each}
				</ul>
			{/if}
		{/snippet}
	</Insert>
{/if}

<style lang="scss">
	input:not([type='checkbox']) {
		background-color: white;
		border: 2px solid #aaa;
		font: inherit;
		font-size: 95%;
		margin: 0;
		padding: 10px 12px;
		border-radius: 15px;
		transition: border-color 0.2s;
		vertical-align: middle;

		&:hover,
		&:focus {
			border-color: var(--color-theme);
			outline: none;
		}
	}

	textarea {
		display: block;
		box-sizing: border-box;
		background-color: white;
		border: 2px solid #aaa;
		font: inherit;
		font-size: 95%;
		line-height: 1.4rem;
		margin: 0;
		padding: 10px 12px;
		border-radius: 15px;
		transition: border-color 0.2s;
		width: 100%;
		resize: none;
		field-sizing: content;

		&:hover,
		&:focus {
			border-color: var(--color-theme);
			outline: none;
		}
	}

	:global(#desc-input-de),
	:global(#desc-input-en) {
		margin: 0;
		padding: 6px 12px;
		outline: none;
	}

	input:not([type='checkbox']),
	:global(#desc-input-de),
	:global(#desc-input-en) {
		box-sizing: border-box;
		width: 100%;
		color: black;
	}

	:global(#desc-input-de),
	:global(#desc-input-en) {
		padding-top: 0.1px;
		padding-bottom: 0.1px;
	}

	label {
		display: block;
		margin: 1rem 0;
		transition: color 0.2s;

		&:hover {
			color: var(--color-theme);
		}
	}

	.language-bar {
		min-height: 2.3em;
		display: flex;
		justify-content: space-between;
		align-items: center;
		gap: 1rem;
	}

	.language-tabs {
		display: flex;
		border-bottom: 2px solid #aaa;
		gap: 0.25rem;

		button {
			font: inherit;
			border: 0;
			border-bottom: 3px solid transparent;
			background: none;
			padding: 0.55rem 0.8rem 0.4rem;
			color: inherit;
			cursor: pointer;

			&.active {
				border-bottom-color: var(--color-theme);
				color: var(--color-theme);
				font-weight: 700;
			}
		}
	}

	.auto-translate {
		margin: 0;
		display: flex;
		align-items: center;
		gap: 0.4em;
		white-space: nowrap;

		input {
			accent-color: var(--color-theme);
		}
	}

	.translation-error {
		margin: 1rem 0 0 0;
		background-color: #ff00001f;
		border-radius: 0.4rem;
		padding: 0.7rem 0.75rem;
		font-size: 1rem;

		button {
			float: right;
			border: none;
			padding: 0;
			margin: -0.3rem -0.35rem -0.3rem 0;
			width: 1.8rem;
			height: 1.8rem;
			font: inherit;
			background-color: #fff8;
			border-radius: 0.2rem;

			&:hover {
				background-color: #fff;
			}
		}
	}

	em {
		font-style: normal;
		display: inline-block;
		padding: 10px 0;

		i {
			color: green;
		}
	}

	.hint {
		opacity: 0.6;
		font-size: 0.85rem;
		text-align: right;
		margin-top: -0.8rem;
		margin-bottom: 1rem;

		&:hover,
		&:focus-within {
			opacity: 1;
		}
	}

	.length-warning {
		font-size: 0.85rem;
		text-align: right;
		margin-top: 7px;
	}

	.full-width {
		width: 100% !important;
	}

	@media (max-width: 32rem) {
		.language-bar {
			align-items: flex-start;
			flex-direction: column;
			gap: 0.4rem;
		}
	}

	p,
	ul {
		font-size: 1rem;
	}
</style>
