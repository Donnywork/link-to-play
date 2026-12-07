---
title: Install the extension
weight: 1
---

Choose your desktop browser. Chrome loads the unpacked Chrome build. Firefox and LibreWolf **140 or newer** can load the Firefox build.

## Install in Chrome

1. Extract the Chrome ZIP (`link-to-play-0.1.0-chrome.zip`) into a folder you intend to keep. If you have the source checkout, [build it](#build-the-extension) and use the generated **dist-chrome** folder.
2. Enter `chrome://extensions` in the address bar and turn on **Developer mode**.
3. Click **Load unpacked** and select the folder containing the extracted **manifest.json**, or select **dist-chrome** after a source build.
4. Open the puzzle-piece **Extensions** menu and pin **Link to Play** for quick access. [Play your first video](../playback/).

Keep the folder in place while the extension is installed. After replacing its files with an updated build, click **Reload** on the extension card and refresh the video tab. [Chrome’s unpacked installation guide](https://developer.chrome.com/docs/extensions/get-started/tutorial/hello-world#load-unpacked)

## Install in Firefox or LibreWolf

- **Source checkout** — [build the extension](#build-the-extension), then load it in your browser.
- **Built folder or unsigned XPI** — [load a temporary add-on](#load-a-development-build). It stays installed until the browser restarts.
- **Mozilla-signed XPI** — [install the signed file](#install-a-signed-package-permanently) to keep it across restarts in Firefox.

## Load a temporary add-on {#load-a-development-build}

1. Enter `about:debugging#/runtime/this-firefox` in the address bar.
2. Choose **Load Temporary Add-on…** and open **dist/manifest.json** from your build, or choose the built XPI in **artifacts**.
3. Look for **Link to Play** under **Temporary Extensions**. You’re ready to [play your first video](../playback/).

After editing the extension, rebuild it, choose **Reload** on its debugging card, and refresh the video tab. Choose **Remove** to uninstall it. [Mozilla’s temporary installation guide](https://extensionworkshop.com/documentation/develop/temporary-installation-in-firefox/)

## Build the extension

Open a terminal in the folder containing `package.json`. You’ll need Node.js **24.23.0**, pnpm **11.19.0**, and the `zip` command. If you use nvm, run the following to select the project’s Node version and enable pnpm.

```sh
nvm install
nvm use
corepack enable pnpm
```

Install the dependencies and build the extension.

```sh
pnpm install --frozen-lockfile
pnpm run build
```

The build prints the [Chrome folder](#install-in-chrome) and the [Firefox or LibreWolf manifest](#load-a-development-build). The Chrome ZIP and unsigned Firefox XPI are in `artifacts/`.

If the build reports `spawnSync zip ENOENT`, install Info-ZIP, confirm `zip -v` works, and run the build again.

## Install a signed package permanently

1. In Firefox, open `about:addons`.
2. Open the gear menu and select **Install Add-on From File…**.
3. Choose the **Mozilla-signed XPI** and review the installation prompt. Then [play your first video](../playback/).

The local build produces an unsigned XPI for [temporary installation](#load-a-development-build). Maintainers can submit it to Mozilla for signing. [Mozilla’s signing and distribution guide](https://extensionworkshop.com/documentation/publish/signing-and-distribution-overview/)

## Developer tasks

[Run the browser tests](../development/#run-the-browser-tests)
{#run-the-browser-tests}

[Preview the documentation](../development/#preview-the-documentation)
{#preview-the-documentation}

[Reproduce the catalog finding](../development/#reproduce-the-catalog-finding)
{#reproduce-the-catalog-finding}
