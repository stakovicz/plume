# Install Plume

Install Plume with your system's package manager, to get updates along with your other apps. Otherwise, download the
latest release's file from the [releases page](https://github.com/stakovicz/plume/releases).

## Windows: winget

```powershell
winget install Stakovicz.Plume
```

Update: `winget upgrade Stakovicz.Plume`. The app is not signed yet: if SmartScreen blocks the installer, click
**More info**, then **Run anyway**.

## Windows: Scoop

```powershell
scoop bucket add stakovicz https://github.com/stakovicz/scoop-bucket
scoop install stakovicz/plume-editor
```

Portable version, no installer. Update: `scoop update plume-editor`.

## macOS and Linux: Homebrew

```sh
brew install --cask stakovicz/tap/plume-editor
```

Update: `brew upgrade`. On Linux (x86_64), Homebrew installs the AppImage in `~/Applications`, with no entry in the
applications menu: prefer your distribution's package below.

## Debian, Ubuntu, Linux Mint: APT

```sh
sudo install -d /etc/apt/keyrings
curl -fsSL https://stakovicz.github.io/plume/plume.asc | sudo tee /etc/apt/keyrings/plume.asc > /dev/null
echo 'deb [signed-by=/etc/apt/keyrings/plume.asc] https://stakovicz.github.io/plume/apt ./' | sudo tee /etc/apt/sources.list.d/plume.list
sudo apt update && sudo apt install plume
```

Plume then shows up in Synaptic and in the system updates.

## Ubuntu and other distributions: Snap

```sh
sudo snap install plume-editor
```

Or search for “Plume” in Ubuntu Software. To open files on a USB stick or an external drive:
`sudo snap connect plume-editor:removable-media`.

## Fedora, RHEL: DNF

```sh
sudo curl -fsSL -o /etc/yum.repos.d/plume.repo https://stakovicz.github.io/plume/rpm/plume.repo
sudo dnf install plume
```

DNF asks you to accept the signing key (fingerprint `364C A341 6ACD 0C95 A6AB 102C 84EF 6BB2 27A5 7E83`) on the
first download.

The APT and RPM repositories and the snap hold the latest release, for x86_64.
