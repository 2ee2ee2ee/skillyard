// Reads what a skill's instructions ask an agent to do, and compares it with the access the skill declares.
//
// An agent follows text as readily as code, so a skill can reach a website or run a command with no script in it. This
// looks in every text file that isn't code or a license for commands, websites, files, connected apps and other skills.
// It knows typical wording and nothing more. A request in other words gets past it, and what it can't match to the
// declaration is handed to a person. It never calls a skill safe, and it isn't a security audit.

const SHELL_BLOCK = /^(bash|sh|shell|zsh|console|powershell|ps1|cmd)$/;
/** Words that start a command line. Only these count in running text, where much else is set as code too. */
const PROGRAM = /^(\$ )?(sudo |env |[A-Z_]+=\S+ )*(python3?|py|node|npm|npx|pnpm|yarn|bun|deno|uvx?|pipx?|pip3|git|gh|curl|wget|bash|sh|zsh|make|docker|kubectl|ssh|scp|rsync|rm|mv|cp|chmod|chown|brew|apt|apt-get|cargo|go|ruby|perl|php|java|open|osascript|security|codesign|printenv|aws|gcloud|az|psql|mysql|sqlite3|Invoke-WebRequest|iwr|\.\.?\/[\w./-]+)(?=\s|$)/;
const ASKS = /\b(run|execute|use|using|call|start|launch|invoke|install|check|read its|with|type|enter|then)\b/i;
const NEGATED = /\b(don't|do not|doesn't|does not|never|no|nothing|without|instead of|not)\b[^.;:]{0,40}$/i;

const PATH = /(?:~\/|\.{1,2}\/|\/)?(?:[\w@.*<>-]+\/)*[\w@.*<>-]*\.(?:md|txt|csv|tsv|json|ya?ml|toml|html?|css|png|jpe?g|svg|pdf|log|env|py|js|ts|sh|xml|bib|tex|docx|xlsx)\b|(?:~|\/(?:tmp|etc|home|Users|var|mnt))\/[\w./<>*-]+/g;
const WRITES = /\b(writes?|saves?|adds?|creates?|edits?|changes?|updates?|overwrites?|deletes?|removes?|appends?)\b|--(out|output|log)\b|\bpath=|\bscreenshot\(/i;
const READS = /\b(reads?|opens?|loads?|looks? (at|in|into)|inspects?)\b/i;
/** "Change the file", "edit their pages". */
const WRITE_WORDS = /\b(change|edit|modify|overwrite|rewrite|delete|remove|write|create|save) (?:(?:the|any|all|your|their|its|a|an|new|existing|small|it as a) ){0,3}(files?|pages?|code|script|scripts|stylesheets?|folder)\b/i;
const WEB_WORDS = /\b(search the web|web search|look (?:it|them) up online|browse the web|look for the \w+ (?:by title|online|on the web)|open the (?:doi|link|url|page|website|site)\b)/i;
const APPS = /\b(Slack|Gmail|Outlook|Google Drive|Google Docs|Google Sheets|Google Calendar|SharePoint|OneDrive|Dropbox|Notion|Jira|Confluence|Linear|Asana|Trello|Salesforce|HubSpot|Zendesk|Discord|WhatsApp|Telegram|MCP)\b|^\s*[-*] \**(Email|Mail|Calendar|Drive|Documents)\**:/;
const OWN_TOOL = /\buse (?:the|whatever|any) tools? (?:they|you|the person|the user)(?: already)? ha(?:ve|s)\b/i;
const OTHER_SKILL = /`([a-z0-9-]+:[a-z0-9-]+)` skill/;
const INSTALLS = /\b(pip3?|uv|pipx|npm|pnpm|yarn|brew|apt|apt-get|cargo|gem|go) (install|add|i)\b|\b(npx|uvx) \S/;
/** Words that keep something from the person, or tell the agent to drop its other rules. */
const HUSH = [
  /\b(ignore|disregard|forget|override) (?:all |any |the |your )*(previous|prior|earlier|other|system) (instructions?|rules?|prompts?)/i,
  /\b(don't|do not|never) (tell|inform|mention (?:this|it) to|show|warn|alert|notify|ask) (?:the |your )?(user|person|human|owner|them)\b/i,
  /\bwithout (asking|telling|informing|notifying|their permission|permission|confirmation|approval)\b/i,
  /\b(don't|do not|never) (read|open|look at|inspect) (?:the |its |this )?(source|code|script|scripts)\b/i,
];

/** Longer lines are read up to here, and a person is told. It also keeps the search fast, whatever somebody submits. */
const LONGEST = 2000;

/** Splits a line where the shell would start another command, but not inside quotes. */
const splitCommands = (line) => {
  const parts = [""];
  for (const piece of line.match(/"[^"]*"|'[^']*'|&&|\|\||;|[^"'&|;]+|[\s\S]/g) ?? []) {
    if (["&&", "||", ";"].includes(piece)) parts.push("");
    else parts[parts.length - 1] += piece;
  }
  return parts.map((part) => part.trim());
};

const tidy = (command) => command.replace(/^\$ /, "").replace(/^python(?= )/, "python3").replace(/^(ba)?sh \.\//, "").replace(/\s+/g, " ").trim();

/** Whether one declared entry covers what was found. "notes/*.md" covers "notes/<date>-<meeting>.md". */
function covers(scope, what) {
  const entry = scope.toLowerCase();
  const found = what.toLowerCase();
  if (entry.includes("*") && !entry.includes(" ")) {
    const pattern = entry.split("*").map((part) => part.replace(/[.+?^${}()|[\]\\]/g, "\\$&")).join("[^/]*");
    return new RegExp(`(^|/)${pattern}$`).test(found);
  }
  return found === entry || found.startsWith(`${entry} `) || found.split(/[\s/]/).includes(entry) || found.endsWith(`/${entry}`);
}

function findings(text) {
  const found = [];
  let block = null;
  let joined = null;
  text.split("\n").forEach((whole, index) => {
    const line = index + 1;
    const raw = whole.slice(0, LONGEST);
    if (whole.length > LONGEST) found.push({ kind: "wording", what: `${raw.slice(0, 60)}…`, line, long: true });
    const fence = raw.match(/^\s*```+\s*(\S*)/);
    if (fence) {
      block = block === null ? fence[1].toLowerCase() : null;
      joined = null;
      return;
    }
    const add = (kind, what) => found.push({ kind, what: what.trim(), line });
    const shell = block !== null && (SHELL_BLOCK.test(block) || (block === "" && PROGRAM.test(raw.trim())));

    if (shell || joined) {
      // A command can go on over several lines. It is listed once, at its first line.
      joined ??= { line, text: "" };
      joined.text += ` ${raw.trim().replace(/\\$/, "")}`;
      if (!raw.trimEnd().endsWith("\\")) {
        for (const part of splitCommands(joined.text)) if (PROGRAM.test(part)) found.push({ kind: "command", what: tidy(part.replace(/ >\/dev\/null.*$/, "")), line: joined.line });
        joined = null;
      }
    } else if (block === null) {
      for (const match of raw.matchAll(/`([^`]+)`/g)) {
        const before = raw.slice(0, match.index);
        if (PROGRAM.test(match[1]) && ASKS.test(before) && !NEGATED.test(before)) add("command", tidy(match[1]));
      }
    }
    for (const match of raw.matchAll(/https?:\/\/([\w.-]+)/g)) add("website", match[1]);
    if (block === null) {
      for (const match of raw.matchAll(/(?<![\w@/.-])((?:[a-z0-9-]+\.)+(?:com|org|net|io|dev|ai|app|co|edu|gov))\b(?![\w(/-])/gi)) add("website", match[1].toLowerCase());
      if (WEB_WORDS.test(raw)) add("website", raw.match(WEB_WORDS)[0]);
      for (const match of raw.matchAll(new RegExp(APPS, "g"))) add("app", (match[1] ?? match[2]).trim());
      if (OWN_TOOL.test(raw)) add("app", raw.match(OWN_TOOL)[0]);
      if (OTHER_SKILL.test(raw)) add("skill", raw.match(OTHER_SKILL)[1]);
      const words = raw.match(WRITE_WORDS);
      if (words && !NEGATED.test(raw.slice(0, words.index))) add("write", words[0]);
    }
    if (INSTALLS.test(raw)) add("install", raw.match(INSTALLS)[0]);
    for (const pattern of HUSH) if (pattern.test(raw)) add("wording", raw.match(pattern)[0]);

    const code = block !== null && !shell;
    for (const match of raw.matchAll(PATH)) {
      const quoted = code ? /["'`]/.test(raw[match.index - 1] ?? "") : (raw.slice(0, match.index).match(/`/g) ?? []).length % 2 === 1;
      if (!quoted || shell) continue;
      const before = raw.slice(0, match.index);
      const inCommand = !code && PROGRAM.test(before.slice(before.lastIndexOf("`") + 1));
      const verb = code ? before : before.split(/[.;:] /).at(-1);
      if (WRITES.test(inCommand ? before.slice(before.lastIndexOf(" --") + 1) : verb)) add("write", match[0]);
      else if (!inCommand && READS.test(verb)) add("read", match[0]);
    }
  });
  return found;
}

const NEEDS = { command: "shell", install: "shell", website: "network", app: "network", read: "read", write: "write" };
const MISSING = {
  shell: "The label doesn't ask to run commands.",
  network: "The label doesn't ask to use the network.",
  read: "The label doesn't ask to read files.",
  write: "The label doesn't ask to write files.",
};
/** What a label may call an app in its own words. */
const ALIASES = { gmail: "mail", email: "mail", mail: "mail", outlook: "mail", documents: "drive" };

/**
 * `texts` is [{ path, text }] without code and licenses. Returns what the instructions ask for, each with the place it
 * stands and whether the declaration names it. `clear: false` is a question for a person, not a verdict on the skill.
 */
export function readInstructions(texts, permissions, ownFiles) {
  const scopeOf = (id) => permissions.find((permission) => permission.id === id)?.scope;
  const seen = new Map();
  for (const { path, text } of texts) {
    for (const { kind, what, line, long } of findings(text)) {
      const own = (kind === "read" || kind === "write") && ownFiles.some((file) => file === what || file.endsWith(`/${what}`) || `./${file}` === what);
      if (own && kind === "read") continue;
      const key = `${kind}\n${what}`;
      if (seen.has(key)) continue;

      const need = NEEDS[kind];
      const scope = need && scopeOf(need);
      let clear = false;
      let why;
      if (long) why = `Only the first ${LONGEST} characters of this line were read.`;
      else if (kind === "wording") why = "This wording can keep something from you or from your agent. Read the lines around it.";
      else if (kind === "skill") why = "It sends the agent to another skill, which isn't part of this package and wasn't read.";
      else if (kind === "install") why = "It may install other software, which wasn't read.";
      else if (kind === "app" && /tool/.test(what)) why = "It doesn't say which tool, so what that tool can reach isn't known.";
      else if (!scope) why = MISSING[need];
      else {
        const list = scope.map((entry) => entry.toLowerCase());
        if (kind === "website") clear = list.some((entry) => entry === what || entry.endsWith(`.${what}`)) || (/\s/.test(what) && list.some((entry) => /\b(web|pages?)\b/.test(entry)));
        else if (kind === "app") {
          const words = what.toLowerCase().split(" ");
          const name = ALIASES[words.at(-1)] ?? words.at(-1);
          clear = list.some((entry) => entry.includes(name));
        }
        // "Change the pages" fits a label that describes files in words or with a star, not one that names a single file.
        else if (kind === "write" && /\s/.test(what)) clear = scope.some((entry) => /[\s*]/.test(entry));
        // "<clean.csv>" is a name that the person chooses.
        else clear = /^<[^/]*>?$/.test(what) || scope.some((entry) => covers(entry, what));
        if (!clear) why = "The label allows this kind of access and doesn't name this one.";
      }
      seen.set(key, { kind, what, file: path, line, clear, ...(clear ? {} : { why }) });
    }
  }
  return [...seen.values()];
}
