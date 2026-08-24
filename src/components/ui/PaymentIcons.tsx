import React from "react";
import {
  siAmericanexpress,
  siApplepay,
  siDiscover,
  siGooglepay,
  siMastercard,
  siPaypal,
  siVisa,
  type SimpleIcon,
} from "simple-icons";

interface IconProps {
  className?: string;
  size?: number;
}

const paymentBrands = {
  visa: siVisa,
  mastercard: siMastercard,
  amex: siAmericanexpress,
  discover: siDiscover,
  paypal: siPaypal,
  applepay: siApplepay,
  googlepay: siGooglepay,
} satisfies Record<string, SimpleIcon>;

function BrandIcon({ brand, className = "", size = 40 }: IconProps & { brand: SimpleIcon }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      className={className}
      role="img"
      aria-label={brand.title}
    >
      <path d={brand.path} fill={`#${brand.hex}`} />
    </svg>
  );
}

export const VisaIcon = (props: IconProps) => <BrandIcon brand={paymentBrands.visa} {...props} />;
export const MastercardIcon = (props: IconProps) => <BrandIcon brand={paymentBrands.mastercard} {...props} />;
export const AmexIcon = (props: IconProps) => <BrandIcon brand={paymentBrands.amex} {...props} />;
export const DiscoverIcon = (props: IconProps) => <BrandIcon brand={paymentBrands.discover} {...props} />;
export const PaypalIcon = (props: IconProps) => <BrandIcon brand={paymentBrands.paypal} {...props} />;
export const ApplePayIcon = (props: IconProps) => <BrandIcon brand={paymentBrands.applepay} {...props} />;
export const GooglePayIcon = (props: IconProps) => <BrandIcon brand={paymentBrands.googlepay} {...props} />;

export function PaymentIcon({ name }: { name: string }) {
  const brand = name in paymentBrands
    ? paymentBrands[name as keyof typeof paymentBrands]
    : paymentBrands.visa;
  return <BrandIcon brand={brand} />;
}
