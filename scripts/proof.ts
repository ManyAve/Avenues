// The rule (docs/proof.md): a pull request merges only with proof that Zack has seen and signed off.
// Everything here is pure; land.ts reads GitHub and git. ManyAve/manyave has the same file: change both together.
import { createHash } from "node:crypto"

const PLACEHOLDER = /<!--[\s\S]*?-->/gu
const VISUAL =
  /!\[[^\]]*\]\([^)]+\)|<(?:img|video)\s|https:\/\/claude\.ai\/(?:code\/)?artifact\/|https:\/\/github\.com\/user-attachments\//u
const SCREEN_FILE = /\.(?:tsx|css|astro|html)$/u
const TEST_FILE = /\.(?:test|spec|stories)\.[jt]sx?$|(?:^|\/)(?:test|tests|e2e)\//u
const SIGN_OFF =
  /^Signed off by Zack: \[[^\]]+\]\(https:\/\/claude\.ai\/code\/project\/[^)\s]+\) for proof `([0-9a-f]{12})`\s*$/mu

/** The text under a heading, up to the next heading of the same or a higher level, without template comments. */
const section = (markdown: string, heading: string) => {
  const level = heading.match(/^#+/u)?.[0].length ?? 0
  const lines = markdown.replace(/\r\n/gu, "\n").replace(PLACEHOLDER, "").split("\n")
  const start = lines.findIndex((line) => line.trim() === heading)
  if (start === -1) return ""
  const rest = lines.slice(start + 1)
  const end = rest.findIndex((line) => {
    const hashes = line.match(/^(#+) /u)?.[1]
    return hashes !== undefined && hashes.length <= level
  })
  return (end === -1 ? rest : rest.slice(0, end)).join("\n").trim()
}

export const changesScreens = (files: ReadonlyArray<string>) =>
  files.some((file) => SCREEN_FILE.test(file) && !TEST_FILE.test(file))

/** What the proof still lacks. Empty means it is ready to show Zack. */
export const proofProblems = (body: string, files: ReadonlyArray<string>): ReadonlyArray<string> => {
  const before = section(body, "### Before")
  const after = section(body, "### After")
  const missing = [
    before === "" ? "### Before is empty: show what happened on main, or start it with “New:”." : "",
    after === "" ? "### After is empty: show the same steps with this change." : "",
    section(body, "### Not checked") === ""
      ? "### Not checked is empty: name what was not checked, or say “Nothing”."
      : ""
  ]
  if (changesScreens(files)) {
    if (before !== "" && !before.startsWith("New:") && !VISUAL.test(before)) {
      missing.push("### Before needs a picture, a video or a proof page link: this changes a screen.")
    }
    if (after !== "" && !VISUAL.test(after)) {
      missing.push("### After needs a picture, a video or a proof page link: this changes a screen.")
    }
  }
  return missing.filter((problem) => problem !== "")
}

/**
 * Names exactly what Zack saw: the code change and the proof. `patchId` ignores where lines sit, so bringing main
 * in keeps the sign-off; changing the code or the proof needs a new one.
 */
export const proofId = (patchId: string, body: string) =>
  createHash("sha256")
    .update(`${patchId}\n${section(body, "## Proof")}`)
    .digest("hex")
    .slice(0, 12)

export const signOffProblem = (body: string, id: string): string | undefined => {
  const signed = section(body, "## Sign-off").match(SIGN_OFF)?.[1]
  if (signed === undefined) return `Not signed off. Show Zack proof \`${id}\` and wait for their approval.`
  if (signed !== id) {
    return `Zack signed off proof \`${signed}\`, but the code or the proof changed since. It is now \`${id}\`; ask again.`
  }
  return undefined
}
