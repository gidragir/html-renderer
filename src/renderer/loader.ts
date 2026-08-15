import { App, TFile } from 'obsidian';

/**
 * Strategy interface for loading HTML content.
 */
export interface HTMLLoaderStrategy {
	load(source: string, app: App): Promise<string>;
}

/**
 * Strategy for inline HTML content.
 */
export class InlineContentLoader implements HTMLLoaderStrategy {
	async load(source: string): Promise<string> {
		return source.trim();
	}
}

/**
 * Strategy for loading HTML from an Obsidian Vault file.
 */
export class VaultFileContentLoader implements HTMLLoaderStrategy {
	constructor(private filePath: string) {}

	async load(_source: string, app: App): Promise<string> {
		const abstractFile = app.vault.getAbstractFileByPath(this.filePath);

		if (abstractFile && abstractFile instanceof TFile) {
			try {
				return await app.vault.read(abstractFile);
			} catch (err) {
				throw new Error(`Failed to read file "${this.filePath}": ${String(err)}`);
			}
		}

		throw new Error(`File not found in Vault: "${this.filePath}"`);
	}
}

/**
 * Factory for selecting the appropriate HTMLLoaderStrategy.
 */
export class HTMLLoaderFactory {
	static getStrategy(source: string): HTMLLoaderStrategy {
		const trimmed = source.trim();
		const fileMatch = trimmed.match(/^file:\s*["']?([^"'\n]+)["']?\s*$/i);

		if (fileMatch && fileMatch[1]) {
			return new VaultFileContentLoader(fileMatch[1].trim());
		}

		return new InlineContentLoader();
	}
}
