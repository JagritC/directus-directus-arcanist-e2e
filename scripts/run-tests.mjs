import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { dirname, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);

if (args[0] === '--') {
	args.shift();
}

if (args.length === 0) {
	runRecursive();
}

const workspaceResult = spawnSync('pnpm', ['--silent', 'm', 'ls', '--depth', '-1', '--json'], {
	cwd: root,
	encoding: 'utf8',
});

if (workspaceResult.status !== 0) {
	process.stderr.write(workspaceResult.stderr);
	process.exit(workspaceResult.status ?? 1);
}

const workspaces = JSON.parse(workspaceResult.stdout).filter(
	(workspace) => workspace.path !== root && workspace.name !== 'tests-blackbox',
);

workspaces.sort((a, b) => b.path.length - a.path.length);

const pathArgs = args
	.filter((arg) => !arg.startsWith('-'))
	.map((arg) => ({ arg, path: resolve(root, arg) }))
	.filter(({ path }) => existsSync(path));

if (pathArgs.length === 0) {
	runRecursive(args);
}

const targets = new Map();

for (const pathArg of pathArgs) {
	const workspace = findWorkspace(pathArg.path);

	if (!workspace) {
		runRecursive(args);
	}

	if (!targets.has(workspace.name)) {
		targets.set(workspace.name, workspace);
	}
}

let exitCode = 0;

for (const workspace of targets.values()) {
	const packageArgs = args.flatMap((arg) => {
		if (arg.startsWith('-')) return [arg];

		const path = resolve(root, arg);

		if (!existsSync(path)) return [arg];
		if (findWorkspace(path)?.name !== workspace.name) return [];

		return [toPosixPath(relative(workspace.path, path)) || '.'];
	});

	const result = spawnSync('pnpm', ['--filter', workspace.name, 'test', ...packageArgs], {
		cwd: root,
		stdio: 'inherit',
		shell: process.platform === 'win32',
	});

	if (result.status !== 0) {
		exitCode = result.status ?? 1;
		break;
	}
}

process.exit(exitCode);

function runRecursive(extraArgs = []) {
	const result = spawnSync('pnpm', ['--recursive', '--filter', '!tests-blackbox', 'test', ...extraArgs], {
		cwd: root,
		stdio: 'inherit',
		shell: process.platform === 'win32',
	});

	process.exit(result.status ?? 1);
}

function findWorkspace(path) {
	return workspaces.find((workspace) => path === workspace.path || path.startsWith(`${workspace.path}${sep}`));
}

function toPosixPath(path) {
	return path.split(sep).join('/');
}
