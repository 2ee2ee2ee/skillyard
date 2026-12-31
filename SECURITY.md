# Security

## Reporting a problem

- **With a skill that is listed:** use "Report this skill" on its page. That opens a public issue here.
- **With something that shouldn't be public yet,** such as a way to get past the checks: if the Security tab of this
  repository shows "Report a vulnerability", use that, because only the owner can read it. Otherwise open a public
  report that says what is affected and leaves out how to abuse it.

A skill that turns out to be harmful is taken off the site. Its report stays public, with what was found.

## What the checks do and don't do

A script reads every file of a skill and looks for known patterns. The README lists them. It runs nothing, it isn't
antivirus, and it can miss things. A result is for one version, named by its commit or by the SHA-256 of its package.
The fingerprint shows that a download is the file that was checked. It doesn't show who wrote it or that it is harmless.

## How submissions are handled

Everything in a submission is treated as data from a stranger. The workflow never runs, installs or saves a submitted
file, puts no text from an issue into a command, and has a token that can write to issues and nothing else.
