/**
 * bun run land <pr> [--check]
 *
 * Checks a pull request's proof and Zack's sign-off, then squash-merges it. `--check` only checks and prints the
 * proof id. Exit 0 done, 1 refused, 2 could not tell. The rule and the steps: docs/proof.md.
 */
import { resolve } from "node:path";
import { proofId, proofProblems, signOffProblem } from "./proof";

type Pull = {
  title: string;
  body: string | null;
  state: string;
  draft: boolean;
  head: { sha: string };
  base: { ref: string };
};

const root = resolve(import.meta.dir, "..");

function run(cmd: string[], stdin = ""): string {
  const result = Bun.spawnSync(cmd, { cwd: root, stdin: Buffer.from(stdin) });
  if (result.exitCode !== 0) throw new Error(`${cmd.slice(0, 4).join(" ")}: ${result.stderr.toString().trim()}`);
  return result.stdout.toString();
}

const api = (path: string, ...args: string[]) => run(["gh", "api", `repos/{owner}/{repo}/${path}`, ...args]);

function land(number: string, checkOnly: boolean): number {
  const pull = JSON.parse(api(`pulls/${number}`)) as Pull;
  if (pull.state !== "open" || pull.base.ref !== "main") throw new Error(`#${number} is not an open pull request into main.`);

  run(["git", "fetch", "--quiet", "origin", "main"]);
  const base = run(["git", "rev-parse", "FETCH_HEAD"]).trim();
  run(["git", "fetch", "--quiet", "origin", `refs/pull/${number}/head`]);
  const range = `${base}...${pull.head.sha}`;
  const diff = run(["git", "diff", "--binary", "--full-index", "--no-renames", "--no-ext-diff", range]);
  const patchId = run(["git", "patch-id", "--verbatim"], diff).split(" ")[0]?.trim();
  if (!patchId) throw new Error(`#${number} changes nothing against main.`);
  const files = run(["git", "diff", "--name-only", "--no-renames", range]).trim().split("\n");

  const body = pull.body ?? "";
  const id = proofId(patchId, body);
  console.log(`#${number} ${pull.title}\nproof id: ${id}`);
  const signOff = signOffProblem(body, id);
  const problems = [...proofProblems(body, files), ...(signOff === undefined ? [] : [signOff])];
  if (!checkOnly && pull.draft) problems.push("It is still a draft.");
  if (problems.length > 0) {
    console.error(problems.map((problem) => `- ${problem}`).join("\n"));
    return 1;
  }
  if (checkOnly) {
    console.log("Proven and signed off.");
    return 0;
  }
  // Passing the sha makes GitHub refuse if a commit lands between the check and the merge.
  api(`pulls/${number}/merge`, "-X", "PUT", "-f", "merge_method=squash", "-f", `sha=${pull.head.sha}`);
  console.log("Merged.");
  return 0;
}

const args = Bun.argv.slice(2);
const number = args.find((arg) => /^\d+$/u.test(arg));
try {
  if (number === undefined) throw new Error("usage: bun run land <pr> [--check]");
  process.exitCode = land(number, args.includes("--check"));
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 2;
}
