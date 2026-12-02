// Commands started by tests must not inherit Git's repository variables. Git
// exports them to hooks, and they would send a test's own git calls (and
// chezmoi's) to the repository being committed instead of a temporary one.
export function isolatedEnvironment(
    overrides: Record<string, string> = {},
): NodeJS.ProcessEnv {
    const environment: NodeJS.ProcessEnv = {};

    for (const [name, value] of Object.entries(process.env)) {
        if (!name.startsWith("GIT_")) {
            environment[name] = value;
        }
    }

    return { ...environment, ...overrides };
}
