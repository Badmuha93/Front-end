export const config =
  process.env.VERCEL_GIT_COMMIT_REF === "homework-1"
    ? { framework: null, buildCommand: "", outputDirectory: "homework-1" }
    : {};