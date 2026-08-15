import { MarkdownPostProcessorContext, MarkdownRenderChild } from 'obsidian';
import { HTMLRendererSettings } from '../types';

export class HTMLResizeChild extends MarkdownRenderChild {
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

export class IframeSandboxManager {
	static getSandboxFlags(settings: HTMLRendererSettings): string {
		const flags: string[] = ['allow-same-origin'];
		if (settings.allowScripts) flags.push('allow-scripts');
		if (settings.allowForms) flags.push('allow-forms');
		if (settings.allowPopups) flags.push('allow-popups');
		if (settings.allowModals) flags.push('allow-modals');
		return flags.join(' ');
	}

	static setupAutoResize(
		container: HTMLElement,
		iframe: HTMLIFrameElement,
		initialHeight: number,
		ctx: MarkdownPostProcessorContext,
	): void {
		let currentHeight = initialHeight;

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
}
