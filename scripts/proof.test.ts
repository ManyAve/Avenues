import { describe, expect, it } from "bun:test"
import { changesScreens, proofId, proofProblems, signOffProblem } from "./proof"

const PATCH = "1111111111111111111111111111111111111111"
const body = (before: string, after: string, notChecked = "Nothing", signOff = "") =>
  `## Proof\n\n### Before\n\n${before}\n\n### After\n\n${after}\n\n### Not checked\n\n${notChecked}\n\n## Sign-off\n\n${signOff}\n`
const signed = (id: string) =>
  `Signed off by Zack: [approval](https://claude.ai/code/project/chan_1?thread=cmsg_1) for proof \`${id}\``

describe("proof", () => {
  it("refuses an empty description and an untouched template", () => {
    expect(proofProblems("", ["a.ts"])).toHaveLength(3)
    expect(
      proofProblems(body("<!-- what main did -->", "<!-- now -->", "<!-- gaps -->"), ["a.ts"])
    ).toHaveLength(3)
  })

  it("asks for pictures only when a screen changes", () => {
    const words = body("It said $0.", "It says $60.")
    expect(proofProblems(words, ["apps/server/src/dues.ts", "apps/web/src/Dues.test.tsx"])).toEqual([])
    expect(proofProblems(words, ["apps/web/src/Dues.tsx"])).toHaveLength(2)
    expect(proofProblems(body("New: no page before.", "![page](https://x/y.png)"), ["a.tsx"])).toEqual([])
    const page = "https://claude.ai/artifact/QKe2bUi8UPTASBHNK37HM5"
    expect(proofProblems(body(page, page), ["a.css"])).toEqual([])
    expect(changesScreens(["test/scenarios/fixture.tsx"])).toBe(false)
  })

  it("accepts only a sign-off for the code and proof Zack saw", () => {
    const shown = body("It said $0.", "It says $60.")
    const id = proofId(PATCH, shown)
    const approved = body("It said $0.", "It says $60.", "Nothing", signed(id))
    expect(signOffProblem(shown, id)).toContain("Not signed off")
    expect(signOffProblem(approved, proofId(PATCH, approved))).toBeUndefined()

    const newCode = proofId(PATCH.replaceAll("1", "2"), approved)
    expect(signOffProblem(approved, newCode)).toContain("changed since")
    const newProof = approved.replace("$60", "$75")
    expect(signOffProblem(newProof, proofId(PATCH, newProof))).toContain("changed since")
    const noLink = `Signed off by Zack for proof \`${id}\``
    expect(signOffProblem(body("a", "b", "c", noLink), id)).toContain("Not signed off")
  })
})
