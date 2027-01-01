// Checks every skill in skills/, zips it, and writes what the site shows about it.
//
//   node scripts/pack-skills.mjs           write the packages
//   node scripts/pack-skills.mjs --check   change nothing, and fail if anything is out of date
//
// The checks look for patterns in the files. They are not antivirus. A skill that fails one is not packed.
import { createHash } from "node:crypto";
import { existsSync, lstatSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { basename, join } from "node:path";
import { fileURLToPath } from "node:url";
import { readInstructions } from "./instructions.mjs";

const root = join(import.meta.dirname, "..");
const listing = JSON.parse(readFileSync(join(root, "skills/listing.json"), "utf8"));
const upstream = JSON.parse(readFileSync(join(root, "skills/upstream.json"), "utf8"));

const CODE = /\.(py|sh|bash|js|cjs|mjs|ts|rb|ps1)$/;
const NETWORK = /\b(urllib\.request|urllib3|urlopen|requests\.|http\.client|httpx|aiohttp|socket\.|fetch\(|XMLHttpRequest|net\.connect|curl |wget |Invoke-WebRequest)|page\.goto\(/;
const COMMANDS = /\b(subprocess|os\.system|os\.popen|child_process|execSync|spawn\(|npm |npx )/;
const DANGEROUS = /\beval\(|\bexec\(|base64 (-d|--decode)|b64decode|\batob\(|\|\s*(ba|z)?sh\b|rm -rf \/|\bmarshal\.loads|\bpickle\.loads/;
const SECRETS = /os\.environ|os\.getenv|process\.env|printenv|\.ssh\b|\.aws\b|\.netrc|id_rsa|\.env\b|[Kk]eychain|security (list-keychains|find-)/;
// Zero-width characters, text that runs backwards, and "tag" characters that no editor shows.
const INVISIBLE = /[\u200b-\u200f\u202a-\u202e\u2060-\u2064\u2066-\u2069\ufeff]|[\u{e0000}-\u{e007f}]/u;
const PACKED = /[A-Za-z0-9+/]{160,}={0,2}|(\\x[0-9a-fA-F]{2}){30,}/;
const LICENSE_TEXT = {
  MIT: "Permission is hereby granted, free of charge, to any person obtaining a copy",
  "Apache-2.0": "TERMS AND CONDITIONS FOR USE, REPRODUCTION, AND DISTRIBUTION",
  "BSD-3-Clause": "Redistribution and use in source and binary forms, with or without modification, are permitted",
  "CC-BY-4.0": "Creative Commons Attribution 4.0 International Public License",
};
export const LICENSE_FILE = /^LICENSE(\.txt|\.md)?$/;

const walk = (folder, prefix = "") =>
  readdirSync(join(folder, prefix), { withFileTypes: true })
    .flatMap((entry) => (entry.isDirectory() ? walk(folder, `${prefix}${entry.name}/`) : [`${prefix}${entry.name}`]))
    .sort((a, b) => (a < b ? -1 : 1));

export const sha = (kind, data) => createHash(kind).update(data).digest("hex");
export const gitBlob = (data) => sha("sha1", Buffer.concat([Buffer.from(`blob ${data.length}\0`), data]));
const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;
const join2 = (list) => (list.length > 1 ? `${list.slice(0, -1).join(", ")} and ${list.at(-1)}` : `${list[0] ?? ""}`);

function readSkill(slug) {
  const folder = join(root, "skills", slug);
  return walk(folder).map((path) => {
    const stat = lstatSync(join(folder, path));
    const data = stat.isSymbolicLink() ? null : readFileSync(join(folder, path));
    return { path, data, link: stat.isSymbolicLink(), runnable: Boolean(stat.mode & 0o100) };
  });
}

/**
 * Everything found out about one skill. `problems` has to stay empty for it to be packed.
 * `quote` wraps every name taken from the files, for a place where a stranger's text could do harm.
 */
export function inspect(skill, files, origin = upstream[skill.slug], quote = (name) => name) {
  const problems = [];
  const fail = (text) => problems.push(`${skill.slug}: ${text}`);
  const allowed = (id) => skill.permissions.find((permission) => permission.id === id);
  const all = (list) => list.map(quote).join(", ");
  const noted = (id) => skill.notes?.find((note) => note.check === id);

  const odd = files.filter((file) => file.link || file.data.includes(0));
  odd.forEach((file) => fail(`${quote(file.path)} is not a plain text file`));
  const texts = files.filter((file) => !odd.includes(file)).map((file) => ({ ...file, text: file.data.toString("utf8") }));
  const code = texts.filter((file) => CODE.test(file.path));
  const matching = (list, pattern) => list.filter((file) => pattern.test(file.text)).map((file) => file.path);

  // SKILL.md, as the format's specification asks for it.
  const main = texts.find((file) => file.path === "SKILL.md");
  const front = main?.text.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n/)?.[1] ?? "";
  const field = (name) => front.match(new RegExp(`^${name}: *(.+)$`, "m"))?.[1].trim().replace(/^(["'])(.*)\1$/, "$2");
  if (!main) fail("there is no SKILL.md");
  if (field("name") !== skill.slug || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(skill.slug)) fail("the name in SKILL.md is not the folder's name");
  const description = field("description") ?? "";
  if (!description || description.length > 1024) fail("the description is missing or too long");

  // Where it came from.
  let source;
  if (origin) {
    const expected = Object.keys(origin.files).sort((a, b) => (a < b ? -1 : 1));
    if (expected.join() !== files.map((file) => file.path).join()) fail("its files are not the ones in the source repository");
    for (const file of files) {
      const there = origin.files[file.path];
      if (there && file.data && gitBlob(file.data) !== there.blob) fail(`${quote(file.path)} differs from the source repository`);
      if (there && (there.mode === "100755") !== file.runnable) fail(`${quote(file.path)} has a different file mode`);
    }
    source = `${files.length === 2 ? "Both" : `All ${files.length}`} files are identical to commit ${origin.commit.slice(0, 7)} of ${quote(origin.repo)}.`;
  } else {
    source = "Written for Skillyard. The source is in the site's own repository.";
  }

  // License.
  const license = texts.find((file) => LICENSE_FILE.test(file.path));
  if (!license?.text.replace(/\s+/g, " ").includes(LICENSE_TEXT[skill.license] ?? "\0")) fail(`the text of the ${skill.license} license is missing`);

  // Network.
  const hosts = [...new Set(code.flatMap((file) => [...file.text.matchAll(/https?:\/\/([\w.-]+)/g)].map((match) => match[1])))];
  const callers = matching(code, NETWORK);
  if (callers.length && !allowed("network")) fail(`${all(callers)} may use the network, which isn't declared`);
  const undeclared = hosts.filter((host) => !allowed("network")?.scope.includes(host));
  if (undeclared.length) fail(`its code names ${all(undeclared)}, which isn't declared`);
  const network = callers.length
    ? `Its code contacts ${join2(hosts.map(quote))}, as declared.`
    : code.length
      ? "Its code makes no network calls."
      : "It has no code that could make a network call.";

  // Commands.
  const runners = matching(code, COMMANDS);
  if (code.length && !allowed("shell")) fail("it has scripts, but running commands isn't declared");
  const dangerous = matching(code, DANGEROUS);
  if (dangerous.length) fail(`${all(dangerous)} runs text as code`);
  const commands = runners.length
    ? `${join2(runners.map(quote))} ${runners.length === 1 ? "starts" : "start"} other programs, as declared.`
    : code.length
      ? `${plural(code.length, "script")}. None starts another program.`
      : "It has no scripts.";

  // Passwords and keys. Instructions count too, because an agent follows them.
  const secretive = matching(texts, SECRETS);
  if (secretive.length && !allowed("secrets") && !noted("secrets")) fail(`${all(secretive)} mentions passwords, keys or environment variables`);
  const secrets = noted("secrets")?.text ?? "Nothing in it looks for passwords, keys or environment variables.";

  // Hidden text.
  const hidden = [...matching(texts, INVISIBLE), ...matching(texts, PACKED), ...matching(texts.filter((file) => file.path.endsWith(".md")), /<!--/)];
  if (hidden.length) fail(`${all(hidden)} has text a reader can't see`);

  // What the text asks an agent to do. Words leave room, so this raises questions for a person and never fails a skill.
  const prose = texts.filter((file) => !CODE.test(file.path) && !LICENSE_FILE.test(file.path));
  const instructions = { files: prose.map((file) => file.path), asked: readInstructions(prose, skill.permissions, files.map((file) => file.path)) };

  return {
    problems,
    instructions,
    skillMd: main?.text ?? "",
    checks: [
      { name: "Source", detail: source },
      { name: "Network in code", detail: network },
      { name: "Commands in code", detail: commands },
      { name: "Passwords and keys", detail: secrets },
      { name: "Hidden text", detail: "No invisible characters, hidden comments or packed code." },
      { name: "License file", detail: `The full text of the ${skill.license} license is in the package.` },
    ],
  };
}

const crcTable = Uint32Array.from({ length: 256 }, (_, n) => {
  for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1;
  return n;
});
const crc32 = (data) => ~data.reduce((crc, byte) => crcTable[(crc ^ byte) & 255] ^ (crc >>> 8), ~0) >>> 0;

/** A plain zip without compression and with fixed dates, so the same files always give the same fingerprint. */
export function zip(files) {
  const DATE = (46 << 9) | (1 << 5) | 1; // 2026-01-01
  const parts = [];
  const index = [];
  let offset = 0;
  for (const { name, data, runnable } of files) {
    const path = Buffer.from(name);
    const common = Buffer.alloc(26);
    common.writeUInt16LE(20, 0);
    common.writeUInt16LE(0x0800, 2); // Names are UTF-8.
    common.writeUInt16LE(DATE, 8);
    common.writeUInt32LE(crc32(data), 10);
    common.writeUInt32LE(data.length, 14);
    common.writeUInt32LE(data.length, 18);
    common.writeUInt16LE(path.length, 22);
    const entry = Buffer.alloc(46);
    entry.writeUInt32LE(0x02014b50, 0);
    entry.writeUInt16LE((3 << 8) | 20, 4); // Made on Unix, so the file modes count.
    common.copy(entry, 6);
    entry.writeUInt32LE(((runnable ? 0o100755 : 0o100644) << 16) >>> 0, 38);
    entry.writeUInt32LE(offset, 42);
    parts.push(Buffer.from([0x50, 0x4b, 3, 4]), common, path, data);
    index.push(entry, path);
    offset += 30 + path.length + data.length;
  }
  const directory = Buffer.concat(index);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(files.length, 8);
  end.writeUInt16LE(files.length, 10);
  end.writeUInt32LE(directory.length, 12);
  end.writeUInt32LE(offset, 16);
  return Buffer.concat([...parts, directory, end]);
}

function main() {
  const checkOnly = process.argv.includes("--check");
  const target = join(root, "public/packages");
  const dataFile = join(root, "src/data/packages.json");
  const before = existsSync(dataFile) ? JSON.parse(readFileSync(dataFile, "utf8")) : {};
  const problems = [];
  const packages = {};
  const zips = new Map();

  const folders = readdirSync(join(root, "skills"), { withFileTypes: true }).filter((entry) => entry.isDirectory());
  for (const { name } of folders) if (!listing.some((skill) => skill.slug === name)) problems.push(`${name}: not in skills/listing.json`);

  for (const skill of listing) {
    const files = readSkill(skill.slug);
    const found = inspect(skill, files);
    problems.push(...found.problems);
    if (found.problems.length) continue;
    const file = `${skill.slug}-${skill.version}.zip`;
    const data = zip(files.map((f) => ({ name: `${skill.slug}/${f.path}`, data: f.data, runnable: f.runnable })));
    const sha256 = sha("sha256", data);
    // The date moves when the files change, and also when the checks look at more or find something else.
    const was = before[skill.slug];
    const same = was?.sha256 === sha256 && JSON.stringify([was.checks, was.instructions]) === JSON.stringify([found.checks, found.instructions]);
    zips.set(file, data);
    packages[skill.slug] = {
      file,
      bytes: data.length,
      sha256,
      checkedOn: same ? was.checkedOn : new Date().toISOString().slice(0, 10),
      files: files.map((f) => ({ path: f.path, bytes: f.data.length })),
      checks: found.checks,
      instructions: found.instructions,
      skillMd: found.skillMd,
    };
  }

  if (problems.length) {
    console.error(problems.join("\n"));
    process.exit(1);
  }
  const text = `${JSON.stringify(packages, null, 2)}\n`;
  if (checkOnly) {
    const stale = [...zips].filter(([file, data]) => !existsSync(join(target, file)) || !readFileSync(join(target, file)).equals(data)).map(([file]) => file);
    if (stale.length || readFileSync(dataFile, "utf8") !== text) {
      console.error(`Out of date: ${stale.join(", ") || basename(dataFile)}. Run "npm run pack-skills".`);
      process.exit(1);
    }
  } else {
    mkdirSync(target, { recursive: true });
    for (const file of readdirSync(target)) if (file.endsWith(".zip") && !zips.has(file)) rmSync(join(target, file));
    for (const [file, data] of zips) writeFileSync(join(target, file), data);
    writeFileSync(dataFile, text);
  }
  console.log(`${zips.size} skills checked${checkOnly ? "" : " and packed"}.`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main();
