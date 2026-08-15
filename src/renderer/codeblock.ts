import { App, MarkdownPostProcessorContext, MarkdownRenderChild, Notice, TFile } from 'obsidian';
import { HTMLRendererSettings } from '../types';

class HTMLResizeChild extends MarkdownRenderChild {
	private handler: (event: MessageEvent) => void;

	constructor(containerEl: HTMLElement, handler: (event: MessageEvent) => void) {
		super(containerEl);
		this.handler = handler;
	}

	onload() {
		window.addEventListener('message', this.handler);
	}

	onunload() {
		window.removeEventListener('message', this.handler);
	}
}

export async function renderHTMLCodeBlock(
	source: string,
	el: HTMLElement,
	ctx: MarkdownPostProcessorContext,
	settings: HTMLRendererSettings,
	app: App,
): Promise<void> {
	el.empty();

	let htmlContent = source.trim();

	// Support file embedding syntax: file: "path/to/file.html" or file: path/to/file.html
	const fileMatch = htmlContent.match(/^file:\s*["']?([^"'\n]+)["']?\s*$/i);
	if (fileMatch && fileMatch[1]) {
		const filePath = fileMatch[1].trim();
		const abstractFile = app.vault.getAbstractFileByPath(filePath);

		if (abstractFile && abstractFile instanceof TFile) {
			try {
				htmlContent = await app.vault.read(abstractFile);
			} catch (err) {
				renderError(el, `Failed to read file "${filePath}": ${String(err)}`);
				return;
			}
		} else {
			renderError(el, `File not found in Vault: "${filePath}"`);
			return;
		}
	}

	const container = el.createDiv({ cls: 'html-renderer-container' });

	// Header bar with refresh button
	const header = container.createDiv({ cls: 'html-renderer-header' });

	header.createSpan({ cls: 'html-renderer-title', text: 'HTML Render' });

	const actions = header.createDiv({ cls: 'html-renderer-actions' });
	const refreshBtn = actions.createEl('button', {
		cls: 'html-renderer-reload-btn',
		text: 'Reload',
	});

	const iframe = container.createEl('iframe', { cls: 'html-renderer-iframe' });
	let currentHeight = settings.defaultHeight;
	iframe.style.setProperty('height', `${currentHeight}px`);

	// Sandbox flags
	const sandboxFlags: string[] = ['allow-same-origin'];
	if (settings.allowScripts) sandboxFlags.push('allow-scripts');
	if (settings.allowForms) sandboxFlags.push('allow-forms');
	if (settings.allowPopups) sandboxFlags.push('allow-popups');
	if (settings.allowModals) sandboxFlags.push('allow-modals');

	iframe.setAttribute('sandbox', sandboxFlags.join(' '));

	// Get computed body background and font for dark/light theme inheritance
	const bodyComputedStyle = getComputedStyle(document.body);
	const bgColor = bodyComputedStyle.getPropertyValue('--background-primary') || '#ffffff';
	const textColor = bodyComputedStyle.getPropertyValue('--text-normal') || '#000000';
	const fontFamily = bodyComputedStyle.getPropertyValue('--font-interface') || 'sans-serif';

	const themeStyle = settings.inheritObsidianTheme
		? `<style>
			:root {
				--bg-color: ${bgColor};
				--text-color: ${textColor};
				--font-family: ${fontFamily};
			}
			html, body {
				background-color: var(--bg-color);
				color: var(--text-color);
				font-family: var(--font-family);
				margin: 0 !important;
				padding: 0 !important;
				box-sizing: border-box;
				overflow: hidden !important;
			}
			#html-renderer-root {
				display: flow-root;
				padding: 12px;
				box-sizing: border-box;
			}
		</style>`
		: `<style>
			html, body {
				margin: 0 !important;
				padding: 0 !important;
				box-sizing: border-box;
				overflow: hidden !important;
			}
			#html-renderer-root {
				display: flow-root;
				padding: 12px;
				box-sizing: border-box;
			}
		</style>`;

	const autoHeightScript = settings.autoHeight
		? `<script>
			let lastSentHeight = 0;
			function sendHeight() {
				const root = document.getElementById('html-renderer-root');
				if (!root) return;
				const height = Math.ceil(root.getBoundingClientRect().height);
				if (height > 0 && Math.abs(height - lastSentHeight) > 2) {
					lastSentHeight = height;
					window.parent.postMessage({ type: 'html-renderer-resize', height: height }, '*');
				}
			}
			window.addEventListener('load', sendHeight);
			if (typeof ResizeObserver !== 'undefined') {
				const root = document.getElementById('html-renderer-root');
				if (root) {
					new ResizeObserver(() => {
						sendHeight();
					}).observe(root);
				}
			}
		</script>`
		: '';

	const fullHtml = `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
${themeStyle}
</head>
<body>
<div id="html-renderer-root">
${htmlContent}
</div>
${autoHeightScript}
</body>
</html>`;

	const loadIframe = () => {
		iframe.srcdoc = fullHtml;
	};

	refreshBtn.addEventListener('click', () => {
		loadIframe();
		new Notice('HTML block reloaded');
	});

	if (settings.autoHeight) {
		const messageHandler = (event: MessageEvent) => {
			if (
				event.source === iframe.contentWindow &&
				event.data &&
				typeof event.data === 'object' &&
				(event.data as { type?: string }).type === 'html-renderer-resize' &&
				typeof (event.data as { height?: number }).height === 'number'
			) {
				const newHeight = Math.max((event.data as { height: number }).height, 50);
				if (Math.abs(newHeight - currentHeight) > 2) {
					currentHeight = newHeight;
					iframe.style.setProperty('height', `${newHeight}px`);
				}
			}
		};

		ctx.addChild(new HTMLResizeChild(container, messageHandler));
	}

	loadIframe();
}

function renderError(el: HTMLElement, message: string): void {
	const errorDiv = el.createDiv({ cls: 'html-renderer-error' });
	errorDiv.textContent = message;
}
