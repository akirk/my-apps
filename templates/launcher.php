<?php
/**
 * The template for displaying the app launcher.
 *
 * Template-local variables are flagged by phpcs's prefix-all-globals sniff
 * because the sniff cannot see that this file is always include()'d from
 * within a method scope — no actual globals escape.
 *
 * phpcs:disable WordPress.NamingConventions.PrefixAllGlobals.NonPrefixedVariableFound
 *
 * @package My_Apps
 */

namespace My_Apps;

defined( 'ABSPATH' ) || exit;

$apps = My_Apps::get_apps();
$hidden_apps = array_filter( $apps, function( $app ) {
	return ! empty( $app['hide'] );
} );
$deletable_apps = My_Apps::deletable_custom_app_slugs();
$can_manage = current_user_can( 'manage_options' );
$is_playground = My_Apps::is_playground();
$redirect_root_enabled = My_Apps::is_root_redirect_enabled();
$auto_update_enabled   = My_Apps::is_auto_update_enabled();
$hide_wp_admin_links = My_Apps::are_wp_admin_links_hidden();
?>
<!DOCTYPE html>
<html <?php language_attributes(); ?>>

<head>
	<meta charset="UTF-8">
	<meta http-equiv="X-UA-Compatible" content="IE=edge">
	<meta name="viewport" content="width=device-width, initial-scale=1.0, user-scalable=no">
	<title><?php esc_html_e( 'My Apps', 'my-apps' ); ?></title>
	<?php wp_head(); ?>
</head>

<?php
$background_state = My_Apps::current_background_state_payload();
$background = isset( $background_state['slug'] ) && is_string( $background_state['slug'] ) ? $background_state['slug'] : '';
$background = is_string( $background ) && in_array( $background, My_Apps::VALID_BACKGROUNDS, true ) ? $background : '';
$custom_bg = isset( $background_state['custom'] ) && is_string( $background_state['custom'] ) ? $background_state['custom'] : '';
$custom_bg = is_string( $custom_bg ) ? $custom_bg : '';
$body_style = ( My_Apps::CUSTOM_BACKGROUND === $background && $custom_bg ) ? 'background: ' . $custom_bg : '';
$gradient_backgrounds = My_Apps::background_presets( 'gradient' );
$solid_backgrounds = My_Apps::background_presets( 'solid' );
$can_upload_media = current_user_can( 'upload_files' );
$has_admin_bar = is_admin_bar_showing();
// /my-apps/<slug> opens the same full-window App Store as ?app-store=1, just
// deep-linked to one entry.
// phpcs:ignore WordPress.Security.NonceVerification.Recommended
$is_app_store = isset( $_GET['app-store'] ) || '' !== My_Apps::requested_app_store_slug();
?>
<body class="my-apps-launcher<?php if ( $background ) : ?> bg-<?php echo esc_attr( $background ); ?><?php endif; ?><?php if ( $is_app_store ) : ?> my-apps-app-store-embedded<?php endif; ?><?php if ( $has_admin_bar ) : ?> my-apps-has-admin-bar<?php endif; ?>"<?php if ( $body_style ) : ?> style="<?php echo esc_attr( $body_style ); ?>"<?php endif; ?>>
<?php if ( ! $is_app_store ) : ?>
	<div class="launcher-toolbar">
		<button type="button" class="toolbar-btn edit-btn" title="<?php esc_attr_e( 'Edit', 'my-apps' ); ?>">
			<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zM20.71 7.04c.39-.39.39-1.02 0-1.41l-2.34-2.34c-.39-.39-1.02-.39-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z"/></svg>
		</button>
		<button type="button" class="toolbar-btn done-btn" title="<?php esc_attr_e( 'Done', 'my-apps' ); ?>">
			<?php esc_html_e( 'Done', 'my-apps' ); ?>
		</button>
		<button type="button" class="toolbar-btn bg-btn edit-only" title="<?php esc_attr_e( 'Change Background', 'my-apps' ); ?>">
			<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M12 3c-4.97 0-9 4.03-9 9s4.03 9 9 9c.83 0 1.5-.67 1.5-1.5 0-.39-.15-.74-.39-1.01-.23-.26-.38-.61-.38-.99 0-.83.67-1.5 1.5-1.5H16c2.76 0 5-2.24 5-5 0-4.42-4.03-8-9-8zm-5.5 9c-.83 0-1.5-.67-1.5-1.5S5.67 9 6.5 9 8 9.67 8 10.5 7.33 12 6.5 12zm3-4C8.67 8 8 7.33 8 6.5S8.67 5 9.5 5s1.5.67 1.5 1.5S10.33 8 9.5 8zm5 0c-.83 0-1.5-.67-1.5-1.5S13.67 5 14.5 5s1.5.67 1.5 1.5S15.33 8 14.5 8zm3 4c-.83 0-1.5-.67-1.5-1.5S16.67 9 17.5 9s1.5.67 1.5 1.5-.67 1.5-1.5 1.5z"/></svg>
		</button>
		<?php if ( $can_manage ) : ?>
		<div class="toolbar-btn settings-btn edit-only" role="button" tabindex="0" title="<?php esc_attr_e( 'Settings', 'my-apps' ); ?>">
			<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M19.14 12.94c.04-.31.06-.63.06-.94 0-.31-.02-.63-.06-.94l2.03-1.58c.18-.14.23-.41.12-.61l-1.92-3.32c-.12-.22-.37-.29-.59-.22l-2.39.96c-.5-.38-1.03-.7-1.62-.94l-.36-2.54c-.04-.24-.24-.41-.48-.41h-3.84c-.24 0-.43.17-.47.41l-.36 2.54c-.59.24-1.13.57-1.62.94l-2.39-.96c-.22-.08-.47 0-.59.22L2.74 8.87c-.12.21-.08.47.12.61l2.03 1.58c-.04.31-.06.63-.06.94s.02.63.06.94l-2.03 1.58c-.18.14-.23.41-.12.61l1.92 3.32c.12.22.37.29.59.22l2.39-.96c.5.38 1.03.7 1.62.94l.36 2.54c.05.24.24.41.48.41h3.84c.24 0 .44-.17.47-.41l.36-2.54c.59-.24 1.13-.56 1.62-.94l2.39.96c.22.08.47 0 .59-.22l1.92-3.32c.12-.22.07-.47-.12-.61l-2.01-1.58zM12 15.6c-1.98 0-3.6-1.62-3.6-3.6s1.62-3.6 3.6-3.6 3.6 1.62 3.6 3.6-1.62 3.6-3.6 3.6z"/></svg>
			<div class="settings-dropdown" id="settings-dropdown">
				<div class="settings-dropdown-section"><?php esc_html_e( 'Layout', 'my-apps' ); ?></div>
				<button type="button" class="settings-dropdown-item" data-action="layout-flow">
					<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M3 5h18v2H3zm0 4h12v2H3zm0 4h18v2H3zm0 4h12v2H3z"/></svg>
					<?php esc_html_e( 'Flow', 'my-apps' ); ?>
				</button>
				<button type="button" class="settings-dropdown-item" data-action="layout-grid">
					<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M3 3h8v8H3zm0 10h8v8H3zm10-10h8v8h-8zm0 10h8v8h-8z"/></svg>
					<?php esc_html_e( 'Grid', 'my-apps' ); ?>
				</button>
				<button type="button" class="settings-dropdown-item" data-action="layout-search">
					<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M15.5 14h-.79l-.28-.27A6.47 6.47 0 0016 9.5 6.5 6.5 0 109.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z"/></svg>
					<?php esc_html_e( 'Search', 'my-apps' ); ?>
				</button>
				<div class="settings-grid-only" id="settings-grid-only">
					<div class="settings-dropdown-section"><?php esc_html_e( 'Columns', 'my-apps' ); ?> <span id="grid-columns-value"></span></div>
					<div class="settings-dropdown-slider">
						<input type="range" id="setting-grid-columns" min="3" max="12" step="1" value="6">
					</div>
				</div>
				<div class="settings-dropdown-section"><?php esc_html_e( 'Icon Size', 'my-apps' ); ?></div>
				<div class="settings-dropdown-slider">
					<input type="range" id="setting-icon-size" min="40" max="100" step="5" value="60">
				</div>
				<div class="settings-dropdown-section"><?php esc_html_e( 'Spacing', 'my-apps' ); ?></div>
				<div class="settings-dropdown-slider">
					<input type="range" id="setting-spacing" min="4" max="40" step="2" value="16">
				</div>
				<div class="settings-dropdown-divider"></div>
				<button type="button" class="settings-dropdown-item" data-action="open-settings">
					<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M19.14 12.94c.04-.31.06-.63.06-.94 0-.31-.02-.63-.06-.94l2.03-1.58c.18-.14.23-.41.12-.61l-1.92-3.32c-.12-.22-.37-.29-.59-.22l-2.39.96c-.5-.38-1.03-.7-1.62-.94l-.36-2.54c-.04-.24-.24-.41-.48-.41h-3.84c-.24 0-.43.17-.47.41l-.36 2.54c-.59.24-1.13.57-1.62.94l-2.39-.96c-.22-.08-.47 0-.59.22L2.74 8.87c-.12.21-.08.47.12.61l2.03 1.58c-.04.31-.06.63-.06.94s.02.63.06.94l-2.03 1.58c-.18.14-.23.41-.12.61l1.92 3.32c.12.22.37.29.59.22l2.39-.96c.5.38 1.03.7 1.62.94l.36 2.54c.05.24.24.41.48.41h3.84c.24 0 .44-.17.47-.41l.36-2.54c.59-.24 1.13-.56 1.62-.94l2.39.96c.22.08.47 0 .59-.22l1.92-3.32c.12-.22.07-.47-.12-.61l-2.01-1.58zM12 15.6c-1.98 0-3.6-1.62-3.6-3.6s1.62-3.6 3.6-3.6 3.6 1.62 3.6 3.6-1.62 3.6-3.6 3.6z"/></svg>
					<?php esc_html_e( 'App Launcher Settings', 'my-apps' ); ?>
				</button>
				<?php if ( $is_playground ) : ?>
				<div class="settings-dropdown-divider"></div>
				<button type="button" class="settings-dropdown-item" data-action="update-my-apps">
					<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M17.65 6.35C16.2 4.9 14.21 4 12 4c-4.42 0-7.99 3.58-7.99 8s3.57 8 7.99 8c3.73 0 6.84-2.55 7.73-6h-2.08c-.82 2.33-3.04 4-5.65 4-3.31 0-6-2.69-6-6s2.69-6 6-6c1.66 0 3.14.69 4.22 1.78L13 11h7V4l-2.35 2.35z"/></svg>
					<?php esc_html_e( 'Update App Launcher', 'my-apps' ); ?>
				</button>
				<?php endif; ?>
			</div>
		</div>
		<?php endif; ?>
		<button type="button" class="toolbar-btn hidden-btn edit-only" title="<?php esc_attr_e( 'Hidden Apps', 'my-apps' ); ?>" data-count="<?php echo count( $hidden_apps ); ?>">
			<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M12 7c2.76 0 5 2.24 5 5 0 .65-.13 1.26-.36 1.83l2.92 2.92c1.51-1.26 2.7-2.89 3.43-4.75-1.73-4.39-6-7.5-11-7.5-1.4 0-2.74.25-3.98.7l2.16 2.16C10.74 7.13 11.35 7 12 7zM2 4.27l2.28 2.28.46.46C3.08 8.3 1.78 10.02 1 12c1.73 4.39 6 7.5 11 7.5 1.55 0 3.03-.3 4.38-.84l.42.42L19.73 22 21 20.73 3.27 3 2 4.27zM7.53 9.8l1.55 1.55c-.05.21-.08.43-.08.65 0 1.66 1.34 3 3 3 .22 0 .44-.03.65-.08l1.55 1.55c-.67.33-1.41.53-2.2.53-2.76 0-5-2.24-5-5 0-.79.2-1.53.53-2.2zm4.31-.78l3.15 3.15.02-.16c0-1.66-1.34-3-3-3l-.17.01z"/></svg>
			<?php if ( count( $hidden_apps ) > 0 ) : ?>
			<span class="hidden-count"><?php echo count( $hidden_apps ); ?></span>
			<?php endif; ?>
		</button>
		<button type="button" class="toolbar-btn widgets-btn edit-only" popovertarget="widget-popup" title="<?php esc_attr_e( 'Widgets', 'my-apps' ); ?>" aria-label="<?php esc_attr_e( 'Widgets', 'my-apps' ); ?>">
			<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><rect x="2" y="3" width="12" height="8" rx="2"/><rect x="16" y="3" width="6" height="8" rx="2"/><rect x="2" y="13" width="6" height="8" rx="2"/><rect x="10" y="13" width="12" height="8" rx="2"/></svg>
		</button>
	</div>

	<div class="greeting" id="greeting"></div>

	<div class="launcher-search" id="launcher-search" hidden>
		<svg class="launcher-search-icon" xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M15.5 14h-.79l-.28-.27A6.47 6.47 0 0016 9.5 6.5 6.5 0 109.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z"/></svg>
		<input
			type="text"
			id="launcher-search-input"
			class="launcher-search-input"
			placeholder="<?php esc_attr_e( 'Search apps…', 'my-apps' ); ?>"
			aria-label="<?php esc_attr_e( 'Search apps', 'my-apps' ); ?>"
			autocomplete="off"
			spellcheck="false"
		>
		<button type="button" class="launcher-search-clear" id="launcher-search-clear" aria-label="<?php esc_attr_e( 'Clear search', 'my-apps' ); ?>" hidden>&times;</button>
	</div>

	<div class="launcher-content">
	<div class="apps-container" id="apps-container">
		<?php
		$pinned_apps = My_Apps::get_pinned_apps();
		foreach ( $apps as $slug => $_plugin ) :
			if ( isset( $_plugin['hide'] ) && $_plugin['hide'] ) {
				continue;
			}
			$icon_html = '';
			if ( ! empty( $_plugin['icon_url'] ) ) {
				$icon_html = '<img src="' . esc_attr( $_plugin['icon_url'] ) . '" alt="' . esc_attr( $_plugin['name'] ) . '">';
			} elseif ( ! empty( $_plugin['gradient'] ) ) {
				$icon_html = My_Apps::gradient_icon_html( $_plugin['name'], $_plugin['gradient'] );
			} elseif ( ! empty( $_plugin['dashicon'] ) ) {
				$icon_html = My_Apps::dashicon_icon_html( $_plugin );
			} elseif ( ! empty( $_plugin['emoji'] ) ) {
				$icon_html = My_Apps::emoji_icon_html( $_plugin );
			} else {
				$icon_html = My_Apps::letter_icon_html( $_plugin['name'], '', $_plugin );
			}
			?>
			<?php
			$is_pinned = in_array( (string) $slug, $pinned_apps, true );
			$app_description = My_Apps::app_description( $_plugin );
			?>
			<div class="app-icon" data-slug="<?php echo esc_attr( (string) $slug ); ?>" data-url="<?php echo esc_url( $_plugin['url'] ); ?>"<?php echo $is_pinned ? ' data-pinned="1"' : ''; ?>>
				<button type="button" class="hide-btn" title="<?php esc_attr_e( 'Hide', 'my-apps' ); ?>"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="11" fill="#000" stroke="#fff" stroke-width="2"/><path d="M8 8l8 8M16 8l-8 8" stroke="#fff" stroke-width="2" stroke-linecap="round"/></svg></button>
				<button type="button" class="pin-btn" title="<?php echo esc_attr( $is_pinned ? __( 'Unpin from home', 'my-apps' ) : __( 'Pin to home', 'my-apps' ) ); ?>" aria-pressed="<?php echo esc_attr( $is_pinned ? 'true' : 'false' ); ?>"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M16 3v2l-1 1v4l3 3v2h-5v5l-1 1-1-1v-5H6v-2l3-3V6L8 5V3z"/></svg></button>
				<a href="<?php echo esc_url( $_plugin['url'] ); ?>" class="app-link">
					<?php
					echo $icon_html; // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- Built above from esc_attr/esc_html pieces plus pre-escaped helper output.
					?>
					<p class="app-title"><?php echo esc_html( $_plugin['name'] ); ?></p>
					<?php if ( '' !== $app_description ) : ?>
					<span class="app-description"><?php echo esc_html( $app_description ); ?></span>
					<?php endif; ?>
				</a>
			</div>
		<?php endforeach; ?>

		<div class="app-icon add-app-btn" title="<?php esc_attr_e( 'Add', 'my-apps' ); ?>">
			<div class="add-icon">+</div>
			<p class="app-title"><?php esc_html_e( 'Add', 'my-apps' ); ?></p>
		</div>
	</div>
	<div class="launcher-search-empty" id="launcher-search-empty" hidden></div>
	<div id="launcher-widgets">
		<?php Launcher_Widgets::render_area( $apps ); ?>
	</div>
	</div>
	<div class="wallpaper-hint" id="wallpaper-hint" hidden>
		<span id="wallpaper-hint-text"><?php esc_html_e( 'Not feeling this?', 'my-apps' ); ?></span>
		<button type="button" class="wallpaper-hint-button" id="wallpaper-hint-button" aria-label="<?php esc_attr_e( 'Try another wallpaper', 'my-apps' ); ?>">
			<?php esc_html_e( 'Try another.', 'my-apps' ); ?>
		</button>
		<button type="button" class="wallpaper-hint-button" id="widget-hint" popovertarget="widget-popup" popovertargetaction="show">
			<?php esc_html_e( 'Check out widgets', 'my-apps' ); ?>
		</button>
		<button
			type="button"
			class="wallpaper-hint-close"
			id="wallpaper-hint-close"
			aria-label="<?php esc_attr_e( 'Dismiss wallpaper randomizer', 'my-apps' ); ?>"
			hidden
		></button>
	</div>

	<?php if ( $can_manage ) : ?>
	<dialog class="modal-overlay" id="my-apps-settings-modal" aria-labelledby="my-apps-settings-title">
		<div class="modal settings-modal">
			<div class="modal-header">
				<h2 id="my-apps-settings-title"><?php esc_html_e( 'App Launcher Settings', 'my-apps' ); ?></h2>
				<button type="button" class="modal-close" aria-label="<?php esc_attr_e( 'Close', 'my-apps' ); ?>">&times;</button>
			</div>
			<div class="settings-modal-body">
				<div class="settings-setting">
					<div class="settings-setting-copy">
						<h3 id="setting-mobile_widgets_first-label"><?php esc_html_e( 'Widgets first on mobile', 'my-apps' ); ?></h3>
						<p><?php esc_html_e( 'Put widgets first on small screens, including their page when pagination is on.', 'my-apps' ); ?></p>
					</div>
					<button type="button" class="settings-switch" data-display-toggle="mobile_widgets_first" role="switch" aria-checked="false" aria-labelledby="setting-mobile_widgets_first-label">
						<span class="settings-switch-track"><span class="settings-switch-thumb"></span></span>
						<span class="settings-switch-label"><?php esc_html_e( 'Off', 'my-apps' ); ?></span>
					</button>
				</div>
				<div class="settings-setting">
					<div class="settings-setting-copy">
						<h3 id="setting-pagination-label"><?php esc_html_e( 'Paginate apps on mobile', 'my-apps' ); ?></h3>
						<p><?php esc_html_e( 'On small screens, swipe between app pages and a separate widgets page, with dots to choose a page. Search results and editing show all apps.', 'my-apps' ); ?></p>
					</div>
					<button type="button" class="settings-switch" data-display-toggle="pagination" role="switch" aria-checked="false" aria-labelledby="setting-pagination-label">
						<span class="settings-switch-track"><span class="settings-switch-thumb"></span></span>
						<span class="settings-switch-label"><?php esc_html_e( 'Off', 'my-apps' ); ?></span>
					</button>
				</div>
				<div class="settings-setting">
					<div class="settings-setting-copy">
						<h3><?php esc_html_e( 'Greeting', 'my-apps' ); ?></h3>
						<p><?php esc_html_e( 'Show a personalized greeting above your apps.', 'my-apps' ); ?></p>
					</div>
					<button type="button" class="settings-switch" id="setting-greeting-toggle" data-action="toggle-greeting" role="switch" aria-checked="true">
						<span class="settings-switch-track"><span class="settings-switch-thumb"></span></span>
						<span class="settings-switch-label"><?php esc_html_e( 'On', 'my-apps' ); ?></span>
					</button>
				</div>
				<?php if ( $is_playground ) : ?>
				<div class="settings-setting">
					<div class="settings-setting-copy">
						<h3><?php esc_html_e( 'Start at My Apps', 'my-apps' ); ?></h3>
						<p><?php esc_html_e( 'Send you from / straight to /my-apps/. Turn this off to show the WordPress front page instead.', 'my-apps' ); ?></p>
					</div>
					<button type="button" class="settings-switch<?php if ( $redirect_root_enabled ) : ?> active<?php endif; ?>" id="setting-root-redirect-toggle" data-action="toggle-root-redirect" role="switch" aria-checked="<?php echo esc_attr( $redirect_root_enabled ? 'true' : 'false' ); ?>">
						<span class="settings-switch-track"><span class="settings-switch-thumb"></span></span>
						<span class="settings-switch-label"><?php echo esc_html( $redirect_root_enabled ? __( 'On', 'my-apps' ) : __( 'Off', 'my-apps' ) ); ?></span>
					</button>
				</div>
				<div class="settings-setting">
					<div class="settings-setting-copy">
						<h3><?php esc_html_e( 'Automatic updates', 'my-apps' ); ?></h3>
						<p><?php esc_html_e( 'Check for newer versions of My Apps and your installed apps when the launcher opens, and install them right away.', 'my-apps' ); ?></p>
					</div>
					<button type="button" class="settings-switch<?php if ( $auto_update_enabled ) : ?> active<?php endif; ?>" id="setting-auto-update-toggle" data-action="toggle-auto-update" role="switch" aria-checked="<?php echo esc_attr( $auto_update_enabled ? 'true' : 'false' ); ?>">
						<span class="settings-switch-track"><span class="settings-switch-thumb"></span></span>
						<span class="settings-switch-label"><?php echo esc_html( $auto_update_enabled ? __( 'On', 'my-apps' ) : __( 'Off', 'my-apps' ) ); ?></span>
					</button>
				</div>
				<?php endif; ?>
				<div class="settings-setting">
					<div class="settings-setting-copy">
						<h3><?php esc_html_e( 'Full WordPress mode', 'my-apps' ); ?></h3>
						<p><?php esc_html_e( 'Show WordPress admin shortcuts, plugin recommendations, manual app links, and core WordPress guides.', 'my-apps' ); ?></p>
					</div>
					<button type="button" class="settings-switch<?php if ( ! $hide_wp_admin_links ) : ?> active<?php endif; ?>" id="setting-wp-admin-links-toggle" data-action="toggle-wp-admin-links" role="switch" aria-checked="<?php echo esc_attr( ! $hide_wp_admin_links ? 'true' : 'false' ); ?>">
						<span class="settings-switch-track"><span class="settings-switch-thumb"></span></span>
						<span class="settings-switch-label"><?php echo esc_html( ! $hide_wp_admin_links ? __( 'On', 'my-apps' ) : __( 'Off', 'my-apps' ) ); ?></span>
					</button>
				</div>
				<div class="settings-setting settings-setting-stacked">
					<div class="settings-setting-copy">
						<h3><?php esc_html_e( 'App launcher settings file', 'my-apps' ); ?></h3>
						<p><?php esc_html_e( 'Import or export this launcher setup, including app order, hidden apps, pinned apps, custom apps, icons, backgrounds, display preferences, and custom App Store entries. This does not include WordPress posts, pages, media, users, or other site content.', 'my-apps' ); ?></p>
					</div>
					<div class="settings-action-row">
						<button type="button" class="settings-action-button" data-action="export">
							<?php esc_html_e( 'Export App Launcher Settings', 'my-apps' ); ?>
						</button>
						<button type="button" class="settings-action-button" data-action="import">
							<?php esc_html_e( 'Import App Launcher Settings', 'my-apps' ); ?>
						</button>
					</div>
				</div>
			</div>
		</div>
	</dialog>
	<?php endif; ?>
<?php endif; ?>

	<div class="hidden-popup" id="hidden-popup">
		<div class="hidden-popup-header"><?php esc_html_e( 'Hidden Apps', 'my-apps' ); ?></div>
		<div class="hidden-apps-list" id="hidden-apps-list">
			<?php if ( empty( $hidden_apps ) ) : ?>
			<div class="no-hidden-apps"><?php esc_html_e( 'No hidden apps', 'my-apps' ); ?></div>
			<?php else : ?>
			<?php foreach ( $hidden_apps as $slug => $app ) :
				$icon_html = '';
				if ( ! empty( $app['icon_url'] ) ) {
					$icon_html = '<img src="' . esc_attr( $app['icon_url'] ) . '" alt="">';
				} elseif ( ! empty( $app['gradient'] ) ) {
					$icon_html = My_Apps::gradient_icon_html( $app['name'], $app['gradient'], 'app-gradient-icon-small', 'span' );
				} elseif ( ! empty( $app['dashicon'] ) ) {
					$icon_html = My_Apps::dashicon_icon_html( $app, 'span' );
				} elseif ( ! empty( $app['emoji'] ) ) {
					$icon_html = My_Apps::emoji_icon_html( $app, 'span' );
				} else {
					$icon_html = My_Apps::letter_icon_html( $app['name'], 'app-letter-icon-small', $app );
				}
				$is_deletable = in_array( (string) $slug, $deletable_apps, true );
			?>
			<div class="hidden-app-row">
				<button type="button" class="hidden-app-item" data-slug="<?php echo esc_attr( (string) $slug ); ?>">
					<span class="hidden-app-icon"><?php
						echo $icon_html; // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- Built above from esc_attr/esc_html pieces plus pre-escaped helper output.
					?></span>
					<span class="hidden-app-name"><?php echo esc_html( $app['name'] ); ?></span>
					<span class="restore-icon">
						<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M12 5V1L7 6l5 5V7c3.31 0 6 2.69 6 6s-2.69 6-6 6-6-2.69-6-6H4c0 4.42 3.58 8 8 8s8-3.58 8-8-3.58-8-8-8z"/></svg>
					</span>
				</button>
				<?php if ( $is_deletable ) : ?>
				<button type="button" class="hidden-app-delete" data-slug="<?php echo esc_attr( (string) $slug ); ?>" title="<?php esc_attr_e( 'Delete', 'my-apps' ); ?>" aria-label="<?php esc_attr_e( 'Delete', 'my-apps' ); ?>">
					<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z"/></svg>
				</button>
				<?php endif; ?>
			</div>
			<?php endforeach; ?>
			<?php endif; ?>
		</div>
	</div>

	<div class="bg-picker-popup" id="bg-picker">
		<div class="bg-picker-section">
			<div class="bg-picker-label"><?php esc_html_e( 'Gradients', 'my-apps' ); ?></div>
			<div class="bg-options">
				<?php foreach ( $gradient_backgrounds as $slug => $preset ) : ?>
				<button type="button" class="bg-option bg-<?php echo esc_attr( $slug ); ?>" data-bg="<?php echo esc_attr( $slug ); ?>" title="<?php echo esc_attr( $preset['name'] ); ?>"></button>
				<?php endforeach; ?>
			</div>
		</div>
		<div class="bg-picker-section">
			<div class="bg-picker-label"><?php esc_html_e( 'Solid Colors', 'my-apps' ); ?></div>
			<div class="bg-options">
				<?php foreach ( $solid_backgrounds as $slug => $preset ) : ?>
				<button type="button" class="bg-option bg-<?php echo esc_attr( $slug ); ?>" data-bg="<?php echo esc_attr( $slug ); ?>" title="<?php echo esc_attr( $preset['name'] ); ?>"></button>
				<?php endforeach; ?>
			</div>
		</div>
		<div class="bg-picker-section" id="bg-custom-css-section" hidden>
			<div class="bg-picker-label"><?php esc_html_e( 'Custom', 'my-apps' ); ?></div>
			<div class="bg-image-option bg-custom-css-option" id="bg-custom-css-option">
				<span class="bg-image-thumb" id="bg-custom-css-preview"></span>
				<span><?php esc_html_e( 'Custom Background', 'my-apps' ); ?></span>
			</div>
		</div>
		<?php if ( $can_upload_media ) : ?>
		<div class="bg-picker-section">
			<div class="bg-picker-label"><?php esc_html_e( 'Image', 'my-apps' ); ?></div>
			<button type="button" class="bg-image-option" id="bg-media-btn">
				<span class="bg-image-thumb" id="bg-image-preview"></span>
				<span><?php esc_html_e( 'Media Library', 'my-apps' ); ?></span>
			</button>
			<button type="button" class="bg-image-option" id="bg-url-toggle" aria-expanded="false" aria-controls="bg-url-form">
				<span class="bg-image-thumb bg-url-thumb"><span class="dashicons dashicons-admin-links"></span></span>
				<span><?php esc_html_e( 'Import from URL', 'my-apps' ); ?></span>
			</button>
			<form class="bg-url-form" id="bg-url-form" hidden>
				<input type="url" id="bg-url-input" placeholder="<?php esc_attr_e( 'https://example.com/image.jpg', 'my-apps' ); ?>">
				<button type="submit" id="bg-url-submit"><?php esc_html_e( 'Set', 'my-apps' ); ?></button>
			</form>
		</div>
		<?php endif; ?>
	</div>

	<div class="context-menu" id="context-menu">
		<button type="button" data-action="open"><?php esc_html_e( 'Open', 'my-apps' ); ?></button>
		<button type="button" data-action="open-new"><?php esc_html_e( 'Open in New Tab', 'my-apps' ); ?></button>
		<hr>
		<button type="button" data-action="change-icon"><?php esc_html_e( 'Change Icon', 'my-apps' ); ?></button>
		<button type="button" data-action="pin"><?php esc_html_e( 'Pin to home', 'my-apps' ); ?></button>
		<button type="button" data-action="hide"><?php esc_html_e( 'Hide', 'my-apps' ); ?></button>
		<button type="button" data-action="move-front"><?php esc_html_e( 'Move to Front', 'my-apps' ); ?></button>
		<hr class="context-update-separator" hidden>
		<button type="button" data-action="update" hidden><?php esc_html_e( 'Update', 'my-apps' ); ?></button>
		<hr class="context-delete-separator" hidden>
		<button type="button" class="context-danger context-delete" data-action="delete" hidden>
			<?php esc_html_e( 'Delete Shortcut', 'my-apps' ); ?>
		</button>
		<button type="button" class="context-danger context-uninstall" data-action="uninstall" hidden>
			<?php esc_html_e( 'Uninstall', 'my-apps' ); ?>
		</button>
	</div>

	<div class="modal-overlay" id="icon-edit-modal">
		<div class="modal">
			<div class="modal-header">
				<h2 id="icon-edit-heading"><?php esc_html_e( 'Change Icon', 'my-apps' ); ?></h2>
				<button type="button" class="modal-close" aria-label="<?php esc_attr_e( 'Close', 'my-apps' ); ?>">&times;</button>
			</div>
			<form id="icon-edit-form">
				<input type="hidden" id="icon-edit-slug" name="slug">
				<div class="form-group">
					<label><?php esc_html_e( 'Icon', 'my-apps' ); ?></label>
					<div class="icon-type-tabs icon-edit-tabs">
						<button type="button" class="icon-tab active" data-type="emoji"><?php esc_html_e( 'Emoji', 'my-apps' ); ?></button>
						<button type="button" class="icon-tab" data-type="url"><?php esc_html_e( 'Image', 'my-apps' ); ?></button>
						<button type="button" class="icon-tab" data-type="dashicon"><?php esc_html_e( 'Dashicon', 'my-apps' ); ?></button>
						<button type="button" class="icon-tab" data-type="favicon"><?php esc_html_e( 'Favicon', 'my-apps' ); ?></button>
						<button type="button" class="icon-tab" data-type="letter"><?php esc_html_e( 'Letter', 'my-apps' ); ?></button>
					</div>
					<div class="icon-input-group">
						<input type="hidden" id="icon-edit-emoji" name="emoji">
						<div class="icon-input emoji-picker-container active">
							<div class="emoji-search">
								<input type="text" id="icon-edit-emoji-search" placeholder="<?php esc_attr_e( 'Search emoji...', 'my-apps' ); ?>">
							</div>
							<div class="emoji-picker" id="icon-edit-emoji-picker"></div>
						</div>
						<input type="url" id="icon-edit-url" name="icon_url" class="icon-input" placeholder="https://example.com/icon.png">
						<input type="hidden" id="icon-edit-dashicon" name="dashicon">
						<div class="icon-input dashicon-picker-container">
							<div class="dashicon-search">
								<input type="text" id="icon-edit-dashicon-search" placeholder="<?php esc_attr_e( 'Search icons...', 'my-apps' ); ?>">
							</div>
							<div class="dashicon-picker" id="icon-edit-dashicon-picker"></div>
						</div>
					</div>
					<div class="icon-preview">
						<div class="preview-box" id="icon-edit-preview"></div>
					</div>
				</div>
				<div class="form-actions icon-edit-actions">
					<button type="button" class="btn-secondary" id="icon-edit-revert"><?php esc_html_e( 'Revert', 'my-apps' ); ?></button>
					<button type="submit" class="btn-add"><?php esc_html_e( 'Save Icon', 'my-apps' ); ?></button>
				</div>
			</form>
		</div>
	</div>

	<div class="modal-overlay" id="feedback-modal">
		<div class="modal feedback-modal">
			<div class="modal-header">
				<h2 id="feedback-heading"><?php esc_html_e( 'Feedback', 'my-apps' ); ?></h2>
				<button type="button" class="modal-close" aria-label="<?php esc_attr_e( 'Close', 'my-apps' ); ?>">&times;</button>
			</div>
			<form id="feedback-form">
				<div class="form-group">
					<label for="feedback-type"><?php esc_html_e( 'Type', 'my-apps' ); ?></label>
					<select id="feedback-type" name="type">
						<option value="Problem"><?php esc_html_e( 'Problem', 'my-apps' ); ?></option>
						<option value="Idea"><?php esc_html_e( 'Idea', 'my-apps' ); ?></option>
						<option value="Confusing"><?php esc_html_e( 'Confusing', 'my-apps' ); ?></option>
						<option value="Other"><?php esc_html_e( 'Other', 'my-apps' ); ?></option>
					</select>
				</div>
				<div class="form-group">
					<label for="feedback-message" id="feedback-message-label"><?php esc_html_e( 'What happened?', 'my-apps' ); ?></label>
					<textarea id="feedback-message" name="message" rows="7" required placeholder="<?php esc_attr_e( 'Describe the problem you ran into.', 'my-apps' ); ?>"></textarea>
				</div>
				<div class="form-group">
					<label for="feedback-contact"><?php esc_html_e( 'How can we contact you?', 'my-apps' ); ?></label>
					<input type="text" id="feedback-contact" name="contact" autocomplete="email" placeholder="<?php esc_attr_e( 'Email, website, or social handle', 'my-apps' ); ?>">
				</div>
				<label class="feedback-context-option">
					<input type="checkbox" id="feedback-include-context" checked>
					<span><?php esc_html_e( 'Include diagnostic context', 'my-apps' ); ?></span>
				</label>
				<details class="feedback-preview">
					<summary><?php esc_html_e( 'Preview what will be sent', 'my-apps' ); ?></summary>
					<pre id="feedback-preview-output"></pre>
				</details>
				<div class="form-actions">
					<button type="button" class="btn-secondary" id="feedback-cancel"><?php esc_html_e( 'Cancel', 'my-apps' ); ?></button>
					<button type="submit" class="btn-add"><?php esc_html_e( 'Send Report', 'my-apps' ); ?></button>
				</div>
			</form>
		</div>
	</div>

	<div class="modal-overlay" id="install-software-modal">
		<div class="modal modal-wide">
			<div class="app-store-layout">
				<nav class="app-store-sidebar" id="app-store-sidebar">
					<div class="app-store-search">
						<input type="text" id="app-store-search" placeholder="<?php esc_attr_e( 'Search', 'my-apps' ); ?>">
					</div>
					<ul class="app-store-nav" id="app-store-nav">
						<li class="app-store-nav-item active" data-category="Apps"><?php esc_html_e( 'Apps', 'my-apps' ); ?></li>
						<?php if ( ! $hide_wp_admin_links ) : ?>
						<li class="app-store-nav-divider"></li>
						<li class="app-store-nav-item" data-view="admin-link"><?php esc_html_e( 'Add Admin Link', 'my-apps' ); ?></li>
						<li class="app-store-nav-item" data-view="web-link"><?php esc_html_e( 'Add Web Link', 'my-apps' ); ?></li>
						<?php endif; ?>
					</ul>
					<?php if ( $is_playground ) : ?>
					<div class="app-store-sidebar-footer">
						<button type="button" class="app-store-nav-item app-store-update-all" id="app-store-update-all">
							<span class="dashicons dashicons-update"></span>
							<span class="app-store-update-all-label"><?php esc_html_e( 'Update All Apps', 'my-apps' ); ?></span>
						</button>
					</div>
					<?php endif; ?>
				</nav>
				<div class="app-store-main">
					<div class="app-store-main-header">
						<div class="app-store-title">
							<h2 id="app-store-heading"><?php esc_html_e( 'Apps', 'my-apps' ); ?></h2>
							<span class="app-store-source-badge" id="app-store-source-badge" hidden></span>
						</div>
						<button type="button" class="modal-close">&times;</button>
					</div>
					<div class="app-store-content" id="app-store-content">
						<div class="app-store-loading"><?php esc_html_e( 'Loading apps...', 'my-apps' ); ?></div>
					</div>
					<div class="app-store-form-view" id="admin-link-view" hidden>
						<div class="admin-menu-search">
							<input type="text" id="admin-menu-search" placeholder="<?php esc_attr_e( 'Search menu items...', 'my-apps' ); ?>">
						</div>
						<div class="admin-menu-tree" id="admin-menu-tree">
							<div class="admin-menu-loading"><?php esc_html_e( 'Loading...', 'my-apps' ); ?></div>
						</div>
					</div>
					<div class="app-store-form-view" id="web-link-view" hidden>
						<form id="add-app-form">
							<div class="form-group">
								<label for="app-name"><?php esc_html_e( 'Name', 'my-apps' ); ?></label>
								<input type="text" id="app-name" name="name" required>
							</div>
							<div class="form-group">
								<label for="app-url"><?php esc_html_e( 'URL', 'my-apps' ); ?></label>
								<input type="url" id="app-url" name="url" required placeholder="https://">
							</div>
							<div class="form-group">
								<label><?php esc_html_e( 'Icon', 'my-apps' ); ?></label>
								<div class="icon-type-tabs">
									<button type="button" class="icon-tab active" data-type="emoji"><?php esc_html_e( 'Emoji', 'my-apps' ); ?></button>
									<button type="button" class="icon-tab" data-type="url"><?php esc_html_e( 'Image URL', 'my-apps' ); ?></button>
									<button type="button" class="icon-tab" data-type="dashicon"><?php esc_html_e( 'Dashicon', 'my-apps' ); ?></button>
								</div>
								<div class="icon-input-group">
									<input type="hidden" id="app-emoji" name="emoji">
									<div class="icon-input emoji-picker-container active">
										<div class="emoji-search">
											<input type="text" id="emoji-search" placeholder="<?php esc_attr_e( 'Search emoji...', 'my-apps' ); ?>">
										</div>
										<div class="emoji-picker" id="emoji-picker"></div>
									</div>
									<input type="url" id="app-icon-url" name="icon_url" class="icon-input" placeholder="https://example.com/icon.png">
									<input type="hidden" id="app-dashicon" name="dashicon">
									<div class="icon-input dashicon-picker-container">
										<div class="dashicon-search">
											<input type="text" id="dashicon-search" placeholder="<?php esc_attr_e( 'Search icons...', 'my-apps' ); ?>">
										</div>
										<div class="dashicon-picker" id="dashicon-picker"></div>
									</div>
								</div>
								<div class="icon-preview">
									<div class="preview-box" id="icon-preview"></div>
								</div>
							</div>
							<div class="form-actions">
								<button type="submit" class="btn-add"><?php esc_html_e( 'Add Link', 'my-apps' ); ?></button>
							</div>
						</form>
					</div>
				</div>
			</div>
		</div>
	</div>

	<dialog class="modal-overlay" id="install-confirm-modal" aria-labelledby="install-confirm-title" aria-describedby="install-confirm-message">
		<div class="modal install-confirm-modal">
			<div class="modal-header">
				<h2 id="install-confirm-title"><?php esc_html_e( 'Install app?', 'my-apps' ); ?></h2>
				<button type="button" class="modal-close" aria-label="<?php esc_attr_e( 'Cancel installation', 'my-apps' ); ?>">&times;</button>
			</div>
			<div class="install-confirm-body">
				<div class="install-confirm-summary">
					<div class="app-detail-icon install-confirm-icon" id="install-confirm-icon" aria-hidden="true"></div>
					<p id="install-confirm-message"></p>
				</div>
				<div class="form-actions">
					<button type="button" class="btn-secondary" id="install-confirm-cancel"><?php esc_html_e( 'Cancel', 'my-apps' ); ?></button>
					<button type="button" class="btn-add" id="install-confirm-accept"><?php esc_html_e( 'Install', 'my-apps' ); ?></button>
				</div>
			</div>
		</div>
	</dialog>

<?php wp_footer(); ?>
</body>
</html>
