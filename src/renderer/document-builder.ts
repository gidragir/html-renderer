export class HTMLDocumentBuilder {
	private htmlContent = '';
	private inheritTheme = false;
	private enableAutoResize = false;

	setHtmlContent(content: string): this {
		this.htmlContent = content;
		return this;
	}

	withThemeStyles(enabled: boolean): this {
		this.inheritTheme = enabled;
		return this;
	}

	withAutoResizeScript(enabled: boolean): this {
		this.enableAutoResize = enabled;
		return this;
	}

	build(): string {
		const themeStyle = this.buildThemeStyle();
		const autoHeightScript = this.buildAutoHeightScript();

		return `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
${themeStyle}
</head>
<body>
<div id="html-renderer-root">
${this.htmlContent}
</div>
${autoHeightScript}
</body>
</html>`;
	}

	private buildThemeStyle(): string {
		if (!this.inheritTheme) {
			return `<style>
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
		}

		const bodyStyle = getComputedStyle(document.body);
		const bgColor = bodyStyle.getPropertyValue('--background-primary') || '#ffffff';
		const textColor = bodyStyle.getPropertyValue('--text-normal') || '#000000';
		const fontFamily = bodyStyle.getPropertyValue('--font-interface') || 'sans-serif';

		return `<style>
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
		</style>`;
	}

	private buildAutoHeightScript(): string {
		if (!this.enableAutoResize) {
			return '';
		}

		return `<script>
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
		</script>`;
	}
}
