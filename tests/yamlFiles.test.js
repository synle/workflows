import { mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { parseDocument } from "yaml";

const excludedDirectories = new Set([".git", ".codegraph", "node_modules"]);

/** Find empty or invalid YAML files beneath a directory.
 * @param {string} rootDirectory - Directory to scan.
 * @returns {{fileCount: number, issues: string[]}} YAML file count and validation issues.
 */
function findYamlIssues(rootDirectory) {
  const pendingDirectories = [rootDirectory];
  const yamlPaths = [];

  while (pendingDirectories.length > 0) {
    const currentDirectory = pendingDirectories.pop();
    const entries = readdirSync(currentDirectory, { withFileTypes: true }).sort((left, right) =>
      left.name < right.name ? -1 : Number(left.name > right.name),
    );

    for (const entry of entries) {
      const entryPath = join(currentDirectory, entry.name);
      if (entry.isDirectory()) {
        if (!excludedDirectories.has(entry.name)) pendingDirectories.push(entryPath);
        continue;
      }
      if (entry.isFile() && /\.(?:yaml|yml)$/i.test(entry.name)) yamlPaths.push(entryPath);
    }
  }

  yamlPaths.sort();
  const issues = [];
  for (const yamlPath of yamlPaths) {
    const contents = readFileSync(yamlPath, "utf8");
    const relativePath = relative(rootDirectory, yamlPath).split(sep).join("/");
    if (!contents.trim()) {
      issues.push(`${relativePath}: file is empty`);
      continue;
    }

    const document = parseDocument(contents, { prettyErrors: true });
    for (const error of document.errors) issues.push(`${relativePath}: ${error.message}`);
  }

  return { fileCount: yamlPaths.length, issues };
}

describe("repository YAML files", () => {
  it("reports empty and unparsable YAML files", () => {
    const temporaryDirectory = mkdtempSync(join(tmpdir(), "workflows-yaml-test-"));
    try {
      writeFileSync(join(temporaryDirectory, "empty.yml"), "");
      writeFileSync(join(temporaryDirectory, "invalid.template.yml"), "job: [unterminated\n");

      const { issues } = findYamlIssues(temporaryDirectory);
      expect(issues).toHaveLength(2);
      expect(issues[0]).toBe("empty.yml: file is empty");
      expect(issues[1]).toMatch(/^invalid\.template\.yml: /);
    } finally {
      rmSync(temporaryDirectory, { recursive: true, force: true });
    }
  });

  it("finds every repository YAML file and requires it to be non-empty and parseable", () => {
    const repositoryRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
    const { fileCount, issues } = findYamlIssues(repositoryRoot);

    expect(fileCount).toBeGreaterThan(0);
    expect(issues).toEqual([]);
  });
});
