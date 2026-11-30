export interface PackageJsonInfo {
  name?: string;
  scripts: Record<string, string>;
  errors: string[];
}

export function parsePackageJson(content: string): PackageJsonInfo {
  const errors: string[] = [];
  try {
    const obj = JSON.parse(content);
    const scripts: Record<string, string> = {};
    if (obj && typeof obj === 'object' && obj.scripts && typeof obj.scripts === 'object') {
      for (const [k, v] of Object.entries(obj.scripts)) {
        if (typeof v === 'string') scripts[k] = v;
      }
    }
    return { name: typeof obj?.name === 'string' ? obj.name : undefined, scripts, errors };
  } catch (e) {
    errors.push(`invalid package.json: ${(e as Error).message}`);
    return { scripts: {}, errors };
  }
}
