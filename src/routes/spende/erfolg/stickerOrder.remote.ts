import { getCheckoutBillingDetails } from '#backend/stripeCheckoutAddress.js'
import { STRIPE_SECRET_KEY } from '$app/env/private'
import { command } from '$app/server'
import { error } from '@sveltejs/kit'
import Stripe from 'stripe'
import * as z from 'zod'

const AddressSchema = z.object({
	sessionId: z.string(),
	usePaymentAddress: z.boolean(),
	name: z.string().max(200),
	line1: z.string().max(200),
	line2: z.string().max(200),
	postal_code: z.string().max(5),
	city: z.string().max(100),
})

export const saveStickerAddress = command(AddressSchema, async input => {
	const stripe = new Stripe(STRIPE_SECRET_KEY, {
		httpClient: Stripe.createFetchHttpClient(),
	})

	const session = await stripe.checkout.sessions.retrieve(input.sessionId)

	if (session.status !== 'complete' || session.metadata?.sticker_ordered === 'true') {
		error(400, 'Ungültige Session oder kein Sticker gewünscht.')
	}

	const { address } = await getCheckoutBillingDetails(stripe, session)
	const shippingAddress = input.usePaymentAddress ? address : undefined
	if (input.usePaymentAddress && address?.country !== 'DE') {
		error(400, 'Die Zahlungsadresse ist keine deutsche Adresse.')
	}
	const shipping = shippingAddress
		? {
				name: session.customer_details?.name ?? input.name,
				address: {
					line1: shippingAddress.line1 ?? '',
					line2: shippingAddress.line2 ?? '',
					postal_code: shippingAddress.postal_code ?? '',
					city: shippingAddress.city ?? '',
					country: 'DE',
				},
			}
		: {
				name: input.name,
				address: {
					line1: input.line1,
					line2: input.line2,
					postal_code: input.postal_code,
					city: input.city,
					country: 'DE',
				},
			}

	if (
		!shipping.name.trim() ||
		!shipping.address.line1.trim() ||
		!/^\d{5}$/.test(shipping.address.postal_code) ||
		!shipping.address.city.trim()
	) {
		error(400, 'Bitte gib eine vollständige deutsche Lieferadresse ein.')
	}

	const addressMetadata = {
		sticker_shipping_name: shipping.name,
		sticker_shipping_line1: shipping.address.line1,
		sticker_shipping_line2: shipping.address.line2 ?? '',
		sticker_shipping_postal_code: shipping.address.postal_code,
		sticker_shipping_city: shipping.address.city,
		sticker_shipping_country: 'DE',
	}
	let paymentIntentId =
		typeof session.payment_intent === 'string' ? session.payment_intent : session.payment_intent?.id

	if (!paymentIntentId && session.subscription) {
		const subscriptionId =
			typeof session.subscription === 'string' ? session.subscription : session.subscription.id
		const subscription = await stripe.subscriptions.retrieve(subscriptionId, {
			expand: ['latest_invoice'],
		})
		const latestInvoice = subscription.latest_invoice
		if (latestInvoice) {
			const invoiceId = typeof latestInvoice === 'string' ? latestInvoice : latestInvoice.id
			const invoicePayments = await stripe.invoicePayments.list({
				invoice: invoiceId,
				expand: ['data.payment.payment_intent'],
			})
			const paymentIntent = invoicePayments.data.find(
				invoicePayment => invoicePayment.payment.type === 'payment_intent',
			)?.payment.payment_intent
			paymentIntentId = typeof paymentIntent === 'string' ? paymentIntent : paymentIntent?.id
		}
	}

	if (paymentIntentId) {
		await stripe.paymentIntents.update(paymentIntentId, { metadata: addressMetadata })
	}
	await stripe.checkout.sessions.update(session.id, {
		metadata: { sticker_ordered: 'true', ...addressMetadata },
	})

	return { success: true }
})
