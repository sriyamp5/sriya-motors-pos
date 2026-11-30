# Releases and automatic updates

The installed app updates itself from **GitHub Releases** (free). After you fix a bug and publish a release, the shop laptop downloads it in the background the next time it is online and shows a green banner: **Update vX is ready → Restart and update**. If nobody clicks, the update is installed automatically when the app is closed.

## How it works

- `electron/updater.js` uses `electron-updater`. It checks 15 seconds after start-up and then every 4 hours.
- The update downloads in the background while the shop keeps selling.
- Offline is normal. It is logged and not shown as an error.
- Admins can also click **Settings → Updates → Check for updates**.
- When the new version starts, any new database migrations run automatically after a `pre-update` backup.

## One-time setup

1. Create a GitHub repository, for example `sriya-motors-pos`.
   - The simplest option is a **public** repository, or a separate public repository used only for releases (for example `sriya-motors-pos-releases`) while the source stays private. A private release repository would require a GitHub token on the shop laptop, which is not recommended.
2. In `package.json` → `build.publish`, set `owner` to your GitHub user or organisation and `repo` to the repository that holds the releases.
3. Create a GitHub **personal access token** with permission to write releases (classic token with `repo` scope, or a fine-grained token with *Contents: Read and write* on that repository).

## Every update, step by step

The version number in `package.json` is the one the users see (sidebar, Settings, "What's new"). Raise it for **every** update that goes to the shop, on the web and on the desktop.

| Change | Command | Example |
|---|---|---|
| Bug fix only | `npm version patch` | 1.0.1 → 1.0.2 |
| New feature | `npm version minor` | 1.0.2 → 1.1.0 |
| Very big change | `npm version major` | 1.1.0 → 2.0.0 |

### 1. On your computer: finish, test, raise the version

```powershell
npm test
npm run lint
git add -A
git commit -m "feat: ..."        # your normal commits
npm version patch               # or minor; needs no uncommitted changes
git push --follow-tags          # pushes the commits and the new tag (v1.0.2)
```

`npm version` changes `package.json`, makes a commit named `1.0.2`, and creates the tag `v1.0.2`.

### 2. Desktop installer (only when the shop laptops must get it)

```powershell
$env:GH_TOKEN = "<your token>"  # never put the token in a file in the repository
npm run release
```

This makes a **draft** release for `v1.0.2` with the installer on GitHub. Write the notes on that draft in step 3. Don't make a second release.

### 3. On GitHub: write the release notes

1. Open the repository → **Releases**.
   - If you did step 2: open the draft **v1.0.2** → **Edit**.
   - If not: click **Draft a new release** and choose the tag **v1.0.2**.
2. Title: `v1.0.2`, or a short name such as `Discounts on items`.
3. Write the notes for the shop staff in simple words, for example:

   ```markdown
   ### New
   - Discount on each item in a sale, in Rs or %.
   - Show or hide the item name on barcode labels.

   ### Fixed
   - Discount box is now easy to read on the sale screen.
   ```

4. Leave **Set as a pre-release** unticked, then click **Publish release**.

These notes appear in the system under **What's new**. Drafts and pre-releases are never shown.

### 4. On the server: install the new version on the website

```bash
ssh posadmin@<server address>
sudo bash /opt/sriya-pos/deploy/update.sh
```

The last line must say `Done. Running version 1.0.2`.

### 5. What the users see

- **Website:** after reloading the page (F5), the **What's new** window opens once with the notes of the new version.
- **Desktop:** after the update installs and the app restarts, the same window opens once. The laptop must be online to load the notes.
- Users can open it again at any time by clicking the version number at the bottom of the menu, or from **Settings → Updates → What's new**.
- The order of steps 3 and 4 doesn't matter. If the website is updated before the notes are published, the window opens after the notes are published (within about 5 minutes).
- Notes for a version newer than the one that is running are not shown.

## Database changes in an update

Add a new migration file (`server/db/migrations/002_....sql`). Never change released migrations. See [DATABASE.md](DATABASE.md#migrations).

## Rolling back

electron-updater only moves forward. To undo a bad release, publish a new version (for example `1.0.2`) containing the previous code. If a migration damaged data, restore the automatic `pre-update` backup from **Settings → Backup**.

## Code signing (optional)

The installer is not signed, so Windows SmartScreen warns on the first manual install. Updates still work. If you buy a code-signing certificate later, add it to the `build.win` section of `package.json` (see the electron-builder documentation) and the warning disappears.
