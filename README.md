# My Apps

- Contributors: akirk
- Tags: wpapps, app-launcher
- Requires at least: 5.9
- Tested up to: 7.2
- License: GPL-2.0-or-later
- Stable tag: 2.1.4

A WordPress app launcher.

## Description

This plugin adds a `/my-apps/` route to your WordPress so that it can act as your personal apps launcher — a dashboard that feels like a mobile phone home screen, so you don't have to navigate wp-admin to reach the apps you use.

Apps can be plugins that register their own icon, custom links you add yourself, or plugins you install on demand from the built-in app store.

### Features

- **Launcher** at `/my-apps/` with flow, grid or search layouts, drag-to-reorder, and an edit mode for customization.
- **Search layout**: a search field above the home screen. Empty, it shows the apps you pinned as icons; typing anywhere turns the home into a vertical result list of title and description, best matches first, with arrow keys to move and Enter to open. Search matches an app's name, its own `description` if it registers one, and the description of the plugin that registered it; description text matches at word starts from three characters up. The shown description is the app's own, falling back to the plugin's. Pin and unpin from the app's context menu, or from the pin badge that appears on hover and in edit mode.
- **Display settings** live in the launcher itself (no admin page): icon size, spacing, grid columns, layout toggle, background color/image, optional personalized greeting, and, in WordPress Playground, a default-on per-user redirect from `/` to `/my-apps/` plus a default-on simplified WordPress mode that hides legacy admin shortcuts, plugin recommendations, manual add links, and core WordPress guides behind a reveal button. Device-specific display settings are stored per-device while in edit mode, and app-level options live in a dedicated App Launcher Settings window.
- **App Store** for installing new apps: browse a curated catalog, view app detail pages, and install via WordPress Playground blueprints. Paste a custom blueprint JSON from the clipboard to install anything.
- **Plugin-provided launcher icons**: installed apps appear in My Apps when the plugin registers through `my_apps_plugins`.
- **Mobile-friendly**: full-screen app store, three icons per row, and a My Apps link in the admin bar on the frontend.

## External services

The App Store and “What can I do?” guides retrieve JSON catalogs from the [WordPress blueprints repository on GitHub](https://github.com/WordPress/blueprints): `apps.json`, `blueprints/my-wordpress/plugins.json`, and `blueprints/my-wordpress/recipes.json`. Requests are made when those features are used, including their AI abilities, and cached on your WordPress site. These requests send no account or site content; GitHub receives the requesting server’s IP address and HTTP request metadata. See [GitHub’s privacy statement](https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement).

Opening app details can fetch blueprint metadata, screenshots, and repository information from GitHub and the sources listed in the catalog. In WordPress Playground, choosing Install runs the selected blueprint and downloads its specified resources. Custom blueprints and catalog sources use the URLs you provide.

## Developer documentation

### Adding an app from a plugin

Plugins can register their own launcher icon by filtering `my_apps_plugins`:

    add_filter( 'my_apps_plugins', function ( $apps ) {
        // Add your app to the array. These three keys are mandatory:
        $apps['friends'] = array(
            // Name: The name that will be displayed.
            'name'     => __( 'Friends', 'friends' ),
            // The icon as a URL. You can also use a local URL inside a plugin, using `plugins_url()`.
            'icon_url' => 'https://ps.w.org/friends/assets/icon-256x256.png',
            // The URL this should link to.
            'url'      => home_url( '/friends/' ),
            // Optional: shown and searched in the search layout. Without it,
            // My Apps falls back to the description of the plugin that
            // registered the app.
            'description' => __( 'A self-hosted social reader.', 'friends' ),
        );
        return $apps;
    } );

Instead of `icon_url`, an app can use a `dashicon` (a class such as `dashicons-food`) or an `emoji`. Both default to a plain white tile; give them a look of their own with the optional styling keys:

    'dashicon'        => 'dashicons-food',
    // A CSS colour or gradient for the tile.
    'icon_background' => 'linear-gradient(135deg, #f7971e, #ffd200)',
    // The glyph colour.
    'icon_color'      => '#fff',
    // true for a soft glyph shadow, or a CSS text-shadow value.
    'icon_shadow'     => true,

Values are limited to colour, gradient and shadow syntax; anything else is dropped and the tile falls back to the default. The same keys colour the generated letter icon of an app that registers no icon at all. Apps built on [wp-app](https://github.com/akirk/wp-app) set these through its `app_icon_background`, `app_icon_color` and `app_icon_shadow` options.

My Apps works out which plugin registered an app by tracing the filter callback back to its file. An app registered through a shared library — a Composer package in some plugin's `vendor/` directory — cannot be traced that way, because the library file belongs to whichever plugin the autoloader loaded it from. For those, My Apps matches the app slug against the installed plugin slugs instead, and gives up rather than guess when the two differ. Register a `description` yourself, or name the app after its plugin directory, if an app of yours ends up without one.

### Home screen widgets

Choose **Edit → Widgets** to turn on cards. Widgets start off. Click the × on a card in Edit mode to hide it. You can bring it back from the same menu. Hiding an app hides its widgets and keeps your choices.

In Edit mode, use the color swatch to change a card’s tint and the undo button to restore the app’s icon background. Click the app icon to hide it or click its faded version to restore it. The cog beside the color controls expands any settings the app provides. Drag the move handle or use the arrows to reorder cards. My Apps saves your choices and order per user on the current site.

To use the same app widget twice, open its cog in Edit mode and choose **Add another**. The new card starts with the same settings, color and icon visibility. Its settings open immediately so you can change them. For example, set one cookbook card to **Random recipe** and the other to **Today’s planned meal**. The × hides a card and keeps its settings. **Delete copy** in the cog permanently removes a copy. The shared Upcoming widget appears only once.

Under **Edit → Widgets → Placement**, choose **Above icons** or **Below icons**. Grid also offers **Beside icons** when two independent columns fit and **Outer edges** when there’s space to move them farther apart. When side columns no longer fit, the cards move below the icons until space opens up again. This browser remembers placement separately for Flow, Grid and Search.

Enable **Fade widgets until hover** to dim inactive cards on devices with a mouse. Keyboard focus also restores their opacity. This setting applies to all layouts in this browser.

An app can register multiple widgets with `my_apps_widgets`. Use a unique lowercase ID and the same app slug as in `my_apps_plugins`. For image icons without a declared background, the widget can supply an optional `icon_background` color or gradient. Check access during registration and only return content the current user can read.

    add_filter( 'my_apps_widgets', function ( $widgets ) {
        if ( current_user_can( 'read' ) ) {
            $widgets['reading-list-recent'] = array(
                'app'      => 'reading-list',
                'name'     => __( 'Recently saved', 'reading-list' ),
                'layout'   => 'list',
                'callback' => 'reading_list_recent_widget',
            );
        }
        return $widgets;
    } );

    function reading_list_recent_widget() {
        $items = array();
        foreach ( reading_list_for_user( get_current_user_id(), 3 ) as $entry ) {
            $items[] = array( 'title' => $entry->title, 'url' => $entry->url );
        }
        return array( 'items' => $items );
    }

My Apps calls the callback when the user enables the widget and on subsequent launcher loads. Return an empty array when there is nothing to show. The renderer escapes plain text and URLs and supports three layouts.

- `feature` takes a `title` and `url`, with optional `text`, `image` URL and linked `items`.
- `list` shows up to three `items`, each with a `title` and `url`.
- `conversation` takes a `title`, `url`, `question` and `answer` for a conversation preview.

### Widget settings and actions

Add optional `settings` and `actions` to a widget definition. My Apps saves each user's choices on this site and passes them to the widget callback as an associative array. Each setting is a select field with a label, option keys and a default. Removed choices fall back to the default.

    $widgets['reading-list-recent']['settings'] = array(
        'scope' => array(
            'label'   => 'Show',
            'default' => 'unread',
            'options' => array( 'unread' => 'Unread', 'all' => 'All articles' ),
        ),
    );
    $widgets['reading-list-recent']['actions'] = array(
        'another' => array(
            'label'    => 'Another article',
            'icon'     => 'dashicons-randomize',
            'callback' => 'reading_list_another_article',
        ),
        'add' => array(
            'label' => 'Add article',
            'icon'  => 'dashicons-plus-alt2',
            'url'   => home_url( '/reading-list/new' ),
        ),
    );

Actions appear as icons beside the heading. The label supplies the tooltip and accessible name. Choose one target per action.

- A `url` opens an app page.
- A `callback` receives the saved settings and the previous card’s optional `current` value as a string. Treat it as untrusted input. Return fresh widget data including a new `current` identifier, or a `WP_Error` with a user-facing message to keep the current card.
- An `ability` names a registered WordPress ability. The app supplies any `input` in the server-side definition. My Apps executes the ability as the current user, then calls the regular widget callback.

Actions and setting changes refresh only the widget body over AJAX. Check permissions in callbacks. For an empty result, interactive widgets retain their controls and show a placeholder.

### Contributing to Upcoming

**Upcoming** appears first in the picker and when first enabled. You can move it like any other card. It combines the next three entries from visible apps. Register a filter named `my_apps_upcoming_{app-slug}` using your launcher slug. An app can contribute without registering its own widget. My Apps calls the filter only when Upcoming is enabled.

    add_filter( 'my_apps_upcoming_reading-list', function ( $events, $now ) {
        foreach ( reading_list_due_for_user( get_current_user_id(), $now ) as $entry ) {
            $events[] = array(
                'when'  => $entry->due_timestamp,
                'title' => $entry->title,
                'url'   => $entry->url,
            );
        }
        return $events;
    }, 10, 2 );

The second argument is a `DateTimeImmutable` in the site timezone. Use an integer Unix timestamp for a specific time or a `Y-m-d` string for an all-day event. Return only items the current user can read. My Apps skips past events, keeps all-day items through the end of the day, and displays the source app next to each date.

### Temporarily adding an app from a blueprint

You can add your own app to the App Store by pasting a complete WordPress Playground `blueprint.json`. Open My Apps, choose Add, then paste the blueprint anywhere in the App Store. On mobile, focus the Search field and paste the blueprint there.

My Apps reads the blueprint's `meta.title`, `meta.description`, and `meta.author` fields to create the app-store entry. If the title matches an existing app, you can temporarily override that app with your pasted blueprint. Custom and modified blueprint entries are stored in this browser, appear in the Custom section, and can be removed or reverted from their badge in the App Store. When you paste multiple versions for the same entry, My Apps keeps a short version list so you can switch between them from the App Store.

My Apps also accepts `meta.icon` as a local App Store display extension for pasted blueprints. The official WordPress Playground blueprint schema does not currently allow `meta.icon`, so include it only when targeting My Apps. App Store icons can be an `http(s)` URL, a root-relative path, an image data URI, a Dashicon class such as `dashicons-admin-plugins`, or a short text/emoji icon. Dashicon and text icons also accept `icon_background`, `icon_color` and `icon_shadow` alongside `icon`, with the same values as the launcher keys above.

To test App Store catalog, What can I do? guide, or plugin recommendation changes from another blueprints source without changing this plugin, paste a `WordPress/blueprints` PR number, a PR URL, or a GitHub fork branch URL anywhere in the App Store. On mobile, paste it into Search. Use the x next to the source indicator to return to the default catalog.

To test an app or plugin change from GitHub, paste a PR URL, commit URL, or PR changes URL for the repository installed by an existing app blueprint, such as `https://github.com/example-user/example-plugin/pull/117`, `https://github.com/example-user/example-plugin/commit/0123456789abcdef0123456789abcdef01234567`, or `https://github.com/example-user/example-plugin/pull/144/changes/fedcba9876543210fedcba9876543210fedcba98`. My Apps will point the matching blueprint or recommended GitHub plugin at the PR branch or commit. Reverting that modified entry also clears its pasted version list.

Example:

```json
{
	"$schema": "https://playground.wordpress.net/blueprint-schema.json",
	"meta": {
		"title": "My Custom App",
		"description": "Installs my custom WordPress app.",
		"author": "Your Name",
		"icon": "https://ps.w.org/gutenberg/assets/icon-256x256.png"
	},
	"landingPage": "/wp-admin/",
	"steps": [
		{
			"step": "installPlugin",
			"pluginData": {
				"resource": "wordpress.org/plugins",
				"slug": "gutenberg"
			}
		}
	]
}
```

### Short install links

For QR-code-friendly shares, link to the site root with `myapps-i=<app-slug>`. My Apps redirects the request into `/my-apps/`, asks the user to confirm installation when the app is not installed yet, installs the matching App Store entry, and opens the app's landing page with the remaining query parameters preserved.

Example:

```
https://my.wordpress.net/?myapps-i=wordcamp-companion&schedule=https%3A%2F%2Fexample.com%2Fschedule.json
```

`wordcamp-companion` resolves to the matching App Store catalog key, including `apps/wordcamp-companion.json` and `blueprints/wordcamp-companion/blueprint.json`. You can also use `?install=1&app=wordcamp-companion` when an `app` parameter is easier to generate.

Remote App Store catalog entries can include an optional `source_url` HTTP(S) URL for the app source code. It appears as a Source code link in app details and is included in App Store API results. In the blueprints repository, set it in the app’s `app-meta.json`.

Remote App Store catalog entries loaded from `apps.json` can include the same optional `icon` field. This is My Apps catalog metadata, not Playground blueprint metadata.

### Renaming an app

When an app changes its plugin directory name, list the former slugs in a `replaces` field of the blueprint's `app-meta.json`:

```json
{
	"icon": "dashicons-location-alt",
	"replaces": ["travel-app"]
}
```

My Apps then treats an installed plugin under an old name as an outdated copy of the new app: the old plugin's launcher icon offers "Update", the App Store shows "Update" instead of "Install", and both simply run the new app's blueprint. Retiring the old plugin is the blueprint's job — add a step after `installPlugin` that deactivates and removes it, guarded so a fresh install is unaffected:

```json
{
	"step": "runPHP",
	"code": "<?php require '/wordpress/wp-load.php'; require_once ABSPATH . 'wp-admin/includes/plugin.php'; $old = 'travel-app/travel-app.php'; if ( file_exists( WP_PLUGIN_DIR . '/' . $old ) ) { deactivate_plugins( $old ); $it = new RecursiveIteratorIterator( new RecursiveDirectoryIterator( WP_PLUGIN_DIR . '/travel-app', FilesystemIterator::SKIP_DOTS ), RecursiveIteratorIterator::CHILD_FIRST ); foreach ( $it as $f ) { $f->isDir() ? rmdir( $f ) : unlink( $f ); } rmdir( WP_PLUGIN_DIR . '/travel-app' ); }"
}
```

The new plugin's own activation or upgrade routine migrates the data; My Apps does not touch plugin files.

### Abilities API

When the WordPress Abilities API is available, My Apps registers a `my-apps` category with App Store search, What can I do? guide discovery, and launcher customization abilities:

- `my-apps/get-all` returns the full launcher state, including grouped background metadata, visible apps in display order, and app customization metadata.
- `my-apps/get-widgets` lists available widgets with their IDs, enabled state, one-based position (zero if disabled), app background, custom color, icon visibility, available fields and saved settings. Each copy has a unique ID and shares the original widget’s `type`. It does not load widget content.
- `my-apps/set-widget` changes the current user's preferences for one widget. For example, `{"id":"my-apps-upcoming","enabled":true,"position":1,"color":"#4579d2"}` shows Upcoming first in blue. Pass an empty color to restore the default. Use `{"id":"cook-recipe","show_icon":false,"settings":{"source":"planned"}}` to hide the icon and show today’s planned meal. Omitted preferences stay unchanged.
- `my-apps/get-what-can-i-do` returns the default My Apps What can I do? guide catalog for questions like "what can I do?". It intentionally excludes browser-local custom blueprints and alternate App Store catalog sources; the backing catalog file remains `recipes.json`.
- `my-apps/search-app-store` searches or browses the default My Apps App Store catalog, including curated installable apps and optional curated plugin recommendations. The optional `query_mode` defaults to `any` (OR across whitespace-separated terms); use `all` for AND or `phrase` for the previous literal phrase behavior. Matching uses case-insensitive substrings; Boolean operators in query text are not supported. App entries include a site-local `install_url` (`?myapps-i=<app-slug>`) for the assistant to link or navigate to; My Apps confirms installation or opens the installed app. For plugins, use `detail_url` for the installation UI. It intentionally excludes browser-local custom blueprints and alternate App Store catalog sources.
- `my-apps/set-background` updates the launcher background using a preset slug, an image attachment ID, a remote image URL to sideload or use directly if sideloading fails, or a safe CSS color/gradient value.
- `my-apps/add-app` creates a custom app icon with a name, URL, and optional icon. Icons can be an image URL, Dashicon, emoji, gradient, generated letter tile, or the app URL's conventional `/favicon.ico`.
- `my-apps/set-app-details` renames an existing launcher app, changes its URL, or reverts those name/URL overrides.
- `my-apps/set-app-icon` updates or reverts the icon for an existing launcher app by slug.
- `my-apps/set-visible-ordered` sets the complete `visible_ordered` launcher app list; apps omitted from this list are hidden.
- `my-apps/set-app-visibility` hides or restores a launcher app by slug.

When the AI Assistant plugin is available, My Apps also registers domain hints so questions about the My Apps App Store, app catalog search/browsing, installable apps/plugins, What can I do? guides, what WordPress can do, the launcher, app icons, hidden apps, app order, and launcher backgrounds are routed to these abilities.

## Screenshots

1. The Launcher
   ![The Launcher](https://ps.w.org/my-apps/assets/screenshot-1.png)
2. Launcher settings: layout, icon size, spacing, and app-level options
   ![Launcher settings](https://ps.w.org/my-apps/assets/screenshot-2.png)
3. The App Store
   ![The App Store](https://ps.w.org/my-apps/assets/screenshot-3.png)
4. The What can I do? overview — curated multi-step guides for getting the most out of WordPress
   ![The What can I do? overview](https://ps.w.org/my-apps/assets/screenshot-4.png)
5. A What can I do? detail with numbered steps and one-click installs
   ![A What can I do? detail](https://ps.w.org/my-apps/assets/screenshot-5.png)
6. Another What can I do? detail — Bring Your Data In
   ![Another What can I do? detail](https://ps.w.org/my-apps/assets/screenshot-6.png)
7. Adding an admin link — browse and search all wp-admin menu items
   ![Adding an admin link](https://ps.w.org/my-apps/assets/screenshot-7.png)
8. Adding a web link with a custom emoji, image URL, or Dashicon
   ![Adding a web link](https://ps.w.org/my-apps/assets/screenshot-8.png)

## Changelog

### 2.1.4

- Adds optional source code links to App Store catalog entries, shown in app details and included in App Store API results.
- Adds OR, AND, and phrase matching modes to the App Store search ability.
- Includes app installation links in App Store search ability results so assistants can link to installation confirmation or open installed apps.
- Restores additional WordPress.org screenshots and updates listing tags.

### 2.1.3

- Improves Playground installation reliability by handling install acknowledgements and showing manual installation options when automatic installation fails or times out.
- Asks for confirmation before installing an app through a `myapps-i` short link.
- Includes app and plugin names in installation, update, uninstall, and shortcut deletion notifications.
- Hides the My Apps admin bar item from logged-out users.
- Updates WordPress.org listing assets, documents external services, and adds automated Plugin Check validation. Corrects the declared minimum WordPress version to the existing requirement of 5.9.

### 2.0.0

- Turns My Apps into a fuller app launcher experience with an in-launcher settings window, app-level options, stronger hidden-app controls, app icon customization, custom launcher backgrounds, media library backgrounds, wallpaper presets, and first-run background randomization.
- Adds a much more capable App Store workflow: paste custom Playground blueprints, test catalog changes from GitHub PRs, branches, commits, and dist branches, keep multiple pasted versions, revert to original catalog entries, browse improved App Store navigation, and uninstall installed plugins from My Apps.
- Expands Playground into a first-class install and sharing environment with short install links, a Playground-only Update App Launcher action, better install and update states, direct ZIP plugin sources, plugin ref pinning, improved non-Playground fallback behavior, and more reliable post-install refreshes.
- Adds Desktop Mode support so My Apps and the App Store can open as native, chromeless Desktop Mode windows with desktop icons, generated icons, and install-completion handling tailored for that environment.
- Adds AI Assistant and Abilities API integration for reading and changing launcher state, searching the App Store, discovering What can I do? guides, changing backgrounds, creating apps, editing app details and icons, and managing visibility and ordering.
- Introduces What can I do? guide discovery and richer App Store data handling, including recipe search, Playground-safe recipe links, upstream blueprints source shortcuts, and JSON schemas for apps, plugins, recipes, and My Apps settings.
- Refines simplified WordPress mode and first-run defaults by making root redirects a per-user setting, moving advanced WordPress links behind a reveal flow, removing automatic launcher item creation, and requiring plugins to opt into auto-added launcher icons with `launcher_url`.
- Polishes launcher behavior and reliability across editing, installs, Desktop Mode, backgrounds, admin color integration, duplicate app prevention, App Store resets, PR overrides, plugin uninstall refreshes, and mobile/control hit areas.
