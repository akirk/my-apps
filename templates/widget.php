<?php
/**
 * A launcher card, rendered on page load or when enabled in edit mode.
 *
 * @package My_Apps
 */

namespace My_Apps;

defined( 'ABSPATH' ) || exit;
?>
<article class="launcher-widget launcher-widget-<?php echo esc_attr( $widget['layout'] ); ?>">
	<button type="button" class="hide-btn" title="<?php esc_attr_e( 'Hide widget', 'my-apps' ); ?>" aria-label="<?php echo esc_attr( sprintf( /* translators: %s: Widget name. */ __( 'Hide %s widget', 'my-apps' ), $widget['name'] ) ); ?>">
		<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="#000" stroke="#fff" stroke-width="2"/><path d="M8 8l8 8M16 8l-8 8" stroke="#fff" stroke-width="2" stroke-linecap="round"/></svg>
	</button>
	<div class="widget-controls">
		<input type="color" class="widget-color" aria-label="<?php echo esc_attr( sprintf( /* translators: %s: Widget name. */ __( 'Color for %s', 'my-apps' ), $widget['name'] ) ); ?>">
		<button type="button" class="widget-color-reset" title="<?php esc_attr_e( 'Restore app color', 'my-apps' ); ?>" aria-label="<?php esc_attr_e( 'Restore app color', 'my-apps' ); ?>"><span class="dashicons dashicons-undo" aria-hidden="true"></span></button>
		<?php if ( $widget['app'] ) : ?>
			<button type="button" class="widget-cog" aria-expanded="false" aria-controls="settings-<?php echo esc_attr( $widget['id'] ); ?>" aria-label="<?php echo esc_attr( sprintf( /* translators: %s: Widget name. */ __( 'Settings for %s', 'my-apps' ), $widget['name'] ) ); ?>" title="<?php esc_attr_e( 'Widget settings', 'my-apps' ); ?>"><span class="dashicons dashicons-admin-generic" aria-hidden="true"></span></button>
		<?php endif; ?>
		<button type="button" data-move="-1" aria-label="<?php echo esc_attr( sprintf( /* translators: %s: Widget name. */ __( 'Move %s earlier', 'my-apps' ), $widget['name'] ) ); ?>"><span class="dashicons dashicons-arrow-up-alt2" aria-hidden="true"></span></button>
		<button type="button" data-move="1" aria-label="<?php echo esc_attr( sprintf( /* translators: %s: Widget name. */ __( 'Move %s later', 'my-apps' ), $widget['name'] ) ); ?>"><span class="dashicons dashicons-arrow-down-alt2" aria-hidden="true"></span></button>
		<span class="widget-grip dashicons dashicons-move" title="<?php esc_attr_e( 'Drag to reorder', 'my-apps' ); ?>" aria-hidden="true"></span>
	</div>
	<?php if ( $widget['app'] ) : ?>
		<div class="widget-settings" hidden id="settings-<?php echo esc_attr( $widget['id'] ); ?>">
			<?php foreach ( $settings as $my_apps_setting_name => $my_apps_setting_value ) : ?>
				<label class="widget-setting">
					<?php echo esc_html( $widget['settings'][ $my_apps_setting_name ]['label'] ); ?>
					<select data-setting="<?php echo esc_attr( $my_apps_setting_name ); ?>">
						<?php foreach ( $widget['settings'][ $my_apps_setting_name ]['options'] as $my_apps_option_key => $my_apps_option_label ) : ?>
							<option value="<?php echo esc_attr( $my_apps_option_key ); ?>" <?php selected( $my_apps_setting_value, $my_apps_option_key ); ?>><?php echo esc_html( $my_apps_option_label ); ?></option>
						<?php endforeach; ?>
					</select>
				</label>
			<?php endforeach; ?>
			<div class="widget-copy-controls">
				<button type="button" data-widget-copy="add"><span class="dashicons dashicons-plus-alt2" aria-hidden="true"></span><?php esc_html_e( 'Add another', 'my-apps' ); ?></button>
				<?php if ( $widget['id'] !== $widget['type'] ) : ?>
					<button type="button" data-widget-copy="delete"><?php esc_html_e( 'Delete copy', 'my-apps' ); ?></button>
				<?php endif; ?>
			</div>
		</div>
	<?php endif; ?>
	<div class="widget-body">
		<div class="widget-heading">
			<span class="widget-app-icon<?php echo $show_icon ? '' : ' is-hidden'; ?>">
				<button type="button" class="widget-icon-toggle" aria-label="<?php echo esc_attr( $show_icon ? __( 'Hide app icon', 'my-apps' ) : __( 'Show app icon', 'my-apps' ) ); ?>" title="<?php echo esc_attr( $show_icon ? __( 'Hide app icon', 'my-apps' ) : __( 'Show app icon', 'my-apps' ) ); ?>"></button>
				<span class="widget-icon-image" aria-hidden="true">
					<?php if ( ! empty( $app['icon_url'] ) ) : ?>
						<img src="<?php echo esc_attr( $app['icon_url'] ); ?>" alt="">
					<?php elseif ( ! empty( $app['gradient'] ) ) : ?>
						<?php echo My_Apps::gradient_icon_html( $app['name'], $app['gradient'], 'app-gradient-icon-small', 'span' ); // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- Escaped by helper. ?>
					<?php elseif ( ! empty( $app['dashicon'] ) ) : ?>
						<?php echo My_Apps::dashicon_icon_html( $app, 'span' ); // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- Escaped by helper. ?>
					<?php elseif ( ! empty( $app['emoji'] ) ) : ?>
						<?php echo My_Apps::emoji_icon_html( $app, 'span' ); // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- Escaped by helper. ?>
					<?php else : ?>
						<?php echo My_Apps::letter_icon_html( $app['name'], 'app-letter-icon-small', $app ); // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- Escaped by helper. ?>
					<?php endif; ?>
				</span>
			</span>
			<span class="widget-label"><?php echo esc_html( $widget['name'] ); ?></span>
			<?php if ( $actions ) : ?>
				<div class="widget-actions" data-current="<?php echo esc_attr( $current ); ?>">
					<?php foreach ( $actions as $my_apps_action_key => $my_apps_widget_action ) : ?>
						<?php if ( isset( $my_apps_widget_action['url'] ) ) : ?>
							<a href="<?php echo esc_url( $my_apps_widget_action['url'] ); ?>" title="<?php echo esc_attr( $my_apps_widget_action['label'] ); ?>" aria-label="<?php echo esc_attr( $my_apps_widget_action['label'] ); ?>">
								<span class="dashicons <?php echo esc_attr( $my_apps_widget_action['icon'] ); ?>" aria-hidden="true"></span>
							</a>
						<?php else : ?>
							<button type="button" data-widget-action="<?php echo esc_attr( $my_apps_action_key ); ?>" title="<?php echo esc_attr( $my_apps_widget_action['label'] ); ?>" aria-label="<?php echo esc_attr( $my_apps_widget_action['label'] ); ?>">
								<span class="dashicons <?php echo esc_attr( $my_apps_widget_action['icon'] ); ?>" aria-hidden="true"></span>
							</button>
						<?php endif; ?>
					<?php endforeach; ?>
				</div>
			<?php endif; ?>
		</div>
		<?php if ( 'list' !== $widget['layout'] ) : ?>
			<a class="widget-main" href="<?php echo esc_url( $data['url'] ); ?>">
				<?php if ( 'feature' === $widget['layout'] && esc_url( $data['image'] ) ) : ?>
					<img src="<?php echo esc_url( $data['image'] ); ?>" alt="" loading="lazy" width="96" height="96">
				<?php endif; ?>
				<strong><?php echo esc_html( $data['title'] ); ?></strong>
				<?php if ( 'conversation' === $widget['layout'] ) : ?>
					<span class="widget-question"><?php echo esc_html( $data['question'] ); ?></span>
					<span><?php echo esc_html( $data['answer'] ); ?></span>
				<?php elseif ( '' !== $data['text'] ) : ?>
					<span><?php echo esc_html( $data['text'] ); ?></span>
				<?php endif; ?>
			</a>
		<?php endif; ?>
		<?php if ( ! $items && '' !== $data['empty'] ) : ?>
			<span><?php echo esc_html( $data['empty'] ); ?></span>
		<?php endif; ?>
		<?php foreach ( $items as $my_apps_item ) : ?>
			<a class="widget-row" href="<?php echo esc_url( $my_apps_item['url'] ); ?>">
				<?php if ( isset( $my_apps_item['meta'] ) && is_string( $my_apps_item['meta'] ) ) : ?>
					<span class="widget-when"><?php echo esc_html( $my_apps_item['meta'] ); ?></span>
				<?php endif; ?>
				<?php echo esc_html( $my_apps_item['title'] ); ?>
			</a>
		<?php endforeach; ?>
	</div>
</article>
