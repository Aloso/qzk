<script lang="ts">
	import heartIcon from '#assets/heart.svg'
	import { m } from '#lib/paraglide/messages.js'
	import { localizeHref } from '#lib/paraglide/runtime.js'
</script>

<section class="donation">
	<div class="section-inner">
		<div class="donation-copy">
			<div class="donation-heading">
				<h2>{m.donations_callout_heading()}</h2>
				<img src={heartIcon} alt="" aria-hidden="true" />
			</div>
			<p>{m.donations_callout_text()}</p>
		</div>
		<a class="button primary round glitter donate-button" href={localizeHref('/spende')}>
			{m.donations_button()}
		</a>
	</div>
</section>

<style lang="scss">
	@use '../../../routes/vars';

	.donation {
		margin-top: 2rem;
		border: 2px solid transparent;
		border-radius: 25px;
		background-image:
			linear-gradient(150deg, var(--orchid-gradient)),
			linear-gradient(150deg, var(--orchid-border-gradient));
		background-origin: border-box;
		background-clip: content-box, border-box;
	}

	.section-inner {
		display: flex;
		align-items: center;
		gap: 1.5rem;
		padding: 1rem;
	}

	.donation-copy {
		flex: 1;
	}

	.donation-heading {
		display: flex;
		align-items: center;
		gap: 0.6rem;

		img {
			width: 1.25em;
			height: 1.25em;
		}
	}

	h2 {
		margin: 0;
		font-size: 1.5rem;
	}

	p {
		font-size: 1.1rem;
		margin: 0.4rem 0 0 0;
		line-height: 1.4;
		text-wrap: balance;
	}

	.donate-button {
		box-sizing: border-box;
		display: inline-flex;
		align-items: center;
		justify-content: center;
		min-width: 8rem;
		min-height: 2.5rem;
		padding: 0.46rem 1.2rem;
		font-size: 1.1rem;
		font-weight: 600;
		--form-color: var(--color-theme);
		--form-color-active: var(--color-theme-hover);

		&:focus-visible {
			outline: 3px solid #6f1679;
			outline-offset: 3px;
		}
	}

	@media (max-width: vars.$BREAKPOINT_L) {
		.section-inner {
			align-items: stretch;
			flex-direction: column;
			gap: 1rem;
		}

		.donate-button {
			width: 100%;
			min-height: 2rem;
		}
	}
</style>
