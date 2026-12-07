# HumanChart

A Linux desktop app for mapping the people you know, what they do, and how they know one another. Click a person to see their details; connect two people to record their relationship. Switch between Graph, People, and Groups from the toolbar.

![HumanChart graph and person details](docs/humanchart.png)

[See the Groups view](docs/groups.png)

## Run on Linux

The `release/` folder contains the packaged app after running the packaging command below.

- **AppImage:** make `HumanChart-1.0.0-x86_64.AppImage` executable in your file manager’s permissions, then double-click it. No installation is needed.
- **Debian / Ubuntu:** install `HumanChart-1.0.0-amd64.deb` with your software installer. HumanChart then appears in the applications menu.

From a terminal in this project directory:

```bash
chmod +x release/HumanChart-1.0.0-x86_64.AppImage
./release/HumanChart-1.0.0-x86_64.AppImage
```

An AppImage needs FUSE support. On systems without FUSE, run it with `--appimage-extract-and-run`, or use the Debian package instead. Standard Electron Linux libraries (GTK, NSS, ALSA, etc.) must be available; desktop Linux distributions normally supply these. The supplied build targets Linux x86-64.

You can also run from source with Node.js 22 or newer and npm:

```bash
npm ci
npm run build
npm start
```

Electron 45 downloads its runtime on first use. The first launch or package build therefore needs internet access; normal use of the built app works offline. If a download is interrupted, run `npx install-electron --no` and try again.

## Use your network

1. On first launch you’ll see an explicitly labeled **example network**. Choose **Start your network** above the graph to replace it with your own blank network.
2. Add yourself or someone you know. Only a name is required. Add their role, company, email, phone, location, website, notes, and skills as needed.
3. Click **Add connection**, select two people, and enter any **Relationship name**, such as “Business partner” or “School friend.” Previously used names appear as suggestions for other connections. You can also drag between the small dots on two cards. Connections are mutual; use the notes for details about who introduced whom.
4. Click a person to view and edit their profile. Under their connections, click another person to open that profile, or click the relationship label to edit the connection.
5. Drag cards to arrange your map. Scroll to zoom. Use the bottom controls to zoom, fit the entire network, or arrange cards automatically.
6. Search for a name, skill, company, location, or phrase in your notes. For example, search `fundraising`, `plumber`, or `Berlin designer`. All search terms must match somewhere in a person’s details.
7. Open **Groups** to see your groups with member names and counts. Choose **New group** to create a custom group with its own name and color, or use the **+** beside Groups in the sidebar. Click **Show in graph** or select a group in the sidebar to show only that group’s people and connections within the group. Use the **+** on a group to add someone directly to it. Choose **Clear filters** or **Network** to return to everyone; filtering does not remove data.
8. The **People** view shows searchable contact cards. Search highlights matches in the graph, within your selected group. Click someone to open their details; the panel stays closed until you select a person.

Keyboard shortcuts: **N** adds a person, **Ctrl+K** focuses search, and **Esc** closes a dialog or the person details panel. All relationship creation is available through a form, without dragging.

## Your data

The sample people and contact details shown in this repository and its screenshots are fictional. Use the example network to explore the app, then start a blank network for your own contacts. Keep personal networks and exported backups outside the source repository.

The desktop app saves automatically after each change. It stores a JSON file at:

```text
~/.config/HumanChart/network.json
```

If `XDG_CONFIG_HOME` is set, the path is `$XDG_CONFIG_HOME/HumanChart/network.json`. The file is written with owner-only permissions using an atomic temporary-file rename. Only one instance can open the same profile at once.

There are no accounts, analytics, cloud services, or online contact lookups. Fonts and icons are included locally. Data is **not encrypted**; protect your computer and backup files as you would any personal document.

Choose **Export** to save a complete JSON backup. Use **Settings & backups → Import backup** to restore it. Import validates the backup and asks before replacing the current network. It includes custom groups and colors, contact details, notes, tags, favorites, connections, relationship notes, and graph positions. Keep exported backups separately from the app’s data directory.

If an existing saved file cannot be read, HumanChart displays an error and leaves it untouched. To recover, close the app, copy the damaged file somewhere safe, and replace `network.json` with a previously exported HumanChart backup. Then reopen the app.

Backups support up to 10,000 people, 50,000 connections, and 25 MB. These are input safety limits, not a performance guarantee; the interactive graph is intended for personal networks of tens to hundreds of people. There is one network per local profile, with no cloud sync or collaborative editing.

## Development

```bash
npm run desktop:dev    # Desktop app with Vite hot reload
npm run dev            # Browser preview at http://127.0.0.1:5173
npm run build          # Typecheck and build production assets
npm test               # Data validation, searching, deletion, layout
npm run test:ui        # Browser workflows; requires Chrome
npm run test:desktop   # Actual Electron persistence, backup and isolation checks
npm run test:package   # Smoke test the built Linux binary
npm run capture        # Update docs/humanchart.png
npm run package:linux  # Build AppImage and Debian package in release/
```

The browser preview uses browser local storage, separate from the desktop app’s file. Export/import can transfer a network between them. Browser data belongs to its origin, so use a consistent host and port. Browser preview is convenient for development; the packaged desktop app is the normal Linux application.

UI tests use `/usr/bin/google-chrome` by default; set `CHROME_PATH` to another Chromium executable if needed. Desktop tests use Xvfb (`xvfb-run`) and a disposable profile, so your actual network remains untouched.

Built with React, TypeScript, React Flow, Vite, and Electron. The Electron renderer is sandboxed and isolated from Node.js. A small preload bridge exposes only local save/load and native backup dialogs. External navigation, new windows, and permission requests are disabled.
