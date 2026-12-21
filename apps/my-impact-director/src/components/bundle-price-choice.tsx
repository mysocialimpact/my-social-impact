"use client";
import { CustomerError } from "@/components/customer-error";
import { money } from "@/lib/review-offers";
import { maximumPackagePence } from "@/lib/commercial-policy-types";
export function packagePence(
  text: string,
  suggested: number,
  minimum: number,
  maximum = maximumPackagePence,
) {
  if (text === "") return suggested;
  if (!/^\d{1,5}(?:\.\d{1,2})?$/.test(text)) return null;
  const [pounds, pennies = ""] = text.split(".");
  const pence = Number(pounds) * 100 + Number(pennies.padEnd(2, "0"));
  return pence >= minimum && pence <= maximum ? pence : null;
}
export function BundlePriceChoice({
  suggested,
  minimum,
  maximum = maximumPackagePence,
  value,
  change,
  disabled,
}: {
  suggested: number;
  minimum: number;
  maximum?: number;
  value: string;
  change: (value: string) => void;
  disabled: boolean;
}) {
  return (
    <details className="bundle-price-choice">
      <summary>Choose a different amount</summary>
      <p>
        Our suggested price helps fund free snapshots. You can pay more to
        support that work.
        {minimum < suggested &&
          " If your organisation has limited resources, you can also choose an accessible price."}
      </p>
      <label>
        Package price in pounds
        <input
          disabled={disabled}
          type="text"
          inputMode="decimal"
          placeholder={(suggested / 100).toFixed(2)}
          value={value}
          onChange={(e) => change(e.target.value)}
        />
      </label>
      <small>
        Choose between {money(minimum)} and {money(maximum)}. The assessment is
        the same at every price within this tier.
      </small>
      {value && packagePence(value, suggested, minimum, maximum) === null && (
        <CustomerError unexpected={false} message="Enter a price in this range with up to two decimal places." />
      )}
      <p>
        <a href="/contact">Ask about a supported price</a>
      </p>
    </details>
  );
}
