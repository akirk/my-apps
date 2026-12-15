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
	<div class="widget-controls">
		<input type="color" class="widget-color" aria-label="<?php echo esc_attr( sprintf( /* translators: %s: Widget name. */ __( 'Color for %s', 'my-apps' ), $widget['name'] ) ); ?>">
		<button type="button" class="widget-color-reset" title="<?php esc_attr_e( 'Restore app color', 'my-apps' ); ?>" aria-label="<?php esc_attr_e( 'Restore app color', 'my-apps' ); ?>"><span class="dashicons dashicons-undo" aria-hidden="true"></span></button>
		<button type="button" data-move="-1" aria-label="<?php echo esc_attr( sprintf( /* translators: %s: Widget name. */ __( 'Move %s earlier', 'my-apps' ), $widget['name'] ) ); ?>"><span class="dashicons dashicons-arrow-up-alt2" aria-hidden="true"></span></button>
		<button type="button" data-move="1" aria-label="<?php echo esc_attr( sprintf( /* translators: %s: Widget name. */ __( 'Move %s later', 'my-apps' ), $widget['name'] ) ); ?>"><span class="dashicons dashicons-arrow-down-alt2" aria-hidden="true"></span></button>
		<span class="widget-grip dashicons dashicons-move" title="<?php esc_attr_e( 'Drag to reorder', 'my-apps' ); ?>" aria-hidden="true"></span>
	</div>
	<?php if ( 'list' !== $widget['layout'] ) : ?>
		<a class="widget-main" href="<?php echo esc_url( $data['url'] ); ?>">
			<span class="widget-label"><?php echo esc_html( $widget['name'] ); ?></span>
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
	<?php else : ?>
		<span class="widget-label"><?php echo esc_html( $widget['name'] ); ?></span>
	<?php endif; ?>
	<?php if ( ! $items && '' !== $data['empty'] ) : ?>
		<span><?php echo esc_html( $data['empty'] ); ?></span>
	<?php endif; ?>
	<?php foreach ( $items as $item ) : ?>
		<a class="widget-row" href="<?php echo esc_url( $item['url'] ); ?>">
			<?php if ( isset( $item['meta'] ) && is_string( $item['meta'] ) ) : ?>
				<span class="widget-when"><?php echo esc_html( $item['meta'] ); ?></span>
			<?php endif; ?>
			<?php echo esc_html( $item['title'] ); ?>
		</a>
	<?php endforeach; ?>
</article>
