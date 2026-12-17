import { getCheckoutBillingDetails } from '#backend/stripeCheckoutAddress.js'
import { STRIPE_SECRET_KEY } from '$app/env/private'
import { error } from '@sveltejs/kit'
import Stripe from 'stripe'
import z from 'zod'

const schema = z.object({
	provider: z.enum(['stripe', 'paypal']),
	session_id: z.string(),
})

export async function load({ request }) {
	const params = new URL(request.url).searchParams
	const data = schema.parse({
		provider: params.get('provider'),
		session_id: params.get('session_id'),
	})

	if (data.provider !== 'stripe') {
		error(400, 'Provider not yet supported')
	}

	const stripeClient = new Stripe(STRIPE_SECRET_KEY, {
		httpClient: Stripe.createFetchHttpClient(),
	})
	const session = await stripeClient.checkout.sessions.retrieve(data.session_id, {
		expand: ['customer', 'payment_intent', 'line_items'],
	})
	if (session.status !== 'complete') {
		error(400, 'Die Transaktion ist unvollständig')
	}

	const recurring = session.line_items?.data[0].price?.recurring?.interval
	const interval = recurring === 'year' ? 'year' : recurring === 'month' ? 'month' : 'once'
	const billingDetails = await getCheckoutBillingDetails(stripeClient, session)

	return {
		sessionId: session.id,
		stickerOrdered: session.metadata?.sticker_ordered === 'true',
		interval,
		name: billingDetails.name,
		address: billingDetails.address,
		paymentStatus: session.payment_status,
	}
}
