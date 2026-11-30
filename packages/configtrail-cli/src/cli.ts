#!/usr/bin/env node
import { check } from 'configtrail-core';

const args = process.argv.slice(2);
const repoPath = args.find((a) => !a.startsWith('-')) ?? process.cwd();
const result = check({ repoPath });
console.log(`configtrail: ${result.ok ? 'clean' : 'drift found'} (${result.findings.length} finding(s))`);
process.exit(result.ok ? 0 : 1);
