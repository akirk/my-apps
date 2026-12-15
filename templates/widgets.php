<?php
/**
 * Widget picker and cards for the current launcher.
 *
 * @package My_Apps
 */

namespace My_Apps;

defined( 'ABSPATH' ) || exit;
?>
<section class="launcher-widgets" aria-label="<?php esc_attr_e( 'Widgets', 'my-apps' ); ?>">
	<div id="widget-popup" popover>
		<fieldset class="widget-picker" data-empty="<?php esc_attr_e( 'Widget enabled. It will appear when there’s content to show.', 'my-apps' ); ?>" data-error="<?php esc_attr_e( 'Could not save your widget choice.', 'my-apps' ); ?>">
			<legend><?php esc_html_e( 'Widgets', 'my-apps' ); ?></legend>
			<?php foreach ( $widgets as $widget_id => $widget ) : ?>
				<label data-widget-app="<?php echo esc_attr( $widget['app'] ); ?>">
					<input type="checkbox" id="choice-widget-<?php echo esc_attr( $widget_id ); ?>" value="<?php echo esc_attr( $widget_id ); ?>" <?php checked( in_array( $widget_id, $selected_widgets, true ) ); ?>>
					<?php echo esc_html( $widget['name'] ); ?>
					<small><?php echo esc_html( $apps[ $widget['app'] ]['name'] ?? __( 'My Apps', 'my-apps' ) ); ?></small>
				</label>
			<?php endforeach; ?>
		</fieldset>
		<div class="widget-display">
			<label>
				<?php esc_html_e( 'Placement', 'my-apps' ); ?>
				<select id="widget-placement" data-icons="<?php esc_attr_e( 'Beside icons', 'my-apps' ); ?>" data-edges="<?php esc_attr_e( 'Outer edges', 'my-apps' ); ?>">
					<option value="below"><?php esc_html_e( 'Below icons', 'my-apps' ); ?></option>
					<option value="above"><?php esc_html_e( 'Above icons', 'my-apps' ); ?></option>
				</select>
			</label>
			<label>
				<input type="checkbox" id="widget-fade">
				<?php esc_html_e( 'Fade widgets until hover', 'my-apps' ); ?>
			</label>
		</div>
	</div>
	<div class="widget-grid" aria-live="polite" data-error="<?php esc_attr_e( 'Could not save your widget order.', 'my-apps' ); ?>">
		<?php foreach ( $ordered_widgets as $widget_id => $widget ) : ?>
			<?php
			$widget_style = My_Apps::sanitize_icon_style( $widget );
			$widget_background = $widget_style['icon_background'] ?? 'transparent';
			$widget_color = sanitize_hex_color( get_user_option( 'my_apps_widget_color_' . $widget_id ) ) ?? '';
			?>
			<div style="--widget-tint: <?php echo esc_attr( $widget_color ? $widget_color : $widget_background ); ?>" data-background="<?php echo esc_attr( $widget_background ); ?>" data-color="<?php echo esc_attr( $widget_color ); ?>" data-widget-id="<?php echo esc_attr( $widget_id ); ?>" id="widget-<?php echo esc_attr( $widget_id ); ?>" data-widget-app="<?php echo esc_attr( $widget['app'] ); ?>">
				<?php
				if ( in_array( $widget_id, $selected_widgets, true ) ) {
					Launcher_Widgets::render( $widget );
				}
				?>
			</div>
		<?php endforeach; ?>
	</div>
</section>
