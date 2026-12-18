export function releaseRehearsalReview() {
  if (
    process.env.VERCEL_ENV === "preview" &&
    process.env.VERCEL_GIT_COMMIT_REF === "release/mid-ultimate-sol"
  ) {
    if (
      !process.env.MID_RELEASE_DATABASE_URL ||
      !process.env.MID_RELEASE_FOUNDER_REVIEW
    )
      throw new Error(
        "The isolated release rehearsal must have its own database and review.",
      );
    return process.env.MID_RELEASE_FOUNDER_REVIEW;
  }
}
