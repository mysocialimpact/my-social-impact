export const paidQualityVersion = "evidence-v1";
export const verifiedPerspectiveSQL = (alias: "p" | "j" | "a") =>
  `coalesce(${alias}.result#>>'{quality,version}'='${paidQualityVersion}',false)`;
export const releasedBundleSQL = (order: string) =>
  `(SELECT count(*)=3 FROM director.paid_perspectives qa WHERE qa.order_id=${order} AND qa.result#>>'{quality,version}'='${paidQualityVersion}')`;
