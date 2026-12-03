# CampusOS Widgets for macOS

Four live desktop widgets — Today, Focus, Week, and Alerts — in their own
borderless glass windows. They load the same `/widgets/embed/*` pages as the
web app, so they stay in sync with tasks, calendar events, and notifications.

No Xcode project, App Store account, or paid developer certificate is needed.
The app is compiled with the Command Line Tools and ad-hoc signed for local use.

## Build and install

```bash
cd native/macos/CampusOSWidgets
./build.sh
```

The app is installed to `~/Applications/CampusOS Widgets.app`. Open it from
there, or run:

```bash
open "$HOME/Applications/CampusOS Widgets.app"
```

## Use

- A **grid icon** appears in the menu bar. Click it for all controls.
- **First run:** choose **Sign In to CampusOS…** and sign in once. The session
  is stored in the app's WebKit data store and reused on later launches.
- **Move a widget:** hold **⌘** and drag anywhere on it.
- **Resize:** use the **Widget Size** menu (Small / Medium / Large), or drag a
  window edge.
- **Show on every Space:** on by default. Toggle **Show on All Spaces**.
- **Keep above other windows:** **Float Above Windows** (off by default, so the
  widgets sit on the desktop like native desktop widgets).
- **Glass finish:** Aurora, Frost, Tint, or Noir, matching the web widgets.
- **Reset positions** returns all four to the right edge of the main display.

## Start at login

Open **System Settings → General → Login Items**, click **+**, and choose
`~/Applications/CampusOS Widgets.app`. It starts quietly with no Dock icon.

## Why not WidgetKit?

A true macOS Notification Center / desktop widget is a WidgetKit extension,
which requires an Xcode project and a signed app extension. WidgetKit also
renders timeline snapshots, not live interactive web content. This app instead
hosts each live widget in a native transparent window, which gives the same
desktop placement and full interactivity without a developer account.

## Uninstall

Quit from the menu bar, then delete
`~/Applications/CampusOS Widgets.app`.
