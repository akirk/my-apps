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
	<fieldset class="widget-picker" data-empty="<?php esc_attr_e( 'Widget enabled. It will appear when there’s content to show.', 'my-apps' ); ?>" data-error="<?php esc_attr_e( 'Could not save your widget choice.', 'my-apps' ); ?>">
		<legend><?php esc_html_e( 'Widgets', 'my-apps' ); ?></legend>
		<?php foreach ( $widgets as $widget_id => $widget ) : ?>
			<label data-widget-app="<?php echo esc_attr( $widget['app'] ); ?>">
				<input type="checkbox" value="<?php echo esc_attr( $widget_id ); ?>" <?php checked( in_array( $widget_id, $selected_widgets, true ) ); ?>>
				<?php echo esc_html( $widget['name'] ); ?>
				<small><?php echo esc_html( $apps[ $widget['app'] ]['name'] ); ?></small>
			</label>
		<?php endforeach; ?>
	</fieldset>
	<div class="widget-grid" aria-live="polite" data-error="<?php esc_attr_e( 'Could not save your widget order.', 'my-apps' ); ?>">
		<?php foreach ( $ordered_widgets as $widget_id => $widget ) : ?>
			<div data-widget-id="<?php echo esc_attr( $widget_id ); ?>" id="widget-<?php echo esc_attr( $widget_id ); ?>" data-widget-app="<?php echo esc_attr( $widget['app'] ); ?>">
				<?php
				if ( in_array( $widget_id, $selected_widgets, true ) ) {
					Launcher_Widgets::render( $widget );
				}
				?>
			</div>
		<?php endforeach; ?>
	</div>
</section>
