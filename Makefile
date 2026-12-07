HUGO ?= hugo
PORT ?= 1313

.PHONY: help docs serve
help:
	@echo "make build / test / test-browser / test-chrome   Package and test the extension"
	@echo 'make docs   Build the documentation into site/public/'
	@echo 'make serve  Preview on localhost (PORT=1313 by default)'

docs:
	$(HUGO) --source site --minify --cleanDestinationDir --printPathWarnings

serve:
	$(HUGO) server --source site --bind 127.0.0.1 --port $(PORT) --disableFastRender

.PHONY: build test test-browser
build:
	pnpm run build

test:
	pnpm test

test-browser: build
	node tests/firefox.mjs

.PHONY: test-chrome
test-chrome: build
	node tests/chrome.mjs
