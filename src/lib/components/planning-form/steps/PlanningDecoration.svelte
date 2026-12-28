<script lang="ts">
	import communityIcon from '#assets/decorations/community.svg?raw'
	import confettiIcon from '#assets/decorations/confetti.svg?raw'
	import craftingIcon from '#assets/decorations/crafting.svg?raw'
	import musicIcon from '#assets/decorations/music.svg?raw'
	import sportsIcon from '#assets/decorations/sports.svg?raw'
	import type { FormValuesDecoration } from '#lib/hooks/createEventPlanningDefaults.svelte.js'
	import { m } from '#lib/paraglide/messages.js'

	interface Props {
		values: FormValuesDecoration
		valid: boolean
	}

	let { values = $bindable(), valid = $bindable() }: Props = $props()
	let automated = $state(false)
	let decorationIcon = $derived(
		{
			confetti: confettiIcon,
			sew: craftingIcon,
			music: musicIcon,
			community: communityIcon,
			sport: sportsIcon,
		}[values.blendImage],
	)

	$effect(() => {
		if (values.color1 === -1 && values.color2 === -1) {
			automated = true
			values.color1 = Math.floor(Math.random() * 360)
			values.color2 = generateMatchingAngle(values.color1)
		}

		valid = true
	})

	function generateMatchingAngle(angle: number) {
		let next = angle + Math.random() * 240 - 120
		if (Math.abs(angle - next) < 30) {
			if (next > angle) next += 30
			else next -= 30
		}
		return Math.floor((next + 360) % 360)
	}
</script>

<div class="section-title">{m.pf_decoration()}</div>

{#if automated}
	<p>{m.pf_decorations_help()}</p>
{/if}

<div class="decoration-editor">
	<div
		class="gradient"
		style="--gradient1: oklch(0.83 0.15 {values.color1}deg); --gradient2: oklch(0.83 0.15 {values.color2}deg)"
	>
		{#if decorationIcon}
			<div class="decoration-icon">{@html decorationIcon}</div>
		{/if}
	</div>

	<div class="sliders">
		<div class="slider-section">
			<label class="color-label" for="color1">{m.pf_decorations_color1()}</label>
			<div class="slider">
				<input
					type="range"
					id="color1"
					class="slider-input"
					min="0"
					max="360"
					step="1"
					bind:value={values.color1}
				/>
			</div>
		</div>

		<div class="slider-section">
			<label class="color-label" for="color2">{m.pf_decorations_color2()}</label>
			<div class="slider">
				<input
					type="range"
					id="color2"
					class="slider-input"
					min="0"
					max="360"
					step="1"
					bind:value={values.color2}
				/>
			</div>
		</div>
	</div>
</div>

<label class="select-label">
	<em class="motif-label">{m.pf_decorations_motif()}</em>
	<select bind:value={values.blendImage}>
		<option value="confetti">{m.pf_decorations_confetti()}</option>
		<option value="sew">{m.pf_decorations_artsy()}</option>
		<option value="music">{m.pf_decorations_music()}</option>
		<option value="community">{m.pf_decorations_community()}</option>
		<option value="sport">{m.pf_decorations_sports()}</option>
	</select>
</label>

<style lang="scss">
	.section-title {
		font-weight: 600;
		font-size: 1.5rem;
		margin: 1.5rem 0 1rem 0;
	}

	p {
		margin: 1rem 0;
		font-size: 93%;
	}

	.gradient {
		position: relative;
		width: 5.5rem;
		height: 7rem;
		flex: 0 0 auto;
		overflow: hidden;
		border-radius: 1rem;
		background-image: linear-gradient(
			to bottom,
			var(--gradient1, #6fb0c9),
			var(--gradient2, #db71dd)
		);
	}

	.decoration-icon {
		position: absolute;
		width: 56px;
		height: 56px;
		right: 0.35rem;
		bottom: -0.5rem;
		opacity: 0.4;
		color: white;
	}

	.decoration-editor {
		display: flex;
		align-items: center;
		gap: 1rem;
	}

	.sliders {
		flex: 1;
		min-width: 0;
	}

	.slider-section {
		margin: 0.5rem 0 1rem;
		width: 100%;
	}

	.color-label {
		display: block;
		margin-bottom: 0.25rem;
	}

	.slider {
		height: 1.5rem;
		border-radius: 15px;
		flex-grow: 1;
		background: linear-gradient(
			to right in oklab,
			oklch(0.83 0.25 0deg),
			oklch(0.83 0.25 30deg),
			oklch(0.83 0.25 60deg),
			oklch(0.83 0.25 90deg),
			oklch(0.83 0.25 120deg),
			oklch(0.83 0.25 150deg),
			oklch(0.83 0.25 180deg),
			oklch(0.83 0.25 210deg),
			oklch(0.83 0.25 240deg),
			oklch(0.83 0.25 270deg),
			oklch(0.83 0.25 300deg),
			oklch(0.83 0.25 330deg),
			oklch(0.83 0.25 360deg)
		);
	}

	.slider-input {
		display: block;
		width: 100%;
		margin: 0;
		padding: 0;
		height: 100%;
		opacity: 0.7;
	}

	.select-label {
		display: flex;
		margin: 0.75rem 0;
		transition: color 0.2s;

		&:hover {
			color: var(--color-theme);
		}
	}

	em {
		font-style: normal;
		display: inline-block;
		width: 70px;
		padding: 10px 0;
	}

	select {
		margin: 0;
		min-width: 50px;
		vertical-align: middle;
	}
</style>
