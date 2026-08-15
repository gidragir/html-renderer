import { Plugin } from 'obsidian';
import { renderHTMLCodeBlock } from './renderer/codeblock';
import { DEFAULT_SETTINGS, HTMLRendererSettingTab } from './settings';
import { HTMLRendererSettings } from './types';

export default class HTMLRendererPlugin extends Plugin {
	settings!: HTMLRendererSettings;

	async onload() {
		await this.loadSettings();

		this.registerMarkdownCodeBlockProcessor(
			'html-renderer',
			(source, el, ctx) => {
				void renderHTMLCodeBlock(source, el, ctx, this.settings, this.app);
			},
		);

		this.addSettingTab(new HTMLRendererSettingTab(this.app, this));
	}

	onunload() {}

	async loadSettings() {
		this.settings = Object.assign(
			{},
			DEFAULT_SETTINGS,
			(await this.loadData()) as Partial<HTMLRendererSettings>,
		);
	}

	async saveSettings() {
		await this.saveData(this.settings);
	}
}
