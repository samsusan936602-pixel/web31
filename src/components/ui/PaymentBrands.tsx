import { AmexIcon, ApplePayIcon, GooglePayIcon, MastercardIcon, PaypalIcon, VisaIcon } from "./PaymentIcons";

export default function PaymentBrands() {
  return <div className="flex flex-wrap gap-2" aria-label="Payment brands shown for reference">
    {[VisaIcon, MastercardIcon, AmexIcon, PaypalIcon, ApplePayIcon, GooglePayIcon].map((Icon, index) => (
      <span key={index} className="flex h-8 min-w-12 items-center justify-center rounded-sm bg-ivory px-2">
        <Icon className="h-4 w-auto" size={28} />
      </span>
    ))}
  </div>;
}
