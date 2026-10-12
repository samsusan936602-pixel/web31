// Customer-safe explanations. Never display gateway errorText or reason descriptions.
export const reasonMessages:Record<string,string>={
  invalid_card:'The card number is invalid. Check the number or use another card.',
  invalid_expiry:'The expiry date is invalid. Check the month and year on your card.',
  expired_card:'This card has expired. Use a card with a valid expiry date.',
  invalid_security_code:'The security code is invalid. Enter the 3- or 4-digit code on your card.',
  security_code_mismatch:'The card security code could not be verified. Check it and try again, or contact your bank.',
  billing_mismatch:'The billing address could not be verified against your card. Check the street address and ZIP/postal code shown on your bank statement.',
  invalid_billing_address:'The billing address is incomplete or invalid. Check the state, country and ZIP/postal code.',
  invalid_shipping_address:'The shipping address is invalid. Enter a valid US state and ZIP code.',
  unsupported_card:'This card type is not supported for this payment. Use another supported card.',
  issuer_declined:'Your bank did not approve the payment and did not provide a more specific reason. Try another card or contact your bank.',
  contact_bank:'Your bank did not approve this payment. Contact your bank before trying again.',
  review_declined:'Your payment was declined after a security review. Contact support with your order reference before trying again.',
  security_review:'Your payment is being reviewed. Please do not submit another payment.',
  duplicate_check:'A previous payment attempt was detected. We are checking its status. Please do not submit another payment.',
  service_unavailable:'The payment service is temporarily unavailable. Please contact support. Changing your card details may not resolve this issue.',
  token_expired:'Your secure payment session is no longer valid. Enter your card details again to start a new attempt.',
  tokenization_unavailable:'We could not securely validate your card. No payment request was submitted. Please try again or contact support.',
  invalid_cardholder:'Check the cardholder name; it must match your card and contain no more than 64 characters.',
};
export function safeReasonMessage(reason:string|null|undefined){return reason?reasonMessages[reason]:undefined;}
export function tokenizationMessage(codes:string[]) {
  const map:Record<string,string>={E_WC_05:'invalid_card',E_WC_06:'invalid_expiry',E_WC_07:'invalid_expiry',E_WC_08:'expired_card',E_WC_15:'invalid_security_code',E_WC_16:'invalid_billing_address',E_WC_17:'invalid_cardholder',E_WC_18:'service_unavailable',E_WC_21:'service_unavailable',E_WC_22:'service_unavailable'};
  return safeReasonMessage(codes.map(code=>map[code]).find(Boolean))||reasonMessages.tokenization_unavailable;
}
