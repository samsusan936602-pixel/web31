import { headers } from 'next/headers';
import PaymentCheckout from '@/components/checkout/PaymentCheckout';
export const dynamic='force-dynamic';
export const metadata={title:'Secure payment',robots:{index:false,follow:false}};
export default async function CheckoutPage() {
  const nonce=(await headers()).get('x-nonce')||undefined;
  return <PaymentCheckout nonce={nonce}/>;
}
