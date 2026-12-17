import Stripe from 'stripe'

export async function getCheckoutBillingDetails(stripe: Stripe, session: Stripe.Checkout.Session) {
	let paymentIntent =
		typeof session.payment_intent === 'string'
			? await stripe.paymentIntents.retrieve(session.payment_intent, {
					expand: ['latest_charge', 'payment_method'],
				})
			: (session.payment_intent ?? undefined)

	if (!paymentIntent && session.subscription) {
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
				expand: [
					'data.payment.payment_intent.latest_charge',
					'data.payment.payment_intent.payment_method',
				],
			})
			const invoicePaymentIntent = invoicePayments.data.find(
				invoicePayment => invoicePayment.payment.type === 'payment_intent',
			)?.payment.payment_intent
			paymentIntent =
				typeof invoicePaymentIntent === 'string'
					? await stripe.paymentIntents.retrieve(invoicePaymentIntent, {
							expand: ['latest_charge', 'payment_method'],
						})
					: invoicePaymentIntent
		}
	}

	const latestCharge =
		paymentIntent?.latest_charge && typeof paymentIntent.latest_charge !== 'string'
			? paymentIntent.latest_charge
			: undefined
	const paymentMethod =
		paymentIntent?.payment_method && typeof paymentIntent.payment_method !== 'string'
			? paymentIntent.payment_method
			: undefined

	return {
		name:
			session.customer_details?.name ??
			session.customer_details?.individual_name ??
			paymentMethod?.billing_details.name ??
			latestCharge?.billing_details.name ??
			undefined,
		address:
			session.customer_details?.address ??
			paymentMethod?.billing_details.address ??
			latestCharge?.billing_details.address ??
			undefined,
	}
}
