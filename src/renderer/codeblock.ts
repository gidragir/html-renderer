import { App, MarkdownPostProcessorContext, Notice } from 'obsidian';
import { HTMLRendererSettings } from '../types';
import { HTMLDocumentBuilder } from './document-builder';
import { HTMLLoaderFactory } from './loader';
import { IframeSandboxManager } from './sandbox-manager';

export async function renderHTMLCodeBlock(
	source: string,
	el: HTMLElement,
	ctx: MarkdownPostProcessorContext,
	settings: HTMLRendererSettings,
	app: App,
): Promise<void> {
	el.empty();

	let htmlContent = '';
	try {
		const loader = HTMLLoaderFactory.getStrategy(source);
		htmlContent = await loader.load(source, app);
	} catch (err) {
		renderError(el, String((err as Error).message || err));
		return;
	}

	const container = el.createDiv({ cls: 'html-renderer-container' });

	// Header bar with title & reload button
	const header = container.createDiv({ cls: 'html-renderer-header' });
	header.createSpan({ cls: 'html-renderer-title', text: 'HTML Render' });

	const actions = header.createDiv({ cls: 'html-renderer-actions' });
	const refreshBtn = actions.createEl('button', {
		cls: 'html-renderer-reload-btn',
		text: 'Reload',
	});

	// Create iframe element
	const iframe = container.createEl('iframe', { cls: 'html-renderer-iframe' });
	iframe.style.setProperty('height', `${settings.defaultHeight}px`);
	iframe.setAttribute('sandbox', IframeSandboxManager.getSandboxFlags(settings));

	// Build HTML document using Builder Pattern
	const fullHtml = new HTMLDocumentBuilder()
		.setHtmlContent(htmlContent)
		.withThemeStyles(settings.inheritObsidianTheme)
		.withAutoResizeScript(settings.autoHeight)
		.build();

	const loadIframe = () => {
		iframe.srcdoc = fullHtml;
	};

	refreshBtn.addEventListener('click', () => {
		loadIframe();
		new Notice('HTML block reloaded');
	});

	if (settings.autoHeight) {
		IframeSandboxManager.setupAutoResize(container, iframe, settings.defaultHeight, ctx);
	}

	loadIframe();
}

function renderError(el: HTMLElement, message: string): void {
	const errorDiv = el.createDiv({ cls: 'html-renderer-error' });
	errorDiv.textContent = message;
}
